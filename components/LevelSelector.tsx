import React from 'react';
import { CefrLevel, ProficiencyData } from '../types';
import { PROFICIENCY_LEVELS } from '../constants';

interface LevelSelectorProps {
  selectedLevel: CefrLevel;
  onSelect: (level: CefrLevel) => void;
  disabled?: boolean;
}

export const LevelSelector: React.FC<LevelSelectorProps> = ({ selectedLevel, onSelect, disabled }) => {
  return (
    <div className="space-y-3">
      <label className="block text-sm font-medium text-slate-700">
        Select Target Proficiency
      </label>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
        {PROFICIENCY_LEVELS.map((level: ProficiencyData) => {
          const isSelected = selectedLevel === level.id;
          return (
            <button
              key={level.id}
              onClick={() => onSelect(level.id)}
              disabled={disabled}
              className={`
                relative flex flex-col items-start p-4 rounded-xl border transition-all duration-200 text-left
                ${isSelected 
                  ? `${level.color} ring-2 ring-indigo-500 ring-offset-1` 
                  : 'bg-white border-slate-200 hover:border-indigo-300 hover:bg-slate-50'
                }
                ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
              `}
            >
              <span className="text-sm font-bold block mb-1">{level.label}</span>
              <span className="text-xs opacity-80 leading-snug">{level.description}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
