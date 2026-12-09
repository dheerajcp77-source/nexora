import { ArrowRight, ChevronLeft, ChevronRight, Menu, PhoneCall, X } from 'lucide-react';
import { useEffect } from 'react';
import type { NavItem } from '../types/site';
import { DynamicIcon } from './IconMapper';
import { NexoraLogo } from './NexoraLogo';

interface SidebarNavProps {
  items: NavItem[];
  activeHref: string;
  logoUrl: string;
  ctaText: string;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onOpenMobile: () => void;
  onCloseMobile: () => void;
  onNavigate: (href: string) => void;
  onContactNow: () => void;
}

export function SidebarNav({
  items,
  activeHref,
  logoUrl,
  ctaText,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onOpenMobile,
  onCloseMobile,
  onNavigate,
  onContactNow,
}: SidebarNavProps) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && mobileOpen) {
        onCloseMobile();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen, onCloseMobile]);

  const handleLinkClick = (href: string) => {
    onNavigate(href);
    onCloseMobile();
  };

  return (
    <>
      {/* Mobile Header Bar (compact, <= 64px) */}
      <header className="lg:hidden fixed top-0 inset-x-0 z-40 h-16 bg-[#07132A]/95 backdrop-blur-md border-b border-blue-900/50 px-4 flex items-center justify-between">
        <a
          href="#home"
          onClick={(e) => {
            e.preventDefault();
            handleLinkClick('#home');
          }}
          className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 rounded-lg"
          aria-label="NEXORA TECHNOLOGIES KOPPA Home"
        >
          <NexoraLogo logoUrl={logoUrl} darkSurface={true} showSubtext={true} />
        </a>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              onCloseMobile();
              onContactNow();
            }}
            className="hidden sm:inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-blue-600 to-blue-500 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:from-blue-500 hover:to-cyan-500 transition-all whitespace-nowrap shrink-0"
          >
            {ctaText}
          </button>
          <button
            type="button"
            onClick={onOpenMobile}
            aria-label="Open navigation menu"
            aria-expanded={mobileOpen}
            className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-blue-800/70 bg-blue-950/60 text-white hover:bg-blue-900/70 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
          >
            <Menu className="h-5 w-5" />
          </button>
        </div>
      </header>

      {/* Desktop Fixed/Collapsible Left Sidebar */}
      <aside
        aria-label="Primary Sidebar Navigation"
        className={`hidden lg:flex fixed inset-y-0 left-0 z-40 flex-col bg-[#061024] border-r border-blue-900/50 text-slate-200 transition-[width] duration-200 ease-out ${
          collapsed ? 'w-[84px]' : 'w-[264px]'
        }`}
      >
        {/* Top Logo + Collapse Toggle */}
        <div className="flex items-center justify-between px-4 h-20 border-b border-blue-900/40 shrink-0">
          <a
            href="#home"
            onClick={(e) => {
              e.preventDefault();
              handleLinkClick('#home');
            }}
            className="min-w-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 rounded-lg"
            aria-label="NEXORA TECHNOLOGIES KOPPA Home"
          >
            <NexoraLogo logoUrl={logoUrl} compact={collapsed} darkSurface={true} />
          </a>

          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={collapsed ? 'Expand sidebar navigation' : 'Collapse sidebar navigation'}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-blue-900/60 bg-blue-950/60 text-blue-200 hover:bg-blue-900/60 hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto px-3 py-5 space-y-1.5">
          {items.map((item) => {
            const isActive = activeHref === item.href;
            return (
              <a
                key={item.id}
                href={item.href}
                onClick={(e) => {
                  e.preventDefault();
                  handleLinkClick(item.href);
                }}
                title={collapsed ? item.label : undefined}
                aria-current={isActive ? 'page' : undefined}
                className={`group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 ${
                  collapsed ? 'justify-center px-2' : ''
                } ${
                  isActive
                    ? 'bg-blue-600/20 text-white border border-blue-500/40 shadow-sm shadow-blue-950/40'
                    : 'text-slate-300 border border-transparent hover:bg-blue-950/70 hover:text-white'
                }`}
              >
                <span
                  className={`shrink-0 transition-colors ${
                    isActive ? 'text-cyan-400' : 'text-blue-400 group-hover:text-cyan-300'
                  }`}
                >
                  <DynamicIcon name={item.iconName} className="h-[18px] w-[18px]" />
                </span>
                {!collapsed && <span className="truncate whitespace-nowrap">{item.label}</span>}
              </a>
            );
          })}
        </nav>

        {/* Bottom Prominent CONTACT NOW Button */}
        <div className="p-3.5 border-t border-blue-900/40 space-y-2.5 shrink-0">
          <button
            type="button"
            onClick={onContactNow}
            aria-label={ctaText}
            className={`w-full flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 via-blue-600 to-cyan-500 py-3 px-4 text-sm font-bold tracking-wide text-white shadow-lg shadow-blue-900/50 hover:from-blue-500 hover:to-cyan-400 hover:shadow-blue-500/30 transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${
              collapsed ? 'px-2' : ''
            }`}
          >
            <PhoneCall className="h-4 w-4 shrink-0" />
            {!collapsed && <span className="whitespace-nowrap">{ctaText}</span>}
            {!collapsed && <ArrowRight className="h-4 w-4 shrink-0" />}
          </button>

          {!collapsed && (
            <p className="text-[11px] text-center text-blue-300/75 truncate">
              Koppa, Karnataka · 9481033743
            </p>
          )}
        </div>
      </aside>

      {/* Mobile Sliding Navigation Drawer */}
      <div
        className={`lg:hidden fixed inset-0 z-50 transition-opacity duration-200 ${
          mobileOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
        aria-hidden={!mobileOpen}
      >
        <div
          className="absolute inset-0 bg-slate-950/75 backdrop-blur-sm"
          onClick={onCloseMobile}
        />
        <aside
          aria-label="Mobile Navigation Drawer"
          className={`relative flex h-full w-[290px] max-w-[85vw] flex-col bg-[#061024] text-white border-r border-blue-900/60 shadow-2xl transition-transform duration-200 ease-out ${
            mobileOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          <div className="flex items-center justify-between px-4 h-16 border-b border-blue-900/50 shrink-0">
            <NexoraLogo logoUrl={logoUrl} darkSurface={true} />
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close navigation menu"
              className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-blue-800/70 bg-blue-950/60 text-slate-200 hover:text-white hover:bg-blue-900/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1.5">
            {items.map((item) => {
              const isActive = activeHref === item.href;
              return (
                <a
                  key={item.id}
                  href={item.href}
                  onClick={(e) => {
                    e.preventDefault();
                    handleLinkClick(item.href);
                  }}
                  className={`flex min-h-[46px] items-center gap-3.5 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-blue-600/25 text-white border border-blue-500/40'
                      : 'text-slate-200 border border-transparent hover:bg-blue-950/70 hover:text-white'
                  }`}
                >
                  <DynamicIcon name={item.iconName} className="h-5 w-5 text-cyan-400 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </a>
              );
            })}
          </nav>

          <div className="p-4 border-t border-blue-900/50 space-y-3 shrink-0">
            <button
              type="button"
              onClick={() => {
                onCloseMobile();
                onContactNow();
              }}
              className="w-full min-h-[48px] flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-blue-900/50 hover:from-blue-500 hover:to-cyan-400 transition-all"
            >
              <PhoneCall className="h-4 w-4 shrink-0" />
              <span>{ctaText}</span>
              <ArrowRight className="h-4 w-4 shrink-0" />
            </button>
            <p className="text-xs text-center text-blue-300/80">
              Koppa, Karnataka · +91 9481033743
            </p>
          </div>
        </aside>
      </div>
    </>
  );
}
