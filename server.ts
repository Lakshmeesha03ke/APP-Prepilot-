import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.set('trust proxy', 1);
const PORT = process.env.PORT || 3000;
const isProd = process.env.NODE_ENV === 'production';
const DEFAULT_CANONICAL_ORIGIN = 'https://ais-pre-yzbcvqtqm5c3b3i37awbii-466719036781.asia-southeast1.run.app';

function getSiteOrigin(req: express.Request): string {
  const configured = process.env.APP_URL?.trim();
  if (configured && configured !== 'MY_APP_URL' && /^https?:\/\//i.test(configured)) {
    return configured.replace(/\/+$/, '');
  }
  const forwardedProto = (req.headers['x-forwarded-proto'] as string)?.split(',')[0]?.trim();
  const proto = forwardedProto || req.protocol || 'https';
  const host = req.get('host');
  if (!host) return DEFAULT_CANONICAL_ORIGIN;
  const safeHost = host.replace(/[^a-zA-Z0-9.:-]/g, '');
  return `${proto === 'http' && !safeHost.startsWith('localhost') && !safeHost.startsWith('127.') ? 'https' : proto}://${safeHost}`;
}

function renderSeoHtml(rawHtml: string, origin: string): string {
  const verificationToken = (process.env.GOOGLE_SITE_VERIFICATION || '').replace(/[^a-zA-Z0-9_-]/g, '');
  const verificationTag = verificationToken
    ? `<meta name="google-site-verification" content="${verificationToken}" />`
    : '';
  return rawHtml
    .replaceAll(DEFAULT_CANONICAL_ORIGIN, origin)
    .replace('<!--GOOGLE_SITE_VERIFICATION-->', verificationTag);
}

app.use(express.json());

// Initialize GoogleGenAI server-side with telemetry header
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

// Helper for safe AI calls with fallback
async function generateAiText(prompt: string, systemInstruction?: string) {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3.8-flash',
      contents: prompt,
      config: systemInstruction ? { systemInstruction } : undefined,
    });
    return response.text || '';
  } catch (error: any) {
    console.error('Gemini API call failed:', error?.message || error);
    throw error;
  }
}

// 1. AI Explanation & Hints
app.post('/api/ai/explain', async (req, res) => {
  try {
    const { question, options, selectedOption, correctOption, topic, area, mode } = req.body;
    
    let prompt = '';
    let systemInstruction = 'You are PrePilot AI Tutor, an expert campus placement coach. Provide concise, clear, encouraging, and technically precise help for college placement aspirants.';
    
    if (mode === 'hint') {
      prompt = `A student is stuck on this ${area} (${topic}) placement question:
Question: "${question}"
Options: ${JSON.stringify(options)}

Provide ONE sharp, guiding hint that points them toward the core principle or formula WITHOUT directly giving away which option (A, B, C, D) is correct. Keep it under 2 sentences.`;
    } else {
      prompt = `A college student answered a placement test question.
Area: ${area}
Topic: ${topic}
Question: "${question}"
Options: ${JSON.stringify(options)}
Student's Selected Answer: "${selectedOption}"
Correct Answer: "${correctOption}"

Please provide a structured explanation:
1. Direct Verdict & Correct Option
2. Step-by-Step Logic / Derivation / Key Rule
3. Common Trap / Why the student's answer was incorrect (if wrong)
4. Placement Pro-Tip / Time Complexity / Shortcut for exam speed`;
    }

    const result = await generateAiText(prompt, systemInstruction);
    res.json({ success: true, text: result });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error?.message || 'Failed to generate explanation',
      fallback: 'Core concept: Analyze the primary constraint and eliminate impossible choices using standard formulas.'
    });
  }
});

// 2. AI Weak-Topic Question Generator
app.post('/api/ai/generate-question', async (req, res) => {
  try {
    const { area, topic, difficulty, targetRole } = req.body;

    const prompt = `Generate 1 realistic, high-yield campus placement multiple choice question for a college student aiming for "${targetRole || 'Software Development Engineer'}".
Placement Area: ${area}
Topic: ${topic}
Difficulty: ${difficulty || 'Medium'}

Return ONLY a valid JSON object matching this schema without markdown code blocks:
{
  "question": "Clear question text",
  "options": ["Option A", "Option B", "Option C", "Option D"],
  "correctIndex": 0,
  "explanation": "Brief step-by-step breakdown of why this option is correct.",
  "difficulty": "${difficulty || 'Medium'}",
  "topic": "${topic}"
}`;

    const text = await generateAiText(prompt, 'You are an assessment author for top tech campus placement drives (TCS, Infosys, Amazon, Cognizant, Google, Wipro, Accenture). Return strictly valid JSON.');
    
    // Clean potential markdown fencing
    const cleaned = text.replace(/```json/gi, '').replace(/```/g, '').trim();
    const parsed = JSON.parse(cleaned);
    res.json({ success: true, question: parsed });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error?.message || 'Failed to generate question',
    });
  }
});

// 3. AI Interview Feedback (Technical & HR with STAR framework)
app.post('/api/ai/interview-eval', async (req, res) => {
  try {
    const { questionType, question, studentAnswer, targetRole } = req.body;

    const prompt = `You are an interviewer conducting a campus placement interview for role: "${targetRole || 'Software Engineer'}".
Question Type: ${questionType} (Technical or HR)
Interview Question: "${question}"
Candidate's Response: "${studentAnswer}"

Evaluate the candidate's answer thoroughly and provide:
1. Overall Rating (Score out of 10)
2. Strengths: What was articulated well
3. Critical Gaps: What was missing (e.g. lack of metric, STAR structure, technical depth, edge cases)
4. ${questionType === 'HR' ? 'STAR Framework Breakdown (Situation, Task, Action, Result)' : 'Technical Precision & Trade-offs'}
5. Model Ideal Answer (Concise, impactful version they can learn from)`;

    const text = await generateAiText(prompt, 'You are a Senior Hiring Manager and Campus Placement Interviewer. Provide constructive, high-impact feedback.');
    res.json({ success: true, feedback: text });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error?.message || 'Failed to evaluate interview answer',
    });
  }
});

// 4. AI Resume Bullet Point Enhancer
app.post('/api/ai/resume-bullet', async (req, res) => {
  try {
    const { rawBullet, projectTitle, role } = req.body;

    const prompt = `A college student wants to improve their resume bullet point for campus placement for role "${role || 'Software Engineer'}".
Project / Experience Title: "${projectTitle || 'Software Project'}"
Original Bullet: "${rawBullet}"

Transform this bullet into 3 distinct ATS-optimized, high-impact variations using Google's formula: "Accomplished [X] as measured by [Y], by doing [Z]" using strong action verbs (Architected, Engineered, Optimized, Streamlined).

Also list:
- Action Verbs used
- Quantifiable metrics added or suggested (%, ms, users, scale)
- Keywords for ATS filters`;

    const text = await generateAiText(prompt, 'You are an expert tech recruiter and resume specialist for university campus recruitment.');
    res.json({ success: true, suggestions: text });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error?.message || 'Failed to improve resume bullet',
    });
  }
});

// 5. AI Day-wise Drive Planner
app.post('/api/ai/drive-plan', async (req, res) => {
  try {
    const { daysLeft, dailyHours, targetRole, readinessScore, skillScores } = req.body;

    const prompt = `A college student has an upcoming campus placement drive in ${daysLeft} days.
Daily study availability: ${dailyHours} hours/day.
Target Role: ${targetRole || 'Software Engineer'}
Current Placement Readiness Score: ${readinessScore} / 100
Current Area Scores: ${JSON.stringify(skillScores)}

Create a day-by-day or phased preparation sprint roadmap.
Prioritize their lowest-scoring areas while maintaining revision for their strengths.
Divide the timeline logically into:
- Phase 1: Heavy Skill Gap Closure
- Phase 2: Timed Mock Tests & Spaced Revision
- Phase 3: Final Tech & HR Interview Polish + Resume Quick Reviews
Keep the daily action items realistic for ${dailyHours} hrs/day.`;

    const text = await generateAiText(prompt, 'You are PrePilot Placement Coach. Generate a sharp, highly actionable study plan.');
    res.json({ success: true, plan: text });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error?.message || 'Failed to generate drive plan',
    });
  }
});

// Health check endpoint for Cloud Run, Render, and container liveness probes
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Dynamic SEO endpoints (auto-adapt to any custom domain or hosting provider)
app.get('/robots.txt', (req, res) => {
  const origin = getSiteOrigin(req);
  res.type('text/plain').send(
    `User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ${origin}/sitemap.xml\n`
  );
});

app.get('/sitemap.xml', (req, res) => {
  const origin = getSiteOrigin(req);
  const today = new Date().toISOString().split('T')[0];
  res.type('application/xml').send(
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    `  <url>\n` +
    `    <loc>${origin}/</loc>\n` +
    `    <lastmod>${today}</lastmod>\n` +
    `    <changefreq>weekly</changefreq>\n` +
    `    <priority>1.0</priority>\n` +
    `  </url>\n` +
    `</urlset>\n`
  );
});

// Vite Middleware for dev / Static file serving for prod
async function startServer() {
  const distPath = path.resolve(__dirname, 'dist');
  const distIndexPath = path.resolve(distPath, 'index.html');
  const hasDist = fs.existsSync(distPath) && fs.existsSync(distIndexPath);

  if (isProd || hasDist) {
    const cachedHtml = hasDist ? fs.readFileSync(distIndexPath, 'utf-8') : '';
    app.use(express.static(distPath, { index: false }));
    app.get('*', (req, res) => {
      if (req.path.startsWith('/api/')) {
        return res.status(404).json({ error: 'Endpoint not found' });
      }
      if (!cachedHtml) {
        return res.status(500).send('Build output missing. Run npm run build.');
      }
      const origin = getSiteOrigin(req);
      res.type('text/html').send(renderSeoHtml(cachedHtml, origin));
    });
  } else {
    try {
      const { createServer: createViteServer } = await import('vite');
      const vite = await createViteServer({
        server: { middlewareMode: true },
        appType: 'spa',
      });
      app.use(vite.middlewares);
    } catch (err) {
      console.error('Failed to load Vite server:', err);
    }
  }

  app.listen(Number(PORT), '0.0.0.0', () => {
    console.log(`PrePilot server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
