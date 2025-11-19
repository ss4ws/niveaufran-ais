import React, { useState, useEffect, useRef } from 'react';
import { CefrLevel } from '../types';
import { explainFrenchWord } from '../services/geminiService';

interface OutputDisplayProps {
  text: string;
  explanation: string | null;
  isLoading: boolean;
  targetLevel: CefrLevel;
}

interface DefinitionState {
  isVisible: boolean;
  word: string;
  definition?: string;
  example?: string;
  isLoading: boolean;
  position: { x: number; y: number };
}

export const OutputDisplay: React.FC<OutputDisplayProps> = ({ text, explanation, isLoading, targetLevel }) => {
  const [definitionState, setDefinitionState] = useState<DefinitionState>({
    isVisible: false,
    word: '',
    isLoading: false,
    position: { x: 0, y: 0 },
  });
  
  const popoverRef = useRef<HTMLDivElement>(null);

  // Close popover on click outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(event.target as Node)) {
        setDefinitionState(prev => ({ ...prev, isVisible: false }));
      }
    };

    if (definitionState.isVisible) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [definitionState.isVisible]);

  // Reset definition state when text changes
  useEffect(() => {
    setDefinitionState({ isVisible: false, word: '', isLoading: false, position: { x: 0, y: 0 } });
  }, [text]);

  const handleWordClick = async (word: string, event: React.MouseEvent<HTMLSpanElement>) => {
    // Get position for popover
    const rect = event.currentTarget.getBoundingClientRect();
    // Center horizontally relative to the word, place above the word
    const x = rect.left + rect.width / 2;
    const y = rect.top; 

    setDefinitionState({
      isVisible: true,
      word,
      isLoading: true,
      position: { x, y },
    });

    try {
      const result = await explainFrenchWord(word, text, targetLevel);
      setDefinitionState(prev => ({
        ...prev,
        isLoading: false,
        definition: result.definition,
        example: result.example,
      }));
    } catch (error) {
      setDefinitionState(prev => ({
        ...prev,
        isLoading: false,
        definition: "Impossible de charger la définition.",
      }));
    }
  };

  // Tokenize text into interactive words and punctuation
  const renderInteractiveText = (inputText: string) => {
    if (!inputText) return null;
    
    // Split by preserving delimiters (words vs everything else)
    // Regex matches French words including those with apostrophes like "l'école" or "c'est"
    const tokens = inputText.split(/([a-zA-Zà-ÿÀ-ŸœŒçÇ0-9]+(?:['’][a-zA-Zà-ÿÀ-ŸœŒçÇ0-9]+)*)/g);

    return tokens.map((token, index) => {
      const isWord = /^[a-zA-Zà-ÿÀ-ŸœŒçÇ0-9]+(?:['’][a-zA-Zà-ÿÀ-ŸœŒçÇ0-9]+)*$/.test(token);
      
      if (isWord) {
        return (
          <span
            key={index}
            onClick={(e) => handleWordClick(token, e)}
            className="cursor-pointer hover:bg-indigo-100 hover:text-indigo-800 rounded px-0.5 transition-colors duration-150 inline-block"
          >
            {token}
          </span>
        );
      }
      return <span key={index}>{token}</span>;
    });
  };

  if (isLoading) {
    return (
      <div className="h-full w-full min-h-[300px] rounded-xl border border-slate-200 bg-slate-50 flex flex-col items-center justify-center space-y-4 animate-pulse">
        <div className="w-12 h-12 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin"></div>
        <p className="text-slate-500 font-medium">Adapting to {targetLevel}...</p>
      </div>
    );
  }

  if (!text) {
    return (
      <div className="h-full w-full min-h-[300px] rounded-xl border-2 border-dashed border-slate-200 bg-slate-50 flex items-center justify-center text-slate-400">
        <div className="text-center p-6">
          <svg className="w-12 h-12 mx-auto mb-3 text-slate-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5h12M9 3v2m1.048 9.5A18.022 18.022 0 016.412 9m6.088 9h7M11 21l5-10 5 10M12.751 5C11.783 10.77 8.07 15.61 3 18.129" />
          </svg>
          <p>Select a level and click "Adapt Text" to see the result.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full gap-4 relative">
      <div className="flex-1 bg-white rounded-xl border border-indigo-100 shadow-sm overflow-hidden flex flex-col">
        <div className="bg-indigo-50 px-4 py-2 border-b border-indigo-100 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-indigo-700 uppercase tracking-wide">
              {targetLevel} Adapted Output
            </span>
            <span className="bg-indigo-200 text-indigo-800 text-[10px] font-bold px-2 py-0.5 rounded-full">
              Click words to define
            </span>
          </div>
          <button 
            onClick={() => navigator.clipboard.writeText(text)}
            className="text-xs text-indigo-600 hover:text-indigo-800 font-medium"
          >
            Copy Text
          </button>
        </div>
        <div className="p-6 overflow-auto flex-1">
          <p className="text-lg leading-relaxed text-slate-800 font-medium whitespace-pre-wrap">
            {renderInteractiveText(text)}
          </p>
        </div>
      </div>
      
      {explanation && (
        <div className="bg-amber-50 rounded-xl border border-amber-100 p-4 text-sm text-amber-900">
          <div className="flex items-start gap-3">
            <svg className="w-5 h-5 text-amber-600 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <div>
              <h4 className="font-semibold text-amber-700 mb-1">Teacher's Notes</h4>
              <p className="leading-relaxed opacity-90">{explanation}</p>
            </div>
          </div>
        </div>
      )}

      {/* Definition Popover */}
      {definitionState.isVisible && (
        <div 
          ref={popoverRef}
          className="fixed z-50 w-72 bg-white rounded-xl shadow-xl border border-indigo-100 animate-fade-in p-4"
          style={{ 
            left: definitionState.position.x, 
            top: definitionState.position.y,
            transform: 'translate(-50%, -110%)', // Position directly above the word
            marginBottom: '10px'
          }}
        >
          <div className="absolute bottom-0 left-1/2 transform -translate-x-1/2 translate-y-1/2 rotate-45 w-3 h-3 bg-white border-r border-b border-indigo-100"></div>
          
          <div className="relative z-10">
            <div className="flex justify-between items-start mb-2">
              <h3 className="font-bold text-indigo-900 text-lg capitalize">{definitionState.word}</h3>
              <button 
                onClick={() => setDefinitionState(prev => ({ ...prev, isVisible: false }))}
                className="text-slate-400 hover:text-slate-600"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {definitionState.isLoading ? (
              <div className="py-4 flex justify-center">
                <div className="w-6 h-6 border-2 border-indigo-200 border-t-indigo-600 rounded-full animate-spin"></div>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-slate-700 text-sm leading-snug">
                  {definitionState.definition}
                </p>
                {definitionState.example && (
                  <div className="bg-slate-50 p-2 rounded border border-slate-100">
                    <p className="text-xs text-slate-500 italic font-serif">
                      "{definitionState.example}"
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
