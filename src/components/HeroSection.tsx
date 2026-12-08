import { ArrowRight, Layers, MapPin, PhoneCall } from 'lucide-react';
import { useState } from 'react';
import type { HomeContent } from '../types/site';
import { DigitalRainCanvas } from './DigitalRainCanvas';
import { NexoraLogo } from './NexoraLogo';

interface HeroSectionProps {
  home: HomeContent;
  logoUrl: string;
  onPrimaryAction: (target: string) => void;
  onSecondaryAction: (target: string) => void;
}

export function HeroSection({
  home,
  logoUrl,
  onPrimaryAction,
  onSecondaryAction,
}: HeroSectionProps) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <section
      id="home"
      className="relative overflow-hidden bg-[#050E22] text-white min-h-[calc(100vh-4rem)] lg:min-h-screen flex items-center"
    >
      {/* Layered Futuristic Ambient Background */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_rgba(37,99,235,0.28),_transparent_55%),radial-gradient(ellipse_at_bottom_left,_rgba(14,165,233,0.18),_transparent_55%)] animate-gradient-drift"
      />
      <DigitalRainCanvas intensity="hero" />

      <div className="relative z-10 mx-auto w-full max-w-6xl px-5 sm:px-8 lg:px-12 py-12 lg:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Column: Brand, Headline, Subheading, CTAs */}
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-3.5">
              <NexoraLogo logoUrl={logoUrl} compact={true} darkSurface={true} size="lg" />
              <div className="min-w-0">
                <p className="font-display text-sm sm:text-base font-bold tracking-[0.14em] text-blue-300 uppercase">
                  {home.brandName}
                </p>
                {home.locationLabel && (
                  <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-300">
                    <MapPin className="h-3.5 w-3.5 text-cyan-400 shrink-0" />
                    <span>{home.locationLabel}</span>
                  </p>
                )}
              </div>
            </div>

            <h1 className="font-display text-[clamp(2.25rem,4.3vw,3.75rem)] font-extrabold leading-[1.08] tracking-tight text-white [text-wrap:balance]">
              {home.headline}
            </h1>

            <p className="max-w-2xl text-base sm:text-lg leading-relaxed text-slate-200">
              {home.subheading}
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                type="button"
                onClick={() => onPrimaryAction(home.primaryCtaTarget)}
                className="inline-flex min-h-[50px] items-center justify-center gap-2.5 rounded-xl bg-gradient-to-r from-blue-600 via-blue-500 to-cyan-500 px-7 py-3.5 text-sm sm:text-base font-bold tracking-wide text-white shadow-xl shadow-blue-950/60 hover:from-blue-500 hover:to-cyan-400 hover:-translate-y-0.5 transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 whitespace-nowrap"
              >
                <PhoneCall className="h-4 w-4 shrink-0" />
                <span>{home.primaryCtaText}</span>
                <ArrowRight className="h-4 w-4 shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => onSecondaryAction(home.secondaryCtaTarget)}
                className="inline-flex min-h-[50px] items-center justify-center gap-2.5 rounded-xl border border-blue-400/35 bg-blue-950/50 px-6 py-3.5 text-sm sm:text-base font-semibold text-blue-100 hover:bg-blue-900/60 hover:border-blue-300/60 transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 whitespace-nowrap"
              >
                <Layers className="h-4 w-4 text-cyan-400 shrink-0" />
                <span>{home.secondaryCtaText}</span>
              </button>
            </div>

            {/* Clean Typographic Capabilities Strip (Zero Pills) */}
            <div className="pt-4 border-t border-blue-900/60 flex flex-wrap items-center gap-x-3 gap-y-2 text-xs sm:text-[13px] text-blue-200/85">
              <span>Business Websites</span>
              <span aria-hidden="true" className="text-blue-500">·</span>
              <span>E-Commerce Platforms</span>
              <span aria-hidden="true" className="text-blue-500">·</span>
              <span>Custom Web Apps</span>
              <span aria-hidden="true" className="text-blue-500">·</span>
              <span>Local Koppa Support</span>
            </div>
          </div>

          {/* Right Column: Futuristic Visual Showcase */}
          <div className="lg:col-span-5">
            <div className="animate-float-gentle relative rounded-2xl border border-blue-400/25 bg-[#091834]/80 p-2.5 shadow-2xl shadow-blue-950/80">
              <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl bg-gradient-to-br from-[#0B1E42] via-[#0F2A5E] to-[#08132A]">
                {home.heroImageUrl && !imgFailed ? (
                  <img
                    src={home.heroImageUrl}
                    alt="NEXORA TECHNOLOGIES KOPPA Digital Solutions Showcase"
                    referrerPolicy="no-referrer"
                    onError={() => setImgFailed(true)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center p-6 text-center">
                    <NexoraLogo logoUrl={logoUrl} darkSurface={true} />
                    <p className="mt-3 text-sm text-blue-200">Modern Web &amp; Software Architecture</p>
                  </div>
                )}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#050E22]/60 via-transparent to-transparent"
                />
              </div>

              <div className="mt-3 flex items-center justify-between px-2 pb-1 text-xs text-blue-200/90">
                <span className="font-medium truncate">Responsive Web &amp; Digital Systems</span>
                <span className="font-mono text-cyan-300 shrink-0 tabular-nums">Koppa · Karnataka</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
