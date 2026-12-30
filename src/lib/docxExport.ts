import {
  AlignmentType,
  BorderStyle,
  Document,
  HeadingLevel,
  Packer,
  Paragraph,
  TabStopPosition,
  TabStopType,
  TextRun,
} from 'docx';
import type { ResumeData, ResumeLayoutSettings } from '../types/resume';

/**
 * Generates a real vector-text Microsoft Word (.DOCX) file
 * matching the selected A4 (India) or Letter (US/Remote) dimensions and single-column ATS structure.
 */
export async function exportResumeToDocx(
  data: ResumeData,
  layout: ResumeLayoutSettings
): Promise<void> {
  const fontFamily = layout.font === 'serif' ? 'Georgia' : 'Calibri';
  const marginTwips =
    layout.margin === 'compact' ? 560 : layout.margin === 'relaxed' ? 920 : 720;

  // Page size in twips (1 inch = 1440 twips)
  const pageWidth = layout.paperSize === 'a4' ? 11906 : 12240;
  const pageHeight = layout.paperSize === 'a4' ? 16838 : 15840;
  const contentWidth = pageWidth - marginTwips * 2;

  const children: Paragraph[] = [];

  // Name Header
  children.push(
    new Paragraph({
      alignment: layout.template === 'harvard' || layout.template === 'executive'
        ? AlignmentType.CENTER
        : AlignmentType.LEFT,
      spacing: { after: 60 },
      children: [
        new TextRun({
          text: (data.contact.fullName || 'Your Name').toUpperCase(),
          bold: true,
          size: layout.template === 'compact' ? 28 : 34,
          font: fontFamily,
          color: '111111',
        }),
      ],
    })
  );

  // Contact line
  const contactParts = [
    data.contact.phone,
    data.contact.email,
    data.contact.linkedin,
    data.contact.portfolio,
    data.contact.location,
  ]
    .map((s) => s.trim())
    .filter(Boolean);

  if (contactParts.length > 0) {
    children.push(
      new Paragraph({
        alignment: layout.template === 'harvard' || layout.template === 'executive'
          ? AlignmentType.CENTER
          : AlignmentType.LEFT,
        spacing: { after: 160 },
        children: [
          new TextRun({
            text: contactParts.join('  |  '),
            size: 18,
            font: fontFamily,
            color: '4A4A46',
          }),
        ],
      })
    );
  }

  const addSectionHeading = (title: string) => {
    children.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_2,
        spacing: { before: 160, after: 80 },
        border:
          layout.divider === 'none'
            ? undefined
            : {
                bottom: {
                  color: '183B56',
                  space: 3,
                  style: layout.divider === 'double' ? BorderStyle.DOUBLE : BorderStyle.SINGLE,
                  size: 6,
                },
              },
        children: [
          new TextRun({
            text: title.toUpperCase(),
            bold: true,
            size: 20,
            font: fontFamily,
            color: '111111',
          }),
        ],
      })
    );
  };

  // Summary
  if (data.summary.trim()) {
    addSectionHeading('Professional Summary');
    children.push(
      new Paragraph({
        spacing: { after: 100 },
        children: [
          new TextRun({
            text: data.summary.trim(),
            size: 19,
            font: fontFamily,
            color: '222222',
          }),
        ],
      })
    );
  }

  // Skills
  const skillRows: Array<[string, string]> = [];
  if (data.skills.technical.trim()) skillRows.push(['Technical Skills: ', data.skills.technical.trim()]);
  if (data.skills.tools.trim()) skillRows.push(['Tools & Cloud: ', data.skills.tools.trim()]);
  if (data.skills.soft.trim()) skillRows.push(['Core Strengths: ', data.skills.soft.trim()]);

  if (skillRows.length > 0) {
    addSectionHeading('Skills');
    skillRows.forEach(([label, val]) => {
      children.push(
        new Paragraph({
          spacing: { after: 40 },
          children: [
            new TextRun({ text: label, bold: true, size: 19, font: fontFamily, color: '111111' }),
            new TextRun({ text: val, size: 19, font: fontFamily, color: '222222' }),
          ],
        })
      );
    });
  }

  // Experience
  const validExp = data.experience.filter((e) => e.role.trim() || e.company.trim());
  if (validExp.length > 0) {
    addSectionHeading(
      validExp.every((e) => e.type === 'internship') ? 'Internships' : 'Work Experience'
    );
    validExp.forEach((exp) => {
      children.push(
        new Paragraph({
          tabStops: [{ type: TabStopType.RIGHT, position: Math.min(TabStopPosition.MAX, contentWidth) }],
          spacing: { before: 80, after: 20 },
          children: [
            new TextRun({ text: exp.role || 'Role', bold: true, size: 20, font: fontFamily, color: '111111' }),
            new TextRun({ text: exp.company ? `  —  ${exp.company}` : '', size: 20, font: fontFamily, color: '333333' }),
            new TextRun({ text: `\t${exp.duration}`, size: 18, font: fontFamily, color: '4A4A46' }),
          ],
        })
      );
      if (exp.location.trim()) {
        children.push(
          new Paragraph({
            spacing: { after: 30 },
            children: [
              new TextRun({ text: exp.location.trim(), italics: true, size: 17, font: fontFamily, color: '555555' }),
            ],
          })
        );
      }
      exp.bullets
        .map((b) => b.trim())
        .filter(Boolean)
        .forEach((b) => {
          children.push(
            new Paragraph({
              bullet: { level: 0 },
              spacing: { after: 40 },
              children: [new TextRun({ text: b, size: 19, font: fontFamily, color: '222222' })],
            })
          );
        });
    });
  }

  // Projects
  const validProjects = data.projects.filter((p) => p.title.trim());
  if (validProjects.length > 0) {
    addSectionHeading('Projects');
    validProjects.forEach((proj) => {
      children.push(
        new Paragraph({
          tabStops: [{ type: TabStopType.RIGHT, position: Math.min(TabStopPosition.MAX, contentWidth) }],
          spacing: { before: 80, after: 30 },
          children: [
            new TextRun({ text: proj.title, bold: true, size: 20, font: fontFamily, color: '111111' }),
            new TextRun({
              text: proj.techStack ? `  |  ${proj.techStack}` : '',
              italics: true,
              size: 18,
              font: fontFamily,
              color: '4A4A46',
            }),
            new TextRun({ text: `\t${proj.duration}`, size: 18, font: fontFamily, color: '4A4A46' }),
          ],
        })
      );
      proj.bullets
        .map((b) => b.trim())
        .filter(Boolean)
        .forEach((b) => {
          children.push(
            new Paragraph({
              bullet: { level: 0 },
              spacing: { after: 40 },
              children: [new TextRun({ text: b, size: 19, font: fontFamily, color: '222222' })],
            })
          );
        });
    });
  }

  // Education
  const validEdu = data.education.filter((e) => e.degree.trim() || e.institution.trim());
  if (validEdu.length > 0) {
    addSectionHeading('Education');
    validEdu.forEach((edu) => {
      children.push(
        new Paragraph({
          tabStops: [{ type: TabStopType.RIGHT, position: Math.min(TabStopPosition.MAX, contentWidth) }],
          spacing: { before: 60, after: 20 },
          children: [
            new TextRun({ text: edu.degree, bold: true, size: 19, font: fontFamily, color: '111111' }),
            new TextRun({ text: `\t${edu.year}`, size: 18, font: fontFamily, color: '4A4A46' }),
          ],
        })
      );
      const subParts = [edu.institution, edu.location, edu.score].filter(Boolean);
      if (subParts.length > 0) {
        children.push(
          new Paragraph({
            spacing: { after: 50 },
            children: [new TextRun({ text: subParts.join('  ·  '), size: 18, font: fontFamily, color: '333333' })],
          })
        );
      }
    });
  }

  // Certifications
  const validCerts = data.certifications.filter((c) => c.title.trim());
  if (validCerts.length > 0) {
    addSectionHeading('Certifications & Achievements');
    validCerts.forEach((cert) => {
      const label = [cert.title, cert.issuer, cert.year].filter(Boolean).join(' — ');
      children.push(
        new Paragraph({
          bullet: { level: 0 },
          spacing: { after: 35 },
          children: [new TextRun({ text: label, size: 18, font: fontFamily, color: '222222' })],
        })
      );
    });
  }

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            size: { width: pageWidth, height: pageHeight },
            margin: {
              top: marginTwips,
              bottom: marginTwips,
              left: marginTwips,
              right: marginTwips,
            },
          },
        },
        children,
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  const baseName = (data.contact.fullName.trim() || 'resuai-resume')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${baseName || 'resume'}-${layout.paperSize}.docx`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
