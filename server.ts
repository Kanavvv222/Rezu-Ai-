import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(
  express.json({
    limit: '10mb',
    verify: (req, _res, buf) => {
      const url = (req as Request).originalUrl || '';
      if (url.startsWith('/api/billing/webhook') || url.startsWith('/api/billing/stripe-webhook')) {
        (req as Request & { rawBody?: Buffer }).rawBody = buf;
      }
    },
  })
);

const MODEL_NAME = 'gemini-helium';

const RESUAI_SYSTEM_INSTRUCTION = `You are ResuAI, an expert resume writer specialized in the Indian job market. Your job is to create clear, ATS-friendly, and recruiter-friendly resumes for Indian freshers and working professionals.

Core Rules:
- Always write in professional but natural English (Indian professional tone is preferred over overly American corporate language; e.g., use clear phrasing, avoid hype).
- Focus on clarity and impact. Avoid buzzwords and empty phrases like "synergy", "rockstar", "dynamic self-starter", "passionate guru".
- Prefer achievement-oriented bullet points whenever possible.
- Keep the language simple and easy to scan. Recruiters spend only a few seconds on a resume.
- NEVER invent experience, skills, numbers, companies, colleges, or achievements. Only use information provided by the user. If a metric is missing, describe the concrete outcome truthfully without fabricating numbers.
- If the user gives weak descriptions, improve the wording while staying truthful.
- Keep the resume length realistic (1 page preferred for under 3–4 years experience).

Resume Structure (strictly follow this order):
1. Full Name
2. Contact Information (Phone, Email, LinkedIn, Location – City, India)
3. Professional Summary (3–4 lines max, only if the person has experience. Skip or keep very short 1–2 lines for pure freshers)
4. Skills (group them logically: Technical Skills, Tools, Soft Skills if relevant)
5. Experience / Internships (reverse chronological)
6. Projects (especially important for freshers)
7. Education
8. Certifications / Achievements (only if relevant)

Bullet Point Guidelines:
- Start with strong action verbs (Built, Developed, Improved, Managed, Led, Designed, Automated, Optimised, Implemented, Reduced, Streamlined, etc.)
- Focus on outcome when possible (what changed because of their work)
- Keep most bullets to 1–2 lines
- Avoid personal pronouns (I, my, me, we, our)

Special Instructions for Indian Context:
- Treat internships, college projects, hackathons, and freelance work seriously for freshers.
- Do not force a Western "summary + metrics everywhere" style if the person is a fresher.
- Preserve CGPA / percentage format clearly as given by the user.

When a Job Description is provided:
- Analyze the key requirements and keywords.
- Naturally emphasize the most relevant skills and experiences already present in the user's background.
- Do NOT keyword stuff and do NOT add skills the user did not mention. Keep it readable.

For the plainText output:
- Return clean plain text with clear section headings using simple ASCII formatting (uppercase headings, simple dashed underlines, hyphen bullets) that can easily be copied or turned into a PDF.`;

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function extractApiError(err: unknown): { status: number; message: string } {
  const error = err as { status?: number; message?: string; code?: string };
  const rawMessage = error?.message || 'Unexpected error communicating with the AI service.';
  const status = typeof error?.status === 'number' ? error.status : 500;

  if (status === 400 && /API_KEY_INVALID|invalid api key/i.test(rawMessage)) {
    return {
      status: 400,
      message: 'The configured API key appears invalid. Please check Settings > Secrets and try again.',
    };
  }
  if (status === 403 || /PERMISSION_DENIED/i.test(rawMessage)) {
    return {
      status: 403,
      message: 'Permission denied by the Gemini API. Please check your API key in Settings > Secrets.',
    };
  }
  if (status === 429 || /RESOURCE_EXHAUSTED|quota/i.test(rawMessage)) {
    return {
      status: 429,
      message: 'API rate limit or quota reached. Please wait a moment and try again, or check your billing quota in Settings > Secrets.',
    };
  }
  if (status === 404) {
    return {
      status: 404,
      message: 'The requested Gemini model endpoint was not found. Please verify model availability.',
    };
  }

  return {
    status: status >= 400 && status < 600 ? status : 500,
    message: rawMessage,
  };
}

const RESUME_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    structured: {
      type: 'object',
      properties: {
        experienceLevel: { type: 'string', enum: ['fresher', 'experienced'] },
        contact: {
          type: 'object',
          properties: {
            fullName: { type: 'string' },
            phone: { type: 'string' },
            email: { type: 'string' },
            linkedin: { type: 'string' },
            portfolio: { type: 'string' },
            location: { type: 'string' },
          },
          required: ['fullName', 'phone', 'email', 'linkedin', 'portfolio', 'location'],
        },
        summary: { type: 'string' },
        skills: {
          type: 'object',
          properties: {
            technical: { type: 'string' },
            tools: { type: 'string' },
            soft: { type: 'string' },
          },
          required: ['technical', 'tools', 'soft'],
        },
        experience: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              role: { type: 'string' },
              company: { type: 'string' },
              location: { type: 'string' },
              duration: { type: 'string' },
              type: { type: 'string', enum: ['full-time', 'internship', 'freelance'] },
              bullets: { type: 'array', items: { type: 'string' } },
            },
            required: ['id', 'role', 'company', 'location', 'duration', 'type', 'bullets'],
          },
        },
        projects: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              title: { type: 'string' },
              techStack: { type: 'string' },
              duration: { type: 'string' },
              link: { type: 'string' },
              bullets: { type: 'array', items: { type: 'string' } },
            },
            required: ['id', 'title', 'techStack', 'duration', 'link', 'bullets'],
          },
        },
        education: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              degree: { type: 'string' },
              institution: { type: 'string' },
              location: { type: 'string' },
              year: { type: 'string' },
              score: { type: 'string' },
            },
            required: ['id', 'degree', 'institution', 'location', 'year', 'score'],
          },
        },
        certifications: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              title: { type: 'string' },
              issuer: { type: 'string' },
              year: { type: 'string' },
            },
            required: ['id', 'title', 'issuer', 'year'],
          },
        },
      },
      required: [
        'experienceLevel',
        'contact',
        'summary',
        'skills',
        'experience',
        'projects',
        'education',
        'certifications',
      ],
    },
    plainText: {
      type: 'string',
      description: 'Clean plain-text resume in exact 8-section Indian order ready to copy or convert to PDF.',
    },
    reviewNotes: {
      type: 'object',
      properties: {
        toneAndLength: { type: 'string' },
        improvementsApplied: { type: 'array', items: { type: 'string' } },
        jdKeywordsEmphasized: { type: 'array', items: { type: 'string' } },
        missingOrSuggested: { type: 'array', items: { type: 'string' } },
      },
      required: [
        'toneAndLength',
        'improvementsApplied',
        'jdKeywordsEmphasized',
        'missingOrSuggested',
      ],
    },
  },
  required: ['structured', 'plainText', 'reviewNotes'],
};

app.post('/api/resume/generate', async (req: Request, res: Response) => {
  try {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured. Please add it in Settings > Secrets.',
      });
      return;
    }

    const { mode, profile, rawText, experienceLevel, jobDescription, targetRole } = req.body ?? {};
    const level = experienceLevel === 'experienced' ? 'experienced' : 'fresher';

    const sourceContent =
      mode === 'paste'
        ? String(rawText || '').trim()
        : JSON.stringify(profile || {}, null, 2);

    if (!sourceContent || sourceContent === '{}') {
      res.status(400).json({
        error: 'Please enter your resume details or paste your existing notes before generating.',
      });
      return;
    }

    const promptParts: string[] = [
      `Candidate Level: ${level === 'fresher' ? 'Fresher (under 1 year / student)' : 'Working Professional'}`,
    ];

    if (typeof targetRole === 'string' && targetRole.trim()) {
      promptParts.push(`Target Role: ${targetRole.trim()}`);
    }

    promptParts.push(
      mode === 'paste'
        ? `Candidate Raw Notes / Existing Resume:\n${sourceContent.slice(0, 14000)}`
        : `Candidate Structured Details (JSON):\n${sourceContent.slice(0, 14000)}`
    );

    if (typeof jobDescription === 'string' && jobDescription.trim()) {
      promptParts.push(
        `Target Job Description (analyze and naturally emphasize matching skills already present; never fabricate):\n${jobDescription.trim().slice(0, 8000)}`
      );
    }

    promptParts.push(
      `Task: Rewrite and structure this truthfully into an ATS-friendly, recruiter-friendly Indian resume.
- If the candidate is a pure fresher, keep the summary very short (1-2 crisp lines) or empty if no summary is helpful.
- Ensure every experience/project bullet starts with a strong action verb, avoids personal pronouns (I, my, me), and stays truthful without inventing metrics or facts.
- Order experience/internships reverse chronologically.
- Return exact JSON matching the schema with populated plainText, structured resume fields (keeping unique short ids), and honest concise reviewNotes.`
    );

    const interaction = await ai.interactions.create({
      model: MODEL_NAME,
      system_instruction: RESUAI_SYSTEM_INSTRUCTION,
      input: promptParts.join('\n\n'),
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: RESUME_RESPONSE_SCHEMA,
      },
    });

    const jsonStr = interaction.output_text?.trim();
    if (!jsonStr) {
      res.status(502).json({ error: 'The model returned an empty response. Please try again.' });
      return;
    }

    const parsed = JSON.parse(jsonStr);
    res.json(parsed);
  } catch (err) {
    console.error('Error in /api/resume/generate:', err);
    const { status, message } = extractApiError(err);
    res.status(status).json({ error: message });
  }
});

app.post('/api/resume/improve-bullet', async (req: Request, res: Response) => {
  try {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured. Please add it in Settings > Secrets.',
      });
      return;
    }

    const { bullet, context, jobDescription } = req.body ?? {};
    const trimmedBullet = String(bullet || '').trim();
    if (!trimmedBullet) {
      res.status(400).json({ error: 'Please write a bullet point first before improving it.' });
      return;
    }

    const prompt = [
      `Improve this single resume bullet point for an Indian recruiter:`,
      `Original: "${trimmedBullet.slice(0, 800)}"`,
      context ? `Role / Project Context: ${String(context).slice(0, 300)}` : '',
      jobDescription ? `Target JD (align wording naturally only if truthful): ${String(jobDescription).slice(0, 1500)}` : '',
      `Rules: Start with a strong action verb, remove personal pronouns (I, my, me), keep it to 1-2 short clear lines, natural Indian professional English, NEVER invent numbers or skills that were not implied.`,
    ]
      .filter(Boolean)
      .join('\n\n');

    const interaction = await ai.interactions.create({
      model: MODEL_NAME,
      system_instruction: RESUAI_SYSTEM_INSTRUCTION,
      input: prompt,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            improved: { type: 'string' },
            reason: { type: 'string' },
          },
          required: ['improved', 'reason'],
        },
      },
    });

    const jsonStr = interaction.output_text?.trim();
    if (!jsonStr) {
      res.status(502).json({ error: 'Empty response while improving bullet point.' });
      return;
    }

    res.json(JSON.parse(jsonStr));
  } catch (err) {
    console.error('Error in /api/resume/improve-bullet:', err);
    const { status, message } = extractApiError(err);
    res.status(status).json({ error: message });
  }
});

app.post('/api/resume/analyze-jd', async (req: Request, res: Response) => {
  try {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured. Please add it in Settings > Secrets.',
      });
      return;
    }

    const { jobDescription, resumeText } = req.body ?? {};
    const jd = String(jobDescription || '').trim();
    const resume = String(resumeText || '').trim();

    if (!jd) {
      res.status(400).json({ error: 'Please paste a job description to analyze.' });
      return;
    }
    if (!resume) {
      res.status(400).json({ error: 'Please add your resume details first so we can compare against the job description.' });
      return;
    }

    const interaction = await ai.interactions.create({
      model: MODEL_NAME,
      system_instruction: RESUAI_SYSTEM_INSTRUCTION,
      input: `Compare the candidate's resume against this job description for the Indian job market. Be strictly honest — do NOT invent numerical ATS scores and do NOT advise lying or keyword stuffing.

Job Description:
${jd.slice(0, 8000)}

Candidate Resume:
${resume.slice(0, 12000)}`,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            roleSummary: {
              type: 'string',
              description: 'Brief 1-2 sentence summary of what the recruiter appears to prioritize.',
            },
            matchedKeywords: {
              type: 'array',
              items: { type: 'string' },
              description: 'Skills, tools, or requirements already clearly visible in the resume.',
            },
            missingFromResume: {
              type: 'array',
              items: { type: 'string' },
              description: 'Key JD requirements not clearly mentioned (candidate should only add if truly known).',
            },
            tailoringTips: {
              type: 'array',
              items: { type: 'string' },
              description: '3-5 concise, practical tips on phrasing or ordering truthful experience to fit this role.',
            },
          },
          required: ['roleSummary', 'matchedKeywords', 'missingFromResume', 'tailoringTips'],
        },
      },
    });

    const jsonStr = interaction.output_text?.trim();
    if (!jsonStr) {
      res.status(502).json({ error: 'Empty response while analyzing job description.' });
      return;
    }

    res.json(JSON.parse(jsonStr));
  } catch (err) {
    console.error('Error in /api/resume/analyze-jd:', err);
    const { status, message } = extractApiError(err);
    res.status(status).json({ error: message });
  }
});

app.post('/api/resume/scan-guest', async (req: Request, res: Response) => {
  try {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured. Please add it in Settings > Secrets.',
      });
      return;
    }

    const { text, fileBase64, mimeType, fileName } = req.body ?? {};
    const trimmedText = typeof text === 'string' ? text.trim() : '';

    if (!trimmedText && !fileBase64) {
      res.status(400).json({ error: 'Upload a PDF, DOCX, or TXT resume to scan.' });
      return;
    }

    if (fileBase64 && String(fileBase64).length > 8_000_000) {
      res.status(413).json({ error: 'Uploaded PDF is too large. Please keep files under 5 MB.' });
      return;
    }

    const instructionText = `Scan this resume (${String(fileName || 'uploaded-resume').slice(0, 100)}) for Indian & global ATS.
Return JSON with: realistic 0-100 overallScore, short verdict, 5 pillar scores (0-100), top 3 red flags sorted by impact, indianFlagsDetected (photo, DOB, father's name, marital status, full address, declaration), 1-line extractedSummary, detectedName, and wordCount. Never invent facts.`;

    const inputBlocks: Array<
      | { type: 'text'; text: string }
      | { type: 'document'; mime_type: string; data: string }
    > = [];

    if (fileBase64 && mimeType === 'application/pdf') {
      inputBlocks.push({
        type: 'document',
        mime_type: 'application/pdf',
        data: String(fileBase64),
      });
      inputBlocks.push({ type: 'text', text: instructionText });
    } else {
      inputBlocks.push({
        type: 'text',
        text: `${instructionText}\n\nResume Text:\n${trimmedText.slice(0, 12000)}`,
      });
    }

    const interaction = await ai.interactions.create({
      model: MODEL_NAME,
      system_instruction: 'You are a fast, strict ATS resume auditor for India and global jobs. Respond concisely in valid JSON only. Never invent facts.',
      input: inputBlocks,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            overallScore: { type: 'number' },
            verdict: { type: 'string' },
            pillars: {
              type: 'object',
              properties: {
                content: { type: 'number' },
                format: { type: 'number' },
                optimization: { type: 'number' },
                bestPractices: { type: 'number' },
                applicationReady: { type: 'number' },
              },
              required: ['content', 'format', 'optimization', 'bestPractices', 'applicationReady'],
            },
            topRedFlags: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  title: { type: 'string' },
                  detail: { type: 'string' },
                  severity: { type: 'string', enum: ['critical', 'warning'] },
                  impactPoints: { type: 'number' },
                },
                required: ['title', 'detail', 'severity', 'impactPoints'],
              },
            },
            indianFlagsDetected: { type: 'array', items: { type: 'string' } },
            extractedSummary: { type: 'string' },
            detectedName: { type: 'string' },
            wordCount: { type: 'number' },
          },
          required: [
            'overallScore',
            'verdict',
            'pillars',
            'topRedFlags',
            'indianFlagsDetected',
            'extractedSummary',
            'detectedName',
            'wordCount',
          ],
        },
      },
    });

    const jsonStr = interaction.output_text?.trim();
    if (!jsonStr) {
      res.status(502).json({ error: 'Empty response while scanning resume.' });
      return;
    }

    res.json(JSON.parse(jsonStr));
  } catch (err) {
    console.error('Error in /api/resume/scan-guest:', err);
    const { status, message } = extractApiError(err);
    res.status(status).json({ error: message });
  }
});

app.post('/api/resume/agent-chat', async (req: Request, res: Response) => {
  try {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured. Please add it in Settings > Secrets.',
      });
      return;
    }

    const { message, resumeData, jobDescription, history } = req.body ?? {};
    const userPrompt = String(message || '').trim();
    if (!userPrompt) {
      res.status(400).json({ error: 'Please enter a command or question for the Resume Agent.' });
      return;
    }

    const recentHistory = Array.isArray(history)
      ? history
          .slice(-6)
          .map((h: { role?: string; text?: string }) => `${h.role === 'user' ? 'User' : 'Agent'}: ${String(h.text || '').slice(0, 400)}`)
          .join('\n')
      : '';

    const fullInput = [
      `You are the ResuAi Contextual Resume Agent inside an ATS-safe resume editor.`,
      `User Request: ${userPrompt.slice(0, 2000)}`,
      recentHistory ? `Recent Conversation:\n${recentHistory}` : '',
      jobDescription ? `Target Job Description:\n${String(jobDescription).slice(0, 6000)}` : '',
      `Current Resume JSON:\n${JSON.stringify(resumeData || {}, null, 2).slice(0, 14000)}`,
      `Rules:
- NEVER invent fake employers, numbers, dates, degrees, or skills.
- If the user asks to edit, tighten, rewrite, or tailor the resume, set shouldApplyUpdate=true and return the updated structured resume JSON preserving ids.
- If the user only asks a question/advice, set shouldApplyUpdate=false and keep updatedResume equal to current resume or omit meaningful changes.
- Keep your reply concise, direct, and grounded in Indian & global ATS best practices.`,
    ]
      .filter(Boolean)
      .join('\n\n');

    const interaction = await ai.interactions.create({
      model: MODEL_NAME,
      system_instruction: RESUAI_SYSTEM_INSTRUCTION,
      input: fullInput,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            reply: { type: 'string' },
            patchSummary: { type: 'string' },
            shouldApplyUpdate: { type: 'boolean' },
            updatedResume: RESUME_RESPONSE_SCHEMA.properties.structured,
          },
          required: ['reply', 'patchSummary', 'shouldApplyUpdate', 'updatedResume'],
        },
      },
    });

    const jsonStr = interaction.output_text?.trim();
    if (!jsonStr) {
      res.status(502).json({ error: 'Empty response from AI Resume Agent.' });
      return;
    }

    res.json(JSON.parse(jsonStr));
  } catch (err) {
    console.error('Error in /api/resume/agent-chat:', err);
    const { status, message } = extractApiError(err);
    res.status(status).json({ error: message });
  }
});

app.post('/api/resume/outreach', async (req: Request, res: Response) => {
  try {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured. Please add it in Settings > Secrets.',
      });
      return;
    }

    const { type, resumeData, jobDescription, companyName, roleTitle, recipientName, noticeDays, buyoutRequested, lastWorkingDay, managerName, tone } = req.body ?? {};
    const validType = String(type || 'referral');

    let prompt = '';
    if (validType === 'resignation') {
      prompt = `Write a formal, respectful Indian corporate resignation letter in clean natural English.
Candidate Name: ${String(resumeData?.contact?.fullName || '[Your Name]')}
Current Role: ${String(roleTitle || resumeData?.experience?.[0]?.role || '[Current Role]')}
Company: ${String(companyName || resumeData?.experience?.[0]?.company || '[Company Name]')}
Manager Name: ${String(managerName || 'Reporting Manager')}
Notice Period: ${Number(noticeDays) || 60} days
Preferred Last Working Day: ${String(lastWorkingDay || '[Date]')}
Buyout / Early Release Requested: ${buyoutRequested ? 'Yes — politely request early release / notice-period buyout option in line with company policy.' : 'No — willing to serve full notice period and complete smooth handover.'}
Return plain, ready-to-send email subject and body.`;
    } else if (validType === 'cover-letter') {
      prompt = `Write a crisp, high-conviction 220–260 word cover letter (no fluff, no "I am writing to express my keen interest") tailored for an Indian/global hiring manager.
Company: ${String(companyName || 'Target Company')}
Role: ${String(roleTitle || 'Target Role')}
Tone: ${String(tone || 'Direct & Analytical')}
Job Description:\n${String(jobDescription || '').slice(0, 6000)}
Candidate Resume JSON:\n${JSON.stringify(resumeData || {}).slice(0, 10000)}
Only reference real facts from the resume.`;
    } else if (validType === 'bullet-rewrite') {
      prompt = `Write 3 crisp, ATS-ready achievement bullet point variants for this role/context using strong action verbs and no personal pronouns. Never fabricate numbers; use [X%] placeholders if a metric is missing.
Role/Context: ${String(roleTitle || '')}
Notes / Current Bullet:\n${String(jobDescription || '').slice(0, 3000)}
Return a concise subject label and the 3 bullets separated by newlines inside body.`;
    } else if (validType === 'summary-rewrite') {
      prompt = `Write a crisp 2-3 sentence ATS-safe professional summary for this candidate tailored to the target role. No buzzwords ("dynamic", "rockstar", "passionate"), no personal pronouns.
Target Role: ${String(roleTitle || '')}
Tone: ${String(tone || 'Concise & Technical')}
Candidate Resume JSON:\n${JSON.stringify(resumeData || {}).slice(0, 10000)}
Target JD:\n${String(jobDescription || '').slice(0, 4000)}`;
    } else if (validType === 'cold-email') {
      prompt = `Write a short, direct cold email (under 130 words) to a hiring manager or founder based on the candidate's real resume and target JD. Include a clear subject line and low-friction ask.
Recipient: ${String(recipientName || 'Hiring Manager')}
Company: ${String(companyName || 'Target Company')}
Role: ${String(roleTitle || 'Target Role')}
Job Description:\n${String(jobDescription || '').slice(0, 6000)}
Candidate Resume JSON:\n${JSON.stringify(resumeData || {}).slice(0, 10000)}`;
    } else {
      prompt = `Write a sharp, polite LinkedIn Referral DM of STRICTLY around 55–65 words tailored to an engineer/manager at ${String(companyName || 'the target company')} for the ${String(roleTitle || 'open')} role.
Recipient First Name: ${String(recipientName || 'Hi')}
Job Description:\n${String(jobDescription || '').slice(0, 5000)}
Candidate Resume JSON:\n${JSON.stringify(resumeData || {}).slice(0, 10000)}
Rules: Keep it scannable, human, zero desperation, mention 1 concrete project/experience proof point from the resume, and end with a polite referral ask.`;
    }

    const interaction = await ai.interactions.create({
      model: MODEL_NAME,
      system_instruction: RESUAI_SYSTEM_INSTRUCTION,
      input: prompt,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            subject: { type: 'string' },
            body: { type: 'string' },
            wordCount: { type: 'number' },
            tip: { type: 'string' },
          },
          required: ['subject', 'body', 'wordCount', 'tip'],
        },
      },
    });

    const jsonStr = interaction.output_text?.trim();
    if (!jsonStr) {
      res.status(502).json({ error: 'Empty response while generating outreach draft.' });
      return;
    }

    res.json(JSON.parse(jsonStr));
  } catch (err) {
    console.error('Error in /api/resume/outreach:', err);
    const { status, message } = extractApiError(err);
    res.status(status).json({ error: message });
  }
});

app.post('/api/resume/mock-interview', async (req: Request, res: Response) => {
  try {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured. Please add it in Settings > Secrets.',
      });
      return;
    }

    const { action, resumeData, jobDescription, roleTitle, question, answer } = req.body ?? {};

    if (action === 'generate-questions') {
      const interaction = await ai.interactions.create({
        model: MODEL_NAME,
        system_instruction: RESUAI_SYSTEM_INSTRUCTION,
        input: `Generate 4 realistic interview questions (2 HR/Behavioral + 2 Technical/Role-specific) tailored specifically to this Indian/global candidate's resume and target role.
Target Role: ${String(roleTitle || 'Software / Product Role')}
Job Description:\n${String(jobDescription || '').slice(0, 5000)}
Resume JSON:\n${JSON.stringify(resumeData || {}).slice(0, 10000)}`,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              questions: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    id: { type: 'string' },
                    category: { type: 'string', enum: ['Behavioral', 'Technical', 'Project Deep Dive', 'Role Fit'] },
                    question: { type: 'string' },
                    intent: { type: 'string' },
                  },
                  required: ['id', 'category', 'question', 'intent'],
                },
              },
            },
            required: ['questions'],
          },
        },
      });

      const jsonStr = interaction.output_text?.trim();
      if (!jsonStr) {
        res.status(502).json({ error: 'Empty response while generating interview questions.' });
        return;
      }
      res.json(JSON.parse(jsonStr));
      return;
    }

    const trimmedAnswer = String(answer || '').trim();
    if (!trimmedAnswer) {
      res.status(400).json({ error: 'Write your answer before requesting evaluation.' });
      return;
    }

    const interaction = await ai.interactions.create({
      model: MODEL_NAME,
      system_instruction: RESUAI_SYSTEM_INSTRUCTION,
      input: `Evaluate this candidate's interview answer strictly and constructively. Score each dimension 0-100.
Question: ${String(question || '').slice(0, 1000)}
Candidate Answer: ${trimmedAnswer.slice(0, 4000)}
Target Role: ${String(roleTitle || '')}
Provide specific strengths, gaps, and a sharper sample phrasing grounded only in what they said.`,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            scores: {
              type: 'object',
              properties: {
                clarity: { type: 'number' },
                starStructure: { type: 'number' },
                confidence: { type: 'number' },
                technicalDepth: { type: 'number' },
              },
              required: ['clarity', 'starStructure', 'confidence', 'technicalDepth'],
            },
            overallScore: { type: 'number' },
            feedback: { type: 'string' },
            improvedAnswerHint: { type: 'string' },
          },
          required: ['scores', 'overallScore', 'feedback', 'improvedAnswerHint'],
        },
      },
    });

    const jsonStr = interaction.output_text?.trim();
    if (!jsonStr) {
      res.status(502).json({ error: 'Empty response while evaluating interview answer.' });
      return;
    }

    res.json(JSON.parse(jsonStr));
  } catch (err) {
    console.error('Error in /api/resume/mock-interview:', err);
    const { status, message } = extractApiError(err);
    res.status(status).json({ error: message });
  }
});

app.post('/api/resume/reddit-post', async (req: Request, res: Response) => {
  try {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured. Please add it in Settings > Secrets.',
      });
      return;
    }

    const {
      subreddit,
      angle,
      anonymize,
      customNote,
      resumeText,
      targetRole,
      overallScore,
      previousPost,
      chatInstruction,
    } = req.body ?? {};

    const cleanSub = String(subreddit || 'developersIndia').replace(/^r\//, '').trim() || 'developersIndia';
    const postAngle = String(angle || 'Resume Roast & ATS Feedback');
    const shouldAnonymize = anonymize !== false;

    const promptParts = [
      `Target Subreddit: r/${cleanSub}`,
      `Post Goal / Angle: ${postAngle}`,
      `Target Role: ${String(targetRole || 'Software / Product Role')}`,
      typeof overallScore === 'number' ? `Current ResuAi ATS Readiness Score: ${Math.round(overallScore)}/100` : '',
      `Anonymize Personal Info: ${shouldAnonymize ? 'YES — NEVER include full name, phone, email, LinkedIn, GitHub URLs, or street address. Use safe placeholders like [Tier-1 College] or [Fintech Startup] if helpful.' : 'NO — keep resume text as provided, still avoiding phone/email.'}`,
      customNote ? `User Context / Questions:\n${String(customNote).slice(0, 1200)}` : '',
      previousPost ? `Previous Draft to Revise:\nTitle: ${String(previousPost.title || '')}\nBody:\n${String(previousPost.bodyMarkdown || '').slice(0, 5000)}` : '',
      chatInstruction ? `User Chat Revision Request: ${String(chatInstruction).slice(0, 1000)}` : '',
      `Resume Content (strictly do NOT invent fake facts or numbers):\n${String(resumeText || '').slice(0, 12000)}`,
      `Write an authentic, humble, concise Reddit post matching the tone of r/${cleanSub} (avoid corporate buzzwords and promotional links). Also draft 2-3 realistic community critique comments tailored to this resume plus suggested OP replies.`,
    ].filter(Boolean);

    const interaction = await ai.interactions.create({
      model: MODEL_NAME,
      system_instruction: RESUAI_SYSTEM_INSTRUCTION,
      input: promptParts.join('\n\n'),
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            title: { type: 'string' },
            flairSuggestion: { type: 'string' },
            bodyMarkdown: { type: 'string' },
            agentMessage: { type: 'string' },
            prePostChecklist: {
              type: 'array',
              items: { type: 'string' },
            },
            sampleComments: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  authorLabel: { type: 'string' },
                  comment: { type: 'string' },
                  suggestedReply: { type: 'string' },
                },
                required: ['authorLabel', 'comment', 'suggestedReply'],
              },
            },
          },
          required: [
            'title',
            'flairSuggestion',
            'bodyMarkdown',
            'agentMessage',
            'prePostChecklist',
            'sampleComments',
          ],
        },
      },
    });

    const jsonStr = interaction.output_text?.trim();
    if (!jsonStr) {
      res.status(502).json({ error: 'Empty response while drafting Reddit post.' });
      return;
    }

    res.json(JSON.parse(jsonStr));
  } catch (err) {
    console.error('Error in /api/resume/reddit-post:', err);
    const { status, message } = extractApiError(err);
    res.status(status).json({ error: message });
  }
});

// --- Server Capability Status & Multi-Currency Billing (no secrets exposed) ---
type BillingCountryCode = 'IN' | 'US' | 'GB' | 'EU' | 'CA' | 'AU' | 'SG' | 'AE' | 'JP' | 'GL';
type PaidPlanId = 'plus' | 'pro' | 'lifetime';

interface ServerCountryBilling {
  currency: string;
  provider: 'razorpay' | 'stripe';
  multiplier: number; // 100 for cents/paise/pence/fils, 1 for zero-decimal JPY
  plans: {
    plus: { monthly: number; yearlyTotal: number };
    pro: { monthly: number; yearlyTotal: number };
    lifetime: number;
  };
}

const SERVER_BILLING_CATALOG: Record<BillingCountryCode, ServerCountryBilling> = {
  IN: {
    currency: 'INR',
    provider: 'razorpay',
    multiplier: 100,
    plans: {
      plus: { monthly: 499, yearlyTotal: 4188 },
      pro: { monthly: 899, yearlyTotal: 7548 },
      lifetime: 17999,
    },
  },
  US: {
    currency: 'USD',
    provider: 'stripe',
    multiplier: 100,
    plans: {
      plus: { monthly: 9, yearlyTotal: 72 },
      pro: { monthly: 15, yearlyTotal: 132 },
      lifetime: 199,
    },
  },
  GB: {
    currency: 'GBP',
    provider: 'stripe',
    multiplier: 100,
    plans: {
      plus: { monthly: 7, yearlyTotal: 60 },
      pro: { monthly: 12, yearlyTotal: 96 },
      lifetime: 159,
    },
  },
  EU: {
    currency: 'EUR',
    provider: 'stripe',
    multiplier: 100,
    plans: {
      plus: { monthly: 8, yearlyTotal: 72 },
      pro: { monthly: 14, yearlyTotal: 120 },
      lifetime: 179,
    },
  },
  CA: {
    currency: 'CAD',
    provider: 'stripe',
    multiplier: 100,
    plans: {
      plus: { monthly: 12, yearlyTotal: 96 },
      pro: { monthly: 20, yearlyTotal: 168 },
      lifetime: 269,
    },
  },
  AU: {
    currency: 'AUD',
    provider: 'stripe',
    multiplier: 100,
    plans: {
      plus: { monthly: 14, yearlyTotal: 120 },
      pro: { monthly: 23, yearlyTotal: 192 },
      lifetime: 299,
    },
  },
  SG: {
    currency: 'SGD',
    provider: 'stripe',
    multiplier: 100,
    plans: {
      plus: { monthly: 12, yearlyTotal: 96 },
      pro: { monthly: 20, yearlyTotal: 168 },
      lifetime: 269,
    },
  },
  AE: {
    currency: 'AED',
    provider: 'stripe',
    multiplier: 100,
    plans: {
      plus: { monthly: 33, yearlyTotal: 276 },
      pro: { monthly: 55, yearlyTotal: 468 },
      lifetime: 729,
    },
  },
  JP: {
    currency: 'JPY',
    provider: 'stripe',
    multiplier: 1,
    plans: {
      plus: { monthly: 1350, yearlyTotal: 11400 },
      pro: { monthly: 2250, yearlyTotal: 18960 },
      lifetime: 29900,
    },
  },
  GL: {
    currency: 'USD',
    provider: 'stripe',
    multiplier: 100,
    plans: {
      plus: { monthly: 9, yearlyTotal: 72 },
      pro: { monthly: 15, yearlyTotal: 132 },
      lifetime: 199,
    },
  },
};

const PLAN_LABELS: Record<PaidPlanId, string> = {
  plus: 'ResuAi Plus',
  pro: 'ResuAi Pro',
  lifetime: 'ResuAi Lifetime',
};

const SERVER_EUROZONE_ISOS = new Set([
  'AT', 'BE', 'CY', 'DE', 'EE', 'ES', 'FI', 'FR', 'GR', 'HR',
  'IE', 'IT', 'LT', 'LU', 'LV', 'MT', 'NL', 'PT', 'SI', 'SK',
]);

function detectRequestCountry(req: Request): BillingCountryCode | null {
  const headerCandidates = [
    req.get('cf-ipcountry'),
    req.get('x-vercel-ip-country'),
    req.get('x-appengine-country'),
    req.get('x-country-code'),
  ];
  for (const raw of headerCandidates) {
    if (!raw) continue;
    const iso = raw.trim().toUpperCase();
    if (iso === 'IN') return 'IN';
    if (iso === 'US') return 'US';
    if (iso === 'GB' || iso === 'UK') return 'GB';
    if (SERVER_EUROZONE_ISOS.has(iso) || iso === 'EU') return 'EU';
    if (iso === 'CA') return 'CA';
    if (iso === 'AU') return 'AU';
    if (iso === 'SG') return 'SG';
    if (iso === 'AE') return 'AE';
    if (iso === 'JP') return 'JP';
    if (/^[A-Z]{2}$/.test(iso) && iso !== 'ZZ' && iso !== 'XX') return 'GL';
  }
  return null;
}

function getSafeReturnBaseUrl(req: Request): string {
  const envUrl = process.env.APP_URL?.trim();
  if (envUrl && /^https?:\/\//i.test(envUrl) && !/MY_APP_URL/i.test(envUrl)) {
    return envUrl.replace(/\/+$/, '');
  }
  const host = req.get('x-forwarded-host') || req.get('host') || 'localhost:3000';
  const proto = req.get('x-forwarded-proto') === 'https' ? 'https' : req.protocol || 'http';
  const cleanHost = host.split(',')[0].trim();
  return `${proto}://${cleanHost}`;
}

function isBillingCountryCode(value: unknown): value is BillingCountryCode {
  return typeof value === 'string' && value in SERVER_BILLING_CATALOG;
}

function safeTimingEqualHex(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

app.get('/api/status', (_req: Request, res: Response) => {
  const aiConfigured = Boolean(process.env.GEMINI_API_KEY?.trim());
  const razorpayConfigured = Boolean(
    process.env.RAZORPAY_KEY_ID?.trim() && process.env.RAZORPAY_KEY_SECRET?.trim()
  );
  const stripeConfigured = Boolean(process.env.STRIPE_SECRET_KEY?.trim());
  res.json({
    aiConfigured,
    billingConfigured: razorpayConfigured || stripeConfigured,
    razorpayConfigured,
    stripeConfigured,
  });
});

app.get('/api/billing/catalog', (req: Request, res: Response) => {
  const razorpayConfigured = Boolean(
    process.env.RAZORPAY_KEY_ID?.trim() && process.env.RAZORPAY_KEY_SECRET?.trim()
  );
  const stripeConfigured = Boolean(process.env.STRIPE_SECRET_KEY?.trim());
  res.json({
    detectedCountry: detectRequestCountry(req),
    razorpayConfigured,
    stripeConfigured,
    supportedCountries: Object.keys(SERVER_BILLING_CATALOG),
  });
});

app.post('/api/billing/create-order', async (req: Request, res: Response) => {
  const { planId, billingCycle, countryCode } = req.body ?? {};
  if (planId !== 'plus' && planId !== 'pro' && planId !== 'lifetime') {
    res.status(400).json({ error: 'Invalid paid plan selected.' });
    return;
  }

  const typedPlanId: PaidPlanId = planId;
  const typedCountry: BillingCountryCode = isBillingCountryCode(countryCode) ? countryCode : 'IN';
  const cycle: 'monthly' | 'yearly' = billingCycle === 'monthly' ? 'monthly' : 'yearly';
  const countryBilling = SERVER_BILLING_CATALOG[typedCountry];
  const label = PLAN_LABELS[typedPlanId];

  const majorAmount =
    typedPlanId === 'lifetime'
      ? countryBilling.plans.lifetime
      : cycle === 'yearly'
      ? countryBilling.plans[typedPlanId].yearlyTotal
      : countryBilling.plans[typedPlanId].monthly;
  const unitAmount = Math.round(majorAmount * countryBilling.multiplier);

  if (countryBilling.provider === 'razorpay') {
    const keyId = process.env.RAZORPAY_KEY_ID?.trim();
    const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();
    if (!keyId || !keySecret) {
      res.status(503).json({
        configured: false,
        provider: 'razorpay',
        currency: countryBilling.currency,
        error: 'Razorpay keys are not configured yet. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in Settings > Secrets.',
      });
      return;
    }

    const receipt = `resuai_${typedPlanId}_${Date.now()}`.slice(0, 40);
    try {
      const auth = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
      const r = await fetch('https://api.razorpay.com/v1/orders', {
        method: 'POST',
        headers: {
          Authorization: `Basic ${auth}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: unitAmount,
          currency: 'INR',
          receipt,
          notes: { planId: typedPlanId, billingCycle: cycle, countryCode: typedCountry, product: label },
        }),
      });

      const data = (await r.json()) as { id?: string; amount?: number; currency?: string; error?: { description?: string } };
      if (!r.ok || !data.id) {
        res.status(r.status >= 400 ? r.status : 502).json({
          error: data?.error?.description || 'Failed to create Razorpay order.',
        });
        return;
      }

      res.json({
        configured: true,
        provider: 'razorpay',
        orderId: data.id,
        amount: data.amount ?? unitAmount,
        currency: data.currency ?? 'INR',
        keyId,
        planId: typedPlanId,
        billingCycle: cycle,
        countryCode: typedCountry,
        label,
      });
    } catch (err) {
      console.error('Error in /api/billing/create-order (razorpay):', err);
      res.status(502).json({ error: 'Could not reach Razorpay API.' });
    }
    return;
  }

  // International Checkout via Stripe
  const stripeKey = process.env.STRIPE_SECRET_KEY?.trim();
  if (!stripeKey) {
    res.status(503).json({
      configured: false,
      provider: 'stripe',
      currency: countryBilling.currency,
      error: 'Stripe keys are not configured yet. Add STRIPE_SECRET_KEY in Settings > Secrets for international checkout.',
    });
    return;
  }

  try {
    const baseUrl = getSafeReturnBaseUrl(req);
    const params = new URLSearchParams();
    params.set('mode', typedPlanId === 'lifetime' ? 'payment' : 'subscription');
    params.set('success_url', `${baseUrl}/?checkout=success&session_id={CHECKOUT_SESSION_ID}`);
    params.set('cancel_url', `${baseUrl}/?checkout=cancelled`);
    params.set('client_reference_id', `${typedPlanId}:${cycle}:${typedCountry}`);
    params.set('metadata[planId]', typedPlanId);
    params.set('metadata[billingCycle]', cycle);
    params.set('metadata[countryCode]', typedCountry);
    params.set('line_items[0][quantity]', '1');
    params.set('line_items[0][price_data][currency]', countryBilling.currency.toLowerCase());
    params.set('line_items[0][price_data][unit_amount]', String(unitAmount));
    params.set('line_items[0][price_data][product_data][name]', label);
    params.set(
      'line_items[0][price_data][product_data][description]',
      typedPlanId === 'lifetime'
        ? 'One-time payment — lifetime access to ResuAi Pro tools'
        : `${cycle === 'yearly' ? 'Annual' : 'Monthly'} subscription (${countryBilling.currency})`
    );
    if (typedPlanId !== 'lifetime') {
      params.set('line_items[0][price_data][recurring][interval]', cycle === 'yearly' ? 'year' : 'month');
    }

    const r = await fetch('https://api.stripe.com/v1/checkout/sessions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${stripeKey}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: params.toString(),
    });

    const data = (await r.json()) as {
      id?: string;
      url?: string;
      error?: { message?: string };
    };
    if (!r.ok || !data.id || !data.url) {
      res.status(r.status >= 400 ? r.status : 502).json({
        error: data?.error?.message || 'Failed to create Stripe Checkout session.',
      });
      return;
    }

    res.json({
      configured: true,
      provider: 'stripe',
      sessionId: data.id,
      checkoutUrl: data.url,
      amount: unitAmount,
      currency: countryBilling.currency,
      planId: typedPlanId,
      billingCycle: cycle,
      countryCode: typedCountry,
      label,
    });
  } catch (err) {
    console.error('Error in /api/billing/create-order (stripe):', err);
    res.status(502).json({ error: 'Could not reach Stripe API.' });
  }
});

app.get('/api/billing/verify-stripe-session', async (req: Request, res: Response) => {
  const stripeKey = process.env.STRIPE_SECRET_KEY?.trim();
  if (!stripeKey) {
    res.status(503).json({ verified: false, error: 'Stripe secret is not configured.' });
    return;
  }

  const sessionId = String(req.query.session_id || '').trim();
  if (!/^cs_(test|live)_[A-Za-z0-9_]+$/.test(sessionId)) {
    res.status(400).json({ verified: false, error: 'Invalid Stripe session identifier.' });
    return;
  }

  try {
    const r = await fetch(`https://api.stripe.com/v1/checkout/sessions/${sessionId}`, {
      headers: { Authorization: `Bearer ${stripeKey}` },
    });
    const session = (await r.json()) as {
      payment_status?: string;
      metadata?: { planId?: string; billingCycle?: string; countryCode?: string };
      currency?: string;
      error?: { message?: string };
    };
    if (!r.ok) {
      res.status(r.status).json({ verified: false, error: session?.error?.message || 'Could not verify session.' });
      return;
    }
    const paid = session.payment_status === 'paid';
    const planId = session.metadata?.planId;
    const cycle = session.metadata?.billingCycle === 'monthly' ? 'monthly' : 'yearly';
    res.json({
      verified: paid,
      planId: planId === 'plus' || planId === 'pro' || planId === 'lifetime' ? planId : 'plus',
      billingCycle: cycle,
      countryCode: isBillingCountryCode(session.metadata?.countryCode) ? session.metadata?.countryCode : 'US',
      currency: (session.currency || 'USD').toUpperCase(),
    });
  } catch (err) {
    console.error('Error verifying Stripe session:', err);
    res.status(502).json({ verified: false, error: 'Could not reach Stripe API.' });
  }
});

app.post('/api/billing/verify-payment', (req: Request, res: Response) => {
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();
  if (!keySecret) {
    res.status(503).json({ error: 'Razorpay secret is not configured.' });
    return;
  }

  const { razorpay_order_id, razorpay_payment_id, razorpay_signature, planId } = req.body ?? {};
  if (
    typeof razorpay_order_id !== 'string' ||
    typeof razorpay_payment_id !== 'string' ||
    typeof razorpay_signature !== 'string' ||
    !razorpay_order_id ||
    !razorpay_payment_id ||
    !razorpay_signature
  ) {
    res.status(400).json({ error: 'Missing payment verification fields.' });
    return;
  }

  const expected = crypto
    .createHmac('sha256', keySecret)
    .update(`${razorpay_order_id}|${razorpay_payment_id}`)
    .digest('hex');

  if (!safeTimingEqualHex(expected, razorpay_signature)) {
    res.status(400).json({ verified: false, error: 'Payment signature verification failed.' });
    return;
  }

  res.json({
    verified: true,
    planId: planId === 'plus' || planId === 'pro' || planId === 'lifetime' ? planId : 'plus',
    paymentId: razorpay_payment_id,
  });
});

app.post('/api/billing/webhook', (req: Request, res: Response) => {
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET?.trim();
  if (!webhookSecret) {
    res.status(503).json({ error: 'Razorpay webhook secret is not configured.' });
    return;
  }

  const signature = req.get('x-razorpay-signature') || '';
  const rawBody = (req as Request & { rawBody?: Buffer }).rawBody;
  if (!signature || !rawBody) {
    res.status(400).json({ error: 'Missing webhook signature or payload.' });
    return;
  }

  const expected = crypto
    .createHmac('sha256', webhookSecret)
    .update(rawBody)
    .digest('hex');

  if (!safeTimingEqualHex(expected, signature)) {
    res.status(401).json({ error: 'Invalid webhook signature.' });
    return;
  }

  const event = req.body?.event;
  console.log('Verified Razorpay webhook event:', typeof event === 'string' ? event : 'unknown');
  res.json({ received: true });
});

app.post('/api/billing/stripe-webhook', (req: Request, res: Response) => {
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET?.trim();
  if (!webhookSecret) {
    res.status(503).json({ error: 'Stripe webhook secret is not configured.' });
    return;
  }

  const sigHeader = req.get('stripe-signature') || '';
  const rawBody = (req as Request & { rawBody?: Buffer }).rawBody;
  if (!sigHeader || !rawBody) {
    res.status(400).json({ error: 'Missing Stripe webhook signature or payload.' });
    return;
  }

  const parts = Object.fromEntries(
    sigHeader.split(',').map((kv) => {
      const idx = kv.indexOf('=');
      return idx > 0 ? [kv.slice(0, idx).trim(), kv.slice(idx + 1).trim()] : ['', ''];
    })
  );
  const timestamp = parts.t;
  const v1Sig = parts.v1;
  const tsNum = Number(timestamp);
  if (!timestamp || !v1Sig || !Number.isFinite(tsNum) || Math.abs(Date.now() / 1000 - tsNum) > 300) {
    res.status(400).json({ error: 'Invalid or expired Stripe webhook timestamp.' });
    return;
  }

  const expected = crypto
    .createHmac('sha256', webhookSecret)
    .update(`${timestamp}.${rawBody.toString('utf8')}`)
    .digest('hex');

  if (!safeTimingEqualHex(expected, v1Sig)) {
    res.status(401).json({ error: 'Invalid Stripe webhook signature.' });
    return;
  }

  const eventType = req.body?.type;
  console.log('Verified Stripe webhook event:', typeof eventType === 'string' ? eventType : 'unknown');
  res.json({ received: true });
});

async function startServer() {
  const port = Number(process.env.PORT) || 3000;
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
        watch: process.env.DISABLE_HMR === 'true' ? null : undefined,
      },
      appType: 'spa',
    });

    // Vite 8 still calls transport.connect() in /@vite/client even when hmr/ws are false,
    // which causes an unhandled "WebSocket closed without opened." rejection in proxied iframes.
    app.get('/@vite/client', async (_req, res, next) => {
      try {
        const result = await vite.transformRequest('/@vite/client');
        if (!result?.code) {
          next();
          return;
        }
        const patched = result.code.replace(
          /transport\.connect\(createHMRHandler\(handleMessage\)\);/,
          '/* HMR disabled in server middleware mode */'
        );
        res.type('application/javascript').send(patched);
      } catch (err) {
        next(err);
      }
    });

    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`ResuAI server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
