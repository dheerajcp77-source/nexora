import { ArrowDown, ArrowRight, MapPin, MoveUpRight, PhoneCall } from 'lucide-react';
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

export function HeroSection({ home, logoUrl, onPrimaryAction, onSecondaryAction }: HeroSectionProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const headlineWords = home.headline.trim().split(/\s+/);
  const accentWords = headlineWords.splice(Math.max(0, headlineWords.length - 2));

  return (
    <section id="home" className="nexora-hero relative isolate min-h-[calc(100svh-4rem)] overflow-hidden bg-[#030916] text-white lg:min-h-screen">
      <div aria-hidden="true" className="nexora-hero-glow pointer-events-none absolute inset-0" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-30 [background-image:linear-gradient(rgba(114,160,255,.08)_1px,transparent_1px),linear-gradient(90deg,rgba(114,160,255,.08)_1px,transparent_1px)] [background-size:72px_72px] [mask-image:linear-gradient(to_right,black,transparent_85%)]" />
      <DigitalRainCanvas intensity="hero" />

      <div className="relative z-10 mx-auto flex min-h-[calc(100svh-4rem)] max-w-[1440px] flex-col justify-center px-5 pb-14 pt-10 sm:px-8 lg:min-h-screen lg:px-14 lg:pb-20 lg:pt-16">
        <div className="mb-10 flex items-center justify-between gap-5 lg:mb-14">
          <div className="flex items-center gap-3">
            <NexoraLogo logoUrl={logoUrl} compact darkSurface size="lg" />
            <span className="hidden h-9 w-px bg-white/15 sm:block" />
            <div className="hidden sm:block">
              <p className="text-[11px] font-bold uppercase tracking-[.2em] text-blue-100">{home.brandName}</p>
              {home.locationLabel && <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-400"><MapPin className="h-3 w-3 text-cyan-300" />{home.locationLabel}</p>}
            </div>
          </div>
          <button type="button" onClick={() => onPrimaryAction(home.primaryCtaTarget)} className="hidden min-h-11 items-center gap-2 rounded-full border border-white/15 bg-white/[.04] px-5 text-xs font-bold tracking-wide text-white backdrop-blur transition hover:border-cyan-300/60 hover:bg-cyan-300/10 sm:inline-flex">
            LET'S TALK <MoveUpRight className="h-4 w-4 text-cyan-300" />
          </button>
        </div>

        <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-0">
          <div className="relative z-20 lg:col-span-7">
            <p className="mb-5 flex items-center gap-3 text-[11px] font-bold uppercase tracking-[.24em] text-cyan-200 sm:text-xs">
              <span className="h-px w-8 bg-cyan-300" /> Independent digital studio <span className="text-blue-400">/</span> Koppa
            </p>
            <h1 className="max-w-[900px] font-display text-[clamp(3rem,7.5vw,7.1rem)] font-extrabold uppercase leading-[.91] tracking-[-.065em] [text-wrap:balance]">
              <span className="block">{headlineWords.join(' ')}</span>
              <span className="nexora-hero-accent mt-1 block">{accentWords.join(' ')}</span>
            </h1>
            <p className="mt-7 max-w-xl text-base leading-7 text-blue-100/75 sm:text-lg sm:leading-8">{home.subheading}</p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <button type="button" onClick={() => onPrimaryAction(home.primaryCtaTarget)} className="group inline-flex min-h-[54px] items-center justify-center gap-3 rounded-full bg-[#246BFF] px-7 text-sm font-bold text-white shadow-[0_12px_45px_rgba(28,97,255,.4)] transition hover:-translate-y-0.5 hover:bg-[#3c7cff] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-200">
                <PhoneCall className="h-4 w-4" /><span>{home.primaryCtaText}</span><ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </button>
              <button type="button" onClick={() => onSecondaryAction(home.secondaryCtaTarget)} className="inline-flex min-h-[54px] items-center justify-center gap-2 rounded-full border border-white/15 bg-white/[.035] px-6 text-sm font-semibold text-blue-50 transition hover:border-blue-300/50 hover:bg-white/[.08] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-300">
                {home.secondaryCtaText}
              </button>
            </div>
          </div>

          <div className="relative min-h-[280px] lg:col-span-6 lg:-ml-10 lg:min-h-[590px]">
            <div aria-hidden="true" className="nexora-orbit nexora-orbit-one" />
            <div aria-hidden="true" className="nexora-orbit nexora-orbit-two" />
            <div className="nexora-visual relative z-10 mx-auto w-[min(100%,680px)] lg:absolute lg:right-[-8%] lg:top-1/2 lg:w-[min(58vw,760px)] lg:-translate-y-1/2">
              <div className="nexora-visual-frame relative aspect-[1.14/1] overflow-hidden rounded-[1.6rem] border border-blue-200/20 bg-[#0b1731] shadow-[0_40px_120px_rgba(0,0,0,.65)] sm:rounded-[2rem]">
                {home.heroImageUrl && !imgFailed ? (
                  <img src={home.heroImageUrl} alt="NEXORA digital experience showcase" referrerPolicy="no-referrer" onError={() => setImgFailed(true)} className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full items-center justify-center bg-[radial-gradient(circle_at_65%_35%,#245cb8,#09142d_64%)]"><NexoraLogo logoUrl={logoUrl} darkSurface /></div>
                )}
                <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-tr from-[#020817]/75 via-[#07152a]/10 to-cyan-300/10" />
                <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-5 p-5 sm:p-7">
                  <div><p className="text-[10px] font-bold uppercase tracking-[.2em] text-cyan-200">Digital experiences</p><p className="mt-1 font-display text-lg font-bold text-white sm:text-2xl">Made for what’s next.</p></div>
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-white/25 bg-black/20 text-white backdrop-blur"><MoveUpRight className="h-5 w-5" /></span>
                </div>
              </div>
              <div className="nexora-float-note absolute -bottom-4 left-3 rounded-xl border border-blue-200/20 bg-[#08152a]/90 px-4 py-3 shadow-xl backdrop-blur-md sm:-left-7 sm:px-5">
                <p className="text-[9px] font-bold uppercase tracking-[.19em] text-slate-400">Design <span className="mx-1 text-cyan-300">·</span> Build <span className="mx-1 text-cyan-300">·</span> Grow</p>
                <p className="mt-1 text-xs font-semibold text-white sm:text-sm">Websites &amp; digital solutions</p>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-16 flex items-end justify-between gap-6 border-t border-white/10 pt-5 lg:mt-20">
          <div className="flex flex-wrap gap-x-5 gap-y-2 text-[10px] font-semibold uppercase tracking-[.16em] text-blue-100/60 sm:text-xs">
            <span>Business websites</span><span>E-commerce</span><span>Custom web apps</span><span>Local support</span>
          </div>
          <button type="button" onClick={() => onSecondaryAction(home.secondaryCtaTarget)} aria-label="Explore our services" className="hidden shrink-0 items-center gap-2 text-[10px] font-bold uppercase tracking-[.18em] text-blue-100/60 transition hover:text-cyan-200 sm:flex">Scroll to explore <ArrowDown className="h-4 w-4" /></button>
        </div>
      </div>
    </section>
  );
}
