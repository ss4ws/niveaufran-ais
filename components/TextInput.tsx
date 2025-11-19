import React from 'react';

interface TextInputProps {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}

export const TextInput: React.FC<TextInputProps> = ({ value, onChange, disabled }) => {
  return (
    <div className="space-y-2 h-full flex flex-col">
      <label className="block text-sm font-medium text-slate-700">
        French Text Input
      </label>
      <textarea
        className="w-full flex-1 min-h-[200px] p-4 rounded-xl border border-slate-200 bg-white text-slate-800 placeholder-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 outline-none resize-none transition-all shadow-sm font-medium"
        placeholder="Entrez votre texte en français ici..."
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
      />
    </div>
  );
};
