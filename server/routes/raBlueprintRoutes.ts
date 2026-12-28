import { Router } from 'express';
import { db } from '../db.js';

export const raBlueprintRouter = Router();

/**
 * Target mark allocation to hit 75+ in GATE RA (100 Marks total):
 * - General Aptitude: 15 Marks -> Target 13+
 * - Part A (Common: Engg Math, Mechatronics, Kinematics, Dynamics, CIM/PLC): 60 Marks -> Target 46+
 * - Part B (B1 Electrical/Control OR B2 Mechanical): 25 Marks -> Target 18+
 * Total Target: 77+ / 100
 */
const RA_TARGET_WEIGHTS: Record<string, { targetMarks: number; maxMarks: number; priority: 'Critical' | 'High' | 'Core' }> = {
  'ra-math-la': { targetMarks: 8, maxMarks: 9, priority: 'Critical' },
  'ra-math-calc-de': { targetMarks: 6, maxMarks: 7, priority: 'High' },
  'ra-mechatronics-circuits-sensors': { targetMarks: 11, maxMarks: 14, priority: 'Critical' },
  'ra-robotics-kinematics-transforms': { targetMarks: 13, maxMarks: 15, priority: 'Critical' },
  'ra-robotics-dynamics-path-endeffectors': { targetMarks: 8, maxMarks: 10, priority: 'High' },
  'ra-cim-plc-automation': { targetMarks: 5, maxMarks: 6, priority: 'Core' },
  'ra-b1-control-systems': { targetMarks: 11, maxMarks: 14, priority: 'Critical' },
  'ra-b2-mechanics-materials': { targetMarks: 8, maxMarks: 11, priority: 'High' }
};

// GET /api/ra-blueprint/strategy - Live 75+ marks RA roadmap + SQLite progress & question counts
raBlueprintRouter.get('/strategy', (_req, res) => {
  try {
    const nodes = db.prepare(`
      SELECT sn.id, sn.section, sn.subject, sn.topic, sn.weightage,
             COALESCE(tp.studied, 0) as studied,
             COALESCE(tp.practiced_count, 0) as practiced_count,
             COALESCE(tp.correct_count, 0) as correct_count,
             COALESCE(tp.mastery_score, 0) as mastery_score
      FROM syllabus_nodes sn
      LEFT JOIN topic_progress tp ON sn.id = tp.topic_id
      WHERE sn.paper = 'RA'
      ORDER BY sn.order_index ASC
    `).all() as any[];

    const qCounts = db.prepare(`
      SELECT topic_id, COUNT(*) as count
      FROM questions
      WHERE paper = 'RA'
      GROUP BY topic_id
    `).all() as { topic_id: string; count: number }[];

    const qMap: Record<string, number> = {};
    qCounts.forEach(r => { qMap[r.topic_id] = r.count; });

    const totalRaQuestions = db.prepare(`SELECT COUNT(*) as count FROM questions WHERE paper = 'RA'`).get() as { count: number };
    const totalGaQuestions = db.prepare(`SELECT COUNT(*) as count FROM questions WHERE paper = 'GA'`).get() as { count: number };

    const topics = nodes.map(n => {
      const meta = RA_TARGET_WEIGHTS[n.id] || { targetMarks: 7, maxMarks: 10, priority: 'Core' };
      const estimatedEarned = Math.round((meta.maxMarks * (n.mastery_score / 100)) * 10) / 10;
      return {
        ...n,
        questionCount: qMap[n.id] || 0,
        targetMarks: meta.targetMarks,
        maxMarks: meta.maxMarks,
        priority: meta.priority,
        estimatedEarned
      };
    });

    const resources = db.prepare(`
      SELECT id, topic_id, title, provider, url, type, last_verified, status
      FROM resources
      WHERE paper = 'RA'
      ORDER BY type ASC, title ASC
    `).all() as any[];

    const projectedTechnicalMarks = Math.round(topics.reduce((acc, t) => acc + t.estimatedEarned, 0) * 10) / 10;

    res.json({
      success: true,
      targetScore: 75,
      breakdown: {
        generalAptitudeTarget: 13,
        partATarget: 46,
        partBTarget: 18,
        projectedTechnicalMarks,
        totalRaQuestions: totalRaQuestions?.count || 0,
        totalGaQuestions: totalGaQuestions?.count || 0
      },
      topics,
      resources
    });
  } catch (err: any) {
    console.error('Error building RA 75+ blueprint:', err);
    res.status(500).json({ error: 'Failed to load RA 75+ blueprint' });
  }
});
