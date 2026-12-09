import { Lock } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { buildInstagramUrl, buildTelUrl, buildWhatsAppUrl } from '../lib/validation';
import type { PublicSiteData } from '../types/site';
import { AboutSection } from './AboutSection';
import { ContactSection } from './ContactSection';
import { HeroSection } from './HeroSection';
import { NexoraLogo } from './NexoraLogo';
import { PricingSection } from './PricingSection';
import { ProjectsSection } from './ProjectsSection';
import { ProcessSection } from './ProcessSection';
import { ServicesSection } from './ServicesSection';
import { SidebarNav } from './SidebarNav';
import { WhyChooseSection } from './WhyChooseSection';

interface PublicSiteProps {
  siteData: PublicSiteData;
  onNavigateAdmin: () => void;
}

export function PublicSite({ siteData, onNavigateAdmin }: PublicSiteProps) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeHref, setActiveHref] = useState('#home');
  const [preselectedService, setPreselectedService] = useState('');
  const [cursorPos, setCursorPos] = useState<{ x: number; y: number } | null>(null);

  // Sync SEO title and meta description from database settings
  useEffect(() => {
    if (siteData.settings.siteTitle) {
      document.title = siteData.settings.siteTitle;
    }
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc && siteData.settings.metaDescription) {
      metaDesc.setAttribute('content', siteData.settings.metaDescription);
    }
  }, [siteData.settings.siteTitle, siteData.settings.metaDescription]);

  // Filter navigation items by enabled flag and section toggle
  const visibleNavItems = siteData.navigation.filter((item) => {
    if (!item.enabled) return false;
    const key = item.sectionKey as keyof typeof siteData.settings.sectionsEnabled;
    if (key in siteData.settings.sectionsEnabled) {
      return siteData.settings.sectionsEnabled[key];
    }
    return true;
  });

  // Scroll-spy for active sidebar highlight
  useEffect(() => {
    const sectionHrefs = visibleNavItems.map((i) => i.href);
    const onScroll = () => {
      const scrollY = window.scrollY + 140;
      let current = sectionHrefs[0] || '#home';
      for (const href of sectionHrefs) {
        if (!href.startsWith('#')) continue;
        const el = document.getElementById(href.slice(1));
        if (el && el.offsetTop <= scrollY) {
          current = href;
        }
      }
      setActiveHref(current);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, [visibleNavItems]);

  // Subtle mouse-following blue light on desktop
  useEffect(() => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion || window.innerWidth < 1024) return;
    const onMove = (e: MouseEvent) => {
      setCursorPos({ x: e.clientX, y: e.clientY });
    };
    window.addEventListener('mousemove', onMove, { passive: true });
    return () => window.removeEventListener('mousemove', onMove);
  }, []);

  const scrollToTarget = useCallback((target: string) => {
    if (!target) return;
    if (target.startsWith('#')) {
      const el = document.getElementById(target.slice(1));
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        setActiveHref(target);
      }
    } else if (target.startsWith('http://') || target.startsWith('https://')) {
      window.location.href = target;
    }
  }, []);

  const handleSelectServiceForContact = useCallback(
    (serviceTitle: string) => {
      setPreselectedService(serviceTitle);
      scrollToTarget('#contact');
    },
    [scrollToTarget]
  );

  const { sectionsEnabled } = siteData.settings;

  return (
    <div className="public-site min-h-screen bg-[#050b19] text-slate-100">
      {/* Subtle Desktop Mouse-Following Blue Glow */}
      {cursorPos && (
        <div
          aria-hidden="true"
          className="hidden lg:block pointer-events-none fixed inset-0 z-30 transition-opacity duration-300"
          style={{
            background: `radial-gradient(360px circle at ${cursorPos.x}px ${cursorPos.y}px, rgba(37, 99, 235, 0.07), transparent 65%)`,
          }}
        />
      )}

      <SidebarNav
        items={visibleNavItems}
        activeHref={activeHref}
        logoUrl={siteData.settings.logoUrl}
        ctaText={siteData.settings.sidebarCtaText || 'CONTACT NOW'}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        mobileOpen={mobileMenuOpen}
        onOpenMobile={() => setMobileMenuOpen(true)}
        onCloseMobile={() => setMobileMenuOpen(false)}
        onNavigate={scrollToTarget}
        onContactNow={() => scrollToTarget('#contact')}
      />

      {/* Main Content beside Sidebar */}
      <main
        className={`pt-16 lg:pt-0 transition-[padding] duration-200 ease-out ${
          sidebarCollapsed ? 'lg:pl-[84px]' : 'lg:pl-[264px]'
        }`}
      >
        {sectionsEnabled.home && (
          <HeroSection
            home={siteData.home}
            logoUrl={siteData.settings.logoUrl}
            onPrimaryAction={scrollToTarget}
            onSecondaryAction={scrollToTarget}
          />
        )}

        {sectionsEnabled.about && <AboutSection about={siteData.about} />}

        {sectionsEnabled.services && (
          <ServicesSection
            services={siteData.services}
            onSelectServiceForContact={handleSelectServiceForContact}
          />
        )}

        {sectionsEnabled.whyChooseUs && <WhyChooseSection items={siteData.whyChooseUs} />}

        {sectionsEnabled.projects && (
          <ProjectsSection
            projects={siteData.projects}
            onInquireSimilar={(projName) =>
              handleSelectServiceForContact(`Similar to ${projName}`)
            }
          />
        )}

        {sectionsEnabled.services && <ProcessSection />}

        {sectionsEnabled.pricing && (
          <PricingSection
            packages={siteData.pricing}
            onSelectPackage={(pkgName) =>
              handleSelectServiceForContact(`${pkgName} Package`)
            }
          />
        )}

        {sectionsEnabled.contact && (
          <ContactSection
            contact={siteData.contact}
            services={siteData.services}
            preselectedService={preselectedService}
          />
        )}

        {/* Quiet Footer */}
        <footer className="bg-[#050D1E] text-slate-300 border-t border-blue-950 py-10 px-5 sm:px-8 lg:px-12">
          <div className="mx-auto max-w-6xl flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="space-y-2">
              <NexoraLogo logoUrl={siteData.settings.logoUrl} darkSurface={true} />
              <p className="text-xs text-slate-400 max-w-md">
                {siteData.settings.footerTagline}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs sm:text-sm">
              <a
                href={buildTelUrl(siteData.contact.phone)}
                className="text-slate-300 hover:text-white transition-colors tabular-nums"
              >
                {siteData.contact.phone}
              </a>
              <a
                href={buildWhatsAppUrl(siteData.contact.whatsapp || siteData.contact.phone)}
                target="_blank"
                rel="noopener noreferrer"
                className="text-slate-300 hover:text-white transition-colors"
              >
                WhatsApp
              </a>
              <a
                href={buildInstagramUrl(
                  siteData.contact.instagramUrl || siteData.contact.instagramHandle
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="text-slate-300 hover:text-white transition-colors"
              >
                @{siteData.contact.instagramHandle}
              </a>
              <a
                href="/admin"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigateAdmin();
                }}
                className="inline-flex items-center gap-1.5 text-slate-400 hover:text-blue-300 transition-colors"
              >
                <Lock className="h-3.5 w-3.5" />
                <span>Admin</span>
              </a>
            </div>
          </div>

          <div className="mx-auto max-w-6xl mt-6 pt-5 border-t border-blue-950/80 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-slate-500">
            <p>
              © {new Date().getFullYear()} {siteData.contact.businessName}. All rights reserved.
            </p>
            <p>{siteData.contact.location}</p>
          </div>
        </footer>
      </main>
    </div>
  );
}
