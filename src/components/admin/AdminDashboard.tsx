import {
  Compass,
  ExternalLink,
  FolderKanban,
  Home,
  Info,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  PhoneCall,
  Save,
  Settings,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import type {
  AboutContent,
  ContactInfo,
  HomeContent,
  WebsiteSettings,
} from '../../types/site';
import { NexoraLogo } from '../NexoraLogo';
import {
  type AdminSitePayload,
  adminDelete,
  adminPatch,
  fetchAdminSiteData,
  logoutAdmin,
  saveAdminSection,
} from './AdminApi';
import {
  NavigationManager,
  PricingManager,
  ProjectsManager,
  ServicesManager,
  WhyChooseManager,
} from './AdminListManagers';
import {
  ConfirmDeleteModal,
  ImageUploadField,
  ToastNotification,
} from './AdminUiHelpers';

type AdminTab =
  | 'overview'
  | 'home'
  | 'about'
  | 'services'
  | 'projects'
  | 'pricing'
  | 'contact'
  | 'navigation'
  | 'settings';

interface AdminDashboardProps {
  onLoggedOut: () => void;
  onViewLiveSite: () => void;
}

const ADMIN_TABS: Array<{ id: AdminTab; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'overview', label: 'Dashboard Overview', icon: LayoutDashboard },
  { id: 'home', label: 'Manage Home Page', icon: Home },
  { id: 'about', label: 'Manage About Us', icon: Info },
  { id: 'services', label: 'Manage Services', icon: Layers },
  { id: 'projects', label: 'Manage Projects', icon: FolderKanban },
  { id: 'pricing', label: 'Manage Pricing', icon: Tag },
  { id: 'contact', label: 'Manage Contact Information', icon: PhoneCall },
  { id: 'navigation', label: 'Manage Navigation', icon: Compass },
  { id: 'settings', label: 'Website Settings', icon: Settings },
];

export function AdminDashboard({ onLoggedOut, onViewLiveSite }: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [data, setData] = useState<AdminSitePayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [confirmState, setConfirmState] = useState<{
    open: boolean;
    title: string;
    description: string;
    onConfirm: () => Promise<void>;
  }>({
    open: false,
    title: '',
    description: '',
    onConfirm: async () => {},
  });

  // Section draft forms
  const [homeDraft, setHomeDraft] = useState<HomeContent | null>(null);
  const [aboutDraft, setAboutDraft] = useState<AboutContent | null>(null);
  const [aboutHighlightsText, setAboutHighlightsText] = useState('');
  const [contactDraft, setContactDraft] = useState<ContactInfo | null>(null);
  const [settingsDraft, setSettingsDraft] = useState<WebsiteSettings | null>(null);
  const [savingSection, setSavingSection] = useState(false);

  const showToast = useCallback((type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 4500);
  }, []);

  const loadData = useCallback(async () => {
    try {
      const payload = await fetchAdminSiteData();
      setData(payload);
      setHomeDraft(payload.home);
      setAboutDraft(payload.about);
      setAboutHighlightsText(payload.about.highlights.join('\n'));
      setContactDraft(payload.contact);
      setSettingsDraft(payload.settings);
    } catch (err) {
      const status = (err as { status?: number }).status;
      if (status === 401) {
        onLoggedOut();
        return;
      }
      showToast('error', err instanceof Error ? err.message : 'Failed to load admin data.');
    } finally {
      setLoading(false);
    }
  }, [onLoggedOut, showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleLogout = async () => {
    try {
      await logoutAdmin();
    } finally {
      onLoggedOut();
    }
  };

  const requestDelete = (title: string, description: string, action: () => Promise<void>) => {
    setConfirmState({
      open: true,
      title,
      description,
      onConfirm: async () => {
        try {
          await action();
        } catch (err) {
          showToast('error', err instanceof Error ? err.message : 'Delete failed.');
        } finally {
          setConfirmState((prev) => ({ ...prev, open: false }));
        }
      },
    });
  };

  if (loading || !data) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="rounded-2xl border border-slate-200 bg-white px-8 py-6 text-sm font-medium text-slate-600 shadow-sm">
          Loading NEXORA Admin Dashboard...
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      {/* Desktop Sidebar */}
      <aside
        aria-label="Admin Navigation Sidebar"
        className="hidden lg:flex fixed inset-y-0 left-0 z-30 w-[288px] flex-col bg-[#061024] text-slate-200 border-r border-blue-900/50"
      >
        <div className="flex h-20 items-center px-5 border-b border-blue-900/50">
          <NexoraLogo logoUrl={data.settings.logoUrl} darkSurface={true} />
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {ADMIN_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[13.5px] font-medium transition-colors ${
                  active
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-300 hover:bg-blue-950/70 hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="whitespace-nowrap">{tab.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-3.5 border-t border-blue-900/50 space-y-2">
          <button
            type="button"
            onClick={onViewLiveSite}
            className="w-full min-h-[40px] flex items-center justify-center gap-2 rounded-xl border border-blue-500/40 bg-blue-950/60 px-3 py-2 text-xs font-semibold text-blue-100 hover:bg-blue-900/70"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            <span>View Live Website</span>
          </button>

          <button
            type="button"
            onClick={handleLogout}
            className="w-full min-h-[40px] flex items-center justify-center gap-2 rounded-xl border border-red-400/30 bg-red-950/40 px-3 py-2 text-xs font-semibold text-red-200 hover:bg-red-900/60"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-slate-950/70"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="relative z-10 flex w-[280px] max-w-[85vw] flex-col bg-[#061024] text-white h-full">
            <div className="flex h-16 items-center justify-between px-4 border-b border-blue-900/50">
              <NexoraLogo logoUrl={data.settings.logoUrl} darkSurface={true} />
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                aria-label="Close admin menu"
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-blue-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
              {ADMIN_TABS.map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(tab.id);
                      setMobileNavOpen(false);
                    }}
                    className={`w-full min-h-[44px] flex items-center gap-3 rounded-xl px-3.5 py-2 text-left text-sm font-medium ${
                      active ? 'bg-blue-600 text-white' : 'text-slate-300 hover:bg-blue-950'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="p-4 border-t border-blue-900/50 space-y-2">
              <button
                type="button"
                onClick={onViewLiveSite}
                className="w-full min-h-[42px] rounded-xl border border-blue-500/40 bg-blue-950 px-4 py-2 text-xs font-semibold text-blue-100"
              >
                View Live Website
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="w-full min-h-[42px] rounded-xl bg-red-600/20 border border-red-400/30 px-4 py-2 text-xs font-semibold text-red-200"
              >
                Logout
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Workspace */}
      <div className="flex-1 lg:pl-[288px] flex flex-col min-w-0">
        <header className="sticky top-0 z-20 h-16 bg-white border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open admin menu"
              className="lg:hidden flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-700"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <p className="text-xs font-medium text-slate-500">NEXORA Admin</p>
              <h1 className="font-display text-base sm:text-lg font-bold text-slate-900 truncate">
                {ADMIN_TABS.find((t) => t.id === activeTab)?.label}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onViewLiveSite}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Live Website</span>
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100 whitespace-nowrap"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Logout</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-5 sm:p-8 max-w-5xl w-full mx-auto">
          {/* 1. OVERVIEW */}
          {activeTab === 'overview' && (
            <div className="space-y-8">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="rounded-2xl border border-slate-200 bg-white p-5">
                  <p className="text-xs font-semibold text-slate-500 uppercase">Services</p>
                  <p className="mt-2 font-display text-3xl font-extrabold text-blue-700 tabular-nums">
                    {data.services.length}
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-white p-5">
                  <p className="text-xs font-semibold text-slate-500 uppercase">Projects</p>
                  <p className="mt-2 font-display text-3xl font-extrabold text-blue-700 tabular-nums">
                    {data.projects.length}
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-white p-5">
                  <p className="text-xs font-semibold text-slate-500 uppercase">Packages</p>
                  <p className="mt-2 font-display text-3xl font-extrabold text-blue-700 tabular-nums">
                    {data.pricing.length}
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-white p-5">
                  <p className="text-xs font-semibold text-slate-500 uppercase">Inquiries</p>
                  <p className="mt-2 font-display text-3xl font-extrabold text-blue-700 tabular-nums">
                    {data.inquiries.length}
                  </p>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
                  <div>
                    <h2 className="font-display text-lg font-bold text-slate-900">
                      Customer Inquiries
                    </h2>
                    <p className="text-xs text-slate-500">
                      Leads submitted from the public Contact Us form.
                    </p>
                  </div>
                </div>

                {data.inquiries.length === 0 ? (
                  <div className="p-8 text-center text-sm text-slate-500">
                    No customer inquiries submitted yet.
                  </div>
                ) : (
                  <div className="divide-y divide-slate-200">
                    {data.inquiries.map((inq) => (
                      <div
                        key={inq.id}
                        className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2 text-sm">
                            <span className="font-bold text-slate-900">{inq.name}</span>
                            <span className="text-slate-400">·</span>
                            <span className="font-mono text-blue-700 tabular-nums">
                              {inq.phone}
                            </span>
                            <span className="text-slate-400">·</span>
                            <span className="text-slate-600">{inq.service}</span>
                          </div>
                          <p className="text-sm text-slate-600">{inq.message}</p>
                          <p className="text-xs text-slate-400 font-mono tabular-nums">
                            {inq.createdAt}
                          </p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <select
                            aria-label={`Status for ${inq.name}`}
                            value={inq.status}
                            onChange={async (e) => {
                              try {
                                await adminPatch(`/api/admin/inquiries/${inq.id}`, {
                                  status: e.target.value,
                                });
                                await loadData();
                                showToast('success', 'Inquiry status updated.');
                              } catch (err) {
                                showToast(
                                  'error',
                                  err instanceof Error ? err.message : 'Update failed.'
                                );
                              }
                            }}
                            className="min-h-[36px] rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-medium"
                          >
                            <option value="new">New</option>
                            <option value="contacted">Contacted</option>
                            <option value="archived">Archived</option>
                          </select>

                          <button
                            type="button"
                            onClick={() =>
                              requestDelete(
                                `Delete inquiry from "${inq.name}"?`,
                                'This inquiry record will be permanently deleted.',
                                async () => {
                                  await adminDelete(`/api/admin/inquiries/${inq.id}`);
                                  await loadData();
                                  showToast('success', 'Inquiry deleted.');
                                }
                              )
                            }
                            aria-label={`Delete inquiry from ${inq.name}`}
                            className="flex h-9 w-9 items-center justify-center rounded-lg border border-red-200 bg-red-50 text-red-700 hover:bg-red-100"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 2. HOME PAGE */}
          {activeTab === 'home' && homeDraft && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setSavingSection(true);
                try {
                  await saveAdminSection('home', homeDraft);
                  await loadData();
                  showToast('success', 'Home page updated.');
                } catch (err) {
                  showToast('error', err instanceof Error ? err.message : 'Save failed.');
                } finally {
                  setSavingSection(false);
                }
              }}
              className="rounded-2xl border border-slate-200 bg-white p-6 space-y-5"
            >
              <h2 className="font-display text-xl font-bold text-slate-900">Manage Home Page</h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-800 mb-1">
                    Brand Name
                  </label>
                  <input
                    type="text"
                    required
                    value={homeDraft.brandName}
                    onChange={(e) => setHomeDraft({ ...homeDraft, brandName: e.target.value })}
                    className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-800 mb-1">
                    Location Label
                  </label>
                  <input
                    type="text"
                    value={homeDraft.locationLabel}
                    onChange={(e) => setHomeDraft({ ...homeDraft, locationLabel: e.target.value })}
                    className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-800 mb-1">
                  Main Headline
                </label>
                <input
                  type="text"
                  required
                  value={homeDraft.headline}
                  onChange={(e) => setHomeDraft({ ...homeDraft, headline: e.target.value })}
                  className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-800 mb-1">
                  Subheading
                </label>
                <textarea
                  rows={3}
                  value={homeDraft.subheading}
                  onChange={(e) => setHomeDraft({ ...homeDraft, subheading: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-800 mb-1">
                    Primary Button Text
                  </label>
                  <input
                    type="text"
                    value={homeDraft.primaryCtaText}
                    onChange={(e) => setHomeDraft({ ...homeDraft, primaryCtaText: e.target.value })}
                    className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-800 mb-1">
                    Primary Button Link
                  </label>
                  <input
                    type="text"
                    value={homeDraft.primaryCtaTarget}
                    onChange={(e) =>
                      setHomeDraft({ ...homeDraft, primaryCtaTarget: e.target.value })
                    }
                    className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3.5 py-2 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-800 mb-1">
                    Secondary Button Text
                  </label>
                  <input
                    type="text"
                    value={homeDraft.secondaryCtaText}
                    onChange={(e) =>
                      setHomeDraft({ ...homeDraft, secondaryCtaText: e.target.value })
                    }
                    className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-800 mb-1">
                    Secondary Button Link
                  </label>
                  <input
                    type="text"
                    value={homeDraft.secondaryCtaTarget}
                    onChange={(e) =>
                      setHomeDraft({ ...homeDraft, secondaryCtaTarget: e.target.value })
                    }
                    className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3.5 py-2 text-sm font-mono"
                  />
                </div>
              </div>

              <ImageUploadField
                label="Hero Showcase Image"
                value={homeDraft.heroImageUrl}
                onChange={(url) => setHomeDraft({ ...homeDraft, heroImageUrl: url })}
                onError={(m) => showToast('error', m)}
                onSuccess={(m) => showToast('success', m)}
              />

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  disabled={savingSection}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
                >
                  <Save className="h-4 w-4" />
                  <span>{savingSection ? 'Saving...' : 'Save Home Page'}</span>
                </button>
              </div>
            </form>
          )}

          {/* 3. ABOUT US */}
          {activeTab === 'about' && aboutDraft && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setSavingSection(true);
                try {
                  const payload: AboutContent = {
                    ...aboutDraft,
                    highlights: aboutHighlightsText
                      .split('\n')
                      .map((s) => s.trim())
                      .filter(Boolean),
                  };
                  await saveAdminSection('about', payload);
                  await loadData();
                  showToast('success', 'About Us updated.');
                } catch (err) {
                  showToast('error', err instanceof Error ? err.message : 'Save failed.');
                } finally {
                  setSavingSection(false);
                }
              }}
              className="rounded-2xl border border-slate-200 bg-white p-6 space-y-5"
            >
              <h2 className="font-display text-xl font-bold text-slate-900">Manage About Us</h2>

              <div>
                <label className="block text-sm font-semibold text-slate-800 mb-1">
                  Section Title
                </label>
                <input
                  type="text"
                  required
                  value={aboutDraft.title}
                  onChange={(e) => setAboutDraft({ ...aboutDraft, title: e.target.value })}
                  className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-800 mb-1">Subtitle</label>
                <input
                  type="text"
                  value={aboutDraft.subtitle}
                  onChange={(e) => setAboutDraft({ ...aboutDraft, subtitle: e.target.value })}
                  className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-800 mb-1">
                  Main Description
                </label>
                <textarea
                  rows={4}
                  required
                  value={aboutDraft.description}
                  onChange={(e) => setAboutDraft({ ...aboutDraft, description: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-800 mb-1">
                  Mission / Additional Paragraph
                </label>
                <textarea
                  rows={3}
                  value={aboutDraft.missionStatement}
                  onChange={(e) =>
                    setAboutDraft({ ...aboutDraft, missionStatement: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-800 mb-1">
                  Location Label
                </label>
                <input
                  type="text"
                  value={aboutDraft.locationText}
                  onChange={(e) => setAboutDraft({ ...aboutDraft, locationText: e.target.value })}
                  className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-800 mb-1">
                  Key Highlights (one per line)
                </label>
                <textarea
                  rows={4}
                  value={aboutHighlightsText}
                  onChange={(e) => setAboutHighlightsText(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                />
              </div>

              <ImageUploadField
                label="About Studio Image"
                value={aboutDraft.imageUrl}
                onChange={(url) => setAboutDraft({ ...aboutDraft, imageUrl: url })}
                onError={(m) => showToast('error', m)}
                onSuccess={(m) => showToast('success', m)}
              />

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  disabled={savingSection}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
                >
                  <Save className="h-4 w-4" />
                  <span>{savingSection ? 'Saving...' : 'Save About Us'}</span>
                </button>
              </div>
            </form>
          )}

          {/* 4. SERVICES */}
          {activeTab === 'services' && (
            <ServicesManager
              services={data.services}
              onRefresh={loadData}
              onSuccess={(m) => showToast('success', m)}
              onError={(m) => showToast('error', m)}
              requestDelete={requestDelete}
            />
          )}

          {/* 5. PROJECTS */}
          {activeTab === 'projects' && (
            <ProjectsManager
              projects={data.projects}
              onRefresh={loadData}
              onSuccess={(m) => showToast('success', m)}
              onError={(m) => showToast('error', m)}
              requestDelete={requestDelete}
            />
          )}

          {/* 6. PRICING */}
          {activeTab === 'pricing' && (
            <PricingManager
              packages={data.pricing}
              onRefresh={loadData}
              onSuccess={(m) => showToast('success', m)}
              onError={(m) => showToast('error', m)}
              requestDelete={requestDelete}
            />
          )}

          {/* 7. CONTACT INFORMATION */}
          {activeTab === 'contact' && contactDraft && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setSavingSection(true);
                try {
                  await saveAdminSection('contact', contactDraft);
                  await loadData();
                  showToast('success', 'Contact information updated.');
                } catch (err) {
                  showToast('error', err instanceof Error ? err.message : 'Save failed.');
                } finally {
                  setSavingSection(false);
                }
              }}
              className="rounded-2xl border border-slate-200 bg-white p-6 space-y-5"
            >
              <h2 className="font-display text-xl font-bold text-slate-900">
                Manage Contact Information
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-800 mb-1">
                    Business Name
                  </label>
                  <input
                    type="text"
                    required
                    value={contactDraft.businessName}
                    onChange={(e) =>
                      setContactDraft({ ...contactDraft, businessName: e.target.value })
                    }
                    className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-800 mb-1">
                    Location
                  </label>
                  <input
                    type="text"
                    value={contactDraft.location}
                    onChange={(e) => setContactDraft({ ...contactDraft, location: e.target.value })}
                    className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-800 mb-1">
                    Phone Number
                  </label>
                  <input
                    type="text"
                    required
                    value={contactDraft.phone}
                    onChange={(e) => setContactDraft({ ...contactDraft, phone: e.target.value })}
                    className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3.5 py-2 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-800 mb-1">
                    WhatsApp Number
                  </label>
                  <input
                    type="text"
                    value={contactDraft.whatsapp}
                    onChange={(e) => setContactDraft({ ...contactDraft, whatsapp: e.target.value })}
                    className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3.5 py-2 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-800 mb-1">
                    Instagram Handle
                  </label>
                  <input
                    type="text"
                    value={contactDraft.instagramHandle}
                    onChange={(e) =>
                      setContactDraft({ ...contactDraft, instagramHandle: e.target.value })
                    }
                    className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-800 mb-1">
                    Instagram URL
                  </label>
                  <input
                    type="url"
                    value={contactDraft.instagramUrl}
                    onChange={(e) =>
                      setContactDraft({ ...contactDraft, instagramUrl: e.target.value })
                    }
                    className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-800 mb-1">
                    Optional Email
                  </label>
                  <input
                    type="email"
                    value={contactDraft.email}
                    onChange={(e) => setContactDraft({ ...contactDraft, email: e.target.value })}
                    className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-800 mb-1">
                    Primary Button Text
                  </label>
                  <input
                    type="text"
                    value={contactDraft.primaryButtonText}
                    onChange={(e) =>
                      setContactDraft({ ...contactDraft, primaryButtonText: e.target.value })
                    }
                    className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-800 mb-1">
                  Contact Section Heading
                </label>
                <input
                  type="text"
                  value={contactDraft.heading}
                  onChange={(e) => setContactDraft({ ...contactDraft, heading: e.target.value })}
                  className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-800 mb-1">
                  Contact Section Subheading
                </label>
                <textarea
                  rows={2}
                  value={contactDraft.subheading}
                  onChange={(e) => setContactDraft({ ...contactDraft, subheading: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                />
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  disabled={savingSection}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
                >
                  <Save className="h-4 w-4" />
                  <span>{savingSection ? 'Saving...' : 'Save Contact Information'}</span>
                </button>
              </div>
            </form>
          )}

          {/* 8. NAVIGATION */}
          {activeTab === 'navigation' && (
            <NavigationManager
              items={data.navigation}
              onRefresh={loadData}
              onSuccess={(m) => showToast('success', m)}
              onError={(m) => showToast('error', m)}
            />
          )}

          {/* 9. WEBSITE SETTINGS + WHY CHOOSE US */}
          {activeTab === 'settings' && settingsDraft && (
            <div className="space-y-8 rounded-2xl border border-slate-200 bg-white p-6">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  setSavingSection(true);
                  try {
                    await saveAdminSection('settings', settingsDraft);
                    await loadData();
                    showToast('success', 'Website settings saved.');
                  } catch (err) {
                    showToast('error', err instanceof Error ? err.message : 'Save failed.');
                  } finally {
                    setSavingSection(false);
                  }
                }}
                className="space-y-5"
              >
                <h2 className="font-display text-xl font-bold text-slate-900">Website Settings</h2>

                <div>
                  <label className="block text-sm font-semibold text-slate-800 mb-1">
                    SEO Page Title
                  </label>
                  <input
                    type="text"
                    value={settingsDraft.siteTitle}
                    onChange={(e) =>
                      setSettingsDraft({ ...settingsDraft, siteTitle: e.target.value })
                    }
                    className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-800 mb-1">
                    SEO Meta Description
                  </label>
                  <textarea
                    rows={2}
                    value={settingsDraft.metaDescription}
                    onChange={(e) =>
                      setSettingsDraft({ ...settingsDraft, metaDescription: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-semibold text-slate-800 mb-1">
                      Sidebar Contact CTA Text
                    </label>
                    <input
                      type="text"
                      value={settingsDraft.sidebarCtaText}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, sidebarCtaText: e.target.value })
                      }
                      className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-slate-800 mb-1">
                      Footer Tagline
                    </label>
                    <input
                      type="text"
                      value={settingsDraft.footerTagline}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, footerTagline: e.target.value })
                      }
                      className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                    />
                  </div>
                </div>

                <ImageUploadField
                  label="Custom Logo Image (leave empty to use the built-in NEXORA vector logo)"
                  value={settingsDraft.logoUrl}
                  onChange={(url) => setSettingsDraft({ ...settingsDraft, logoUrl: url })}
                  onError={(m) => showToast('error', m)}
                  onSuccess={(m) => showToast('success', m)}
                />

                <div>
                  <p className="text-sm font-semibold text-slate-800 mb-2.5">
                    Enable / Disable Website Sections
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {(
                      Object.keys(settingsDraft.sectionsEnabled) as Array<
                        keyof WebsiteSettings['sectionsEnabled']
                      >
                    ).map((key) => (
                      <label
                        key={key}
                        className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-medium text-slate-800"
                      >
                        <input
                          type="checkbox"
                          checked={settingsDraft.sectionsEnabled[key]}
                          onChange={(e) =>
                            setSettingsDraft({
                              ...settingsDraft,
                              sectionsEnabled: {
                                ...settingsDraft.sectionsEnabled,
                                [key]: e.target.checked,
                              },
                            })
                          }
                          className="h-4 w-4 rounded border-slate-300 text-blue-600"
                        />
                        <span className="capitalize">{key}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={savingSection}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
                  >
                    <Save className="h-4 w-4" />
                    <span>{savingSection ? 'Saving...' : 'Save Website Settings'}</span>
                  </button>
                </div>
              </form>

              <WhyChooseManager
                items={data.whyChooseUs}
                onRefresh={loadData}
                onSuccess={(m) => showToast('success', m)}
                onError={(m) => showToast('error', m)}
                requestDelete={requestDelete}
              />
            </div>
          )}
        </main>
      </div>

      <ConfirmDeleteModal
        open={confirmState.open}
        title={confirmState.title}
        description={confirmState.description}
        onConfirm={confirmState.onConfirm}
        onCancel={() => setConfirmState((prev) => ({ ...prev, open: false }))}
      />

      <ToastNotification toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
