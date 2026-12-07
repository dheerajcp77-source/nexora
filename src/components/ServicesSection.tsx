import { ArrowRight, CheckCircle2, PhoneCall, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { ServiceItem } from '../types/site';
import { DynamicIcon } from './IconMapper';

interface ServicesSectionProps {
  services: ServiceItem[];
  onSelectServiceForContact: (serviceTitle: string) => void;
}

export function ServicesSection({
  services,
  onSelectServiceForContact,
}: ServicesSectionProps) {
  const [selectedService, setSelectedService] = useState<ServiceItem | null>(null);
  const [failedImages, setFailedImages] = useState<Record<number, boolean>>({});

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedService(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <section
      id="services"
      className="relative overflow-hidden bg-white py-16 lg:py-24 border-b border-slate-200/80"
    >
      {/* Faint glowing vertical architectural lines */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(37,99,235,0.04)_1px,transparent_1px)] bg-[size:96px_100%]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-1/4 h-full w-px bg-gradient-to-b from-transparent via-blue-400/25 to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 right-1/3 h-full w-px bg-gradient-to-b from-transparent via-cyan-400/20 to-transparent"
      />

      <div className="relative z-10 mx-auto max-w-6xl px-5 sm:px-8 lg:px-12">
        <div className="max-w-2xl space-y-3 mb-12">
          <p className="text-xs font-bold tracking-[0.16em] text-blue-700 uppercase">
            Our Services
          </p>
          <h2 className="font-display text-[clamp(1.75rem,3vw,2.5rem)] font-bold leading-tight tracking-tight text-slate-900 [text-wrap:balance]">
            Modern Website &amp; Digital Solutions for Every Stage of Growth
          </h2>
          <p className="text-base text-slate-600 leading-relaxed">
            From local storefronts in Koppa to full-featured e-commerce platforms and custom web portals, choose the solution built around your business.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {services.map((service, index) => {
            const num = String(index + 1).padStart(2, '0');
            const hasImage = Boolean(service.imageUrl && !failedImages[service.id]);

            return (
              <article
                key={service.id}
                className="group flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm hover:border-blue-400/70 hover:shadow-xl hover:shadow-blue-900/10 hover:-translate-y-0.5 transition-all duration-200"
              >
                <div>
                  {hasImage ? (
                    <div className="mb-5 aspect-[16/9] w-full overflow-hidden rounded-xl border border-slate-100 bg-slate-50">
                      <img
                        src={service.imageUrl}
                        alt={service.title}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setFailedImages((prev) => ({ ...prev, [service.id]: true }))
                        }
                        className="h-full w-full object-cover"
                      />
                    </div>
                  ) : (
                    <div className="mb-5 flex items-center justify-between">
                      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-blue-700 text-white shadow-md shadow-blue-600/20 group-hover:from-blue-500 group-hover:to-cyan-500 transition-colors">
                        <DynamicIcon name={service.iconName} className="h-5 w-5" />
                      </div>
                      <span className="font-mono text-xs font-semibold text-blue-600/80 tabular-nums">
                        {num}.
                      </span>
                    </div>
                  )}

                  <h3 className="font-display text-lg font-bold text-slate-900 leading-snug">
                    {service.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                    {service.description}
                  </p>
                </div>

                <div className="mt-6 pt-4 border-t border-slate-100 flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setSelectedService(service)}
                    aria-label={`${service.learnMoreText} about ${service.title}`}
                    className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 transition-colors whitespace-nowrap"
                  >
                    <span>{service.learnMoreText}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onSelectServiceForContact(service.title)}
                    aria-label={`${service.contactText} for ${service.title}`}
                    className="flex-1 inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg bg-gradient-to-r from-blue-600 to-blue-700 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:from-blue-500 hover:to-cyan-600 transition-all whitespace-nowrap"
                  >
                    <PhoneCall className="h-3.5 w-3.5 shrink-0" />
                    <span>{service.contactText}</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </div>

      {/* Accessible Service Details Modal */}
      {selectedService && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="service-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm"
          onClick={() => setSelectedService(null)}
        >
          <div
            className="relative w-full max-w-lg rounded-2xl border border-blue-200 bg-white p-6 sm:p-7 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white">
                  <DynamicIcon name={selectedService.iconName} className="h-5 w-5" />
                </div>
                <h3
                  id="service-modal-title"
                  className="font-display text-xl font-bold text-slate-900"
                >
                  {selectedService.title}
                </h3>
              </div>

              <button
                type="button"
                onClick={() => setSelectedService(null)}
                aria-label="Close service details"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="mt-4 text-sm sm:text-base text-slate-600 leading-relaxed">
              {selectedService.description}
            </p>

            {selectedService.deliverables.length > 0 && (
              <div className="mt-5 pt-4 border-t border-slate-100">
                <p className="text-xs font-bold tracking-wider text-blue-700 uppercase mb-3">
                  Key Deliverables
                </p>
                <ul className="space-y-2.5">
                  {selectedService.deliverables.map((d, i) => (
                    <li key={i} className="flex items-start gap-2.5 text-sm text-slate-700">
                      <CheckCircle2 className="h-4 w-4 text-blue-600 shrink-0 mt-0.5" />
                      <span>{d}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="mt-6 flex flex-wrap items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setSelectedService(null)}
                className="min-h-[42px] rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  const title = selectedService.title;
                  setSelectedService(null);
                  onSelectServiceForContact(title);
                }}
                className="min-h-[42px] inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-blue-600 to-cyan-600 px-5 py-2 text-sm font-semibold text-white hover:from-blue-500 hover:to-cyan-500"
              >
                <span>{selectedService.contactText}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
