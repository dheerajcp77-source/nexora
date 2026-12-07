import { useState } from 'react';

interface NexoraLogoProps {
  logoUrl?: string;
  compact?: boolean;
  darkSurface?: boolean;
  showSubtext?: boolean;
}

export function NexoraLogo({
  logoUrl = '',
  compact = false,
  darkSurface = true,
  showSubtext = true,
}: NexoraLogoProps) {
  const [imgError, setImgError] = useState(false);

  const showCustomImage = Boolean(logoUrl && !imgError);

  return (
    <div className="flex items-center gap-3 min-w-0">
      <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 via-blue-700 to-cyan-500 p-[1px] shadow-md shadow-blue-950/30">
        <div className="flex h-full w-full items-center justify-center rounded-[11px] bg-[#07142B] overflow-hidden">
          {showCustomImage ? (
            <img
              src={logoUrl}
              alt="NEXORA TECHNOLOGIES KOPPA Logo"
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="h-full w-full object-contain p-1"
            />
          ) : (
            <svg
              viewBox="0 0 40 40"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="h-7 w-7"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="nexoraMarkGrad" x1="4" y1="4" x2="36" y2="36" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#60A5FA" />
                  <stop offset="55%" stopColor="#2563EB" />
                  <stop offset="100%" stopColor="#38BDF8" />
                </linearGradient>
              </defs>
              <path
                d="M20 3L34.7 11.5V28.5L20 37L5.3 28.5V11.5L20 3Z"
                stroke="url(#nexoraMarkGrad)"
                strokeWidth="2"
                fill="rgba(37, 99, 235, 0.12)"
              />
              <path
                d="M13 27V13L27 27V13"
                stroke="#FFFFFF"
                strokeWidth="2.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle cx="13" cy="13" r="2" fill="#38BDF8" />
              <circle cx="27" cy="27" r="2" fill="#60A5FA" />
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
