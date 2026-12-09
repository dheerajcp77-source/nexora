import { Check, MapPin } from 'lucide-react';
import { useState } from 'react';
import type { AboutContent } from '../types/site';
import { SubtleParticlesLayer } from './DigitalRainCanvas';

export function AboutSection({ about }: { about: AboutContent }) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <section
      id="about"
      className="relative overflow-hidden bg-[#F6F9FF] py-16 lg:py-24 border-b border-blue-100"
    >
      <SubtleParticlesLayer />

      <div className="relative z-10 mx-auto max-w-6xl px-5 sm:px-8 lg:px-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-stretch">
          {/* Left Studio Visual */}
          <div className="lg:col-span-5 flex">
            <div className="relative w-full overflow-hidden rounded-2xl border border-blue-200/80 bg-white shadow-lg shadow-blue-950/5">
              {about.imageUrl && !imgFailed ? (
                <img
                  src={about.imageUrl}
                  alt="NEXORA TECHNOLOGIES KOPPA Studio Workspace"
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className="h-full min-h-[280px] w-full object-cover"
                />
              ) : (
                <div className="flex h-full min-h-[280px] w-full flex-col items-center justify-center bg-gradient-to-br from-blue-900 to-slate-900 p-8 text-center text-white">
                  <MapPin className="h-10 w-10 text-cyan-400" />
                  <p className="mt-3 font-display text-lg font-bold">NEXORA TECHNOLOGIES KOPPA</p>
                  <p className="mt-1 text-sm text-blue-200">{about.locationText}</p>
                </div>
              )}
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/85 via-slate-950/40 to-transparent p-5 text-white">
                <p className="flex items-center gap-2 text-xs font-medium text-blue-200">
                  <MapPin className="h-4 w-4 text-cyan-400 shrink-0" />
                  <span>{about.locationText}</span>
                </p>
              </div>
            </div>
          </div>

          {/* Right Narrative */}
          <div className="lg:col-span-7 flex flex-col justify-center space-y-5">
            <p className="text-xs font-bold tracking-[0.16em] text-blue-700 uppercase">
              About Us
            </p>
            <h2 className="font-display text-[clamp(1.75rem,3vw,2.5rem)] font-bold leading-tight tracking-tight text-slate-900 [text-wrap:balance]">
              {about.title}
            </h2>
            {about.subtitle && (
              <p className="text-base sm:text-lg font-medium text-blue-900/90 leading-relaxed">
                {about.subtitle}
              </p>
            )}
            <p className="text-base text-slate-600 leading-relaxed max-w-2xl">
              {about.description}
            </p>
            {about.missionStatement && (
              <p className="text-base text-slate-600 leading-relaxed max-w-2xl">
                {about.missionStatement}
              </p>
            )}

            {about.highlights.length > 0 && (
              <div className="pt-4 border-t border-blue-200/70 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {about.highlights.map((item, idx) => (
                  <div key={idx} className="flex items-center gap-3 text-sm font-medium text-slate-800">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-blue-600 text-white">
                      <Check className="h-3.5 w-3.5" />
                    </span>
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
