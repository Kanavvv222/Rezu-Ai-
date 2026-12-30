import type { ResumeData, ResumeLayoutSettings } from '../types/resume';
import { DEFAULT_LAYOUT } from '../lib/editorialData';

interface ResumeSheetProps {
  data: ResumeData;
  layout?: ResumeLayoutSettings;
  showPageGuide?: boolean;
  miniature?: boolean;
}

export function ResumeSheet({
  data,
  layout = DEFAULT_LAYOUT,
  showPageGuide = false,
  miniature = false,
}: ResumeSheetProps) {
  const { template, paperSize, font, margin, divider } = layout;

  const isCenteredHeader = template === 'harvard' || template === 'executive';
  const isCompact = template === 'compact';
  const isModern = template === 'modern';
  const isJakes = template === 'jakes';
  const isExecutive = template === 'executive';
  const isBold = template === 'bold';
  const isMinimalist = template === 'minimalist';
  const isAccent = template === 'accent';
  const isNeat = template === 'neat';

  const fontClass =
    template === 'harvard' || template === 'executive' || isNeat
      ? 'resume-font-serif'
      : font === 'serif'
      ? 'resume-font-serif'
      : 'resume-font-sans';

  const paddingClass = miniature
    ? 'p-3.5'
    : margin === 'compact'
    ? 'px-8 py-6 sm:px-9 sm:py-7'
    : margin === 'relaxed'
    ? 'px-12 py-10 sm:px-14 sm:py-11'
    : 'px-10 py-8 sm:px-11 sm:py-9';

  const paperAspect = paperSize === 'a4' ? 'max-w-[794px]' : 'max-w-[816px]';
  const pageHeightPx = paperSize === 'a4' ? 1122 : 1056;

  const dividerClass =
    divider === 'none' || isMinimalist
      ? 'border-b-0'
      : divider === 'double' || isExecutive
      ? 'border-b-[3px] border-double border-[#1E3A8A]'
      : isBold
      ? 'border-b-2 border-[#0F172A]'
      : isModern || isAccent
      ? 'border-b border-[#1E40AF]'
      : isNeat
      ? 'border-b border-[#CBD5E1]'
      : 'border-b border-[#0F172A]';

  const headingColor =
    isModern || isExecutive || isAccent
      ? 'text-[#1E40AF]'
      : isMinimalist
      ? 'text-[#475569]'
      : 'text-[#0F172A]';
  const baseTextSize = miniature
    ? 'text-[7px] leading-[1.32]'
    : isCompact
    ? 'text-[10.5px] leading-[1.38]'
    : 'text-[11.5px] leading-[1.45]';

  const sectionGap = miniature ? 'mt-2' : isCompact ? 'mt-3' : 'mt-4';

  const contactItems = [
    data.contact.phone.trim(),
    data.contact.email.trim(),
    data.contact.linkedin.trim(),
    data.contact.portfolio.trim(),
    data.contact.location.trim(),
  ].filter(Boolean);

  const validExp = data.experience.filter(
    (e) => e.role.trim() || e.company.trim() || e.bullets.some((b) => b.trim())
  );
  const validProjects = data.projects.filter(
    (p) => p.title.trim() || p.bullets.some((b) => b.trim())
  );
  const validEdu = data.education.filter(
    (e) => e.degree.trim() || e.institution.trim()
  );
  const validCerts = data.certifications.filter((c) => c.title.trim());

  const showProjectsBeforeExp = data.experienceLevel === 'fresher' && validProjects.length > 0;
  const legacy = data.indianMeta;
  const hasAnyLegacy =
    legacy &&
    (legacy.hasPhoto ||
      legacy.dateOfBirth?.trim() ||
      legacy.fathersName?.trim() ||
      legacy.maritalStatus?.trim() ||
      legacy.fullStreetAddress?.trim() ||
      legacy.declarationText?.trim());

  const renderExperience = () =>
    validExp.length > 0 && (
      <section className={sectionGap}>
        <h2
          className={`pb-0.5 font-bold uppercase tracking-[0.08em] ${headingColor} ${dividerClass} ${
            miniature ? 'text-[7px] mb-1' : isCompact ? 'text-[10px] mb-1.5' : 'text-[10.5px] mb-2'
          }`}
        >
          {validExp.every((e) => e.type === 'internship') ? 'Internships' : 'Experience'}
        </h2>
        <div className={miniature ? 'space-y-1.5' : isCompact ? 'space-y-2' : 'space-y-3'}>
          {validExp.map((exp) => (
            <div key={exp.id} className="print-avoid-break">
              <div className="flex items-baseline justify-between gap-2">
                <p className="font-bold text-[#111111]">
                  {exp.role || 'Role Title'}
                  {!isJakes && exp.company ? (
                    <span className="font-normal text-[#333333]"> — {exp.company}</span>
                  ) : null}
                </p>
                <span className="shrink-0 text-right font-mono text-[0.88em] text-[#4A4A46] tabular-nums">
                  {exp.duration}
                </span>
              </div>
              {(isJakes || exp.location) && (
                <div className="flex items-baseline justify-between gap-2 text-[#4A4A46] italic text-[0.94em]">
                  <span>{isJakes ? exp.company : ''}</span>
                  <span>{exp.location}</span>
                </div>
              )}
              <ul
                className={`list-disc space-y-0.5 text-[#222222] ${
                  miniature ? 'mt-0.5 pl-2.5' : 'mt-1 pl-4'
                }`}
              >
                {exp.bullets
                  .map((b) => b.trim())
                  .filter(Boolean)
                  .slice(0, miniature ? 2 : 20)
                  .map((bullet, idx) => (
                    <li key={idx}>{bullet}</li>
                  ))}
              </ul>
            </div>
          ))}
        </div>
      </section>
    );

  const renderProjects = () =>
    validProjects.length > 0 && (
      <section className={sectionGap}>
        <h2
          className={`pb-0.5 font-bold uppercase tracking-[0.08em] ${headingColor} ${dividerClass} ${
            miniature ? 'text-[7px] mb-1' : isCompact ? 'text-[10px] mb-1.5' : 'text-[10.5px] mb-2'
          }`}
        >
          Projects
        </h2>
        <div className={miniature ? 'space-y-1.5' : isCompact ? 'space-y-2' : 'space-y-2.5'}>
          {validProjects.slice(0, miniature ? 1 : 20).map((proj) => (
            <div key={proj.id} className="print-avoid-break">
              <div className="flex items-baseline justify-between gap-2">
                <p className="font-bold text-[#111111]">
                  {proj.title}
                  {proj.techStack && (
                    <span className="font-normal italic text-[#4A4A46]">
                      {' '}
                      | {proj.techStack}
                    </span>
                  )}
                </p>
                <span className="shrink-0 font-mono text-[0.88em] text-[#4A4A46] tabular-nums">
                  {proj.duration}
                </span>
              </div>
              {proj.link && !miniature && (
                <p className="text-[0.9em] text-[#183B56]">{proj.link}</p>
              )}
              <ul
                className={`list-disc space-y-0.5 text-[#222222] ${
                  miniature ? 'mt-0.5 pl-2.5' : 'mt-1 pl-4'
                }`}
              >
                {proj.bullets
                  .map((b) => b.trim())
                  .filter(Boolean)
                  .slice(0, miniature ? 1 : 20)
                  .map((bullet, idx) => (
                    <li key={idx}>{bullet}</li>
                  ))}
              </ul>
            </div>
          ))}
        </div>
      </section>
    );

  return (
    <div
      className={`resume-paper-sheet relative mx-auto w-full border border-[#DFDDD5] bg-white text-[#111111] ${paperAspect} ${fontClass} ${paddingClass} ${baseTextSize} ${
        paperSize === 'letter' ? 'print-letter-page' : ''
      }`}
    >
      {/* Automatic 1-page rule guide line for candidates under 3 years experience */}
      {showPageGuide && !miniature && (
        <div
          className="print-hide-guide pointer-events-none absolute inset-x-0 z-10 border-t border-dashed border-[#991B1B]/60"
          style={{ top: `${pageHeightPx}px` }}
          aria-hidden="true"
        >
          <span className="absolute right-3 -top-2.5 bg-[#FAF0F0] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[#991B1B]">
            1-Page Limit ({paperSize === 'a4' ? 'A4 · 297mm' : 'US Letter · 11in'})
          </span>
        </div>
      )}

      {/* Header */}
      <header
        className={`pb-2 ${
          isCenteredHeader ? 'text-center' : 'flex items-start justify-between gap-4 text-left'
        } ${
          isBold
            ? 'rounded-sm bg-[#0F172A] px-4 py-3 text-white'
            : isAccent
            ? 'border-l-4 border-[#1E40AF] pl-3 pb-2.5'
            : isModern
            ? 'border-b-2 border-[#1E40AF] pb-3'
            : isExecutive
            ? 'border-b border-[#CBD5E1] pb-3'
            : isNeat
            ? 'border-b border-[#CBD5E1] pb-2.5'
            : ''
        }`}
      >
        <div className={isCenteredHeader ? 'w-full' : 'min-w-0 flex-1'}>
          <h1
            className={`font-bold tracking-[-0.015em] ${
              isBold ? 'text-white uppercase tracking-[0.02em]' : 'text-[#0F172A]'
            } ${
              miniature
                ? 'text-[10.5px]'
                : isCompact
                ? 'text-[19px]'
                : isExecutive
                ? 'text-[24px] tracking-[0.04em] uppercase'
                : 'text-[22px]'
            }`}
          >
            {data.contact.fullName.trim() || 'Your Name'}
          </h1>
          {contactItems.length > 0 && (
            <p
              className={`mt-1 ${isBold ? 'text-slate-300' : 'text-[#475569]'} ${
                miniature ? 'text-[5.5px]' : 'text-[10.5px]'
              }`}
            >
              {contactItems.join('  ·  ')}
            </p>
          )}
          {legacy?.fullStreetAddress?.trim() && (
            <p className="mt-0.5 text-[9.5px] text-[#991B1B]">
              Address: {legacy.fullStreetAddress}
            </p>
          )}
        </div>

        {/* Rendered only when user explicitly toggles Indian red-flag demo photo */}
        {legacy?.hasPhoto && (
          <div className="flex h-16 w-14 shrink-0 flex-col items-center justify-center border border-[#991B1B] bg-[#FAF0F0] text-center font-mono text-[8px] text-[#991B1B]">
            <span>PHOTO</span>
            <span>(ATS RISK)</span>
          </div>
        )}
      </header>

      {/* Summary */}
      {data.summary.trim() && (
        <section className={sectionGap}>
          <h2
            className={`pb-0.5 font-bold uppercase tracking-[0.08em] ${headingColor} ${dividerClass} ${
              miniature ? 'text-[7px] mb-1' : isCompact ? 'text-[10px] mb-1' : 'text-[10.5px] mb-1.5'
            }`}
          >
            Summary
          </h2>
          <p className="text-[#222222]">
            {miniature ? `${data.summary.trim().slice(0, 115)}…` : data.summary.trim()}
          </p>
        </section>
      )}

      {/* Harvard places Education near the top for MBA/Finance/Campus */}
      {template === 'harvard' && validEdu.length > 0 && (
        <section className={sectionGap}>
          <h2
            className={`pb-0.5 font-bold uppercase tracking-[0.08em] ${headingColor} ${dividerClass} ${
              miniature ? 'text-[7px] mb-1' : 'text-[10.5px] mb-1.5'
            }`}
          >
            Education
          </h2>
          <div className="space-y-1.5">
            {validEdu.map((edu) => (
              <div key={edu.id} className="print-avoid-break">
                <div className="flex items-baseline justify-between gap-2">
                  <p className="font-bold text-[#111111]">{edu.institution}</p>
                  <span className="shrink-0 font-mono text-[0.88em] text-[#4A4A46] tabular-nums">
                    {edu.year}
                  </span>
                </div>
                <div className="flex items-baseline justify-between gap-2 text-[#222222]">
                  <span className="italic">{edu.degree}</span>
                  <span className="font-mono text-[0.88em] text-[#4A4A46] tabular-nums">
                    {edu.score}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {showProjectsBeforeExp ? (
        <>
          {renderProjects()}
          {renderExperience()}
        </>
      ) : (
        <>
          {renderExperience()}
          {renderProjects()}
        </>
      )}

      {/* Skills */}
      {(data.skills.technical.trim() || data.skills.tools.trim() || data.skills.soft.trim()) && (
        <section className={sectionGap}>
          <h2
            className={`pb-0.5 font-bold uppercase tracking-[0.08em] ${headingColor} ${dividerClass} ${
              miniature ? 'text-[7px] mb-1' : isCompact ? 'text-[10px] mb-1' : 'text-[10.5px] mb-1.5'
            }`}
          >
            Technical Skills
          </h2>
          <div className="space-y-0.5 text-[#222222]">
            {data.skills.technical.trim() && (
              <p>
                <span className="font-bold text-[#111111]">Languages &amp; Core: </span>
                {miniature ? data.skills.technical.slice(0, 62) : data.skills.technical}
              </p>
            )}
            {data.skills.tools.trim() && !miniature && (
              <p>
                <span className="font-bold text-[#111111]">Tools &amp; Cloud: </span>
                {data.skills.tools}
              </p>
            )}
            {data.skills.soft.trim() && !miniature && (
              <p>
                <span className="font-bold text-[#111111]">Practices: </span>
                {data.skills.soft}
              </p>
            )}
          </div>
        </section>
      )}

      {/* Education for all non-Harvard templates */}
      {template !== 'harvard' && validEdu.length > 0 && (
        <section className={sectionGap}>
          <h2
            className={`pb-0.5 font-bold uppercase tracking-[0.08em] ${headingColor} ${dividerClass} ${
              miniature ? 'text-[7px] mb-1' : isCompact ? 'text-[10px] mb-1' : 'text-[10.5px] mb-1.5'
            }`}
          >
            Education
          </h2>
          <div className="space-y-1.5">
            {validEdu.slice(0, miniature ? 1 : 10).map((edu) => (
              <div key={edu.id} className="print-avoid-break">
                <div className="flex items-baseline justify-between gap-2">
                  <p className="font-bold text-[#111111]">{edu.institution}</p>
                  <span className="shrink-0 font-mono text-[0.88em] text-[#4A4A46] tabular-nums">
                    {edu.year}
                  </span>
                </div>
                <div className="flex items-baseline justify-between gap-2 text-[#222222]">
                  <span>{edu.degree}</span>
                  <span className="font-mono text-[0.88em] font-medium text-[#111111] tabular-nums">
                    {edu.score}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Certifications */}
      {validCerts.length > 0 && !miniature && (
        <section className={sectionGap}>
          <h2
            className={`pb-0.5 font-bold uppercase tracking-[0.08em] ${headingColor} ${dividerClass} ${
              isCompact ? 'text-[10px] mb-1' : 'text-[10.5px] mb-1.5'
            }`}
          >
            Certifications &amp; Honors
          </h2>
          <ul className="space-y-0.5 text-[#222222]">
            {validCerts.map((cert) => (
              <li key={cert.id} className="flex items-baseline justify-between gap-2">
                <span>
                  <span className="font-semibold text-[#111111]">{cert.title}</span>
                  {cert.issuer ? ` — ${cert.issuer}` : ''}
                </span>
                <span className="font-mono text-[0.88em] text-[#4A4A46] tabular-nums">
                  {cert.year}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Indian Legacy Red-Flag preview (only shown if toggled on) */}
      {hasAnyLegacy && !miniature && (
        <section className="mt-4 border-t border-dashed border-[#991B1B]/50 pt-3 text-[10px] text-[#991B1B]">
          {(legacy?.dateOfBirth || legacy?.fathersName || legacy?.maritalStatus) && (
            <p className="mb-1">
              <span className="font-semibold">Personal Details (Flagged): </span>
              {[
                legacy.dateOfBirth ? `DOB: ${legacy.dateOfBirth}` : '',
                legacy.fathersName ? `Father's Name: ${legacy.fathersName}` : '',
                legacy.maritalStatus ? `Marital Status: ${legacy.maritalStatus}` : '',
              ]
                .filter(Boolean)
                .join('  ·  ')}
            </p>
          )}
          {legacy?.declarationText?.trim() && (
            <p className="italic">Declaration: {legacy.declarationText}</p>
          )}
        </section>
      )}
    </div>
  );
}
