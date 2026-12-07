import { ExternalLink, FolderKanban } from 'lucide-react';
import { useState } from 'react';
import { sanitizeHttpUrl } from '../lib/validation';
import type { ProjectItem } from '../types/site';

export function ProjectsSection({
  projects,
  onInquireSimilar,
}: {
  projects: ProjectItem[];
  onInquireSimilar: (projectName: string) => void;
}) {
  const [failedImages, setFailedImages] = useState<Record<number, boolean>>({});

  return (
    <section
      id="projects"
      className="relative overflow-hidden bg-gradient-to-b from-[#061024] via-[#091836] to-[#061126] py-16 lg:py-24 text-white"
    >
      {/* Subtle architectural grid pattern */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(59,130,246,0.08)_1px,transparent_1px),linear-gradient(to_bottom,rgba(59,130,246,0.08)_1px,transparent_1px)] bg-[size:48px_48px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_center,rgba(37,99,235,0.22),transparent_60%)]"
      />

      <div className="relative z-10 mx-auto max-w-6xl px-5 sm:px-8 lg:px-12">
        <div className="max-w-2xl space-y-3 mb-12">
          <p className="text-xs font-bold tracking-[0.16em] text-cyan-400 uppercase">
            Our Projects
          </p>
          <h2 className="font-display text-[clamp(1.75rem,3vw,2.5rem)] font-bold leading-tight tracking-tight text-white [text-wrap:balance]">
            Recent Digital Solutions &amp; Web Architecture
          </h2>
          <p className="text-base text-slate-300 leading-relaxed">
            Explore representative business websites, e-commerce platforms, and custom web experiences crafted with precision.
          </p>
        </div>

        {projects.length === 0 ? (
          <div className="rounded-2xl border border-blue-800/60 bg-blue-950/40 p-10 text-center text-slate-300">
            No projects are currently published. Add showcase projects from the Admin Panel.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
            {projects.map((project) => {
              const safeUrl = sanitizeHttpUrl(project.liveUrl);
              const showImg = Boolean(project.imageUrl && !failedImages[project.id]);

              return (
                <article
                  key={project.id}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-blue-800/60 bg-[#0A1937]/90 shadow-lg hover:border-cyan-400/60 hover:shadow-2xl hover:shadow-blue-900/40 transition-all duration-200"
                >
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#07132B]">
                    {showImg ? (
                      <img
                        src={project.imageUrl}
                        alt={project.name}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setFailedImages((prev) => ({ ...prev, [project.id]: true }))
                        }
                        className="h-full w-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                      />
                    ) : (
                      <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-blue-900/60 to-slate-900 p-6 text-center">
                        <FolderKanban className="h-10 w-10 text-cyan-400" />
                        <span className="mt-2 text-sm font-semibold text-blue-100">
                          {project.name}
                        </span>
                      </div>
                    )}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0A1937]/80 via-transparent to-transparent"
                    />
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-6">
                    <div>
                      <p className="text-xs font-medium text-cyan-300">
                        {project.category || 'Web Development'}
                      </p>
                      <h3 className="mt-1.5 font-display text-lg font-bold text-white">
                        {project.name}
                      </h3>
                      <p className="mt-2.5 text-sm leading-relaxed text-slate-300">
                        {project.description}
                      </p>
                    </div>

                    <div className="mt-6 pt-4 border-t border-blue-900/60 flex items-center justify-between gap-3">
                      {safeUrl ? (
                        <a
                          href={safeUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-semibold text-cyan-300 hover:text-white transition-colors"
                        >
                          <span>Visit Live Site</span>
                          <ExternalLink className="h-4 w-4" />
                        </a>
                      ) : (
                        <span className="text-xs text-slate-400">Custom Client Build</span>
                      )}

                      <button
                        type="button"
                        onClick={() => onInquireSimilar(project.name)}
                        className="inline-flex min-h-[40px] items-center justify-center rounded-lg bg-blue-600/25 border border-blue-500/40 px-3.5 py-2 text-xs font-semibold text-blue-100 hover:bg-blue-600 hover:text-white transition-colors whitespace-nowrap"
                      >
                        Request Similar
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
