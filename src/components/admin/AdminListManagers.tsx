import {
  ArrowDown,
  ArrowUp,
  Edit3,
  Plus,
  Save,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';
import { moveItemByIndex } from '../../lib/validation';
import type {
  NavItem,
  PricingPackage,
  ProjectItem,
  ServiceItem,
  WhyChooseItem,
} from '../../types/site';
import { AVAILABLE_ICONS, DynamicIcon } from '../IconMapper';
import { adminDelete, adminPost, adminPut } from './AdminApi';
import { ImageUploadField } from './AdminUiHelpers';

interface CommonProps {
  onRefresh: () => Promise<void>;
  onSuccess: (msg: string) => void;
  onError: (msg: string) => void;
  requestDelete: (title: string, desc: string, action: () => Promise<void>) => void;
}

/* ==================== SERVICES MANAGER ==================== */
export function ServicesManager({
  services,
  onRefresh,
  onSuccess,
  onError,
  requestDelete,
}: CommonProps & { services: ServiceItem[] }) {
  const [editing, setEditing] = useState<Partial<ServiceItem> | null>(null);
  const [deliverablesText, setDeliverablesText] = useState('');
  const [saving, setSaving] = useState(false);

  const openNew = () => {
    setEditing({
      title: '',
      description: '',
      iconName: 'Globe',
      imageUrl: '',
      learnMoreText: 'Learn More',
      contactText: 'Contact Now',
      enabled: true,
    });
    setDeliverablesText('Responsive Design\nMobile & Desktop Ready\nDirect WhatsApp Integration');
  };

  const openEdit = (item: ServiceItem) => {
    setEditing({ ...item });
    setDeliverablesText(item.deliverables.join('\n'));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      const payload = {
        ...editing,
        deliverables: deliverablesText
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
      };
      if (editing.id) {
        await adminPut(`/api/admin/services/${editing.id}`, payload);
        onSuccess('Service updated successfully.');
      } else {
        await adminPost('/api/admin/services', payload);
        onSuccess('New service added.');
      }
      setEditing(null);
      await onRefresh();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to save service.');
    } finally {
      setSaving(false);
    }
  };

  const handleReorder = async (index: number, direction: 'up' | 'down') => {
    const next = moveItemByIndex(services, index, direction);
    if (next === services) return;
    try {
      await adminPost('/api/admin/services/reorder', { ids: next.map((s) => s.id) });
      await onRefresh();
      onSuccess('Service order updated.');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Could not reorder services.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900">Manage Services</h2>
          <p className="text-sm text-slate-500">
            Add, edit, delete, toggle, or reorder your service cards.
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
        >
          <Plus className="h-4 w-4" />
          <span>Add Service</span>
        </button>
      </div>

      {editing && (
        <form
          onSubmit={handleSave}
          className="rounded-2xl border border-blue-200 bg-blue-50/50 p-6 space-y-4"
        >
          <h3 className="font-display text-base font-bold text-slate-900">
            {editing.id ? 'Edit Service' : 'Create New Service'}
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-slate-800 mb-1">
                Service Name
              </label>
              <input
                type="text"
                required
                value={editing.title || ''}
                onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                className="w-full min-h-[42px] rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-800 mb-1">
                Icon
              </label>
              <select
                value={editing.iconName || 'Globe'}
                onChange={(e) => setEditing({ ...editing, iconName: e.target.value })}
                className="w-full min-h-[42px] rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm"
              >
                {AVAILABLE_ICONS.map((icon) => (
                  <option key={icon} value={icon}>
                    {icon}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-800 mb-1">
              Description
            </label>
            <textarea
              rows={3}
              required
              value={editing.description || ''}
              onChange={(e) => setEditing({ ...editing, description: e.target.value })}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm"
            />
          </div>

          <ImageUploadField
            label="Optional Custom Service Image (overrides icon when set)"
            value={editing.imageUrl || ''}
            onChange={(url) => setEditing({ ...editing, imageUrl: url })}
            onError={onError}
            onSuccess={onSuccess}
          />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-slate-800 mb-1">
                Learn More Button Label
              </label>
              <input
                type="text"
                value={editing.learnMoreText || 'Learn More'}
                onChange={(e) => setEditing({ ...editing, learnMoreText: e.target.value })}
                className="w-full min-h-[42px] rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-800 mb-1">
                Contact Button Label
              </label>
              <input
                type="text"
                value={editing.contactText || 'Contact Now'}
                onChange={(e) => setEditing({ ...editing, contactText: e.target.value })}
                className="w-full min-h-[42px] rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-800 mb-1">
              Key Deliverables (one per line)
            </label>
            <textarea
              rows={3}
              value={deliverablesText}
              onChange={(e) => setDeliverablesText(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm"
            />
          </div>

          <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-800">
            <input
              type="checkbox"
              checked={editing.enabled !== false}
              onChange={(e) => setEditing({ ...editing, enabled: e.target.checked })}
              className="h-4 w-4 rounded border-slate-300 text-blue-600"
            />
            <span>Visible on public website</span>
          </label>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="min-h-[40px] rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="min-h-[40px] inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
            >
              <Save className="h-4 w-4" />
              <span>{saving ? 'Saving...' : 'Save Service'}</span>
            </button>
          </div>
        </form>
      )}

      <div className="divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white">
        {services.map((service, idx) => (
          <div
            key={service.id}
            className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 sm:p-5"
          >
            <div className="flex items-start gap-3.5 min-w-0">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700 border border-blue-100">
                <DynamicIcon name={service.iconName} className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h4 className="font-display text-base font-bold text-slate-900 truncate">
                    {service.title}
                  </h4>
                  {!service.enabled && (
                    <span className="text-xs font-medium text-amber-700">(Hidden)</span>
                  )}
                </div>
                <p className="mt-1 text-sm text-slate-600 line-clamp-2">{service.description}</p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => handleReorder(idx, 'up')}
                disabled={idx === 0}
                aria-label={`Move ${service.title} up`}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40"
              >
                <ArrowUp className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => handleReorder(idx, 'down')}
                disabled={idx === services.length - 1}
                aria-label={`Move ${service.title} down`}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40"
              >
                <ArrowDown className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => openEdit(service)}
                aria-label={`Edit ${service.title}`}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 text-xs font-semibold text-blue-700 hover:bg-blue-100"
              >
                <Edit3 className="h-3.5 w-3.5" />
                <span>Edit</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  requestDelete(
                    `Delete "${service.title}"?`,
                    'This service card will be permanently removed from the website.',
                    async () => {
                      await adminDelete(`/api/admin/services/${service.id}`);
                      await onRefresh();
                      onSuccess('Service deleted.');
                    }
                  )
                }
                aria-label={`Delete ${service.title}`}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 text-xs font-semibold text-red-700 hover:bg-red-100"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Delete</span>
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ==================== PROJECTS MANAGER ==================== */
export function ProjectsManager({
  projects,
  onRefresh,
  onSuccess,
  onError,
  requestDelete,
}: CommonProps & { projects: ProjectItem[] }) {
  const [editing, setEditing] = useState<Partial<ProjectItem> | null>(null);
  const [saving, setSaving] = useState(false);

  const openNew = () => {
    setEditing({
      name: '',
      description: '',
      category: 'Business Website',
      imageUrl: '',
      liveUrl: '',
      enabled: true,
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      if (editing.id) {
        await adminPut(`/api/admin/projects/${editing.id}`, editing);
        onSuccess('Project updated.');
      } else {
        await adminPost('/api/admin/projects', editing);
        onSuccess('New project added.');
      }
      setEditing(null);
      await onRefresh();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to save project.');
    } finally {
      setSaving(false);
    }
  };

  const handleReorder = async (index: number, direction: 'up' | 'down') => {
    const next = moveItemByIndex(projects, index, direction);
    if (next === projects) return;
    try {
      await adminPost('/api/admin/projects/reorder', { ids: next.map((p) => p.id) });
      await onRefresh();
      onSuccess('Project order updated.');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to reorder projects.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900">Manage Projects</h2>
          <p className="text-sm text-slate-500">
            Add portfolio projects, upload preview images, set live URLs, and change display order.
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
        >
          <Plus className="h-4 w-4" />
          <span>Add Project</span>
        </button>
      </div>

      {editing && (
        <form
          onSubmit={handleSave}
          className="rounded-2xl border border-blue-200 bg-blue-50/50 p-6 space-y-4"
        >
          <h3 className="font-display text-base font-bold text-slate-900">
            {editing.id ? 'Edit Project' : 'Add New Project'}
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-slate-800 mb-1">
                Project Name
              </label>
              <input
                type="text"
                required
                value={editing.name || ''}
                onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                className="w-full min-h-[42px] rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-800 mb-1">
                Category
              </label>
              <input
                type="text"
                value={editing.category || ''}
                onChange={(e) => setEditing({ ...editing, category: e.target.value })}
                placeholder="e.g. E-Commerce Website"
                className="w-full min-h-[42px] rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-800 mb-1">
              Description
            </label>
            <textarea
              rows={3}
              required
              value={editing.description || ''}
              onChange={(e) => setEditing({ ...editing, description: e.target.value })}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm"
            />
          </div>

          <ImageUploadField
            label="Project Preview Image"
            value={editing.imageUrl || ''}
            onChange={(url) => setEditing({ ...editing, imageUrl: url })}
            onError={onError}
            onSuccess={onSuccess}
          />

          <div>
            <label className="block text-sm font-semibold text-slate-800 mb-1">
              Live Website URL (optional)
            </label>
            <input
              type="url"
              value={editing.liveUrl || ''}
              onChange={(e) => setEditing({ ...editing, liveUrl: e.target.value })}
              placeholder="https://example.com"
              className="w-full min-h-[42px] rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm"
            />
          </div>

          <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-800">
            <input
              type="checkbox"
              checked={editing.enabled !== false}
              onChange={(e) => setEditing({ ...editing, enabled: e.target.checked })}
              className="h-4 w-4 rounded border-slate-300 text-blue-600"
            />
            <span>Visible on public website</span>
          </label>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="min-h-[40px] rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="min-h-[40px] inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700"
            >
              <Save className="h-4 w-4" />
              <span>{saving ? 'Saving...' : 'Save Project'}</span>
            </button>
          </div>
        </form>
      )}

      <div className="divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white">
        {projects.map((proj, idx) => (
          <div
            key={proj.id}
            className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 sm:p-5"
          >
            <div className="flex items-center gap-4 min-w-0">
              {proj.imageUrl ? (
                <img
                  src={proj.imageUrl}
                  alt={proj.name}
                  referrerPolicy="no-referrer"
                  className="h-14 w-20 shrink-0 rounded-lg object-cover border border-slate-200"
                />
              ) : (
                <div className="h-14 w-20 shrink-0 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center text-xs text-slate-400">
                  No img
                </div>
              )}
              <div className="min-w-0">
                <h4 className="font-display text-base font-bold text-slate-900 truncate">
                  {proj.name} {!proj.enabled && <span className="text-xs font-normal text-amber-700">(Hidden)</span>}
                </h4>
                <p className="text-xs text-blue-700 font-medium">{proj.category}</p>
                <p className="mt-0.5 text-sm text-slate-600 line-clamp-1">{proj.description}</p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => handleReorder(idx, 'up')}
                disabled={idx === 0}
                aria-label={`Move ${proj.name} up`}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40"
              >
                <ArrowUp className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => handleReorder(idx, 'down')}
                disabled={idx === projects.length - 1}
                aria-label={`Move ${proj.name} down`}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40"
              >
                <ArrowDown className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setEditing({ ...proj })}
                aria-label={`Edit ${proj.name}`}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 text-xs font-semibold text-blue-700 hover:bg-blue-100"
              >
                <Edit3 className="h-3.5 w-3.5" />
                <span>Edit</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  requestDelete(
                    `Delete "${proj.name}"?`,
                    'This project will be permanently removed from your portfolio.',
                    async () => {
                      await adminDelete(`/api/admin/projects/${proj.id}`);
                      await onRefresh();
                      onSuccess('Project deleted.');
                    }
                  )
                }
                aria-label={`Delete ${proj.name}`}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 text-xs font-semibold text-red-700 hover:bg-red-100"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Delete</span>
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ==================== PRICING MANAGER ==================== */
export function PricingManager({
  packages,
  onRefresh,
  onSuccess,
  onError,
  requestDelete,
}: CommonProps & { packages: PricingPackage[] }) {
  const [editing, setEditing] = useState<Partial<PricingPackage> | null>(null);
  const [featuresText, setFeaturesText] = useState('');
  const [saving, setSaving] = useState(false);

  const openNew = () => {
    setEditing({
      name: '',
      price: '',
      description: '',
      contactButtonText: 'Contact Now',
      highlighted: false,
      enabled: true,
    });
    setFeaturesText('Responsive Design\nWhatsApp Integration\nSEO Ready Structure');
  };

  const openEdit = (pkg: PricingPackage) => {
    setEditing({ ...pkg });
    setFeaturesText(pkg.features.join('\n'));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      const payload = {
        ...editing,
        features: featuresText
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
      };
      if (editing.id) {
        await adminPut(`/api/admin/pricing/${editing.id}`, payload);
        onSuccess('Pricing package updated.');
      } else {
        await adminPost('/api/admin/pricing', payload);
        onSuccess('Pricing package created.');
      }
      setEditing(null);
      await onRefresh();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to save package.');
    } finally {
      setSaving(false);
    }
  };

  const handleReorder = async (index: number, direction: 'up' | 'down') => {
    const next = moveItemByIndex(packages, index, direction);
    if (next === packages) return;
    try {
      await adminPost('/api/admin/pricing/reorder', { ids: next.map((p) => p.id) });
      await onRefresh();
      onSuccess('Package order updated.');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to reorder packages.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900">Manage Pricing / Packages</h2>
          <p className="text-sm text-slate-500">
            Enter and update your package prices, features, and descriptions manually.
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
        >
          <Plus className="h-4 w-4" />
          <span>Add Package</span>
        </button>
      </div>

      {editing && (
        <form
          onSubmit={handleSave}
          className="rounded-2xl border border-blue-200 bg-blue-50/50 p-6 space-y-4"
        >
          <h3 className="font-display text-base font-bold text-slate-900">
            {editing.id ? 'Edit Package' : 'Create Package'}
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-slate-800 mb-1">
                Package Name
              </label>
              <input
                type="text"
                required
                value={editing.name || ''}
                onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                className="w-full min-h-[42px] rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-800 mb-1">
                Price (enter manually, e.g. ₹9,999 or Custom Quote)
              </label>
              <input
                type="text"
                required
                value={editing.price || ''}
                onChange={(e) => setEditing({ ...editing, price: e.target.value })}
                placeholder="e.g. ₹14,999 or Contact for Pricing"
                className="w-full min-h-[42px] rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-800 mb-1">
              Description
            </label>
            <textarea
              rows={2}
              required
              value={editing.description || ''}
              onChange={(e) => setEditing({ ...editing, description: e.target.value })}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-800 mb-1">
              Features (one per line)
            </label>
            <textarea
              rows={4}
              value={featuresText}
              onChange={(e) => setFeaturesText(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
            <div>
              <label className="block text-sm font-semibold text-slate-800 mb-1">
                Contact Button Label
              </label>
              <input
                type="text"
                value={editing.contactButtonText || 'Contact Now'}
                onChange={(e) => setEditing({ ...editing, contactButtonText: e.target.value })}
                className="w-full min-h-[42px] rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm"
              />
            </div>
            <div className="flex flex-wrap gap-5 pt-4">
              <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-800">
                <input
                  type="checkbox"
                  checked={Boolean(editing.highlighted)}
                  onChange={(e) => setEditing({ ...editing, highlighted: e.target.checked })}
                  className="h-4 w-4 rounded border-slate-300 text-blue-600"
                />
                <span>Featured dark-blue card</span>
              </label>
              <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-800">
                <input
                  type="checkbox"
                  checked={editing.enabled !== false}
                  onChange={(e) => setEditing({ ...editing, enabled: e.target.checked })}
                  className="h-4 w-4 rounded border-slate-300 text-blue-600"
                />
                <span>Visible</span>
              </label>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="min-h-[40px] rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="min-h-[40px] inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700"
            >
              <Save className="h-4 w-4" />
              <span>{saving ? 'Saving...' : 'Save Package'}</span>
            </button>
          </div>
        </form>
      )}

      <div className="divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white">
        {packages.map((pkg, idx) => (
          <div
            key={pkg.id}
            className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 sm:p-5"
          >
            <div>
              <div className="flex items-center gap-3">
                <h4 className="font-display text-base font-bold text-slate-900">{pkg.name}</h4>
                <span className="font-mono text-sm font-bold text-blue-700 tabular-nums">
                  {pkg.price}
                </span>
                {!pkg.enabled && <span className="text-xs text-amber-700">(Hidden)</span>}
              </div>
              <p className="mt-1 text-sm text-slate-600">{pkg.description}</p>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => handleReorder(idx, 'up')}
                disabled={idx === 0}
                aria-label={`Move ${pkg.name} up`}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40"
              >
                <ArrowUp className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => handleReorder(idx, 'down')}
                disabled={idx === packages.length - 1}
                aria-label={`Move ${pkg.name} down`}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40"
              >
                <ArrowDown className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => openEdit(pkg)}
                aria-label={`Edit ${pkg.name}`}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 text-xs font-semibold text-blue-700 hover:bg-blue-100"
              >
                <Edit3 className="h-3.5 w-3.5" />
                <span>Edit</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  requestDelete(
                    `Delete "${pkg.name}"?`,
                    'This pricing package will be permanently deleted.',
                    async () => {
                      await adminDelete(`/api/admin/pricing/${pkg.id}`);
                      await onRefresh();
                      onSuccess('Package deleted.');
                    }
                  )
                }
                aria-label={`Delete ${pkg.name}`}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 text-xs font-semibold text-red-700 hover:bg-red-100"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Delete</span>
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ==================== NAVIGATION MANAGER ==================== */
export function NavigationManager({
  items,
  onRefresh,
  onSuccess,
  onError,
}: {
  items: NavItem[];
  onRefresh: () => Promise<void>;
  onSuccess: (msg: string) => void;
  onError: (msg: string) => void;
}) {
  const [draft, setDraft] = useState<NavItem[]>(items);
  const [saving, setSaving] = useState(false);

  const handleSaveAll = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await adminPut('/api/admin/navigation', { items: draft });
      await onRefresh();
      onSuccess('Navigation links updated.');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to save navigation.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSaveAll} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900">Manage Navigation</h2>
          <p className="text-sm text-slate-500">
            Rename sidebar navigation labels, toggle visibility, or change order.
          </p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
        >
          <Save className="h-4 w-4" />
          <span>{saving ? 'Saving...' : 'Save Navigation'}</span>
        </button>
      </div>

      <div className="divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white">
        {draft.map((item, idx) => (
          <div
            key={item.id}
            className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center p-4"
          >
            <div className="md:col-span-4">
              <label className="block text-xs font-semibold text-slate-500 mb-1">Label</label>
              <input
                type="text"
                value={item.label}
                onChange={(e) => {
                  const next = [...draft];
                  next[idx] = { ...item, label: e.target.value };
                  setDraft(next);
                }}
                className="w-full min-h-[40px] rounded-xl border border-slate-300 px-3 py-1.5 text-sm"
              />
            </div>

            <div className="md:col-span-3">
              <label className="block text-xs font-semibold text-slate-500 mb-1">Target</label>
              <input
                type="text"
                value={item.href}
                onChange={(e) => {
                  const next = [...draft];
                  next[idx] = { ...item, href: e.target.value };
                  setDraft(next);
                }}
                className="w-full min-h-[40px] rounded-xl border border-slate-300 px-3 py-1.5 text-sm font-mono"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-500 mb-1">Icon</label>
              <select
                value={item.iconName}
                onChange={(e) => {
                  const next = [...draft];
                  next[idx] = { ...item, iconName: e.target.value };
                  setDraft(next);
                }}
                className="w-full min-h-[40px] rounded-xl border border-slate-300 px-2.5 py-1.5 text-sm"
              >
                {AVAILABLE_ICONS.map((icon) => (
                  <option key={icon} value={icon}>
                    {icon}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-3 flex items-center justify-between md:justify-end gap-3 pt-3 md:pt-5">
              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={item.enabled}
                  onChange={(e) => {
                    const next = [...draft];
                    next[idx] = { ...item, enabled: e.target.checked };
                    setDraft(next);
                  }}
                  className="h-4 w-4 rounded border-slate-300 text-blue-600"
                />
                <span>Visible</span>
              </label>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setDraft(moveItemByIndex(draft, idx, 'up'))}
                  disabled={idx === 0}
                  aria-label={`Move ${item.label} up`}
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40"
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setDraft(moveItemByIndex(draft, idx, 'down'))}
                  disabled={idx === draft.length - 1}
                  aria-label={`Move ${item.label} down`}
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40"
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </form>
  );
}

/* ==================== WHY CHOOSE US MANAGER ==================== */
export function WhyChooseManager({
  items,
  onRefresh,
  onSuccess,
  onError,
  requestDelete,
}: CommonProps & { items: WhyChooseItem[] }) {
  const [editing, setEditing] = useState<Partial<WhyChooseItem> | null>(null);
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      if (editing.id) {
        await adminPut(`/api/admin/why-choose-us/${editing.id}`, editing);
        onSuccess('Pillar updated.');
      } else {
        await adminPost('/api/admin/why-choose-us', editing);
        onSuccess('Pillar added.');
      }
      setEditing(null);
      await onRefresh();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to save item.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4 pt-6 border-t border-slate-200">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h3 className="font-display text-lg font-bold text-slate-900">
            Why Choose Us Highlights
          </h3>
          <p className="text-sm text-slate-500">
            Edit, add, or remove the 6 key advantage cards.
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            setEditing({ title: '', description: '', iconName: 'ShieldCheck', enabled: true })
          }
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Add Highlight</span>
        </button>
      </div>

      {editing && (
        <form
          onSubmit={handleSave}
          className="rounded-2xl border border-blue-200 bg-blue-50/50 p-5 space-y-3"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <input
              type="text"
              required
              placeholder="Title"
              value={editing.title || ''}
              onChange={(e) => setEditing({ ...editing, title: e.target.value })}
              className="min-h-[40px] rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
            />
            <select
              value={editing.iconName || 'ShieldCheck'}
              onChange={(e) => setEditing({ ...editing, iconName: e.target.value })}
              className="min-h-[40px] rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              {AVAILABLE_ICONS.map((ic) => (
                <option key={ic} value={ic}>
                  {ic}
                </option>
              ))}
            </select>
          </div>
          <textarea
            rows={2}
            required
            placeholder="Description"
            value={editing.description || ''}
            onChange={(e) => setEditing({ ...editing, description: e.target.value })}
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-blue-600 px-4 py-1.5 text-xs font-semibold text-white"
            >
              {saving ? 'Saving...' : 'Save'}
            </button>
          </div>
        </form>
      )}

      <div className="divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white">
        {items.map((item) => (
          <div key={item.id} className="flex items-center justify-between gap-4 p-4">
            <div className="min-w-0">
              <h4 className="font-semibold text-sm text-slate-900">{item.title}</h4>
              <p className="text-xs text-slate-600 line-clamp-1">{item.description}</p>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setEditing({ ...item })}
                className="rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1.5 text-xs font-semibold text-blue-700"
              >
                Edit
              </button>
              <button
                type="button"
                onClick={() =>
                  requestDelete(
                    `Delete "${item.title}"?`,
                    'This highlight will be removed from Why Choose Us.',
                    async () => {
                      await adminDelete(`/api/admin/why-choose-us/${item.id}`);
                      await onRefresh();
                      onSuccess('Highlight deleted.');
                    }
                  )
                }
                className="rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-semibold text-red-700"
              >
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
