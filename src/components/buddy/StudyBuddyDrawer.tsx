import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '../../context/AppContext';
import { KaTeXRenderer } from '../common/KaTeXRenderer';
import {
  MessageCircle,
  X,
  Send,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Trash2,
  Sparkles
} from 'lucide-react';

interface BuddyMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  created_at?: string;
}

interface StudyBuddyDrawerProps {
  isOpen: boolean;
  onToggle: () => void;
  contextMode: string;
  topicTitle?: string;
  currentChallengeSummary?: string;
}

export const StudyBuddyDrawer: React.FC<StudyBuddyDrawerProps> = ({
  isOpen,
  onToggle,
  contextMode,
  topicTitle = '',
  currentChallengeSummary = ''
}) => {
  const { activePaper, stats } = useApp();
  const [messages, setMessages] = useState<BuddyMessage[]>([]);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    const loadHistory = async () => {
      try {
        const res = await fetch('/api/buddy/history');
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data.messages) && data.messages.length > 0) {
            setMessages(data.messages);
            return;
          }
        }
      } catch {
        // Fallback welcome below
      }
      setMessages([
        {
          id: 'welcome-nova',
          role: 'assistant',
          content: `Hey! I’m **Nova**, your GATE ${activePaper} study friend 👋\n\nWhether you’re hunting traps in **Game Lab**, stuck on an eigenvalue proof, or just want someone to talk concepts through with—hit me up anytime!`
        }
      ]);
    };
    loadHistory();
  }, []);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isOpen]);

  const speakText = (raw: string) => {
    if (!voiceEnabled || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const plain = raw.replace(/\$[^$]+\$/g, 'math expression').replace(/[*_#`>]/g, '');
      const utter = new SpeechSynthesisUtterance(plain);
      utter.rate = 1.05;
      utter.pitch = 1.05;
      window.speechSynthesis.speak(utter);
    } catch {
      // Ignore speech synthesis errors
    }
  };

  const sendMessage = async (textOverride?: string) => {
    const text = (textOverride ?? input).trim();
    if (!text || isSending) return;

    if (!textOverride) setInput('');
    const tempId = `temp_${Date.now()}`;
    setMessages(prev => [...prev, { id: tempId, role: 'user', content: text }]);
    setIsSending(true);

    try {
      const res = await fetch('/api/buddy/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          paper: activePaper,
          contextMode,
          topicTitle,
          currentChallengeSummary,
          userStats: {
            level: stats.level,
            xp: stats.xp,
            streakDays: stats.streakDays
          }
        })
      });

      if (res.ok) {
        const data = await res.json();
        if (data.reply) {
          setMessages(prev => [...prev, data.reply]);
          speakText(data.reply.content);
        }
      } else {
        setMessages(prev => [
          ...prev,
          { id: `err_${Date.now()}`, role: 'assistant', content: 'Oops—my connection hiccupped! Try sending that again.' }
        ]);
      }
    } catch {
      setMessages(prev => [
        ...prev,
        { id: `err_${Date.now()}`, role: 'assistant', content: 'Looks like the backend server isn’t reachable right now—make sure `npm run dev` is running!' }
      ]);
    } finally {
      setIsSending(false);
    }
  };

  const toggleMic = () => {
    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRec) return;

    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
      return;
    }

    const rec = new SpeechRec();
    rec.lang = 'en-IN';
    rec.interimResults = false;
    rec.onresult = (event: any) => {
      const transcript = event.results?.[0]?.[0]?.transcript;
      if (transcript) {
        setInput(prev => (prev ? `${prev} ${transcript}` : transcript));
      }
      setIsListening(false);
    };
    rec.onerror = () => setIsListening(false);
    rec.onend = () => setIsListening(false);
    recognitionRef.current = rec;
    setIsListening(true);
    rec.start();
  };

  const clearHistory = async () => {
    try {
      await fetch('/api/buddy/history', { method: 'DELETE' });
    } catch {
      // Ignore
    }
    setMessages([
      {
        id: `fresh_${Date.now()}`,
        role: 'assistant',
        content: `Fresh slate! What are we tackling next for **GATE ${activePaper}**? 🚀`
      }
    ]);
  };

  const hasSpeechRec =
    typeof window !== 'undefined' &&
    Boolean((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition);

  return (
    <>
      {/* Floating Launcher Pill */}
      {!isOpen && (
        <button
          onClick={onToggle}
          className="fixed bottom-5 right-5 z-50 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white px-4 py-3 rounded-full shadow-2xl shadow-indigo-950/80 border border-indigo-400/40 flex items-center gap-2.5 font-semibold text-sm transition-all hover:scale-105 cursor-pointer"
        >
          <Sparkles className="w-4 h-4 text-amber-300" />
          <span>Talk to Nova</span>
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
        </button>
      )}

      {/* Chat Drawer */}
      {isOpen && (
        <div className="fixed bottom-5 right-5 z-50 w-[360px] sm:w-[410px] h-[540px] max-h-[82vh] bg-slate-900 border border-indigo-500/40 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
          {/* Header */}
          <div className="bg-gradient-to-r from-indigo-950 to-slate-900 border-b border-slate-800 px-4 py-3 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-indigo-500/20 border border-indigo-400/40 flex items-center justify-center">
                <MessageCircle className="w-4 h-4 text-indigo-300" />
              </div>
              <div>
                <div className="text-sm font-bold text-white flex items-center gap-1.5">
                  <span>Nova</span>
                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300">
                    Study Friend
                  </span>
                </div>
                <div className="text-[10px] font-mono text-slate-400 truncate max-w-[180px]">
                  {topicTitle ? `${activePaper} · ${topicTitle}` : `GATE ${activePaper} · ${contextMode}`}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                onClick={() => setVoiceEnabled(v => !v)}
                title={voiceEnabled ? 'Mute Nova voice' : 'Let Nova speak replies'}
                className={`p-1.5 rounded-lg text-xs transition-colors cursor-pointer ${
                  voiceEnabled ? 'bg-indigo-500/25 text-indigo-200' : 'text-slate-400 hover:text-white'
                }`}
              >
                {voiceEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              </button>
              <button
                onClick={clearHistory}
                title="Clear chat"
                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 transition-colors cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
              <button
                onClick={onToggle}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Active Challenge Context Banner */}
          {currentChallengeSummary && (
            <div className="bg-indigo-950/50 border-b border-indigo-500/20 px-3 py-1.5 text-[11px] text-indigo-200 truncate font-mono">
              👀 Watching: {currentChallengeSummary}
            </div>
          )}

          {/* Messages */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-950/60">
            {messages.map(m => (
              <div key={m.id} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs sm:text-sm leading-relaxed ${
                    m.role === 'user'
                      ? 'bg-indigo-600 text-white rounded-br-sm'
                      : 'bg-slate-800/90 border border-slate-700/70 text-slate-100 rounded-bl-sm'
                  }`}
                >
                  <KaTeXRenderer content={m.content} />
                </div>
              </div>
            ))}
            {isSending && (
              <div className="flex justify-start">
                <div className="bg-slate-800 border border-slate-700 rounded-2xl px-3.5 py-2 text-xs text-slate-400 font-mono animate-pulse">
                  Nova is thinking...
                </div>
              </div>
            )}
          </div>

          {/* Quick Friend Chips */}
          <div className="px-3 py-2 border-t border-slate-800 bg-slate-900 flex items-center gap-1.5 overflow-x-auto">
            {[
              'Give me a no-spoiler hint',
              'Explain intuition simply',
              'I feel stuck today'
            ].map(chip => (
              <button
                key={chip}
                onClick={() => sendMessage(chip)}
                className="px-2.5 py-1 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] whitespace-nowrap transition-colors cursor-pointer"
              >
                {chip}
              </button>
            ))}
          </div>

          {/* Input Bar */}
          <div className="p-3 border-t border-slate-800 bg-slate-900 flex items-center gap-2">
            {hasSpeechRec && (
              <button
                onClick={toggleMic}
                title="Speak to Nova"
                className={`p-2 rounded-xl border transition-colors cursor-pointer ${
                  isListening
                    ? 'bg-rose-500/20 border-rose-500 text-rose-300 animate-pulse'
                    : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              </button>
            )}
            <input
              type="text"
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && sendMessage()}
              placeholder="Talk to Nova like a friend..."
              className="flex-1 bg-slate-950 border border-slate-800 focus:border-indigo-400 rounded-xl px-3 py-2 text-xs sm:text-sm text-white outline-none"
            />
            <button
              disabled={!input.trim() || isSending}
              onClick={() => sendMessage()}
              className="p-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white transition-colors cursor-pointer"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </>
  );
};
