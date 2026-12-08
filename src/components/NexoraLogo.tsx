import { useState } from 'react';

export const DEFAULT_LOGO_URL =
  '/assets/aistudio/WhatsApp_Image_2026-12-07_at_6.01.22_PM_2f091f81.jpeg';

interface NexoraLogoProps {
  logoUrl?: string;
  compact?: boolean;
  darkSurface?: boolean;
  showSubtext?: boolean;
  size?: 'md' | 'lg';
}

export function NexoraLogo({
  logoUrl = '',
  compact = false,
  darkSurface = true,
  showSubtext = true,
  size = 'md',
}: NexoraLogoProps) {
  const [imgError, setImgError] = useState(false);

  const effectiveLogoUrl = logoUrl.trim() || DEFAULT_LOGO_URL;
  const showImage = Boolean(effectiveLogoUrl && !imgError);
  const boxClass = size === 'lg' ? 'h-14 w-14 rounded-2xl' : 'h-10 w-10 rounded-xl';
  const innerRadius = size === 'lg' ? 'rounded-[15px]' : 'rounded-[11px]';

  return (
    <div className="flex items-center gap-3 min-w-0">
      <div
        className={`relative flex ${boxClass} shrink-0 items-center justify-center bg-gradient-to-br from-blue-500 via-blue-600 to-cyan-400 p-[1px] shadow-md shadow-blue-950/40`}
      >
        <div
          className={`flex h-full w-full items-center justify-center ${innerRadius} bg-[#040B1A] overflow-hidden`}
        >
          {showImage ? (
            <img
              src={effectiveLogoUrl}
              alt="NEXORA TECHNOLOGIES KOPPA Logo"
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="h-full w-full object-cover"
            />
          ) : (
            <svg
              viewBox="0 0 40 40"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="h-7 w-7"
              aria-hidden="true"
            >
              <path
                d="M13 27V13L27 27V13"
                stroke="#FFFFFF"
                strokeWidth="2.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          )}
        </div>
      </div>

      {!compact && (
        <div className="flex flex-col min-w-0 leading-none">
          <span
            className={`font-display text-base font-extrabold tracking-tight truncate ${
              darkSurface ? 'text-white' : 'text-slate-900'
            }`}
          >
            NEXORA
          </span>
          {showSubtext && (
            <span
              className={`mt-1 text-[10px] font-semibold tracking-[0.16em] uppercase truncate ${
                darkSurface ? 'text-blue-300/90' : 'text-blue-700'
              }`}
            >
              Technologies Koppa
            </span>
          )}
        </div>
      )}
    </div>
  );
}
