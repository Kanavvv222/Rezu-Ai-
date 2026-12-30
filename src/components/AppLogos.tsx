import type { AiAppId } from '../types/resume';

interface LogoProps {
  className?: string;
}

/** Official-style OpenAI / ChatGPT swirling rosette mark */
export function ChatGptLogo({ className = 'h-6 w-6' }: LogoProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        fill="#FFFFFF"
        d="M22.282 9.821a5.985 5.985 0 0 0-.516-4.91 6.046 6.046 0 0 0-6.51-2.9A6.065 6.065 0 0 0 4.981 4.18a5.985 5.985 0 0 0-3.998 2.9 6.046 6.046 0 0 0 .743 7.097 5.98 5.98 0 0 0 .51 4.911 6.051 6.051 0 0 0 6.515 2.9A5.985 5.985 0 0 0 13.26 24a6.056 6.056 0 0 0 5.772-4.206 5.99 5.99 0 0 0 3.997-2.9 6.056 6.056 0 0 0-.747-7.073ZM13.26 22.43a4.476 4.476 0 0 1-2.876-1.04l.141-.081 4.779-2.758a.795.795 0 0 0 .392-.681v-6.737l2.02 1.168a.071.071 0 0 1 .038.052v5.583a4.504 4.504 0 0 1-4.494 4.494ZM3.6 18.304a4.47 4.47 0 0 1-.535-3.014l.142.085 4.783 2.759a.771.771 0 0 0 .78 0l5.843-3.369v2.332a.08.08 0 0 1-.033.062L9.74 19.95a4.5 4.5 0 0 1-6.14-1.646ZM2.34 7.896a4.485 4.485 0 0 1 2.366-1.973V11.6a.766.766 0 0 0 .388.676l5.815 3.355-2.02 1.168a.076.076 0 0 1-.071 0l-4.83-2.786A4.504 4.504 0 0 1 2.34 7.896Zm16.597 3.855-5.833-3.387L15.119 7.2a.076.076 0 0 1 .071 0l4.83 2.791a4.494 4.494 0 0 1-.676 8.105v-5.678a.79.79 0 0 0-.407-.667Zm2.01-3.023-.141-.085-4.774-2.782a.776.776 0 0 0-.785 0L9.409 9.23V6.897a.066.066 0 0 1 .028-.061l4.83-2.787a4.5 4.5 0 0 1 6.68 4.66Zm-12.64 4.135-2.02-1.164a.08.08 0 0 1-.038-.057V6.075a4.5 4.5 0 0 1 7.375-3.453l-.142.08-4.778 2.758a.795.795 0 0 0-.393.681Zm1.097-2.365 2.602-1.5 2.607 1.5v2.999l-2.597 1.5-2.607-1.5Z"
      />
    </svg>
  );
}

/** Official-style Anthropic Claude warm terracotta starburst mark */
export function ClaudeLogo({ className = 'h-6 w-6' }: LogoProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        fill="#D97757"
        d="m4.709 15.955 4.72-2.647.08-.23-.08-.128H9.2l-.79-.048-2.698-.073-2.339-.097-2.266-.122-.571-.121L0 11.784l.055-.352.48-.321.686.06 1.52.103 2.278.158 1.652.097 2.449.255h.389l.055-.157-.134-.098-.103-.097-2.358-1.596-2.552-1.688-1.336-.972-.724-.491-.364-.462-.158-1.008.656-.722.881.06.225.061.893.686 1.908 1.476 2.491 1.833.365.304.145-.103.019-.073-.164-.274-1.355-2.446-1.446-2.49-.644-1.032-.17-.619a2.97 2.97 0 0 1-.104-.729L6.283.134 6.696 0l.996.134.42.364.62 1.414 1.002 2.229 1.555 3.03.456.898.243.832.091.255h.158V9.01l.128-1.706.237-2.095.23-2.695.08-.76.376-.91.747-.492.584.28.48.685-.067.444-.286 1.851-.559 2.903-.364 1.942h.212l.243-.242.985-1.306 1.652-2.064.73-.82.85-.904.547-.431h1.033l.76 1.129-.34 1.166-1.064 1.347-.881 1.142-1.264 1.7-.79 1.36.073.11.188-.02 2.856-.606 1.543-.28 1.841-.315.833.388.091.395-.328.807-1.969.486-2.309.462-3.439.813-.042.03.049.061 1.549.146.662.036h1.622l3.02.225.79.522.474.638-.079.485-1.215.62-1.64-.389-3.829-.91-1.312-.329h-.182v.11l1.093 1.068 2.006 1.81 2.509 2.33.127.578-.322.455-.34-.049-2.205-1.657-.851-.747-1.926-1.62h-.128v.17l.444.649 2.345 3.521.122 1.08-.17.353-.608.213-.668-.122-1.374-1.925-1.415-2.167-1.143-1.943-.14.08-.674 7.254-.316.37-.729.28-.607-.461-.322-.747.322-1.476.389-1.924.315-1.53.286-1.9.17-.632-.012-.042-.14.018-1.434 1.967-2.18 2.945-1.726 1.845-.414.164-.717-.37.067-.662.401-.589 2.388-3.036 1.44-1.882.93-1.086-.006-.158h-.055L4.132 18.56l-1.13.146-.487-.456.061-.746.231-.243 1.908-1.312-.006.006Z"
      />
    </svg>
  );
}

/** Official Google Gemini four-point star mark */
export function GeminiLogo({ className = 'h-6 w-6' }: LogoProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="resuai-gemini-grad" x1="2" y1="2" x2="22" y2="22" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#4285F4" />
          <stop offset="50%" stopColor="#9B72CB" />
          <stop offset="100%" stopColor="#D96570" />
        </linearGradient>
      </defs>
      <path
        fill="url(#resuai-gemini-grad)"
        d="M12 1C12.3 7.2 16.8 11.7 23 12C16.8 12.3 12.3 16.8 12 23C11.7 16.8 7.2 12.3 1 12C7.2 11.7 11.7 7.2 12 1Z"
      />
    </svg>
  );
}

/** Official-style Perplexity geometric prism asterisk mark */
export function PerplexityLogo({ className = 'h-6 w-6' }: LogoProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <g stroke="#22B8CF" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 2.5v19" />
        <path d="M5.5 3.8 12 9.4l6.5-5.6" />
        <path d="M5.5 3.8v5.6" />
        <path d="M18.5 3.8v5.6" />
        <path d="M3.5 9.4h17v6.3h-4.5" />
        <path d="M3.5 15.7h4.5" />
        <path d="M12 9.4 5.5 15.5v4.7L12 14.3" />
        <path d="m12 9.4 6.5 6.1v4.7L12 14.3" />
      </g>
    </svg>
  );
}

/** Official-style Google NotebookLM concentric wave arch mark */
export function NotebookLmLogo({ className = 'h-6 w-6' }: LogoProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M2.5 17.5C2.5 11.15 6.75 6 12 6s9.5 5.15 9.5 11.5"
        stroke="#60A5FA"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      <path
        d="M5.8 17.5c0-4.25 2.78-7.7 6.2-7.7s6.2 3.45 6.2 7.7"
        stroke="#A78BFA"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      <path
        d="M9.1 17.5c0-2.1 1.3-3.8 2.9-3.8s2.9 1.7 2.9 3.8"
        stroke="#34D399"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** Official-style Cursor 3D isometric cube mark */
export function CursorLogo({ className = 'h-6 w-6' }: LogoProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M12 2.2 20.5 7.1v9.8L12 21.8 3.5 16.9V7.1L12 2.2Z"
        fill="#1E293B"
        stroke="#94A3B8"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <path d="M12 2.2 20.5 7.1 12 12 3.5 7.1 12 2.2Z" fill="#E2E8F0" />
      <path d="M12 12 20.5 7.1v9.8L12 21.8V12Z" fill="#94A3B8" />
      <path d="M12 12 3.5 7.1v9.8L12 21.8V12Z" fill="#475569" />
      <path d="m12 6.4 4.8 2.7-4.8 8.3-1.4-4.7-4.4-.9 5.8-5.4Z" fill="#0F172A" />
    </svg>
  );
}

/** Official Reddit Snoo logo mark */
export function RedditLogo({ className = 'h-6 w-6' }: LogoProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="11" fill="#FF4500" />
      <path
        fill="#FFFFFF"
        d="M18.67 12.1a1.55 1.55 0 0 0-2.62-1.1 7.6 7.6 0 0 0-3.75-1.12l.76-3.57 2.47.53a1.1 1.1 0 1 0 .16-.75l-2.77-.59a.38.38 0 0 0-.45.29l-.85 4a7.7 7.7 0 0 0-3.83 1.12 1.55 1.55 0 1 0-1.69 2.52 2.8 2.8 0 0 0-.04.45c0 2.31 2.75 4.19 6.13 4.19s6.13-1.88 6.13-4.19a2.8 2.8 0 0 0-.04-.46c.35-.28.58-.71.58-1.2a1.5 1.5 0 0 0 0-.12Zm-9.1 1.1a1.09 1.09 0 1 1 2.18 0 1.09 1.09 0 0 1-2.18 0Zm6 2.89a3.9 3.9 0 0 1-2.76.82 3.9 3.9 0 0 1-2.76-.82.32.32 0 0 1 .45-.45 3.3 3.3 0 0 0 2.31.64 3.3 3.3 0 0 0 2.31-.64.32.32 0 0 1 .45.45Zm-.19-1.8a1.09 1.09 0 1 1 0-2.18 1.09 1.09 0 0 1 0 2.18Z"
      />
    </svg>
  );
}

export function AiAppLogo({
  id,
  className = 'h-6 w-6',
}: {
  id: AiAppId;
  className?: string;
}) {
  switch (id) {
    case 'chatgpt':
      return <ChatGptLogo className={className} />;
    case 'claude':
      return <ClaudeLogo className={className} />;
    case 'gemini':
      return <GeminiLogo className={className} />;
    case 'perplexity':
      return <PerplexityLogo className={className} />;
    case 'notebooklm':
      return <NotebookLmLogo className={className} />;
    case 'cursor':
      return <CursorLogo className={className} />;
  }
}
