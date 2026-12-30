import type { ExperienceItem, ResumeData } from '../types/resume';
import { createId } from './resumeUtils';

const HEADING_MAP: Array<{ section: string; regex: RegExp }> = [
  { section: 'summary', regex: /^(career\s+objective|objective|summary|professional\s+summary|profile|about\s+me)$/i },
  { section: 'skills', regex: /^(skills|technical\s+skills|core\s+competencies|tech\s+stack|technologies)$/i },
  { section: 'experience', regex: /^(experience|work\s+experience|professional\s+experience|employment|internships?)$/i },
  { section: 'projects', regex: /^(projects|academic\s+projects|key\s+projects|personal\s+projects)$/i },
  { section: 'education', regex: /^(education|academics|academic\s+background|qualifications)$/i },
  { section: 'certifications', regex: /^(certifications?|certificates?|courses|achievements?|awards|honors?)$/i },
  { section: 'declaration', regex: /^(declaration|personal\s+details|personal\s+information|biodata)$/i },
];

export function countIndianRedFlags(data: ResumeData): number {
  const m = data.indianMeta;
  if (!m) return 0;
  let count = 0;
  if (m.hasPhoto) count += 1;
  if (m.dateOfBirth?.trim()) count += 1;
  if (m.fathersName?.trim()) count += 1;
  if (m.maritalStatus?.trim()) count += 1;
  if (m.fullStreetAddress?.trim()) count += 1;
  if (m.declarationText?.trim()) count += 1;
  return count;
}

export function stripIndianRedFlags(data: ResumeData): ResumeData {
  return {
    ...data,
    indianMeta: {
      hasPhoto: false,
      dateOfBirth: '',
      fathersName: '',
      maritalStatus: '',
      fullStreetAddress: '',
      declarationText: '',
    },
  };
}

/**
 * Instant deterministic parser (< 5ms) turning raw resume text (.docx, .txt, or sample)
 * into structured ResumeData ready to edit on the A4/Letter canvas.
 */
export function parseRawTextToResume(rawText: string, fileName?: string): ResumeData {
  const text = rawText.replace(/\r/g, '').trim();
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);

  // Extract contact basics
  const emailMatch = text.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
  const phoneMatch = text.match(/(?:\+?\d{1,3}[\s-]?)?(?:\d[\s-]?){10,12}/);
  const linkedinMatch = text.match(/(?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\/[A-Za-z0-9_-]+/i);
  const githubMatch = text.match(/(?:https?:\/\/)?(?:www\.)?(?:github\.com\/[A-Za-z0-9_-]+(?:\S*)?)/i);

  // Detect Indian legacy biodata red flags
  const hasPhoto = /\b(photo\s*attached|passport\s*size\s*photo|profile\s*photo|headshot)\b/i.test(text);
  const dobMatch = text.match(/(?:date\s*of\s*birth|d\.?o\.?b\.?)\s*[:\-]?\s*([0-9]{1,2}[\/\-.][0-9]{1,2}[\/\-.][0-9]{2,4})/i);
  const fatherMatch = text.match(/father['’]?s?\s*name\s*[:\-]?\s*([^\n|]+)/i);
  const maritalMatch = text.match(/marital\s*status\s*[:\-]?\s*([^\n|]+)/i);
  const addressMatch = text.match(/(?:flat\s*no|h\.?\s*no|door\s*no|house\s*no|plot\s*no)[^\n]+/i);
  const declarationMatch = text.match(/i\s+hereby\s+declare[^\n]+/i);

  // Section splitting
  const sections: Record<string, string[]> = {
    header: [],
    summary: [],
    skills: [],
    experience: [],
    projects: [],
    education: [],
    certifications: [],
    declaration: [],
  };

  let currentSection = 'header';
  for (const line of lines) {
    const cleanHeading = line.replace(/[:\-_]+$/g, '').trim();
    const matched = HEADING_MAP.find((h) => h.regex.test(cleanHeading));
    if (matched) {
      currentSection = matched.section;
      continue;
    }
    sections[currentSection].push(line);
  }

  // Name guess: first short non-contact, non-bracket line
  const headerNameLine = sections.header.find(
    (l) =>
      !/@/.test(l) &&
      !/^\[.*\]$/.test(l) &&
      !/date\s*of\s*birth|father|marital|flat\s*no|email|phone/i.test(l) &&
      l.length >= 2 &&
      l.length <= 56
  );
  const fallbackName = fileName
    ? fileName.replace(/\.(pdf|docx|txt)$/i, '').replace(/[_-]+/g, ' ').trim()
    : 'Candidate Name';

  const fullName = headerNameLine
    ? headerNameLine
        .toLowerCase()
        .replace(/\b[a-z]/g, (ch) => ch.toUpperCase())
    : fallbackName;

  // Location guess
  let location = 'India';
  const placeMatch = text.match(/place\s*:\s*([A-Za-z\s]+)/i);
  const cityMatch = text.match(/\b(Bengaluru|Bangalore|Hyderabad|Mumbai|Pune|Chennai|Delhi|New Delhi|Noida|Gurugram|Gurgaon|Kolkata|Ahmedabad|Jaipur|London|New York|San Francisco|Singapore|Dubai|Toronto|Sydney)\b/i);
  if (cityMatch) {
    location = `${cityMatch[1]}, India`;
    if (/London|New York|San Francisco|Singapore|Dubai|Toronto|Sydney/i.test(cityMatch[1])) {
      location = cityMatch[1];
    }
  } else if (placeMatch) {
    location = `${placeMatch[1].trim()}, India`;
  }

  // Skills split
  const skillsRaw = sections.skills.join(', ').replace(/\s*,\s*/g, ', ').replace(/^,+|,+$/g, '');
  const skillTokens = skillsRaw.split(/[,|•·]/).map((s) => s.trim()).filter(Boolean);
  const toolKeywords = /git|docker|kubernetes|aws|gcp|azure|jira|postman|figma|excel|ms\s*office|datadog|sentry|linux|tableau|power\s*bi|github/i;
  const toolsList = skillTokens.filter((s) => toolKeywords.test(s));
  const techList = skillTokens.filter((s) => !toolKeywords.test(s));

  // Experience parsing
  const experience: ExperienceItem[] = [];
  let activeExp: ExperienceItem | null = null;
  for (const line of sections.experience) {
    const isBullet = /^[-•*–]\s*/.test(line);
    if (isBullet) {
      const bulletText = line.replace(/^[-•*–]\s*/, '').trim();
      if (!activeExp) {
        activeExp = {
          id: createId('exp'),
          role: 'Team Member / Intern',
          company: 'Organization',
          location,
          duration: 'Recent',
          type: 'full-time',
          bullets: [],
        };
        experience.push(activeExp);
      }
      if (bulletText) activeExp.bullets.push(bulletText);
    } else {
      const parts = line.split(/[—–|]/).map((p) => p.trim()).filter(Boolean);
      const role = parts[0] || line;
      const company = parts[1] || '';
      const durMatch = line.match(/\(([^)]+)\)|\b(20\d{2}\s*[–\-]\s*(?:Present|20\d{2}))\b/i);
      activeExp = {
        id: createId('exp'),
        role: role.replace(/\([^)]*\)/g, '').trim() || 'Role',
        company: company.replace(/\([^)]*\)/g, '').trim() || 'Company',
        location,
        duration: durMatch ? (durMatch[1] || durMatch[2]).trim() : 'Dates',
        type: /intern/i.test(role) ? 'internship' : 'full-time',
        bullets: [],
      };
      experience.push(activeExp);
    }
  }

  if (experience.length === 0) {
    experience.push({
      id: createId('exp'),
      role: 'Software / Business Role',
      company: 'Add Company Name',
      location,
      duration: '2024 – Present',
      type: 'full-time',
      bullets: [
        'Add 2–3 achievement bullets starting with strong action verbs and measurable outcomes.',
      ],
    });
  } else {
    experience.forEach((item) => {
      if (item.bullets.length === 0) {
        item.bullets.push('Describe what you built or improved and the measurable result.');
      }
    });
  }

  // Projects parsing
  const projects: ResumeData['projects'] = [];
  if (sections.projects.length > 0) {
    let activeProj: ResumeData['projects'][number] | null = null;
    for (const line of sections.projects) {
      if (/^[-•*–]\s*/.test(line)) {
        const b = line.replace(/^[-•*–]\s*/, '').trim();
        if (activeProj && b) activeProj.bullets.push(b);
      } else {
        const parts = line.split(/[—–|]/).map((p) => p.trim()).filter(Boolean);
        activeProj = {
          id: createId('proj'),
          title: parts[0] || line,
          techStack: parts[1] || '',
          duration: '',
          link: '',
          bullets: [],
        };
        projects.push(activeProj);
      }
    }
  }

  // Education parsing
  const education: ResumeData['education'] = [];
  for (const line of sections.education) {
    const scoreMatch = line.match(/(CGPA\s*[:\-]?\s*\d+(?:\.\d+)?(?:\s*\/\s*10)?|\d+(?:\.\d+)?\s*%|\d\.\d+\s*\/\s*4(?:\.0)?)/i);
    const yearMatch = line.match(/\b(19|20)\d{2}(?:\s*[–\-]\s*(?:20\d{2}|Present))?\b/);
    const parts = line.split(/[—–|]/).map((p) => p.trim()).filter(Boolean);
    education.push({
      id: createId('edu'),
      degree: parts[0] || line,
      institution: (parts[1] || '').replace(/\([^)]*\)/g, '').trim(),
      location,
      year: yearMatch ? yearMatch[0] : '',
      score: scoreMatch ? scoreMatch[1] : '',
    });
  }

  if (education.length === 0) {
    education.push({
      id: createId('edu'),
      degree: 'Degree / Program',
      institution: 'University / College Name',
      location,
      year: '',
      score: '',
    });
  }

  // Certifications parsing
  const certifications: ResumeData['certifications'] = sections.certifications
    .slice(0, 6)
    .map((line) => ({
      id: createId('cert'),
      title: line.replace(/^[-•*–]\s*/, '').trim(),
      issuer: '',
      year: '',
    }));

  const summary = sections.summary.join(' ').trim();
  const isFresher =
    /intern|fresher|202[4-7]|student|b\.?tech/i.test(text) &&
    experience.length <= 1;

  return {
    experienceLevel: isFresher ? 'fresher' : 'experienced',
    contact: {
      fullName,
      phone: phoneMatch ? phoneMatch[0].trim() : '',
      email: emailMatch ? emailMatch[0].trim() : '',
      linkedin: linkedinMatch ? linkedinMatch[0].replace(/^https?:\/\/(?:www\.)?/i, '') : '',
      portfolio: githubMatch ? githubMatch[0].replace(/^https?:\/\/(?:www\.)?/i, '') : '',
      location,
    },
    summary,
    skills: {
      technical: techList.join(', '),
      tools: toolsList.join(', '),
      soft: '',
    },
    experience: experience.slice(0, 8),
    projects: projects.slice(0, 6),
    education: education.slice(0, 4),
    certifications,
    indianMeta: {
      hasPhoto,
      dateOfBirth: dobMatch ? dobMatch[1].trim() : '',
      fathersName: fatherMatch ? fatherMatch[1].trim() : '',
      maritalStatus: maritalMatch ? maritalMatch[1].trim() : '',
      fullStreetAddress: addressMatch ? addressMatch[0].trim() : '',
      declarationText: declarationMatch ? declarationMatch[0].trim() : '',
    },
  };
}
