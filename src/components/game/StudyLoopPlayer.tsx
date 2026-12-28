import React, { useState, useEffect, useMemo } from 'react';
import { useApp } from '../../context/AppContext';
import { STUDY_CHUNKS, StudyChunk } from '../../data/studyLoopData';
import { KaTeXRenderer } from '../common/KaTeXRenderer';
import {
  Timer,
  Play,
  Pause,
  RotateCcw,
  Layers,
  PenLine,
  MessageCircle,
  Zap,
  CheckCircle2,
  Eye,
  Sparkles,
  Trophy,
  ArrowRight,
  FlipHorizontal
} from 'lucide-react';
import confetti from 'canvas-confetti';

interface StudyLoopPlayerProps {
  onLoopComplete: (xp: number, coins: number, chunkTitle: string) => void;
}

const RATIOS = [
  { id: '20-5', label: '20m / 5m (Kaizen)', studySec: 20 * 60, breakSec: 5 * 60 },
  { id: '25-5', label: '25m / 5m (Pomodoro)', studySec: 25 * 60, breakSec: 5 * 60 },
  { id: '45-15', label: '45m / 15m (Deep)', studySec: 45 * 60, breakSec: 15 * 60 }
];

export const StudyLoopPlayer: React.FC<StudyLoopPlayerProps> = ({ onLoopComplete }) => {
  const { activePaper, earnXp, recordDailyActivity } = useApp();

  // Prioritize active paper chunks first
  const chunks = useMemo(() => {
    const primary = STUDY_CHUNKS.filter(c => c.paper === activePaper);
    const secondary = STUDY_CHUNKS.filter(c => c.paper !== activePaper);
    return [...primary, ...secondary];
  }, [activePaper]);

  const [chunkIdx, setChunkIdx] = useState(0);
  const chunk: StudyChunk = chunks[chunkIdx % chunks.length];

  // Pomodoro + Ratio Timer
  const [ratioIdx, setRatioIdx] = useState(0);
  const [isBreak, setIsBreak] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(RATIOS[0].studySec);
  const [timerRunning, setTimerRunning] = useState(false);

  useEffect(() => {
    if (!timerRunning) return;
    const id = setInterval(() => {
      setSecondsLeft(prev => {
        if (prev <= 1) {
          const nextIsBreak = !isBreak;
          setIsBreak(nextIsBreak);
          return nextIsBreak ? RATIOS[ratioIdx].breakSec : RATIOS[ratioIdx].studySec;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [timerRunning, isBreak, ratioIdx]);

  const selectRatio = (idx: number) => {
    setRatioIdx(idx);
    setTimerRunning(false);
    setIsBreak(false);
    setSecondsLeft(RATIOS[idx].studySec);
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  // Loop Stage: 1=Flashcards, 2=Blurting, 3=Feynman(Nova), 4=ActiveRecall, 5=Done
  const [stage, setStage] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [loopXp, setLoopXp] = useState(0);

  // Stage 1: Flashcards
  const [cardIdx, setCardIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [cardsDone, setCardsDone] = useState<Record<string, boolean>>({});

  // Stage 2: Blank Sheet Blurting
  const [blurtText, setBlurtText] = useState('');
  const [blurtRevealed, setBlurtRevealed] = useState(false);
  const [checkedPoints, setCheckedPoints] = useState<Record<number, boolean>>({});

  // Stage 3: Feynman Teach Nova
  const [feynmanText, setFeynmanText] = useState('');
  const [novaFeedback, setNovaFeedback] = useState<string | null>(null);
  const [askingNova, setAskingNova] = useState(false);

  // Stage 4: Active Recall Check
  const [recallIdx, setRecallIdx] = useState(0);
  const [recallSelected, setRecallSelected] = useState<number | null>(null);
  const [recallCorrectCount, setRecallCorrectCount] = useState(0);

  const resetLoop = (nextChunk = false) => {
    if (nextChunk) setChunkIdx(i => (i + 1) % chunks.length);
    setStage(1);
    setLoopXp(0);
    setCardIdx(0);
    setFlipped(false);
    setCardsDone({});
    setBlurtText('');
    setBlurtRevealed(false);
    setCheckedPoints({});
    setFeynmanText('');
    setNovaFeedback(null);
    setRecallIdx(0);
    setRecallSelected(null);
    setRecallCorrectCount(0);
  };

  const handleCardResult = (confident: boolean) => {
    const card = chunk.flashcards[cardIdx];
    const gained = confident ? 10 : 5;
    if (!cardsDone[card.id]) {
      setLoopXp(x => x + gained);
      setCardsDone(prev => ({ ...prev, [card.id]: true }));
    }
    setFlipped(false);
    if (cardIdx + 1 < chunk.flashcards.length) {
      setCardIdx(i => i + 1);
    } else {
      setStage(2);
    }
  };

  const handleTeachNova = async () => {
    if (!feynmanText.trim() || askingNova) return;
    setAskingNova(true);
    try {
      const res = await fetch('/api/buddy/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: `I'm practicing the Feynman Method for "${chunk.title}". Here is my simple explanation: "${feynmanText.trim()}". Tell me like a friend what I nailed and if I missed anything!`,
          paper: chunk.paper,
          contextMode: 'feynman-loop',
          topicTitle: chunk.title,
          currentChallengeSummary: chunk.feynmanPrompt
        })
      });
      if (res.ok) {
        const data = await res.json();
        setNovaFeedback(data.reply?.content || 'Nice explanation!! You got the core intuition down.');
      } else {
        setNovaFeedback('Love how simply you put that! You captured the core idea—ready for the final recall check!');
      }
    } catch {
      setNovaFeedback('Clean explanation! Putting it in your own words locks it in—let’s crush the final 2 recall questions!');
    } finally {
      setAskingNova(false);
      setLoopXp(x => x + 30);
    }
  };

  const handleRecallAnswer = (optIdx: number) => {
    if (recallSelected !== null) return;
    setRecallSelected(optIdx);
    const q = chunk.recallQuestions[recallIdx];
    const isOk = optIdx === q.correctIndex;
    if (isOk) {
      setRecallCorrectCount(c => c + 1);
      setLoopXp(x => x + 25);
    }
  };

  const handleNextRecall = () => {
    if (recallIdx + 1 < chunk.recallQuestions.length) {
      setRecallIdx(i => i + 1);
      setRecallSelected(null);
    } else {
      const totalXp = loopXp + 40;
      const coins = 35;
      setLoopXp(totalXp);
      setStage(5);
      earnXp(totalXp, `Completed Study Loop: ${chunk.title}`);
      recordDailyActivity('study');
      confetti({ particleCount: 95, spread: 80, origin: { y: 0.65 } });
      onLoopComplete(totalXp, coins, chunk.title);
    }
  };

  return (
    <div className="bg-gradient-to-br from-slate-900 via-slate-900 to-indigo-950/50 border border-indigo-500/30 rounded-2xl p-5 sm:p-6 space-y-5 shadow-xl">
      {/* Top Bar: Kaizen Pomodoro + Chunk Picker */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono text-amber-400">
            <Sparkles className="w-4 h-4" />
            <span>ALL-IN-ONE ADDICTIVE STUDY LOOP · KAIZEN + CHUNKING + FEYNMAN + RECALL</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-white mt-1">
            {chunk.title}
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">{chunk.oneLineHook}</p>
        </div>

        {/* Pomodoro & Ratio Timer Widget */}
        <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <Timer className={`w-5 h-5 ${isBreak ? 'text-emerald-400' : 'text-amber-400'}`} />
            <div>
              <div className="text-[10px] font-mono uppercase text-slate-400">
                {isBreak ? 'Eye / Stretch Break' : 'Focus Burst'}
              </div>
              <div className="text-lg font-mono font-bold text-white leading-none">
                {formatTimer(secondsLeft)}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1">
            <button
              onClick={() => setTimerRunning(r => !r)}
              className="px-2.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-1 cursor-pointer"
            >
              {timerRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{timerRunning ? 'Pause' : 'Start'}</span>
            </button>
            <button
              onClick={() => selectRatio(ratioIdx)}
              title="Reset timer"
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex items-center gap-1">
            {RATIOS.map((r, i) => (
              <button
                key={r.id}
                onClick={() => selectRatio(i)}
                className={`px-2 py-1 rounded-md text-[10px] font-mono cursor-pointer ${
                  ratioIdx === i
                    ? 'bg-indigo-600 text-white font-bold'
                    : 'bg-slate-900 text-slate-400 hover:text-white'
                }`}
              >
                {r.id}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Chunk Selector Strip */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        <span className="text-[11px] font-mono text-slate-400 shrink-0">PICK 1 CHUNK:</span>
        {chunks.map((c, i) => (
          <button
            key={c.id}
            onClick={() => {
              setChunkIdx(i);
              resetLoop(false);
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap border transition-all cursor-pointer ${
              i === chunkIdx % chunks.length
                ? 'bg-indigo-600/30 border-indigo-400 text-white'
                : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            {c.paper} · {c.title}
          </button>
        ))}
      </div>

      {/* 4-Stage Progress Stepper */}
      <div className="grid grid-cols-4 gap-2">
        {[
          { num: 1, label: '1. Flashcards', icon: Layers },
          { num: 2, label: '2. Blank Sheet', icon: PenLine },
          { num: 3, label: '3. Teach Nova', icon: MessageCircle },
          { num: 4, label: '4. Recall Test', icon: Zap }
        ].map(step => {
          const Icon = step.icon;
          const active = stage === step.num;
          const done = stage > step.num;
          return (
            <button
              key={step.num}
              onClick={() => stage !== 5 && setStage(step.num as 1 | 2 | 3 | 4)}
              className={`p-2.5 rounded-xl border text-xs font-mono flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                done
                  ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300'
                  : active
                    ? 'bg-amber-500/15 border-amber-400 text-amber-200 font-bold'
                    : 'bg-slate-950 border-slate-800 text-slate-500'
              }`}
            >
              {done ? <CheckCircle2 className="w-3.5 h-3.5 shrink-0" /> : <Icon className="w-3.5 h-3.5 shrink-0" />}
              <span className="truncate">{step.label}</span>
            </button>
          );
        })}
      </div>

      {/* STAGE 1: CORNELL FLASHCARDS */}
      {stage === 1 && (
        <div className="bg-slate-950 border border-slate-800 rounded-xl p-6 space-y-5">
          <div className="flex items-center justify-between text-xs font-mono text-slate-400">
            <span>CORNELL / FLASHCARD {cardIdx + 1} OF {chunk.flashcards.length}</span>
            <span className="text-amber-400">+{loopXp} Loop XP</span>
          </div>

          <div
            onClick={() => setFlipped(f => !f)}
            className="min-h-[160px] bg-slate-900/90 hover:bg-slate-900 border border-slate-700 hover:border-indigo-400/50 rounded-2xl p-6 flex flex-col items-center justify-center text-center cursor-pointer transition-all"
          >
            <div className="text-[10px] font-mono uppercase tracking-wider text-indigo-400 mb-2 flex items-center gap-1">
              <FlipHorizontal className="w-3.5 h-3.5" />
              <span>{flipped ? 'ANSWER / FORMULA (CLICK TO FLIP)' : 'QUESTION CUE (CLICK TO REVEAL)'}</span>
            </div>
            <div className="text-base sm:text-lg text-white max-w-2xl leading-relaxed">
              <KaTeXRenderer content={flipped ? chunk.flashcards[cardIdx].answer : chunk.flashcards[cardIdx].cue} />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            {!flipped ? (
              <button
                onClick={() => setFlipped(true)}
                className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-sm cursor-pointer"
              >
                Flip Card
              </button>
            ) : (
              <>
                <button
                  onClick={() => handleCardResult(false)}
                  className="px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 font-semibold text-sm cursor-pointer"
                >
                  Still Fuzzy (+5 XP)
                </button>
                <button
                  onClick={() => handleCardResult(true)}
                  className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm cursor-pointer"
                >
                  Got It! (+10 XP)
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* STAGE 2: BLANK SHEET BLURTING */}
      {stage === 2 && (
        <div className="bg-slate-950 border border-slate-800 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-white">📝 Blank Sheet Blurting</h3>
              <p className="text-xs text-slate-400">
                Notes are hidden! Type everything you remember about <strong>{chunk.title}</strong>, then compare.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <textarea
              rows={5}
              value={blurtText}
              onChange={e => setBlurtText(e.target.value)}
              placeholder="Blurt from memory: key rules, formulas, traps..."
              className="w-full bg-slate-900 border border-slate-700 focus:border-amber-400 rounded-xl p-3.5 text-sm text-white outline-none resize-none"
            />

            <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-2">
              {!blurtRevealed ? (
                <div className="h-full flex flex-col items-center justify-center text-center py-6 space-y-3">
                  <Eye className="w-7 h-7 text-slate-500" />
                  <p className="text-xs text-slate-400 max-w-xs">
                    Write what you remember first, then click below to reveal what you forgot in a highlight color!
                  </p>
                  <button
                    onClick={() => {
                      setBlurtRevealed(true);
                      setLoopXp(x => x + 20);
                    }}
                    className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs cursor-pointer"
                  >
                    Reveal Key Points (+20 XP)
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="text-xs font-mono text-rose-400 uppercase">
                    Check off what you remembered — anything unchecked is your focus!
                  </div>
                  {chunk.blurtChecklist.map((pt, i) => (
                    <label
                      key={i}
                      className={`flex items-start gap-2 p-2 rounded-lg text-xs cursor-pointer border ${
                        checkedPoints[i]
                          ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-200'
                          : 'bg-rose-500/10 border-rose-500/30 text-rose-200'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={Boolean(checkedPoints[i])}
                        onChange={() => setCheckedPoints(p => ({ ...p, [i]: !p[i] }))}
                        className="mt-0.5"
                      />
                      <span>{pt}</span>
                    </label>
                  ))}
                </div>
              )}
            </div>
          </div>

          {blurtRevealed && (
            <button
              onClick={() => setStage(3)}
              className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-sm flex items-center gap-2 cursor-pointer"
            >
              <span>Next: Teach It to Nova (Feynman)</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      )}

      {/* STAGE 3: FEYNMAN — TEACH NOVA */}
      {stage === 3 && (
        <div className="bg-slate-950 border border-slate-800 rounded-xl p-6 space-y-4">
          <h3 className="text-base font-bold text-white">🗣️ Feynman Method: Teach Nova</h3>
          <div className="bg-indigo-950/40 border border-indigo-500/30 rounded-xl p-3.5 text-sm text-indigo-200">
            <KaTeXRenderer content={chunk.feynmanPrompt} />
          </div>

          <textarea
            rows={3}
            value={feynmanText}
            onChange={e => setFeynmanText(e.target.value)}
            placeholder="Explain it in your own simple words..."
            className="w-full bg-slate-900 border border-slate-700 focus:border-indigo-400 rounded-xl p-3.5 text-sm text-white outline-none resize-none"
          />

          <div className="flex flex-wrap items-center gap-3">
            <button
              disabled={!feynmanText.trim() || askingNova}
              onClick={handleTeachNova}
              className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white font-bold text-sm flex items-center gap-2 cursor-pointer"
            >
              <MessageCircle className="w-4 h-4" />
              <span>{askingNova ? 'Nova is listening...' : 'Teach Nova (+30 XP)'}</span>
            </button>

            <button
              onClick={() => setStage(4)}
              className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs cursor-pointer"
            >
              {novaFeedback ? 'Continue to Recall Test →' : 'Skip to Recall Test →'}
            </button>
          </div>

          {novaFeedback && (
            <div className="bg-slate-900 border border-indigo-500/40 rounded-xl p-4 text-sm text-slate-100 space-y-2">
              <div className="text-xs font-mono text-indigo-300 font-bold">Nova says:</div>
              <KaTeXRenderer content={novaFeedback} />
            </div>
          )}
        </div>
      )}

      {/* STAGE 4: ACTIVE RECALL TEST */}
      {stage === 4 && (
        <div className="bg-slate-950 border border-slate-800 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between text-xs font-mono text-slate-400">
            <span>ACTIVE RECALL CHECK · Q{recallIdx + 1}/{chunk.recallQuestions.length}</span>
            <span className="text-emerald-400">{recallCorrectCount} Correct</span>
          </div>

          <div className="text-base font-semibold text-white">
            <KaTeXRenderer content={chunk.recallQuestions[recallIdx].prompt} />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {chunk.recallQuestions[recallIdx].options.map((opt, idx) => {
              const isSelected = recallSelected === idx;
              const isCorrect = idx === chunk.recallQuestions[recallIdx].correctIndex;
              return (
                <button
                  key={idx}
                  disabled={recallSelected !== null}
                  onClick={() => handleRecallAnswer(idx)}
                  className={`text-left p-3.5 rounded-xl border text-sm transition-all cursor-pointer ${
                    recallSelected !== null && isCorrect
                      ? 'bg-emerald-500/15 border-emerald-500 text-emerald-200'
                      : isSelected
                        ? 'bg-rose-500/15 border-rose-500 text-rose-200'
                        : 'bg-slate-900 border-slate-800 hover:border-slate-600 text-slate-200'
                  }`}
                >
                  <KaTeXRenderer content={opt} />
                </button>
              );
            })}
          </div>

          {recallSelected !== null && (
            <div className="p-4 rounded-xl bg-slate-900 border border-slate-700 space-y-3">
              <div className="text-xs text-slate-200">
                <KaTeXRenderer content={chunk.recallQuestions[recallIdx].takeaway} />
              </div>
              <button
                onClick={handleNextRecall}
                className="px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs cursor-pointer"
              >
                {recallIdx + 1 < chunk.recallQuestions.length ? 'Next Question →' : 'Finish Study Loop! 🎉'}
              </button>
            </div>
          )}
        </div>
      )}

      {/* STAGE 5: LOOP VICTORY */}
      {stage === 5 && (
        <div className="bg-emerald-950/40 border border-emerald-500/50 rounded-xl p-6 text-center space-y-3">
          <Trophy className="w-12 h-12 text-amber-400 mx-auto" />
          <h3 className="text-2xl font-bold text-white">KAIZEN LOOP COMPLETE! 🔥</h3>
          <p className="text-sm text-emerald-200">
            You just combined <strong>Chunking + Flashcards + Blurting + Feynman + Active Recall</strong> on <em>{chunk.title}</em>!
          </p>
          <div className="text-xs font-mono text-amber-300">
            Earned +{loopXp} XP · +35 Arcade Coins · Shūkan Habit Logged
          </div>
          <div className="pt-2 flex flex-wrap justify-center gap-3">
            <button
              onClick={() => resetLoop(true)}
              className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm cursor-pointer"
            >
              Start Next 20-Min Chunk →
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
