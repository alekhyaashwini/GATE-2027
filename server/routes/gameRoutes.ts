import { Router } from 'express';
import { db } from '../db.js';
import { randomUUID } from 'crypto';

export const gameRouter = Router();

/**
 * Ensure default game profile exists and return it.
 */
function ensureProfile() {
  let profile = db.prepare("SELECT * FROM game_profile WHERE id = 'default'").get() as any;
  if (!profile) {
    const now = new Date().toISOString();
    db.prepare(`
      INSERT INTO game_profile (id, coins, arcade_xp, best_combo, sabotages_caught, decks_won, escapes_cleared, bets_won, games_played, updated_at)
      VALUES ('default', 100, 0, 0, 0, 0, 0, 0, 0, ?)
    `).run(now);
    profile = db.prepare("SELECT * FROM game_profile WHERE id = 'default'").get() as any;
  }
  return profile;
}

// GET /api/game/profile - Fetch arcade profile, recent sessions, and per-mode stats
gameRouter.get('/profile', (_req, res) => {
  try {
    const profile = ensureProfile();
    const recentSessions = db.prepare(`
      SELECT id, mode, paper, topic_id, score, xp_earned, coins_delta, max_combo, accuracy, created_at
      FROM game_sessions
      ORDER BY created_at DESC
      LIMIT 12
    `).all() as any[];

    const modeStats = db.prepare(`
      SELECT mode,
             COUNT(*) as plays,
             MAX(score) as high_score,
             MAX(max_combo) as best_combo,
             ROUND(AVG(accuracy), 1) as avg_accuracy
      FROM game_sessions
      GROUP BY mode
    `).all() as any[];

    const unresolvedMistakes = db.prepare(`
      SELECT id, question_id, paper, topic_id, topic_title, category
      FROM mistake_records
      WHERE resolved = 0
      ORDER BY date_logged DESC
      LIMIT 5
    `).all() as any[];

    res.json({
      success: true,
      profile,
      recentSessions,
      modeStats,
      unresolvedMistakes
    });
  } catch (err: any) {
    console.error('Error fetching game profile:', err);
    res.status(500).json({ error: 'Failed to load game profile' });
  }
});

// POST /api/game/record - Record a completed game run & update persistent stats
gameRouter.post('/record', (req, res) => {
  try {
    const {
      mode,
      paper = 'RA',
      topicId = null,
      score = 0,
      xpEarned = 0,
      coinsDelta = 0,
      maxCombo = 0,
      accuracy = 0,
      won = false,
      details = null
    } = req.body;

    if (!mode) {
      return res.status(400).json({ error: 'Missing game mode' });
    }

    const profile = ensureProfile();
    const now = new Date().toISOString();
    const sessionId = `gs_${randomUUID().slice(0, 12)}`;

    db.prepare(`
      INSERT INTO game_sessions (id, mode, paper, topic_id, score, xp_earned, coins_delta, max_combo, accuracy, details_json, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      sessionId,
      String(mode),
      String(paper),
      topicId ? String(topicId) : null,
      Number(score),
      Number(xpEarned),
      Number(coinsDelta),
      Number(maxCombo),
      Number(accuracy),
      details ? JSON.stringify(details) : null,
      now
    );

    const nextCoins = Math.max(25, Number(profile.coins || 0) + Number(coinsDelta));
    const nextArcadeXp = Number(profile.arcade_xp || 0) + Math.max(0, Number(xpEarned));
    const nextBestCombo = Math.max(Number(profile.best_combo || 0), Number(maxCombo));

    const sabotageInc = mode === 'sabotage' && won ? 1 : 0;
    const deckInc = mode === 'deck' && won ? 1 : 0;
    const escapeInc = mode === 'escape' && won ? 1 : 0;
    const betInc = mode === 'bet' && won ? 1 : 0;

    db.prepare(`
      UPDATE game_profile
      SET coins = ?,
          arcade_xp = ?,
          best_combo = ?,
          sabotages_caught = sabotages_caught + ?,
          decks_won = decks_won + ?,
          escapes_cleared = escapes_cleared + ?,
          bets_won = bets_won + ?,
          games_played = games_played + 1,
          updated_at = ?
      WHERE id = 'default'
    `).run(nextCoins, nextArcadeXp, nextBestCombo, sabotageInc, deckInc, escapeInc, betInc, now);

    // Also sync XP into global user_stats if present
    if (xpEarned > 0) {
      db.prepare(`
        UPDATE user_stats
        SET xp = COALESCE(xp, 0) + ?,
            level = MAX(1, CAST((COALESCE(xp, 0) + ?) / 250 AS INTEGER) + 1)
        WHERE id = 'default'
      `).run(Number(xpEarned), Number(xpEarned));
    }

    const updatedProfile = ensureProfile();
    res.json({
      success: true,
      sessionId,
      profile: updatedProfile
    });
  } catch (err: any) {
    console.error('Error recording game session:', err);
    res.status(500).json({ error: 'Failed to record game session' });
  }
});
