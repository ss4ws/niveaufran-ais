import React from 'react';

export const Header: React.FC = () => {
  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center text-white font-bold text-lg">
            Fr
          </div>
          <h1 className="text-xl font-semibold text-slate-800 tracking-tight">
            Niveau<span className="text-indigo-600">Français</span>
          </h1>
        </div>
        <nav className="hidden md:flex space-x-6 text-sm font-medium text-slate-500">
          <span className="hover:text-indigo-600 cursor-pointer">CEFR Standard</span>
          <span className="hover:text-indigo-600 cursor-pointer">About</span>
        </nav>
      </div>
    </header>
  );
};
