import { Router } from 'express';
import { GoogleGenAI } from '@google/genai';
import { db } from '../db.js';
import { randomUUID } from 'crypto';

export const buddyRouter = Router();

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (apiKey && apiKey !== 'MY_GEMINI_API_KEY') {
    try {
      return new GoogleGenAI({ apiKey });
    } catch {
      return null;
    }
  }
  return null;
}

// GET /api/buddy/history - Fetch persistent study buddy chat history
buddyRouter.get('/history', (_req, res) => {
  try {
    const messages = db.prepare(`
      SELECT id, role, content, paper, context_mode, topic_id, created_at
      FROM buddy_messages
      ORDER BY created_at ASC
      LIMIT 60
    `).all() as any[];

    res.json({ success: true, messages });
  } catch (err: any) {
    console.error('Error loading buddy history:', err);
    res.status(500).json({ error: 'Failed to load chat history' });
  }
});

// DELETE /api/buddy/history - Clear buddy chat history
buddyRouter.delete('/history', (_req, res) => {
  try {
    db.prepare('DELETE FROM buddy_messages').run();
    res.json({ success: true });
  } catch (err: any) {
    console.error('Error clearing buddy history:', err);
    res.status(500).json({ error: 'Failed to clear chat history' });
  }
});

// POST /api/buddy/chat - Talk with Nova, your friendly GATE 2027 study buddy
buddyRouter.post('/chat', async (req, res) => {
  try {
    const {
      message,
      paper = 'RA',
      contextMode = 'arcade',
      topicTitle = '',
      currentChallengeSummary = '',
      userStats = {}
    } = req.body;

    if (!message || typeof message !== 'string' || !message.trim()) {
      return res.status(400).json({ error: 'Message cannot be empty' });
    }

    const cleanMessage = message.trim();
    const nowUser = new Date().toISOString();
    const userMsgId = `bm_${randomUUID().slice(0, 12)}`;

    db.prepare(`
      INSERT INTO buddy_messages (id, role, content, paper, context_mode, topic_id, created_at)
      VALUES (?, 'user', ?, ?, ?, ?, ?)
    `).run(userMsgId, cleanMessage, String(paper), String(contextMode), topicTitle ? String(topicTitle) : null, nowUser);

    // Fetch last 8 messages for conversational continuity
    const recentHistory = db.prepare(`
      SELECT role, content
      FROM buddy_messages
      ORDER BY created_at DESC
      LIMIT 8
    `).all() as { role: string; content: string }[];
    const orderedHistory = recentHistory.reverse();

    const aiClient = getAiClient();
    let replyText = '';
    let mode: 'gemini' | 'friend_engine' = 'friend_engine';

    if (aiClient) {
      try {
        const systemInstruction = `You are Nova — the user's smart, warm, slightly witty best friend and GATE 2027 study buddy (specializing in Robotics & Automation [RA] and Data Science & AI [DA]).

Personality & Style:
- Talk like a genuine, supportive friend — casual, natural, enthusiastic, never stiff or robotic ("yo!", "okay wait, look closely at that—", "nice catch!", "haha GATE loves pulling that trick").
- Keep responses punchy and conversational (2–5 short paragraphs or quick bullet points). Avoid walls of textbook prose unless they ask for a full derivation.
- Use simple everyday analogies FIRST to build intuition, then connect to clean LaTeX ($...$ or $$...$$) when math helps.
- If they are in a game mode and ask for a hint, give a clever nudge without spoiling the final answer unless they explicitly say "just tell me".
- Celebrate their wins, hype them up when they're tired, and gently point out GATE traps.

Current Context:
- Paper: GATE ${paper}
- Current View/Mode: ${contextMode}
- Topic: ${topicTitle || 'General GATE Prep'}
- Active Game/Problem Context: ${currentChallengeSummary || 'Free-roaming / chatting'}
- Player Stats: Level ${userStats?.level || 1}, ${userStats?.xp || 0} XP, ${userStats?.streakDays || 0}-day streak.`;

        const conversationPrompt = orderedHistory
          .map(m => `${m.role === 'user' ? 'Friend' : 'Nova'}: ${m.content}`)
          .join('\n');

        const response = await aiClient.models.generateContent({
          model: 'gemini-2.5-flash',
          contents: `${conversationPrompt}\nNova:`,
          config: {
            systemInstruction,
            temperature: 0.75,
          }
        });

        if (response.text) {
          replyText = response.text.trim();
          mode = 'gemini';
        }
      } catch (err) {
        console.warn('Gemini buddy fallback triggered:', err);
      }
    }

    if (!replyText) {
      replyText = generateFriendlyLocalReply(cleanMessage, paper, contextMode, topicTitle, currentChallengeSummary);
    }

    const nowBot = new Date().toISOString();
    const botMsgId = `bm_${randomUUID().slice(0, 12)}`;

    db.prepare(`
      INSERT INTO buddy_messages (id, role, content, paper, context_mode, topic_id, created_at)
      VALUES (?, 'assistant', ?, ?, ?, ?, ?)
    `).run(botMsgId, replyText, String(paper), String(contextMode), topicTitle ? String(topicTitle) : null, nowBot);

    res.json({
      success: true,
      mode,
      userMessage: { id: userMsgId, role: 'user', content: cleanMessage, created_at: nowUser },
      reply: { id: botMsgId, role: 'assistant', content: replyText, created_at: nowBot }
    });
  } catch (err: any) {
    console.error('Error in buddy chat:', err);
    res.status(500).json({ error: 'Buddy chat failed' });
  }
});

/**
 * Context-aware conversational fallback when GEMINI_API_KEY is not configured.
 * Still feels like a sharp, encouraging friend who knows GATE RA/DA and the active game!
 */
function generateFriendlyLocalReply(
  msg: string,
  paper: string,
  contextMode: string,
  topicTitle: string,
  challengeSummary: string
): string {
  const lower = msg.toLowerCase();

  // Greetings / casual check-in
  if (/^(hi|hey|hello|yo|sup|hola|wassup|what's up)\b/.test(lower)) {
    return `Hey!! 👋 Good to see you here! We're locked in on **GATE ${paper}**${topicTitle ? ` (${topicTitle})` : ''}.\n\nWant to hunt down a **Sabotage Trap**, battle a **Tool-Deck** boss, or just talk through a concept that's bugging you? I'm right here with you.`;
  }

  // Tired / stressed / overwhelmed
  if (/(tired|exhausted|burnout|bored|stuck|hard|can't|cant|give up|stressed|demotivated)/.test(lower)) {
    return `Hey, take a breath—seriously. Even the sharpest rankers hit days where eigenvalues and Jacobians feel like soup. 🧠✨\n\nLet's drop the heavy textbook for 5 minutes: play one round of **Intuition Bet & Bluff** or **Spot the Sabotage** with me. Zero pressure, just building gut feel one tiny win at a time. Which topic is annoying you most right now?`;
  }

  // Hint request while playing a game
  if (/(hint|clue|help|stuck on this|nudge|how do i)/.test(lower)) {
    if (challengeSummary) {
      return `Ooh, looking at what's on your screen right now:\n> *${challengeSummary}*\n\nHere's a friend-to-friend nudge without spoiling it: check the **units, signs, or assumptions** first! Ask yourself: *"What happens at the boundary or extreme case?"* (e.g., $\\theta = 0$, $\\det = 0$, or $\\lambda \\to \\infty$). Try testing that—what do you spot?`;
    }
    return `I got you! Tell me which step or formula feels fuzzy—let's break it down with a quick real-world analogy first before touching the symbols.`;
  }

  // Specific topic intuition boosters
  if (/(eigen|matrix|determinant|svd|pca|rank|null)/.test(lower)) {
    return `Ah, **Linear Algebra**! Here's the friend-version mental picture:\n\nThink of a matrix $A$ as a machine that stretches and rotates space. **Eigenvectors** are the special arrows that *don't get knocked off their line*—they only get scaled by $\\lambda$! And $\\det(A) = 0$ just means the machine squashes space flat (loses a dimension), which is why you can't invert it.\n\nWant to test this on a quick **Sabotage** or **Tool-Deck** round?`;
  }

  if (/(jacobian|kinematics|dh|rotation|robot|arm|torque|pid|control|pole|bode)/.test(lower)) {
    return `**Robotics & Control**—my favorite! 🤖\n\nQuick intuition check: a **Rotation Matrix** $R$ is just 3 perpendicular unit vectors glued together, which is why $R^{-1} = R^T$ (free inverse!). And for **Jacobians**, $\\det(J) = 0$ is literally a *singularity*—the robot arm hits a pose where it loses a direction of motion, like locking your elbow straight.\n\nWhat part of it are we tackling right now?`;
  }

  if (/(bayes|probab|variance|normal|gaussian|gradient|overfit|svm|tree|sql|ml)/.test(lower)) {
    return `**Data Science & Probability** intuition time! 📊\n\nRemember: **Bayes' Theorem** is just updating your belief after seeing a clue—prior $\\times$ likelihood, then normalize. And in **ML**, if your model aces training data and flops on test data, it memorized the noise (high variance)—so you reach for regularization ($L_1/L_2$), more data, or simpler features.\n\nDrop the exact question or idea you're thinking about and let's riff on it!`;
  }

  if (/(explain|why|how|what is|intuition|mean)/.test(lower)) {
    return `Love that you're asking *why* instead of just memorizing! 💡\n\nIn **GATE ${paper}**${topicTitle ? ` (${topicTitle})` : ''}, almost every tricky question boils down to one core physical or geometric picture. Tell me the exact concept or paste the line that feels weird, and I'll translate it into plain English + the exact exam trap to watch out for.`;
  }

  // General friendly reply
  return `I'm with you! 🎯 Right now we're in **${contextMode.toUpperCase()}** mode for **GATE ${paper}**${challengeSummary ? ` (*${challengeSummary}*)` : ''}.\n\nTell me what you're thinking—whether you want a **no-spoiler hint**, a **plain-English intuition check**, or just want to **quiz each other** on a tough topic!`;
}
