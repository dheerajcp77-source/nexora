import { ArrowRight, Check } from 'lucide-react';
import type { PricingPackage } from '../types/site';

export function PricingSection({
  packages,
  onSelectPackage,
}: {
  packages: PricingPackage[];
  onSelectPackage: (pkgName: string) => void;
}) {
  return (
    <section
      id="pricing"
      className="bg-white py-16 lg:py-24 border-b border-slate-200"
    >
      <div className="mx-auto max-w-6xl px-5 sm:px-8 lg:px-12">
        <div className="max-w-2xl space-y-3 mb-12">
          <p className="text-xs font-bold tracking-[0.16em] text-blue-700 uppercase">
            Pricing / Packages
          </p>
          <h2 className="font-display text-[clamp(1.75rem,3vw,2.5rem)] font-bold leading-tight tracking-tight text-slate-900 [text-wrap:balance]">
            Flexible Packages Tailored to Your Requirements
          </h2>
          <p className="text-base text-slate-600 leading-relaxed">
            Every business has unique goals. Choose a starting scope below and contact NEXORA TECHNOLOGIES KOPPA for a transparent estimate.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7 items-stretch">
          {packages.map((pkg) => (
            <div
              key={pkg.id}
              className={`flex flex-col justify-between rounded-2xl p-7 transition-all duration-200 ${
                pkg.highlighted
                  ? 'border-2 border-blue-600 bg-gradient-to-b from-[#071530] to-[#0B1F44] text-white shadow-xl shadow-blue-950/20'
                  : 'border border-slate-200 bg-[#F8FAFF] text-slate-900 shadow-sm hover:border-blue-300 hover:shadow-lg'
              }`}
            >
              <div>
                <h3 className="font-display text-xl font-bold">{pkg.name}</h3>
                <div className="mt-4 pb-4 border-b border-current/15">
                  <p
                    className={`font-display text-2xl sm:text-3xl font-extrabold tabular-nums ${
                      pkg.highlighted ? 'text-cyan-300' : 'text-blue-700'
                    }`}
                  >
                    {pkg.price}
                  </p>
                </div>

                <p
                  className={`mt-4 text-sm leading-relaxed ${
                    pkg.highlighted ? 'text-slate-200' : 'text-slate-600'
                  }`}
                >
                  {pkg.description}
                </p>

                {pkg.features.length > 0 && (
                  <ul className="mt-6 space-y-3">
                    {pkg.features.map((feat, idx) => (
                      <li key={idx} className="flex items-start gap-2.5 text-sm">
                        <span
                          className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md ${
                            pkg.highlighted
                              ? 'bg-blue-500/30 text-cyan-300'
                              : 'bg-blue-100 text-blue-700'
                          }`}
                        >
                          <Check className="h-3.5 w-3.5" />
                        </span>
                        <span className={pkg.highlighted ? 'text-slate-100' : 'text-slate-700'}>
                          {feat}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="mt-8">
                <button
                  type="button"
                  onClick={() => onSelectPackage(pkg.name)}
                  className={`w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-bold transition-all whitespace-nowrap ${
                    pkg.highlighted
                      ? 'bg-gradient-to-r from-blue-500 to-cyan-500 text-white shadow-lg shadow-blue-950/40 hover:from-blue-400 hover:to-cyan-400'
                      : 'bg-gradient-to-r from-blue-600 to-blue-700 text-white hover:from-blue-500 hover:to-cyan-600'
                  }`}
                >
                  <span>{pkg.contactButtonText || 'Contact Now'}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
