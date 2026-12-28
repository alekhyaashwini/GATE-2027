import React, { useState, useEffect, useMemo } from 'react';
import { useApp } from '../../context/AppContext';
import { KaTeXRenderer } from '../common/KaTeXRenderer';
import { StudyLoopPlayer } from './StudyLoopPlayer';
import { Ra75VaultPanel } from './Ra75VaultPanel';
import {
  SABOTAGE_CASES,
  TOOL_DECK_BATTLES,
  INTUITION_BETS,
  ESCAPE_ROOMS,
  SabotageCase,
  ToolDeckBattle,
  IntuitionBetScenario,
  EscapeRoom
} from '../../data/gameLabData';
import {
  Gamepad2,
  Search,
  Layers,
  Zap,
  Lock,
  Unlock,
  Coins,
  Flame,
  Trophy,
  Sparkles,
  CheckCircle2,
  XCircle,
  MessageCircle,
  RotateCcw,
  ArrowRight,
  ShieldAlert,
  Play,
  Lightbulb
} from 'lucide-react';
import confetti from 'canvas-confetti';

type GameModeId = 'hub' | 'sabotage' | 'deck' | 'bet' | 'escape' | 'ra75';

interface GameProfile {
  coins: number;
  arcade_xp: number;
  best_combo: number;
  sabotages_caught: number;
  decks_won: number;
  escapes_cleared: number;
  bets_won: number;
  games_played: number;
}

interface GameSessionRow {
  id: string;
  mode: string;
  paper: string;
  score: number;
  xp_earned: number;
  coins_delta: number;
  max_combo: number;
  accuracy: number;
  created_at: string;
}

interface GameLabViewProps {
  onAskNova: (contextSummary: string, topicTitle?: string) => void;
}

export const GameLabView: React.FC<GameLabViewProps> = ({ onAskNova }) => {
  const { activePaper, earnXp } = useApp();
  const [mode, setMode] = useState<GameModeId>('hub');
  const [profile, setProfile] = useState<GameProfile>({
    coins: 100,
    arcade_xp: 0,
    best_combo: 0,
    sabotages_caught: 0,
    decks_won: 0,
    escapes_cleared: 0,
    bets_won: 0,
    games_played: 0
  });
  const [recentSessions, setRecentSessions] = useState<GameSessionRow[]>([]);
  const [combo, setCombo] = useState(0);

  // Load persistent game profile from SQLite backend
  const loadProfile = async () => {
    try {
      const res = await fetch('/api/game/profile');
      if (res.ok) {
        const data = await res.json();
        if (data.profile) setProfile(data.profile);
        if (data.recentSessions) setRecentSessions(data.recentSessions);
      }
    } catch {
      // Offline fallback silently keeps local state
    }
  };

  useEffect(() => {
    loadProfile();
  }, []);

  const recordRun = async (payload: {
    mode: Exclude<GameModeId, 'hub'> | 'loop';
    topicId?: string;
    score: number;
    xpEarned: number;
    coinsDelta: number;
    maxCombo: number;
    accuracy: number;
    won: boolean;
  }) => {
    if (payload.xpEarned > 0) {
      earnXp(payload.xpEarned, `Game Lab (${payload.mode})`);
    }
    try {
      const res = await fetch('/api/game/record', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...payload, paper: activePaper })
      });
      if (res.ok) {
        const data = await res.json();
        if (data.profile) setProfile(data.profile);
        loadProfile();
      }
    } catch {
      setProfile(prev => ({
        ...prev,
        coins: Math.max(25, prev.coins + payload.coinsDelta),
        arcade_xp: prev.arcade_xp + payload.xpEarned,
        best_combo: Math.max(prev.best_combo, payload.maxCombo),
        games_played: prev.games_played + 1
      }));
    }
  };

  // Filtered challenges prioritizing activePaper first, then the other paper
  const sabotageList = useMemo(() => {
    const primary = SABOTAGE_CASES.filter(c => c.paper === activePaper);
    const secondary = SABOTAGE_CASES.filter(c => c.paper !== activePaper);
    return [...primary, ...secondary];
  }, [activePaper]);

  const deckList = useMemo(() => {
    const primary = TOOL_DECK_BATTLES.filter(b => b.paper === activePaper);
    const secondary = TOOL_DECK_BATTLES.filter(b => b.paper !== activePaper);
    return [...primary, ...secondary];
  }, [activePaper]);

  const betList = useMemo(() => {
    const primary = INTUITION_BETS.filter(b => b.paper === activePaper);
    const secondary = INTUITION_BETS.filter(b => b.paper !== activePaper);
    return [...primary, ...secondary];
  }, [activePaper]);

  const escapeList = useMemo(() => {
    const primary = ESCAPE_ROOMS.filter(e => e.paper === activePaper);
    const secondary = ESCAPE_ROOMS.filter(e => e.paper !== activePaper);
    return [...primary, ...secondary];
  }, [activePaper]);

  // ---------------- GAME 1: SPOT THE SABOTAGE ----------------
  const [sabIdx, setSabIdx] = useState(0);
  const [selectedStepId, setSelectedStepId] = useState<string | null>(null);
  const [selectedReasonId, setSelectedReasonId] = useState<string | null>(null);
  const [sabResult, setSabResult] = useState<'idle' | 'won' | 'lost'>('idle');
  const currentSab: SabotageCase = sabotageList[sabIdx % sabotageList.length];

  const handleSabotageSubmit = () => {
    if (!selectedStepId || !selectedReasonId) return;
    const stepOk = selectedStepId === currentSab.sabotagedStepId;
    const reasonOk = currentSab.reasons.find(r => r.id === selectedReasonId)?.isCorrect === true;
    const won = stepOk && reasonOk;

    const nextCombo = won ? combo + 1 : 0;
    setCombo(nextCombo);
    setSabResult(won ? 'won' : 'lost');

    if (won) {
      confetti({ particleCount: 55, spread: 60, origin: { y: 0.7 } });
    }

    recordRun({
      mode: 'sabotage',
      topicId: currentSab.topicId,
      score: won ? 100 + nextCombo * 25 : 20,
      xpEarned: won ? 50 + nextCombo * 10 : 10,
      coinsDelta: won ? 25 + nextCombo * 5 : 0,
      maxCombo: nextCombo,
      accuracy: won ? 100 : 0,
      won
    });
  };

  const nextSabotage = () => {
    setSabIdx(i => (i + 1) % sabotageList.length);
    setSelectedStepId(null);
    setSelectedReasonId(null);
    setSabResult('idle');
  };

  // ---------------- GAME 2: TOOL-DECK BATTLER ----------------
  const [deckIdx, setDeckIdx] = useState(0);
  const [pickedCards, setPickedCards] = useState<string[]>([]);
  const [deckResult, setDeckResult] = useState<'idle' | 'won' | 'lost'>('idle');
  const currentDeck: ToolDeckBattle = deckList[deckIdx % deckList.length];

  const toggleCard = (id: string) => {
    if (deckResult !== 'idle') return;
    setPickedCards(prev => {
      if (prev.includes(id)) return prev.filter(c => c !== id);
      if (prev.length >= 2) return [prev[1], id];
      return [...prev, id];
    });
  };

  const handleDeckStrike = () => {
    if (pickedCards.length !== 2) return;
    const won = currentDeck.winningCombo.every(id => pickedCards.includes(id));
    const nextCombo = won ? combo + 1 : 0;
    setCombo(nextCombo);
    setDeckResult(won ? 'won' : 'lost');

    if (won) {
      confetti({ particleCount: 70, spread: 70, origin: { y: 0.65 } });
    }

    recordRun({
      mode: 'deck',
      topicId: currentDeck.topicId,
      score: won ? 120 + nextCombo * 30 : 15,
      xpEarned: won ? 60 + nextCombo * 10 : 10,
      coinsDelta: won ? 30 : 0,
      maxCombo: nextCombo,
      accuracy: won ? 100 : 0,
      won
    });
  };

  const nextDeck = () => {
    setDeckIdx(i => (i + 1) % deckList.length);
    setPickedCards([]);
    setDeckResult('idle');
  };

  // ---------------- GAME 3: INTUITION BET & BLUFF ----------------
  const [betIdx, setBetIdx] = useState(0);
  const [betWager, setBetWager] = useState<number>(25);
  const [betChoice, setBetChoice] = useState<string | null>(null);
  const [betResult, setBetResult] = useState<'idle' | 'won' | 'lost'>('idle');
  const currentBet: IntuitionBetScenario = betList[betIdx % betList.length];

  const handleRunBetSim = () => {
    if (!betChoice) return;
    const won = currentBet.options.find(o => o.id === betChoice)?.isCorrect === true;
    const nextCombo = won ? combo + 1 : 0;
    setCombo(nextCombo);
    setBetResult(won ? 'won' : 'lost');

    if (won) {
      confetti({ particleCount: 60, spread: 65, origin: { y: 0.65 } });
    }

    recordRun({
      mode: 'bet',
      topicId: currentBet.topicId,
      score: won ? betWager * 2 : 0,
      xpEarned: won ? 45 + nextCombo * 10 : 10,
      coinsDelta: won ? betWager : -Math.min(betWager, profile.coins - 25),
      maxCombo: nextCombo,
      accuracy: won ? 100 : 0,
      won
    });
  };

  const nextBet = () => {
    setBetIdx(i => (i + 1) % betList.length);
    setBetChoice(null);
    setBetResult('idle');
  };

  // ---------------- GAME 4: CONCEPT ESCAPE ROOM ----------------
  const [escIdx, setEscIdx] = useState(0);
  const [escStageIdx, setEscStageIdx] = useState(0);
  const [escInput, setEscInput] = useState('');
  const [escFeedback, setEscFeedback] = useState<{ ok: boolean; msg: string } | null>(null);
  const [escShowHint, setEscShowHint] = useState(false);
  const [escCompleted, setEscCompleted] = useState(false);
  const currentEsc: EscapeRoom = escapeList[escIdx % escapeList.length];
  const currentStage = currentEsc.stages[escStageIdx];

  const handleUnlockStage = () => {
    const val = parseFloat(escInput);
    if (isNaN(val)) {
      setEscFeedback({ ok: false, msg: 'Enter a valid number to test the terminal lock!' });
      return;
    }
    const ok = Math.abs(val - currentStage.expectedValue) <= currentStage.tolerance;
    if (ok) {
      if (escStageIdx + 1 >= currentEsc.stages.length) {
        setEscCompleted(true);
        setEscFeedback({ ok: true, msg: currentStage.solution });
        confetti({ particleCount: 100, spread: 85, origin: { y: 0.6 } });
        recordRun({
          mode: 'escape',
          score: 300,
          xpEarned: 120,
          coinsDelta: 60,
          maxCombo: combo + 1,
          accuracy: 100,
          won: true
        });
      } else {
        setEscFeedback({ ok: true, msg: `Unlocked! ${currentStage.solution}` });
        setTimeout(() => {
          setEscStageIdx(s => s + 1);
          setEscInput('');
          setEscFeedback(null);
          setEscShowHint(false);
        }, 1200);
      }
    } else {
      setEscFeedback({ ok: false, msg: 'Access Denied — check your formula or ask Nova for a nudge!' });
    }
  };

  const resetEscape = (switchRoom = false) => {
    if (switchRoom) setEscIdx(i => (i + 1) % escapeList.length);
    setEscStageIdx(0);
    setEscInput('');
    setEscFeedback(null);
    setEscShowHint(false);
    setEscCompleted(false);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Arcade Header Bar */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-900 to-indigo-950/60 border border-slate-800 rounded-2xl p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono text-amber-400 mb-1">
            <Gamepad2 className="w-4 h-4" />
            <span>GATE 2027 · INTERACTIVE GAME LAB ({activePaper} FOCUS)</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            Play-to-Master Learning Arcade
          </h1>
          <p className="text-sm text-slate-400 mt-1 max-w-2xl">
            Build real exam intuition through trap-hunting, tool-combo battles, prediction bets, and chained escape vaults.
          </p>
        </div>

        {/* Live Stats Strip */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="bg-slate-950/90 border border-amber-500/30 rounded-xl px-4 py-2.5 flex items-center gap-2.5">
            <Coins className="w-5 h-5 text-amber-400" />
            <div>
              <div className="text-[10px] font-mono uppercase text-slate-400">Coins</div>
              <div className="text-base font-bold text-amber-300 font-mono">{profile.coins}</div>
            </div>
          </div>

          <div className="bg-slate-950/90 border border-orange-500/30 rounded-xl px-4 py-2.5 flex items-center gap-2.5">
            <Flame className="w-5 h-5 text-orange-400" />
            <div>
              <div className="text-[10px] font-mono uppercase text-slate-400">Live Combo</div>
              <div className="text-base font-bold text-orange-300 font-mono">{combo}x</div>
            </div>
          </div>

          <div className="bg-slate-950/90 border border-emerald-500/30 rounded-xl px-4 py-2.5 flex items-center gap-2.5">
            <Trophy className="w-5 h-5 text-emerald-400" />
            <div>
              <div className="text-[10px] font-mono uppercase text-slate-400">Best Combo</div>
              <div className="text-base font-bold text-emerald-300 font-mono">{profile.best_combo}x</div>
            </div>
          </div>

          <button
            onClick={() => onAskNova(`Currently in Game Lab (${mode.toUpperCase()}) for GATE ${activePaper}`, 'Game Lab')}
            className="bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2.5 rounded-xl text-sm font-semibold flex items-center gap-2 transition-all shadow-lg shadow-indigo-950/50 cursor-pointer"
          >
            <MessageCircle className="w-4 h-4" />
            <span>Talk to Nova</span>
          </button>
        </div>
      </div>

      {/* Mode Navigation Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {[
          { id: 'hub', label: 'Study Loop & Hub', icon: Gamepad2 },
          { id: 'ra75', label: '75+ RA Vault & Videos', icon: Trophy },
          { id: 'sabotage', label: 'Spot the Sabotage', icon: Search },
          { id: 'deck', label: 'Tool-Deck Battler', icon: Layers },
          { id: 'bet', label: 'Intuition Bet & Bluff', icon: Zap },
          { id: 'escape', label: 'Concept Escape Room', icon: Lock }
        ].map(tab => {
          const Icon = tab.icon;
          const active = mode === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setMode(tab.id as GameModeId)}
              className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 whitespace-nowrap transition-all cursor-pointer border ${
                active
                  ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-md shadow-amber-500/20'
                  : 'bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-700 hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* ---------------- 75+ RA VAULT ---------------- */}
      {mode === 'ra75' && <Ra75VaultPanel />}

      {/* ---------------- HUB VIEW ---------------- */}
      {mode === 'hub' && (
        <div className="space-y-6">
          {/* Featured: All-in-One Addictive Study Loop */}
          <StudyLoopPlayer
            onLoopComplete={(xp, coins) => {
              recordRun({
                mode: 'loop',
                score: xp * 2,
                xpEarned: xp,
                coinsDelta: coins,
                maxCombo: combo + 1,
                accuracy: 100,
                won: true
              });
            }}
          />

          <div className="text-xs font-mono uppercase tracking-wider text-slate-400 pt-2">
            Bonus Arcade Mini-Games
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Card 1 */}
            <div className="bg-slate-900 border border-slate-800 hover:border-rose-500/50 rounded-2xl p-6 transition-all flex flex-col justify-between group">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="px-2.5 py-1 rounded-md bg-rose-500/15 text-rose-300 text-xs font-mono font-bold">
                    FORENSIC DETECTIVE
                  </span>
                  <span className="text-xs font-mono text-slate-400">{profile.sabotages_caught} Caught</span>
                </div>
                <h2 className="text-xl font-bold text-white flex items-center gap-2">
                  <Search className="w-5 h-5 text-rose-400" />
                  Spot the Sabotage
                </h2>
                <p className="text-sm text-slate-400 mt-2">
                  Inspect a 4-step proof or ML pipeline that looks almost right—find the exact sabotaged line and diagnose the GATE trap.
                </p>
              </div>
              <button
                onClick={() => setMode('sabotage')}
                className="mt-5 w-full py-2.5 rounded-xl bg-rose-500/15 hover:bg-rose-500 text-rose-300 hover:text-slate-950 font-semibold text-sm flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                <span>Start Investigation</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            {/* Card 2 */}
            <div className="bg-slate-900 border border-slate-800 hover:border-indigo-500/50 rounded-2xl p-6 transition-all flex flex-col justify-between group">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="px-2.5 py-1 rounded-md bg-indigo-500/15 text-indigo-300 text-xs font-mono font-bold">
                    STRATEGY CARD DUEL
                  </span>
                  <span className="text-xs font-mono text-slate-400">{profile.decks_won} Won</span>
                </div>
                <h2 className="text-xl font-bold text-white flex items-center gap-2">
                  <Layers className="w-5 h-5 text-indigo-400" />
                  Tool-Deck Battler
                </h2>
                <p className="text-sm text-slate-400 mt-2">
                  Read a concept monster’s traits and play the exact 2-card mathematical combo from your hand to shatter its defense.
                </p>
              </div>
              <button
                onClick={() => setMode('deck')}
                className="mt-5 w-full py-2.5 rounded-xl bg-indigo-500/15 hover:bg-indigo-500 text-indigo-300 hover:text-slate-950 font-semibold text-sm flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                <span>Draw Your Hand</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            {/* Card 3 */}
            <div className="bg-slate-900 border border-slate-800 hover:border-amber-500/50 rounded-2xl p-6 transition-all flex flex-col justify-between group">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="px-2.5 py-1 rounded-md bg-amber-500/15 text-amber-300 text-xs font-mono font-bold">
                    PREDICT & SIMULATE
                  </span>
                  <span className="text-xs font-mono text-slate-400">{profile.bets_won} Bets Won</span>
                </div>
                <h2 className="text-xl font-bold text-white flex items-center gap-2">
                  <Zap className="w-5 h-5 text-amber-400" />
                  Intuition Bet & Bluff
                </h2>
                <p className="text-sm text-slate-400 mt-2">
                  Wager your Arcade Coins on what happens when you tweak a parameter, then run the live visual simulation to see if you nailed it.
                </p>
              </div>
              <button
                onClick={() => setMode('bet')}
                className="mt-5 w-full py-2.5 rounded-xl bg-amber-500/15 hover:bg-amber-500 text-amber-300 hover:text-slate-950 font-semibold text-sm flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                <span>Place Your Bet</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            {/* Card 4 */}
            <div className="bg-slate-900 border border-slate-800 hover:border-emerald-500/50 rounded-2xl p-6 transition-all flex flex-col justify-between group">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="px-2.5 py-1 rounded-md bg-emerald-500/15 text-emerald-300 text-xs font-mono font-bold">
                    CHAINED 3-LOCK VAULT
                  </span>
                  <span className="text-xs font-mono text-slate-400">{profile.escapes_cleared} Cleared</span>
                </div>
                <h2 className="text-xl font-bold text-white flex items-center gap-2">
                  <Lock className="w-5 h-5 text-emerald-400" />
                  Concept Escape Room
                </h2>
                <p className="text-sm text-slate-400 mt-2">
                  Unlock 3 chained lab terminals where Lock 1’s numerical answer feeds directly into Lock 2 and Lock 3.
                </p>
              </div>
              <button
                onClick={() => setMode('escape')}
                className="mt-5 w-full py-2.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500 text-emerald-300 hover:text-slate-950 font-semibold text-sm flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                <span>Enter the Vault</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Recent Arcade Runs */}
          {recentSessions.length > 0 && (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
              <h3 className="text-sm font-mono uppercase tracking-wider text-slate-400 mb-3">
                Recent Game Lab Runs (Saved in SQLite)
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {recentSessions.slice(0, 4).map(s => (
                  <div key={s.id} className="bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs">
                    <div className="flex items-center justify-between font-mono">
                      <span className="text-amber-400 font-bold uppercase">{s.mode}</span>
                      <span className="text-slate-500">{s.paper}</span>
                    </div>
                    <div className="mt-1.5 flex items-center justify-between text-slate-300">
                      <span>Score: <strong>{s.score}</strong></span>
                      <span className="text-emerald-400">+{s.xp_earned} XP</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ---------------- GAME 1: SPOT THE SABOTAGE ---------------- */}
      {mode === 'sabotage' && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
            <div>
              <div className="text-xs font-mono text-rose-400">
                CASE #{sabIdx + 1} · {currentSab.paper} · {currentSab.topicTitle}
              </div>
              <h2 className="text-xl font-bold text-white mt-0.5">{currentSab.title}</h2>
            </div>
            <button
              onClick={() => onAskNova(`Spot the Sabotage: "${currentSab.title}" (${currentSab.topicTitle}). Scenario: ${currentSab.scenario}`, currentSab.topicTitle)}
              className="px-3 py-1.5 rounded-lg bg-indigo-600/20 hover:bg-indigo-600/40 border border-indigo-500/40 text-indigo-300 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>Ask Nova for a Clue</span>
            </button>
          </div>

          <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 text-sm text-slate-200 leading-relaxed">
            <KaTeXRenderer content={currentSab.scenario} />
          </div>

          <div className="space-y-3">
            <div className="text-xs font-mono uppercase text-slate-400">
              1. Click the sabotaged step:
            </div>
            <div className="grid grid-cols-1 gap-2.5">
              {currentSab.steps.map(step => {
                const isSelected = selectedStepId === step.id;
                const isActual = sabResult !== 'idle' && step.id === currentSab.sabotagedStepId;
                return (
                  <button
                    key={step.id}
                    disabled={sabResult !== 'idle'}
                    onClick={() => setSelectedStepId(step.id)}
                    className={`text-left p-4 rounded-xl border transition-all cursor-pointer ${
                      isActual
                        ? 'bg-emerald-500/15 border-emerald-500 text-white'
                        : isSelected
                          ? 'bg-rose-500/15 border-rose-400 text-white'
                          : 'bg-slate-950 border-slate-800 hover:border-slate-700 text-slate-300'
                    }`}
                  >
                    <span className="text-xs font-mono font-bold text-amber-400 mr-2">{step.label}:</span>
                    <span className="text-sm"><KaTeXRenderer content={step.content} /></span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-3">
            <div className="text-xs font-mono uppercase text-slate-400">
              2. Diagnose why it’s broken:
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {currentSab.reasons.map(reason => {
                const isSelected = selectedReasonId === reason.id;
                return (
                  <button
                    key={reason.id}
                    disabled={sabResult !== 'idle'}
                    onClick={() => setSelectedReasonId(reason.id)}
                    className={`text-left p-3.5 rounded-xl border text-xs sm:text-sm transition-all cursor-pointer ${
                      sabResult !== 'idle' && reason.isCorrect
                        ? 'bg-emerald-500/15 border-emerald-500 text-emerald-200'
                        : isSelected
                          ? 'bg-amber-500/15 border-amber-400 text-white'
                          : 'bg-slate-950 border-slate-800 hover:border-slate-700 text-slate-300'
                    }`}
                  >
                    <KaTeXRenderer content={reason.text} />
                  </button>
                );
              })}
            </div>
          </div>

          {sabResult === 'idle' ? (
            <button
              disabled={!selectedStepId || !selectedReasonId}
              onClick={handleSabotageSubmit}
              className="px-6 py-3 rounded-xl bg-rose-500 hover:bg-rose-400 disabled:opacity-40 text-slate-950 font-bold text-sm transition-all cursor-pointer"
            >
              Verify Sabotage Diagnosis
            </button>
          ) : (
            <div className={`p-5 rounded-xl border space-y-3 ${sabResult === 'won' ? 'bg-emerald-950/40 border-emerald-500/50' : 'bg-rose-950/40 border-rose-500/50'}`}>
              <div className="flex items-center gap-2 font-bold text-base">
                {sabResult === 'won' ? (
                  <>
                    <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                    <span className="text-emerald-300">{currentSab.novaReaction}</span>
                  </>
                ) : (
                  <>
                    <XCircle className="w-5 h-5 text-rose-400" />
                    <span className="text-rose-300">Not quite—that trap slipped past! Look at the fix:</span>
                  </>
                )}
              </div>
              <div className="text-sm text-slate-200">
                <KaTeXRenderer content={currentSab.correction} />
              </div>
              <button
                onClick={nextSabotage}
                className="px-5 py-2 rounded-lg bg-slate-100 hover:bg-white text-slate-950 font-bold text-xs flex items-center gap-2 cursor-pointer"
              >
                <span>Next Forensic Case</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* ---------------- GAME 2: TOOL-DECK BATTLER ---------------- */}
      {mode === 'deck' && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
            <div>
              <div className="text-xs font-mono text-indigo-400">
                ENCOUNTER #{deckIdx + 1} · {currentDeck.paper} · {currentDeck.topicTitle}
              </div>
              <h2 className="text-xl font-bold text-white mt-0.5 flex items-center gap-2">
                <ShieldAlert className="w-5 h-5 text-indigo-400" />
                {currentDeck.monsterName}
              </h2>
            </div>
            <button
              onClick={() => onAskNova(`Tool-Deck Battle vs ${currentDeck.monsterName}: ${currentDeck.problemPrompt}`, currentDeck.topicTitle)}
              className="px-3 py-1.5 rounded-lg bg-indigo-600/20 hover:bg-indigo-600/40 border border-indigo-500/40 text-indigo-300 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>Ask Nova for Strategy</span>
            </button>
          </div>

          {/* Monster Card */}
          <div className="bg-gradient-to-br from-indigo-950/60 to-slate-950 border border-indigo-500/30 rounded-xl p-5 space-y-3">
            <div className="flex flex-wrap gap-2">
              {currentDeck.monsterTraits.map((trait, i) => (
                <span key={i} className="px-2.5 py-1 rounded-md bg-indigo-500/20 border border-indigo-400/30 text-indigo-200 text-xs font-mono">
                  <KaTeXRenderer content={trait} />
                </span>
              ))}
            </div>
            <p className="text-sm text-slate-200">
              <KaTeXRenderer content={currentDeck.problemPrompt} />
            </p>
          </div>

          {/* Player Hand */}
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs font-mono text-slate-400">
              <span>SELECT EXACTLY 2 TOOL CARDS ({pickedCards.length}/2 SELECTED)</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              {currentDeck.hand.map(card => {
                const selected = pickedCards.includes(card.id);
                const isWinning = deckResult !== 'idle' && currentDeck.winningCombo.includes(card.id);
                return (
                  <button
                    key={card.id}
                    onClick={() => toggleCard(card.id)}
                    className={`p-4 rounded-xl border text-left transition-all flex flex-col justify-between cursor-pointer ${
                      isWinning
                        ? 'bg-emerald-500/15 border-emerald-400 shadow-lg shadow-emerald-500/10'
                        : selected
                          ? 'bg-indigo-500/20 border-indigo-400 -translate-y-1 shadow-lg shadow-indigo-500/20'
                          : 'bg-slate-950 border-slate-800 hover:border-slate-600'
                    }`}
                  >
                    <div>
                      <div className="text-[10px] font-mono uppercase text-amber-400">{card.tag}</div>
                      <div className="text-sm font-bold text-white mt-1">
                        <KaTeXRenderer content={card.name} />
                      </div>
                    </div>
                    <div className="mt-3 pt-2 border-t border-slate-800 text-xs text-slate-400 font-mono">
                      <KaTeXRenderer content={card.formula} />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {deckResult === 'idle' ? (
            <button
              disabled={pickedCards.length !== 2}
              onClick={handleDeckStrike}
              className="px-6 py-3 rounded-xl bg-indigo-500 hover:bg-indigo-400 disabled:opacity-40 text-white font-bold text-sm transition-all cursor-pointer"
            >
              Play 2-Card Combo!
            </button>
          ) : (
            <div className={`p-5 rounded-xl border space-y-3 ${deckResult === 'won' ? 'bg-emerald-950/40 border-emerald-500/50' : 'bg-rose-950/40 border-rose-500/50'}`}>
              <div className="flex items-center gap-2 font-bold text-base">
                {deckResult === 'won' ? (
                  <>
                    <Sparkles className="w-5 h-5 text-emerald-400" />
                    <span className="text-emerald-300">{currentDeck.novaReaction}</span>
                  </>
                ) : (
                  <>
                    <XCircle className="w-5 h-5 text-rose-400" />
                    <span className="text-rose-300">Combo blocked! Here’s the winning 2-card synergy:</span>
                  </>
                )}
              </div>
              <div className="text-sm text-slate-200">
                <KaTeXRenderer content={currentDeck.comboExplanation} />
              </div>
              <button
                onClick={nextDeck}
                className="px-5 py-2 rounded-lg bg-slate-100 hover:bg-white text-slate-950 font-bold text-xs flex items-center gap-2 cursor-pointer"
              >
                <span>Next Monster</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* ---------------- GAME 3: INTUITION BET & BLUFF ---------------- */}
      {mode === 'bet' && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
            <div>
              <div className="text-xs font-mono text-amber-400">
                SCENARIO #{betIdx + 1} · {currentBet.paper} · {currentBet.topicTitle}
              </div>
              <h2 className="text-xl font-bold text-white mt-0.5">
                <KaTeXRenderer content={currentBet.title} />
              </h2>
            </div>
            <button
              onClick={() => onAskNova(`Intuition Bet: "${currentBet.title}". Setup: ${currentBet.setup}`, currentBet.topicTitle)}
              className="px-3 py-1.5 rounded-lg bg-indigo-600/20 hover:bg-indigo-600/40 border border-indigo-500/40 text-indigo-300 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>Discuss with Nova</span>
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 text-sm text-slate-200">
                <KaTeXRenderer content={currentBet.setup} />
              </div>
              <div className="text-base font-semibold text-white">
                <KaTeXRenderer content={currentBet.question} />
              </div>

              {/* Wager Selector */}
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono text-slate-400 mr-2">WAGER:</span>
                {[10, 25, 50].map(amt => (
                  <button
                    key={amt}
                    disabled={betResult !== 'idle'}
                    onClick={() => setBetWager(amt)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold border cursor-pointer ${
                      betWager === amt
                        ? 'bg-amber-500 text-slate-950 border-amber-400'
                        : 'bg-slate-950 text-slate-300 border-slate-800'
                    }`}
                  >
                    {amt} Coins
                  </button>
                ))}
              </div>

              <div className="space-y-2.5">
                {currentBet.options.map(opt => {
                  const selected = betChoice === opt.id;
                  return (
                    <button
                      key={opt.id}
                      disabled={betResult !== 'idle'}
                      onClick={() => setBetChoice(opt.id)}
                      className={`w-full text-left p-3.5 rounded-xl border text-sm transition-all cursor-pointer ${
                        betResult !== 'idle' && opt.isCorrect
                          ? 'bg-emerald-500/15 border-emerald-500 text-emerald-200'
                          : selected
                            ? 'bg-amber-500/15 border-amber-400 text-white'
                            : 'bg-slate-950 border-slate-800 hover:border-slate-700 text-slate-300'
                      }`}
                    >
                      <KaTeXRenderer content={opt.label} />
                    </button>
                  );
                })}
              </div>

              {betResult === 'idle' ? (
                <button
                  disabled={!betChoice}
                  onClick={handleRunBetSim}
                  className="px-6 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 font-bold text-sm flex items-center gap-2 cursor-pointer"
                >
                  <Play className="w-4 h-4" />
                  <span>Lock Bet & Run Simulation</span>
                </button>
              ) : (
                <button
                  onClick={nextBet}
                  className="px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-white text-slate-950 font-bold text-sm flex items-center gap-2 cursor-pointer"
                >
                  <span>Next Scenario</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Live Visual Simulation Box */}
            <div className="bg-slate-950 border border-slate-800 rounded-xl p-5 flex flex-col justify-between">
              <div>
                <div className="text-xs font-mono text-slate-400 mb-3">
                  LIVE SYSTEM RESPONSE VISUALIZER
                </div>
                <svg viewBox="0 0 360 170" className="w-full h-44 bg-slate-900/70 rounded-lg border border-slate-800">
                  <line x1="20" y1="85" x2="340" y2="85" stroke="#334155" strokeDasharray="4 4" />
                  <line x1="20" y1="15" x2="20" y2="155" stroke="#475569" />
                  {betResult === 'idle' ? (
                    <text x="180" y="90" textAnchor="middle" fill="#64748b" fontSize="12" fontFamily="monospace">
                      Place your bet & run simulation...
                    </text>
                  ) : currentBet.simVisual === 'oscillate_diverge' ? (
                    <path
                      d="M 20 85 Q 50 40, 80 85 T 140 85 T 200 85 Q 230 15, 260 150 T 330 20"
                      fill="none"
                      stroke="#f43f5e"
                      strokeWidth="3"
                    />
                  ) : currentBet.simVisual === 'singularity' ? (
                    <path
                      d="M 20 140 Q 150 135, 240 90 T 310 15"
                      fill="none"
                      stroke="#f59e0b"
                      strokeWidth="3"
                    />
                  ) : (
                    <path
                      d="M 20 25 Q 90 135, 180 142 T 340 145"
                      fill="none"
                      stroke="#10b981"
                      strokeWidth="3"
                    />
                  )}
                </svg>
              </div>

              {betResult !== 'idle' && (
                <div className={`mt-4 p-4 rounded-xl border text-sm space-y-2 ${betResult === 'won' ? 'bg-emerald-950/40 border-emerald-500/40' : 'bg-rose-950/40 border-rose-500/40'}`}>
                  <div className="font-bold text-white">
                    {betResult === 'won' ? `✅ +${betWager} Coins! ${currentBet.novaReaction}` : `❌ Lost ${betWager} Coins — here’s why:`}
                  </div>
                  <div className="text-slate-300 text-xs leading-relaxed">
                    <KaTeXRenderer content={currentBet.explanation} />
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ---------------- GAME 4: CONCEPT ESCAPE ROOM ---------------- */}
      {mode === 'escape' && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
            <div>
              <div className="text-xs font-mono text-emerald-400">
                {currentEsc.paper} VAULT · STAGE {escStageIdx + 1} OF {currentEsc.stages.length}
              </div>
              <h2 className="text-xl font-bold text-white mt-0.5 flex items-center gap-2">
                {escCompleted ? <Unlock className="w-5 h-5 text-emerald-400" /> : <Lock className="w-5 h-5 text-amber-400" />}
                {currentEsc.title}
              </h2>
              <p className="text-xs text-slate-400 mt-1">{currentEsc.story}</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => resetEscape(true)}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-mono flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Switch Vault</span>
              </button>
              <button
                onClick={() => onAskNova(`Escape Room "${currentEsc.title}" - ${currentStage.lockName}: ${currentStage.prompt}`, currentEsc.title)}
                className="px-3 py-1.5 rounded-lg bg-indigo-600/20 hover:bg-indigo-600/40 border border-indigo-500/40 text-indigo-300 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>Ask Nova</span>
              </button>
            </div>
          </div>

          {/* Progress Locks */}
          <div className="grid grid-cols-3 gap-3">
            {currentEsc.stages.map((st, idx) => {
              const unlocked = escCompleted || idx < escStageIdx;
              const active = !escCompleted && idx === escStageIdx;
              return (
                <div
                  key={st.stage}
                  className={`p-3 rounded-xl border text-xs font-mono flex items-center gap-2 ${
                    unlocked
                      ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300'
                      : active
                        ? 'bg-amber-500/15 border-amber-400 text-amber-200'
                        : 'bg-slate-950 border-slate-800 text-slate-500'
                  }`}
                >
                  {unlocked ? <Unlock className="w-4 h-4 shrink-0" /> : <Lock className="w-4 h-4 shrink-0" />}
                  <span className="truncate">{st.lockName}</span>
                </div>
              );
            })}
          </div>

          {!escCompleted ? (
            <div className="bg-slate-950 border border-slate-800 rounded-xl p-5 space-y-4">
              {currentStage.usesPreviousAs && (
                <div className="inline-block px-3 py-1 rounded-md bg-amber-500/15 border border-amber-500/30 text-amber-300 text-xs font-mono">
                  🔗 Chained Input: {currentStage.usesPreviousAs}
                </div>
              )}
              <div className="text-base text-white leading-relaxed">
                <KaTeXRenderer content={currentStage.prompt} />
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <input
                  type="number"
                  step="any"
                  value={escInput}
                  onChange={e => setEscInput(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && handleUnlockStage()}
                  placeholder="Enter numerical code..."
                  className="bg-slate-900 border border-slate-700 focus:border-emerald-400 rounded-xl px-4 py-2.5 text-white font-mono text-sm outline-none w-56"
                />
                {currentStage.unit && <span className="text-xs font-mono text-slate-400">{currentStage.unit}</span>}
                <button
                  onClick={handleUnlockStage}
                  className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm cursor-pointer"
                >
                  Unlock Terminal
                </button>
                <button
                  onClick={() => setEscShowHint(h => !h)}
                  className="px-3 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <Lightbulb className="w-4 h-4" />
                  <span>Hint</span>
                </button>
              </div>

              {escShowHint && (
                <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200">
                  <KaTeXRenderer content={currentStage.hint} />
                </div>
              )}

              {escFeedback && (
                <div className={`p-3 rounded-lg border text-sm ${escFeedback.ok ? 'bg-emerald-500/15 border-emerald-500 text-emerald-200' : 'bg-rose-500/15 border-rose-500 text-rose-200'}`}>
                  <KaTeXRenderer content={escFeedback.msg} />
                </div>
              )}
            </div>
          ) : (
            <div className="bg-emerald-950/40 border border-emerald-500/50 rounded-xl p-6 text-center space-y-3">
              <Trophy className="w-12 h-12 text-amber-400 mx-auto" />
              <h3 className="text-2xl font-bold text-white">VAULT CLEARED! 🎉</h3>
              <p className="text-sm text-emerald-200">
                Badge Earned: <strong>{currentEsc.rewardBadge}</strong> (+120 XP · +60 Coins)
              </p>
              <button
                onClick={() => resetEscape(true)}
                className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm cursor-pointer"
              >
                Play Next Escape Vault
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
