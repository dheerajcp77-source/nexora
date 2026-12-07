import type { WhyChooseItem } from '../types/site';
import { DynamicIcon } from './IconMapper';

export function WhyChooseSection({ items }: { items: WhyChooseItem[] }) {
  return (
    <section
      id="why-choose-us"
      className="bg-[#F3F7FF] py-16 lg:py-24 border-b border-blue-100"
    >
      <div className="mx-auto max-w-6xl px-5 sm:px-8 lg:px-12">
        <div className="max-w-2xl space-y-3 mb-12">
          <p className="text-xs font-bold tracking-[0.16em] text-blue-700 uppercase">
            Why Choose Us
          </p>
          <h2 className="font-display text-[clamp(1.75rem,3vw,2.5rem)] font-bold leading-tight tracking-tight text-slate-900 [text-wrap:balance]">
            Built for Reliability, Clarity, and Long-Term Business Value
          </h2>
          <p className="text-base text-slate-600 leading-relaxed">
            Every project from NEXORA TECHNOLOGIES KOPPA follows proven engineering and UI/UX standards tailored to real customer needs.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {items.map((item) => (
            <div
              key={item.id}
              className="rounded-2xl border border-blue-100 bg-white p-6 shadow-sm hover:border-blue-400/70 hover:shadow-lg hover:shadow-blue-900/10 transition-all duration-200"
            >
              <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-700 border border-blue-100">
                <DynamicIcon name={item.iconName} className="h-5 w-5" />
              </div>
              <h3 className="font-display text-lg font-bold text-slate-900">
                {item.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                {item.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
