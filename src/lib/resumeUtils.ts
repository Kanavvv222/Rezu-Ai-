import type { ResumeData } from '../types/resume';

export function createId(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 9)}`;
}

export function createEmptyResume(experienceLevel: 'fresher' | 'experienced' = 'fresher'): ResumeData {
  return {
    experienceLevel,
    contact: {
      fullName: '',
      phone: '',
      email: '',
      linkedin: '',
      portfolio: '',
      location: '',
    },
    summary: '',
    skills: {
      technical: '',
      tools: '',
      soft: '',
    },
    experience: [
      {
        id: createId('exp'),
        role: '',
        company: '',
        location: '',
        duration: '',
        type: experienceLevel === 'fresher' ? 'internship' : 'full-time',
        bullets: [''],
      },
    ],
    projects: [
      {
        id: createId('proj'),
        title: '',
        techStack: '',
        duration: '',
        link: '',
        bullets: [''],
      },
    ],
    education: [
      {
        id: createId('edu'),
        degree: '',
        institution: '',
        location: '',
        year: '',
        score: '',
      },
    ],
    certifications: [],
  };
}

export const SAMPLE_FRESHER_RESUME: ResumeData = {
  experienceLevel: 'fresher',
  contact: {
    fullName: 'Ananya Kulkarni',
    phone: '+91 98234 51092',
    email: 'ananya.kulkarni24@gmail.com',
    linkedin: 'linkedin.com/in/ananyakulkarni-dev',
    portfolio: 'github.com/ananyakulkarni',
    location: 'Pune, India',
  },
  summary:
    'Final-year Computer Engineering student with hands-on internship experience in React, Node.js, and SQL. Built full-stack academic and club projects focused on clean interfaces and reliable APIs.',
  skills: {
    technical: 'Java, JavaScript, TypeScript, React.js, Node.js, Express.js, SQL, PostgreSQL, HTML5, CSS3',
    tools: 'Git, GitHub, Postman, VS Code, Figma, Linux',
    soft: 'Problem Solving, Team Collaboration, Technical Documentation',
  },
  experience: [
    {
      id: 'exp-fresher-1',
      role: 'Software Engineering Intern',
      company: 'Kaveri Digital Systems',
      location: 'Pune, India',
      duration: 'May 2026 – Jul 2026',
      type: 'internship',
      bullets: [
        'I worked on the customer support dashboard in React and helped fix some slow table rendering issues so pages opened faster.',
        'I made REST APIs in Node.js and Express to fetch ticket filters and connected them with PostgreSQL queries.',
        'Participated in daily stand-ups and wrote API documentation in Postman for the QA team.',
      ],
    },
  ],
  projects: [
    {
      id: 'proj-fresher-1',
      title: 'Campus Placement Portal',
      techStack: 'React, Node.js, Express, PostgreSQL',
      duration: 'Jan 2026 – Apr 2026',
      link: 'github.com/ananyakulkarni/campus-placement',
      bullets: [
        'Built a web portal used by 120+ final-year classmates to browse eligibility criteria and apply for placement drives.',
        'Implemented role-based access for the Training & Placement cell to shortlist candidates and export CSV reports.',
      ],
    },
    {
      id: 'proj-fresher-2',
      title: 'Personal Expense Tracker',
      techStack: 'TypeScript, React, Chart.js, LocalStorage',
      duration: 'Sep 2025 – Nov 2025',
      link: 'github.com/ananyakulkarni/expense-ledger',
      bullets: [
        'Created a responsive web app to track monthly hostel and travel expenses across categories with clear monthly summaries.',
        'Added CSV export and recurring entry reminders to simplify monthly budgeting.',
      ],
    },
  ],
  education: [
    {
      id: 'edu-fresher-1',
      degree: 'B.E. in Computer Engineering',
      institution: 'Pune Institute of Computer Technology',
      location: 'Pune, India',
      year: '2023 – 2027',
      score: 'CGPA: 8.6 / 10',
    },
    {
      id: 'edu-fresher-2',
      degree: 'Higher Secondary Certificate (Class XII, Maharashtra Board)',
      institution: 'Fergusson Junior College',
      location: 'Pune, India',
      year: '2023',
      score: '92.4%',
    },
  ],
  certifications: [
    {
      id: 'cert-fresher-1',
      title: 'SQL (Intermediate) Certificate',
      issuer: 'HackerRank',
      year: '2026',
    },
    {
      id: 'cert-fresher-2',
      title: 'Finalist — Smart India Hackathon (College Internal Round)',
      issuer: 'PICT Innovation Cell',
      year: '2025',
    },
  ],
};

export const SAMPLE_EXPERIENCED_RESUME: ResumeData = {
  experienceLevel: 'experienced',
  contact: {
    fullName: 'Rohan Deshmukh',
    phone: '+91 98450 77214',
    email: 'rohan.deshmukh@outlook.in',
    linkedin: 'linkedin.com/in/rohandeshmukh-eng',
    portfolio: '',
    location: 'Bengaluru, India',
  },
  summary:
    'Backend Software Engineer with 3.5 years of experience building payment and merchant onboarding APIs using Node.js, TypeScript, and PostgreSQL. Focused on system reliability, clean database design, and reducing manual operations work for product and support teams.',
  skills: {
    technical: 'TypeScript, Node.js, Python, REST APIs, PostgreSQL, Redis, Microservices, Unit Testing',
    tools: 'Docker, AWS (EC2, S3, RDS), Git, GitHub Actions, Datadog, Jira, Postman',
    soft: 'Cross-functional Collaboration, Code Reviews, Mentoring',
  },
  experience: [
    {
      id: 'exp-pro-1',
      role: 'Software Development Engineer II',
      company: 'FinBridge Technologies',
      location: 'Bengaluru, India',
      duration: 'Aug 2024 – Present',
      type: 'full-time',
      bullets: [
        'Redesigned merchant KYC verification workflow using asynchronous queues and Redis caching, reducing average onboarding turnaround from 48 hours to 14 hours.',
        'Developed idempotent webhook retry handlers for UPI settlement callbacks, cutting reconciliation escalations for the operations team by 35%.',
        'Mentored two junior engineers through code reviews, API schema design discussions, and on-call troubleshooting guides.',
      ],
    },
    {
      id: 'exp-pro-2',
      role: 'Software Engineer',
      company: 'Narmada Cloud Solutions',
      location: 'Hyderabad, India',
      duration: 'Jun 2022 – Jul 2024',
      type: 'full-time',
      bullets: [
        'Built and maintained invoicing and GST report generation APIs supporting 180+ SME clients across India.',
        'Optimised slow PostgreSQL billing queries with composite indexes, lowering p95 report download latency from 6.2s to 1.4s.',
        'Automated weekly regression smoke checks in GitHub Actions to catch breaking schema changes before staging deployments.',
      ],
    },
  ],
  projects: [
    {
      id: 'proj-pro-1',
      title: 'OpenAPI Diff & Contract Checker',
      techStack: 'TypeScript, Node.js, GitHub Actions',
      duration: '2025',
      link: 'github.com/rohandeshmukh/openapi-guard',
      bullets: [
        'Built an internal CLI utility that flags breaking API response changes during pull requests before QA handoff.',
      ],
    },
  ],
  education: [
    {
      id: 'edu-pro-1',
      degree: 'B.Tech in Information Technology',
      institution: 'VIT Vellore',
      location: 'Vellore, India',
      year: '2018 – 2022',
      score: 'CGPA: 8.4 / 10',
    },
  ],
  certifications: [
    {
      id: 'cert-pro-1',
      title: 'AWS Certified Cloud Practitioner',
      issuer: 'Amazon Web Services',
      year: '2024',
    },
  ],
};

export const SAMPLE_JD_FRESHER = `Role: Graduate Software Engineer (Frontend / Full-Stack)
Location: Bengaluru / Pune (Hybrid)

Responsibilities:
- Build responsive web interfaces using React.js, TypeScript, and modern CSS.
- Develop and integrate REST APIs with Node.js, Express, and relational databases (SQL / PostgreSQL).
- Write clean, maintainable code and collaborate with QA and product teams during sprints.
- Debug performance bottlenecks and document API endpoints.

Requirements:
- Final-year B.E./B.Tech in CS/IT or related discipline.
- Strong foundation in Data Structures, JavaScript/TypeScript, and SQL.
- Familiarity with Git/GitHub and Postman.
- Academic projects or internship experience building web applications.`;

/**
 * Generates clean, ATS-friendly plain text strictly matching the 8-section Indian resume order.
 */
export function formatResumeToPlainText(data: ResumeData): string {
  const lines: string[] = [];

  // 1. Full Name
  const name = data.contact.fullName.trim();
  if (name) {
    lines.push(name.toUpperCase());
  }

  // 2. Contact Information
  const contactParts = [
    data.contact.phone.trim(),
    data.contact.email.trim(),
    data.contact.linkedin.trim(),
    data.contact.portfolio.trim(),
    data.contact.location.trim(),
  ].filter(Boolean);

  if (contactParts.length > 0) {
    lines.push(contactParts.join(' | '));
  }

  const addHeading = (title: string) => {
    if (lines.length > 0) lines.push('');
    lines.push(title.toUpperCase());
    lines.push('-'.repeat(title.length));
  };

  // 3. Professional Summary
  if (data.summary.trim()) {
    addHeading('Professional Summary');
    lines.push(data.summary.trim());
  }

  // 4. Skills
  const skillRows: string[] = [];
  if (data.skills.technical.trim()) skillRows.push(`Technical Skills: ${data.skills.technical.trim()}`);
  if (data.skills.tools.trim()) skillRows.push(`Tools: ${data.skills.tools.trim()}`);
  if (data.skills.soft.trim()) skillRows.push(`Soft Skills: ${data.skills.soft.trim()}`);
  if (skillRows.length > 0) {
    addHeading('Skills');
    lines.push(...skillRows);
  }

  // 5. Experience / Internships
  const validExp = data.experience.filter(
    (item) => item.role.trim() || item.company.trim() || item.bullets.some((b) => b.trim())
  );
  if (validExp.length > 0) {
    const hasOnlyInternships = validExp.every((item) => item.type === 'internship');
    addHeading(hasOnlyInternships ? 'Internships' : 'Experience');
    validExp.forEach((item, idx) => {
      if (idx > 0) lines.push('');
      const roleLine = [item.role.trim(), item.company.trim()].filter(Boolean).join(' — ');
      const metaLine = [item.duration.trim(), item.location.trim()].filter(Boolean).join(' | ');
      if (roleLine && metaLine) {
        lines.push(`${roleLine} (${metaLine})`);
      } else if (roleLine || metaLine) {
        lines.push(roleLine || metaLine);
      }
      item.bullets
        .map((b) => b.trim())
        .filter(Boolean)
        .forEach((bullet) => {
          lines.push(`- ${bullet}`);
        });
    });
  }

  // 6. Projects
  const validProjects = data.projects.filter(
    (item) => item.title.trim() || item.bullets.some((b) => b.trim())
  );
  if (validProjects.length > 0) {
    addHeading('Projects');
    validProjects.forEach((proj, idx) => {
      if (idx > 0) lines.push('');
      const titleParts = [proj.title.trim()];
      if (proj.techStack.trim()) titleParts.push(`[${proj.techStack.trim()}]`);
      if (proj.duration.trim()) titleParts.push(`(${proj.duration.trim()})`);
      lines.push(titleParts.filter(Boolean).join(' '));
      if (proj.link.trim()) {
        lines.push(`Link: ${proj.link.trim()}`);
      }
      proj.bullets
        .map((b) => b.trim())
        .filter(Boolean)
        .forEach((bullet) => {
          lines.push(`- ${bullet}`);
        });
    });
  }

  // 7. Education
  const validEdu = data.education.filter(
    (item) => item.degree.trim() || item.institution.trim()
  );
  if (validEdu.length > 0) {
    addHeading('Education');
    validEdu.forEach((edu) => {
      const main = [edu.degree.trim(), edu.institution.trim()].filter(Boolean).join(', ');
      const tail = [edu.location.trim(), edu.year.trim(), edu.score.trim()].filter(Boolean).join(' | ');
      lines.push(tail ? `${main} (${tail})` : main);
    });
  }

  // 8. Certifications / Achievements
  const validCerts = data.certifications.filter((item) => item.title.trim());
  if (validCerts.length > 0) {
    addHeading('Certifications & Achievements');
    validCerts.forEach((cert) => {
      const parts = [cert.title.trim(), cert.issuer.trim(), cert.year.trim()].filter(Boolean);
      lines.push(`- ${parts.join(' — ')}`);
    });
  }

  return lines.join('\n').trim();
}

export function formatRelativeDate(iso: string): string {
  try {
    const date = new Date(iso);
    return date.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return iso;
  }
}

export function countResumeWords(data: ResumeData): number {
  const text = formatResumeToPlainText(data);
  if (!text) return 0;
  return text.split(/\s+/).filter(Boolean).length;
}
