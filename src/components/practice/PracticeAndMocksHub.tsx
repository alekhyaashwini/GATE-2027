import React, { useState, useEffect } from 'react';
import { PracticeArenaView } from './PracticeArenaView';
import { MockTestView } from '../mock/MockTestView';
import { Target, Timer } from 'lucide-react';

interface PracticeAndMocksHubProps {
  initialView?: 'practice' | 'mock';
  onOpenCalculator: () => void;
}

export const PracticeAndMocksHub: React.FC<PracticeAndMocksHubProps> = ({
  initialView = 'practice',
  onOpenCalculator
}) => {
  const [subTab, setSubTab] = useState<'practice' | 'mock'>(initialView);

  useEffect(() => {
    setSubTab(initialView);
  }, [initialView]);

  return (
    <div>
      {/* Unified Sub-Navigation Bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-5">
        <div className="inline-flex items-center bg-slate-900 border border-slate-800 rounded-xl p-1 gap-1 shadow-xs">
          <button
            onClick={() => setSubTab('practice')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer ${
              subTab === 'practice'
                ? 'bg-amber-500 text-slate-950 font-bold shadow-xs'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Target className="w-4 h-4" />
            <span>Practice Arena</span>
          </button>
          <button
            onClick={() => setSubTab('mock')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer ${
              subTab === 'mock'
                ? 'bg-amber-500 text-slate-950 font-bold shadow-xs'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Timer className="w-4 h-4" />
            <span>Mock Tests</span>
          </button>
        </div>
      </div>

      {subTab === 'practice' ? (
        <PracticeArenaView onOpenCalculator={onOpenCalculator} />
      ) : (
        <MockTestView onOpenCalculator={onOpenCalculator} />
      )}
    </div>
  );
};
