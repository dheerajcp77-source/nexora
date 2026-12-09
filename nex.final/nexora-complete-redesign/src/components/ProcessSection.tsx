import { ArrowRight, Compass, Layers3, Rocket } from 'lucide-react';

const steps = [
  { number: '01', title: 'Discover', text: 'We learn about your business, audience and goals before shaping the right digital direction.', icon: Compass },
  { number: '02', title: 'Design & build', text: 'The experience takes shape through thoughtful design, clear content and careful development.', icon: Layers3 },
  { number: '03', title: 'Launch & refine', text: 'We prepare your project for launch and make room for the next improvements as your needs grow.', icon: Rocket },
];

export function ProcessSection() {
  return (
    <section id="process" className="relative overflow-hidden border-y border-blue-400/10 bg-[#070f20] py-16 text-white lg:py-24">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_0%,rgba(37,99,235,.18),transparent_60%)]" />
      <div className="relative mx-auto max-w-6xl px-5 sm:px-8 lg:px-12">
        <div className="mb-12 max-w-2xl space-y-3">
          <p className="text-xs font-bold uppercase tracking-[.18em] text-cyan-300">A clear path forward</p>
          <h2 className="font-display text-[clamp(1.75rem,3vw,2.5rem)] font-bold leading-tight">From first idea to a confident launch.</h2>
          <p className="text-base leading-relaxed text-slate-300">A simple, collaborative process keeps your project focused at every step.</p>
        </div>
        <div className="grid gap-5 md:grid-cols-3">
          {steps.map(({ number, title, text, icon: Icon }, index) => (
            <article key={number} className="group relative rounded-2xl border border-blue-300/15 bg-white/[.035] p-6 backdrop-blur-sm transition duration-300 hover:-translate-y-1 hover:border-cyan-300/40 hover:bg-blue-400/[.07]">
              <div className="mb-8 flex items-center justify-between">
                <span className="font-mono text-xs tracking-widest text-cyan-300">{number} / 03</span>
                <Icon className="h-5 w-5 text-blue-300 transition group-hover:text-cyan-200" />
              </div>
              <h3 className="font-display text-xl font-bold">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-300">{text}</p>
              {index < steps.length - 1 && <ArrowRight aria-hidden="true" className="absolute -right-3 top-1/2 z-10 hidden h-6 w-6 -translate-y-1/2 text-blue-300/50 md:block" />}
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
