import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import {
  Target,
  Video,
  FileText,
  ExternalLink,
  Plus,
  CheckCircle2,
  BookOpen,
  Sparkles
} from 'lucide-react';

interface RaTopicStat {
  id: string;
  section: string;
  subject: string;
  topic: string;
  weightage: string;
  mastery_score: number;
  questionCount: number;
  targetMarks: number;
  maxMarks: number;
  priority: 'Critical' | 'High' | 'Core';
}

interface RaResource {
  id: string;
  topic_id: string;
  title: string;
  provider: string;
  url: string;
  type: string;
}

export const Ra75VaultPanel: React.FC = () => {
  const { setActiveTab } = useApp();
  const [topics, setTopics] = useState<RaTopicStat[]>([]);
  const [resources, setResources] = useState<RaResource[]>([]);
  const [breakdown, setBreakdown] = useState({
    generalAptitudeTarget: 13,
    partATarget: 46,
    partBTarget: 18,
    projectedTechnicalMarks: 0,
    totalRaQuestions: 0,
    totalGaQuestions: 0
  });
  const [resFilter, setResFilter] = useState<string>('ALL');
  const [newTitle, setNewTitle] = useState('');
  const [newUrl, setNewUrl] = useState('');
  const [newType, setNewType] = useState('Video');
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  const loadBlueprint = async () => {
    try {
      const res = await fetch('/api/ra-blueprint/strategy');
      if (res.ok) {
        const data = await res.json();
        if (data.topics) setTopics(data.topics);
        if (data.resources) setResources(data.resources);
        if (data.breakdown) setBreakdown(data.breakdown);
      }
    } catch {
      // Silent offline fallback
    }
  };

  useEffect(() => {
    loadBlueprint();
  }, []);

  const handleAddResource = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newUrl.trim()) return;
    try {
      const res = await fetch('/api/resources', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          paper: 'RA',
          topicId: 'ra-robotics-kinematics-transforms',
          title: newTitle.trim(),
          provider: 'Custom Saved',
          url: newUrl.trim(),
          type: newType
        })
      });
      if (res.ok) {
        setNewTitle('');
        setNewUrl('');
        setSavedMsg('Saved link to SQLite Vault!');
        setTimeout(() => setSavedMsg(null), 2500);
        loadBlueprint();
      }
    } catch {
      // Ignore
    }
  };

  const filteredResources = resources.filter(r =>
    resFilter === 'ALL' ? true : r.type.toLowerCase().includes(resFilter.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* 75+ Marks Target Banner */}
      <div className="bg-gradient-to-r from-amber-500/15 via-slate-900 to-emerald-500/15 border border-amber-500/30 rounded-2xl p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div className="text-xs font-mono text-amber-400 flex items-center gap-1.5">
              <Target className="w-4 h-4" />
              <span>GATE 2027 · ROBOTICS & AUTOMATION (RA) 75+ MARKS BLUEPRINT</span>
            </div>
            <h2 className="text-2xl font-bold text-white mt-1">
              Your 77+ Marks Winning Formula
            </h2>
            <p className="text-xs text-slate-300 mt-1">
              Backed by {breakdown.totalRaQuestions} RA + {breakdown.totalGaQuestions} General Aptitude questions in SQLite.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <div className="bg-slate-950/90 border border-slate-800 rounded-xl px-4 py-2 text-center">
              <div className="text-[10px] font-mono text-slate-400">GEN APTITUDE</div>
              <div className="text-base font-bold text-emerald-400 font-mono">{breakdown.generalAptitudeTarget}+ / 15</div>
            </div>
            <div className="bg-slate-950/90 border border-slate-800 rounded-xl px-4 py-2 text-center">
              <div className="text-[10px] font-mono text-slate-400">PART A COMMON</div>
              <div className="text-base font-bold text-amber-400 font-mono">{breakdown.partATarget}+ / 60</div>
            </div>
            <div className="bg-slate-950/90 border border-slate-800 rounded-xl px-4 py-2 text-center">
              <div className="text-[10px] font-mono text-slate-400">PART B (B1/B2)</div>
              <div className="text-base font-bold text-indigo-400 font-mono">{breakdown.partBTarget}+ / 25</div>
            </div>
          </div>
        </div>
      </div>

      {/* Topic-by-Topic ROI Grid */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-400" />
            <span>High-ROI RA Syllabus Pillars</span>
          </h3>
          <button
            onClick={() => setActiveTab('practice')}
            className="text-xs font-semibold text-indigo-400 hover:text-indigo-300 cursor-pointer"
          >
            Open Practice & Mocks →
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
          {topics.map(t => (
            <div key={t.id} className="bg-slate-950 border border-slate-800 rounded-xl p-4 flex flex-col justify-between space-y-3">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded ${
                    t.priority === 'Critical'
                      ? 'bg-rose-500/15 text-rose-300'
                      : t.priority === 'High'
                        ? 'bg-amber-500/15 text-amber-300'
                        : 'bg-slate-800 text-slate-300'
                  }`}>
                    {t.priority}
                  </span>
                  <span className="text-[11px] font-mono text-emerald-400">Target {t.targetMarks}/{t.maxMarks}M</span>
                </div>
                <div className="text-sm font-bold text-white mt-2 leading-snug">{t.topic}</div>
                <div className="text-[11px] text-slate-400 mt-1">{t.section}</div>
              </div>

              <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-[11px] font-mono text-slate-400">
                <span>{t.questionCount} Qs in DB</span>
                <span className="text-amber-300">{t.mastery_score}% Mastery</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Verified RA Videos, Official Papers & Custom Vault */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Video className="w-4 h-4 text-rose-400" />
              <span>RA Videos, Official Papers & Question Banks</span>
            </h3>
            <p className="text-xs text-slate-400">Curated IIT Madras, NPTEL & GATE Overflow links stored in SQLite.</p>
          </div>

          <div className="flex items-center gap-1.5 text-xs">
            {['ALL', 'Video', 'Official Paper', 'Question Bank'].map(f => (
              <button
                key={f}
                onClick={() => setResFilter(f)}
                className={`px-3 py-1.5 rounded-lg font-mono cursor-pointer border ${
                  resFilter === f
                    ? 'bg-amber-500 text-slate-950 border-amber-400 font-bold'
                    : 'bg-slate-950 text-slate-300 border-slate-800 hover:text-white'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {filteredResources.map(r => (
            <a
              key={r.id}
              href={r.url}
              target="_blank"
              rel="noreferrer noopener"
              className="bg-slate-950 hover:bg-slate-900 border border-slate-800 hover:border-amber-500/40 rounded-xl p-4 flex items-center justify-between gap-3 transition-all group"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-[10px] font-mono">
                  <span className="px-2 py-0.5 rounded bg-indigo-500/15 text-indigo-300">{r.type}</span>
                  <span className="text-slate-500">{r.provider}</span>
                </div>
                <div className="text-sm font-semibold text-white mt-1 truncate group-hover:text-amber-300">
                  {r.title}
                </div>
              </div>
              <ExternalLink className="w-4 h-4 text-slate-500 group-hover:text-amber-400 shrink-0" />
            </a>
          ))}
        </div>

        {/* Save Custom Video / Paper Link to SQLite */}
        <form onSubmit={handleAddResource} className="pt-4 border-t border-slate-800 flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={newTitle}
            onChange={e => setNewTitle(e.target.value)}
            placeholder="Save your own RA video / paper title..."
            className="flex-1 min-w-[200px] bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-amber-400"
          />
          <input
            type="url"
            value={newUrl}
            onChange={e => setNewUrl(e.target.value)}
            placeholder="https://..."
            className="flex-1 min-w-[200px] bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-amber-400"
          />
          <select
            value={newType}
            onChange={e => setNewType(e.target.value)}
            className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white outline-none"
          >
            <option value="Video">Video</option>
            <option value="Official Paper">Paper / PDF</option>
            <option value="Question Bank">Question Bank</option>
          </select>
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Save to Vault</span>
          </button>
          {savedMsg && (
            <span className="text-xs text-emerald-400 flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{savedMsg}</span>
            </span>
          )}
        </form>
      </div>
    </div>
  );
};
