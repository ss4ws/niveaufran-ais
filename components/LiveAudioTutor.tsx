import React, { useState, useRef, useEffect } from 'react';
import { GoogleGenAI, LiveServerMessage, Modality } from "@google/genai";

interface LiveAudioTutorProps {
  contextText: string;
}

export const LiveAudioTutor: React.FC<LiveAudioTutorProps> = ({ contextText }) => {
  const [isConnected, setIsConnected] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Refs for audio handling to avoid stale closures
  const audioContextRef = useRef<AudioContext | null>(null);
  const inputContextRef = useRef<AudioContext | null>(null);
  const sessionRef = useRef<any>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());

  const stopSession = () => {
    if (sessionRef.current) {
      // Attempts to close the session if the method exists, otherwise just drops reference
      try { sessionRef.current.close(); } catch (e) { console.error(e); }
      sessionRef.current = null;
    }

    // Stop microphone stream
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }

    // Disconnect audio nodes
    if (processorRef.current) {
      processorRef.current.disconnect();
      processorRef.current = null;
    }
    if (sourceRef.current) {
      sourceRef.current.disconnect();
      sourceRef.current = null;
    }

    // Close audio contexts
    if (inputContextRef.current) {
      inputContextRef.current.close();
      inputContextRef.current = null;
    }
    if (audioContextRef.current) {
      audioContextRef.current.close();
      audioContextRef.current = null;
    }

    // Stop any currently playing audio
    sourcesRef.current.forEach(source => {
      try { source.stop(); } catch (e) {}
    });
    sourcesRef.current.clear();

    setIsConnected(false);
    setIsSpeaking(false);
  };

  const startSession = async () => {
    setError(null);
    
    try {
      // Initialize Audio Contexts
      // Input: 16kHz for Gemini
      const inputCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
      // Output: 24kHz for Gemini default output
      const outputCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      
      inputContextRef.current = inputCtx;
      audioContextRef.current = outputCtx;
      nextStartTimeRef.current = 0;

      // Get Microphone Access
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      // Initialize Gemini API
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

      // Establish Live Connection
      const systemInstruction = `
        You are an expert French pronunciation coach and linguist.
        The user is a student practicing the following French text:
        
        "${contextText || 'No text selected yet.'}"
        
        Your Goal: Listen to the user read this text and provide specific, actionable feedback on their pronunciation.

        Guidelines for Feedback:
        1.  **Pinpoint Errors**: Don't just say "not quite". Identify the exact word and phoneme.
            - Example: "In the word 'rue', your 'u' sounded too much like 'ou'. Try to round your lips more tightly and push them forward."
        2.  **Phoneme Focus**: Watch out for common pitfalls:
            - The French 'R' (guttural).
            - Nasal vowels (an, on, in).
            - The distinction between 'u' (tu) and 'ou' (tout).
            - The distinction between 'é' (été) and 'è' (frère).
            - Liaisons and silent letters at the end of words.
        3.  **Interactive Correction**:
            - Ask the user to repeat specific words after you.
            - Model the correct sound clearly, isolating the difficult syllable.
        4.  **Reading**: If asked to read the text, do so at a natural but clear pace, perhaps slightly slower than native speed.
        5.  **Language**: Explain the mechanics (tongue position, lip shape) in English if needed, but model the sounds in French.
        
        Always remain encouraging but rigorous. Your aim is to help them sound more native.
      `;

      const sessionPromise = ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-09-2025',
        callbacks: {
          onopen: () => {
            setIsConnected(true);
            
            // Setup Audio Input Processing
            const source = inputCtx.createMediaStreamSource(stream);
            sourceRef.current = source;
            
            // Buffer size 4096, 1 input channel, 1 output channel
            const processor = inputCtx.createScriptProcessor(4096, 1, 1);
            processorRef.current = processor;

            processor.onaudioprocess = (e) => {
              const inputData = e.inputBuffer.getChannelData(0);
              const pcmBlob = createBlob(inputData);
              
              sessionPromise.then((session) => {
                session.sendRealtimeInput({ media: pcmBlob });
              });
            };

            source.connect(processor);
            processor.connect(inputCtx.destination);
          },
          onmessage: async (message: LiveServerMessage) => {
            // Process Audio Output from Model
            const base64Audio = message.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
            
            if (base64Audio && audioContextRef.current) {
              setIsSpeaking(true);
              const ctx = audioContextRef.current;
              
              // Ensure playback timing is sequential
              nextStartTimeRef.current = Math.max(nextStartTimeRef.current, ctx.currentTime);
              
              try {
                const audioBuffer = await decodeAudioData(
                  decode(base64Audio),
                  ctx,
                  24000,
                  1
                );
                
                const source = ctx.createBufferSource();
                source.buffer = audioBuffer;
                source.connect(ctx.destination);
                
                source.addEventListener('ended', () => {
                  sourcesRef.current.delete(source);
                  if (sourcesRef.current.size === 0) {
                    setIsSpeaking(false);
                  }
                });
                
                source.start(nextStartTimeRef.current);
                nextStartTimeRef.current += audioBuffer.duration;
                sourcesRef.current.add(source);
              } catch (err) {
                console.error("Audio decoding error:", err);
              }
            }

            // Handle interruptions
            if (message.serverContent?.interrupted) {
              sourcesRef.current.forEach(s => s.stop());
              sourcesRef.current.clear();
              nextStartTimeRef.current = 0;
              setIsSpeaking(false);
            }
          },
          onclose: () => {
            setIsConnected(false);
          },
          onerror: (err) => {
            console.error("Gemini Live Error:", err);
            setError("Connection error.");
            stopSession();
          }
        },
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Puck' } }
          },
          systemInstruction: systemInstruction,
        }
      });
      
      sessionRef.current = await sessionPromise;

    } catch (err) {
      console.error("Failed to start session:", err);
      setError("Could not access microphone or connect.");
      stopSession();
    }
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => stopSession();
  }, []);

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end gap-2">
      {error && (
        <div className="bg-red-100 text-red-700 px-4 py-2 rounded-lg shadow-lg mb-2 text-sm animate-fade-in">
          {error}
        </div>
      )}
      
      {isConnected ? (
        <div className="bg-slate-900 text-white p-4 rounded-2xl shadow-2xl w-72 animate-slide-up border border-slate-700">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <span className="relative flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-green-500"></span>
              </span>
              <span className="font-semibold text-sm">Coach Active</span>
            </div>
            <button 
              onClick={stopSession}
              className="text-slate-400 hover:text-white transition-colors"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
          
          <div className="flex flex-col gap-4">
            <div className="h-16 bg-slate-800 rounded-xl flex items-center justify-center relative overflow-hidden">
              {isSpeaking ? (
                 <div className="flex items-center gap-1">
                    <div className="w-1 h-4 bg-indigo-400 animate-pulse"></div>
                    <div className="w-1 h-8 bg-indigo-400 animate-pulse delay-75"></div>
                    <div className="w-1 h-6 bg-indigo-400 animate-pulse delay-150"></div>
                    <div className="w-1 h-5 bg-indigo-400 animate-pulse delay-100"></div>
                    <div className="w-1 h-3 bg-indigo-400 animate-pulse"></div>
                 </div>
              ) : (
                <span className="text-xs text-slate-500 font-medium">Listening to your accent...</span>
              )}
            </div>
            
            <p className="text-xs text-slate-400 leading-relaxed text-center">
              Read the text aloud! I'll pinpoint specific pronunciation errors (like 'u' vs 'ou') and help you fix them.
            </p>

            <button
              onClick={stopSession}
              className="w-full py-2 bg-red-500/10 hover:bg-red-500/20 text-red-400 text-xs font-semibold rounded-lg border border-red-500/20 transition-colors"
            >
              End Session
            </button>
          </div>
        </div>
      ) : (
        <button
          onClick={startSession}
          className="group flex items-center gap-3 bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-3 rounded-full shadow-lg hover:shadow-indigo-500/30 transition-all transform hover:-translate-y-0.5 active:translate-y-0"
        >
          <div className="relative">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
            </svg>
          </div>
          <span className="font-semibold pr-1">Pronunciation Coach</span>
        </button>
      )}
    </div>
  );
};

// --- Helper Functions for Audio Processing ---

function createBlob(data: Float32Array): { data: string; mimeType: string } {
  const l = data.length;
  const int16 = new Int16Array(l);
  for (let i = 0; i < l; i++) {
    // Scale Float32 (-1.0 to 1.0) to Int16 (-32768 to 32767)
    int16[i] = Math.max(-32768, Math.min(32767, data[i] * 32768));
  }
  const uint8 = new Uint8Array(int16.buffer);
  let binary = '';
  const len = uint8.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(uint8[i]);
  }
  return {
    data: btoa(binary),
    mimeType: 'audio/pcm;rate=16000',
  };
}

function decode(base64: string): Uint8Array {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number,
  numChannels: number,
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}
