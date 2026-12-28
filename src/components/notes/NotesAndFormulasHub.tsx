import React, { useState, useEffect } from 'react';
import { NotesWorkspaceView } from './NotesWorkspaceView';
import { FormulaCheatSheetsView } from '../formulas/FormulaCheatSheetsView';
import { BookOpen, FileText } from 'lucide-react';

interface NotesAndFormulasHubProps {
  initialView?: 'notes' | 'formulas';
}

export const NotesAndFormulasHub: React.FC<NotesAndFormulasHubProps> = ({
  initialView = 'notes'
}) => {
  const [subTab, setSubTab] = useState<'notes' | 'formulas'>(initialView);

  useEffect(() => {
    setSubTab(initialView);
  }, [initialView]);

  return (
    <div>
      {/* Unified Sub-Navigation Bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-5">
        <div className="inline-flex items-center bg-slate-900 border border-slate-800 rounded-xl p-1 gap-1 shadow-xs">
          <button
            onClick={() => setSubTab('notes')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer ${
              subTab === 'notes'
                ? 'bg-amber-500 text-slate-950 font-bold shadow-xs'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            <span>Notes Workspace</span>
          </button>
          <button
            onClick={() => setSubTab('formulas')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer ${
              subTab === 'formulas'
                ? 'bg-amber-500 text-slate-950 font-bold shadow-xs'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>Formula Cheat Sheets</span>
          </button>
        </div>
      </div>

      {subTab === 'notes' ? <NotesWorkspaceView /> : <FormulaCheatSheetsView />}
    </div>
  );
};
