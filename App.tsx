import React, { useState } from 'react';
import { Header } from './components/Header';
import { LevelSelector } from './components/LevelSelector';
import { TextInput } from './components/TextInput';
import { OutputDisplay } from './components/OutputDisplay';
import { LiveAudioTutor } from './components/LiveAudioTutor';
import { CefrLevel } from './types';
import { reformulateFrenchText } from './services/geminiService';
import { DEFAULT_INPUT_TEXT } from './constants';

const App: React.FC = () => {
  const [inputText, setInputText] = useState<string>(DEFAULT_INPUT_TEXT);
  const [targetLevel, setTargetLevel] = useState<CefrLevel>(CefrLevel.B1);
  const [outputText, setOutputText] = useState<string>('');
  const [explanation, setExplanation] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const handleReformulate = async () => {
    if (!inputText.trim()) {
      setError("Please enter some French text first.");
      return;
    }

    setIsLoading(true);
    setError(null);
    setExplanation(null);

    try {
      const result = await reformulateFrenchText(inputText, targetLevel);
      setOutputText(result.reformulatedText);
      setExplanation(result.explanation);
    } catch (err) {
      setError("Failed to adapt text. Please check your API key and connection.");
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Header />

      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 pb-24 relative">
        <div className="grid lg:grid-cols-12 gap-8 h-full">
          
          {/* Left Column: Input & Controls */}
          <div className="lg:col-span-5 flex flex-col gap-6">
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 flex flex-col gap-6 flex-1">
              <TextInput 
                value={inputText} 
                onChange={setInputText} 
                disabled={isLoading}
              />
              
              <div className="border-t border-slate-100 pt-6">
                <LevelSelector 
                  selectedLevel={targetLevel} 
                  onSelect={setTargetLevel}
                  disabled={isLoading}
                />
              </div>

              <div className="pt-2">
                <button
                  onClick={handleReformulate}
                  disabled={isLoading || !inputText.trim()}
                  className={`
                    w-full py-4 px-6 rounded-xl text-white font-semibold text-lg shadow-lg transition-all transform
                    ${isLoading || !inputText.trim()
                      ? 'bg-slate-300 shadow-none cursor-not-allowed' 
                      : 'bg-indigo-600 hover:bg-indigo-700 hover:shadow-indigo-200 hover:-translate-y-0.5 active:translate-y-0'
                    }
                    flex items-center justify-center gap-2
                  `}
                >
                  {isLoading ? (
                    <>Processing...</>
                  ) : (
                    <>
                      <span>Adapt Text to {targetLevel}</span>
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
                      </svg>
                    </>
                  )}
                </button>
                {error && (
                  <p className="mt-3 text-sm text-red-600 text-center bg-red-50 py-2 rounded-lg">{error}</p>
                )}
              </div>
            </div>
          </div>

          {/* Right Column: Output */}
          <div className="lg:col-span-7 h-full min-h-[500px] lg:min-h-0">
             <OutputDisplay 
               text={outputText} 
               explanation={explanation}
               isLoading={isLoading}
               targetLevel={targetLevel}
             />
          </div>

        </div>

        {/* Live Audio Tutor - Floating Widget */}
        {/* Pass either the output text (if reformulated) or input text (if user just wants to practice) */}
        <LiveAudioTutor contextText={outputText || inputText} />
      </main>
    </div>
  );
};

export default App;