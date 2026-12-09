import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import express from 'express';
import {
  isSafeAssetUrl,
  sanitizeHttpUrl,
  validateAdminSetupInput,
  validateInquiryInput,
} from './src/lib/validation.ts';
import type {
  AboutContent,
  ContactInfo,
  HomeContent,
  NavItem,
  WebsiteSettings,
} from './src/types/site.ts';
import {
  checkLoginRateLimit,
  claimInitialAdminPassword,
  clearSessionCookie,
  createAdminSession,
  getAuthenticatedAdmin,
  getClientIp,
  isSetupRequired,
  requireAdmin,
  resetLoginRateLimit,
  revokeAdminSession,
  setSessionCookie,
  verifyAdminCredentials,
  verifyCsrfRequest,
} from './server/auth.ts';
import {
  UPLOADS_DIR,
  db,
  getAllInquiries,
  getPublicSiteData,
  saveSectionData,
} from './server/db.ts';

dotenv.config();

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '8mb' }));

  // Serve uploaded assets safely
  app.use(
    '/uploads',
    express.static(UPLOADS_DIR, {
      fallthrough: false,
      setHeaders: (res, filePath) => {
        res.setHeader('X-Content-Type-Options', 'nosniff');
        if (filePath.endsWith('.svg')) {
          res.setHeader('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'");
        }
      },
    })
  );
  app.use('/uploads', (_err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    res.status(404).json({ error: 'File not found' });
  });

  // Public site data endpoint
  app.get('/api/site', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json(getPublicSiteData(false));
  });

  // Public contact inquiry submission
  app.post('/api/inquiries', (req, res) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const name = String(body.name || '').trim();
    const phone = String(body.phone || '').trim();
    const service = String(body.service || '').trim();
    const message = String(body.message || '').trim();

    const validation = validateInquiryInput({ name, phone, service, message });
    if (!validation.valid) {
      res.status(400).json({ error: 'Please correct the highlighted fields.', errors: validation.errors });
      return;
    }

    const result = db
      .prepare(
        `INSERT INTO inquiries (name, phone, service, message, status) VALUES (?, ?, ?, ?, 'new')`
      )
      .run(name, phone, service, message);

    res.status(201).json({
      id: Number(result.lastInsertRowid),
      message: 'Inquiry received successfully. Our team in Koppa will contact you shortly.',
    });
  });

  // Admin auth status (public check, never exposes credentials)
  app.get('/api/admin/auth-status', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const adminUser = getAuthenticatedAdmin(req);
    res.json({
      authenticated: Boolean(adminUser),
      setupRequired: isSetupRequired(),
      usernameHint: 'nexora',
      dbConfigured: true,
    });
  });

  // One-time owner password claim if ADMIN_PASSWORD env var is not configured
  app.post('/api/admin/setup', (req, res) => {
    if (!verifyCsrfRequest(req)) {
      res.status(403).json({ error: 'Cross-origin request blocked.' });
      return;
    }
    const ip = getClientIp(req);
    const limit = checkLoginRateLimit(ip);
    if (!limit.allowed) {
      res.setHeader('Retry-After', String(limit.retryAfterSec));
      res.status(429).json({ error: `Too many attempts. Please try again in ${limit.retryAfterSec}s.` });
      return;
    }

    const body = (req.body || {}) as Record<string, unknown>;
    const username = String(body.username || '');
    const password = String(body.password || '');
    const confirmPassword = String(body.confirmPassword || '');

    const check = validateAdminSetupInput(username, password, confirmPassword);
    if (!check.valid) {
      res.status(400).json({ error: check.error });
      return;
    }

    const claimed = claimInitialAdminPassword(username, password);
    if (!claimed.ok) {
      res.status(409).json({ error: claimed.error });
      return;
    }

    resetLoginRateLimit(ip);
    const token = createAdminSession('nexora');
    setSessionCookie(req, res, token);
    res.json({ authenticated: true, username: 'nexora' });
  });

  // Admin login
  app.post('/api/admin/login', (req, res) => {
    if (!verifyCsrfRequest(req)) {
      res.status(403).json({ error: 'Cross-origin request blocked.' });
      return;
    }
    const ip = getClientIp(req);
    const limit = checkLoginRateLimit(ip);
    if (!limit.allowed) {
      res.setHeader('Retry-After', String(limit.retryAfterSec));
      res.status(429).json({ error: `Too many failed login attempts. Try again in ${limit.retryAfterSec}s.` });
      return;
    }

    const body = (req.body || {}) as Record<string, unknown>;
    const username = String(body.username || '');
    const password = String(body.password || '');

    if (!username || !password) {
      res.status(400).json({ error: 'Username and password are required.' });
      return;
    }

    if (!verifyAdminCredentials(username, password)) {
      res.status(401).json({ error: 'Invalid username or password.' });
      return;
    }

    resetLoginRateLimit(ip);
    const token = createAdminSession('nexora');
    setSessionCookie(req, res, token);
    res.json({ authenticated: true, username: 'nexora' });
  });

  // Admin logout
  app.post('/api/admin/logout', (req, res) => {
    if (!verifyCsrfRequest(req)) {
      res.status(403).json({ error: 'Cross-origin request blocked.' });
      return;
    }
    revokeAdminSession(req);
    clearSessionCookie(req, res);
    res.json({ authenticated: false });
  });

  // Protected Admin Routes
  app.get('/api/admin/site-data', requireAdmin, (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      ...getPublicSiteData(true),
      inquiries: getAllInquiries(),
    });
  });

  // Upload image (JSON base64 payload up to 5MB decoded)
  app.post('/api/admin/upload', requireAdmin, (req, res) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const filename = String(body.filename || 'image.png');
    const dataBase64 = String(body.dataBase64 || '');

    if (!dataBase64) {
      res.status(400).json({ error: 'No image data provided.' });
      return;
    }

    const cleanBase64 = dataBase64.replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, '');
    const buffer = Buffer.from(cleanBase64, 'base64');
    if (buffer.length === 0 || buffer.length > 5 * 1024 * 1024) {
      res.status(400).json({ error: 'Image must be between 1 byte and 5 MB.' });
      return;
    }

    const extMatch = path.extname(filename).toLowerCase();
    let ext = '';
    // Magic byte verification for PNG, JPEG, WebP
    if (buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47) {
      ext = '.png';
    } else if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
      ext = '.jpg';
    } else if (
      buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buffer.subarray(8, 12).toString('ascii') === 'WEBP'
    ) {
      ext = '.webp';
    } else if (extMatch === '.svg') {
      const text = buffer.toString('utf8');
      if (/<script|on\w+\s*=|javascript:/i.test(text) || !/<svg[\s>]/i.test(text)) {
        res.status(400).json({ error: 'SVG contains disallowed script content or is invalid.' });
        return;
      }
      ext = '.svg';
    }

    if (!ext) {
      res.status(400).json({ error: 'Unsupported image format. Please upload PNG, JPG, WebP, or safe SVG.' });
      return;
    }

    const safeName = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`;
    const destPath = path.resolve(UPLOADS_DIR, safeName);
    if (!destPath.startsWith(UPLOADS_DIR + path.sep)) {
      res.status(400).json({ error: 'Invalid upload path.' });
      return;
    }

    fs.writeFileSync(destPath, buffer);
    res.status(201).json({ url: `/uploads/${safeName}` });
  });

  // Update Home Section
  app.put('/api/admin/sections/home', requireAdmin, (req, res) => {
    const body = (req.body || {}) as Partial<HomeContent>;
    if (!body.brandName?.trim() || !body.headline?.trim()) {
      res.status(400).json({ error: 'Brand name and headline are required.' });
      return;
    }
    if (body.heroImageUrl && !isSafeAssetUrl(body.heroImageUrl)) {
      res.status(400).json({ error: 'Invalid hero image URL.' });
      return;
    }
    const current = getPublicSiteData(true).home;
    const updated: HomeContent = {
      brandName: body.brandName.trim(),
      headline: body.headline.trim(),
      subheading: (body.subheading ?? current.subheading).trim(),
      primaryCtaText: (body.primaryCtaText ?? current.primaryCtaText).trim() || 'CONTACT NOW',
      primaryCtaTarget: sanitizeHttpUrl(body.primaryCtaTarget ?? current.primaryCtaTarget) || '#contact',
      secondaryCtaText: (body.secondaryCtaText ?? current.secondaryCtaText).trim() || 'EXPLORE OUR SERVICES',
      secondaryCtaTarget: sanitizeHttpUrl(body.secondaryCtaTarget ?? current.secondaryCtaTarget) || '#services',
      heroImageUrl: body.heroImageUrl !== undefined ? body.heroImageUrl.trim() : current.heroImageUrl,
      locationLabel: (body.locationLabel ?? current.locationLabel).trim(),
    };
    saveSectionData('home', updated);
    res.json(updated);
  });

  // Update About Section
  app.put('/api/admin/sections/about', requireAdmin, (req, res) => {
    const body = (req.body || {}) as Partial<AboutContent>;
    if (!body.title?.trim() || !body.description?.trim()) {
      res.status(400).json({ error: 'About title and description are required.' });
      return;
    }
    if (body.imageUrl && !isSafeAssetUrl(body.imageUrl)) {
      res.status(400).json({ error: 'Invalid about image URL.' });
      return;
    }
    const current = getPublicSiteData(true).about;
    const updated: AboutContent = {
      title: body.title.trim(),
      subtitle: (body.subtitle ?? current.subtitle).trim(),
      description: body.description.trim(),
      missionStatement: (body.missionStatement ?? current.missionStatement).trim(),
      locationText: (body.locationText ?? current.locationText).trim(),
      imageUrl: body.imageUrl !== undefined ? body.imageUrl.trim() : current.imageUrl,
      highlights: Array.isArray(body.highlights)
        ? body.highlights.map((h) => String(h).trim()).filter(Boolean)
        : current.highlights,
    };
    saveSectionData('about', updated);
    res.json(updated);
  });

  // Update Contact Section
  app.put('/api/admin/sections/contact', requireAdmin, (req, res) => {
    const body = (req.body || {}) as Partial<ContactInfo>;
    if (!body.businessName?.trim() || !body.phone?.trim()) {
      res.status(400).json({ error: 'Business name and phone number are required.' });
      return;
    }
    const current = getPublicSiteData(true).contact;
    const updated: ContactInfo = {
      businessName: body.businessName.trim(),
      location: (body.location ?? current.location).trim(),
      phone: body.phone.trim(),
      whatsapp: (body.whatsapp ?? body.phone).trim(),
      instagramHandle: (body.instagramHandle ?? current.instagramHandle).trim().replace(/^@/, ''),
      instagramUrl: sanitizeHttpUrl(body.instagramUrl ?? current.instagramUrl) || current.instagramUrl,
      email: (body.email ?? current.email).trim(),
      heading: (body.heading ?? current.heading).trim(),
      subheading: (body.subheading ?? current.subheading).trim(),
      primaryButtonText: (body.primaryButtonText ?? current.primaryButtonText).trim() || 'CONTACT NOW',
    };
    saveSectionData('contact', updated);
    res.json(updated);
  });

  // Update Website Settings
  app.put('/api/admin/sections/settings', requireAdmin, (req, res) => {
    const body = (req.body || {}) as Partial<WebsiteSettings>;
    if (body.logoUrl && !isSafeAssetUrl(body.logoUrl)) {
      res.status(400).json({ error: 'Invalid logo URL.' });
      return;
    }
    const current = getPublicSiteData(true).settings;
    const updated: WebsiteSettings = {
      siteTitle: (body.siteTitle ?? current.siteTitle).trim() || current.siteTitle,
      metaDescription: (body.metaDescription ?? current.metaDescription).trim(),
      logoUrl: body.logoUrl !== undefined ? body.logoUrl.trim() : current.logoUrl,
      sidebarCtaText: (body.sidebarCtaText ?? current.sidebarCtaText).trim() || 'CONTACT NOW',
      footerTagline: (body.footerTagline ?? current.footerTagline).trim(),
      sectionsEnabled: {
        ...current.sectionsEnabled,
        ...(body.sectionsEnabled || {}),
      },
    };
    saveSectionData('settings', updated);
    res.json(updated);
  });

  // Services CRUD + Reorder
  app.post('/api/admin/services', requireAdmin, (req, res) => {
    const b = (req.body || {}) as Record<string, unknown>;
    const title = String(b.title || '').trim();
    const description = String(b.description || '').trim();
    const imageUrl = String(b.imageUrl || '').trim();
    if (!title || !description) {
      res.status(400).json({ error: 'Service name and description are required.' });
      return;
    }
    if (imageUrl && !isSafeAssetUrl(imageUrl)) {
      res.status(400).json({ error: 'Invalid image URL.' });
      return;
    }
    const maxOrder = (db.prepare('SELECT COALESCE(MAX(sort_order), -1) as m FROM services').get() as { m: number }).m;
    const deliverables = Array.isArray(b.deliverables)
      ? b.deliverables.map((x) => String(x).trim()).filter(Boolean)
      : [];
    const result = db
      .prepare(
        `INSERT INTO services (title, description, icon_name, image_url, learn_more_text, contact_text, deliverables_json, sort_order, enabled)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        title,
        description,
        String(b.iconName || 'Globe'),
        imageUrl,
        String(b.learnMoreText || 'Learn More').trim() || 'Learn More',
        String(b.contactText || 'Contact Now').trim() || 'Contact Now',
        JSON.stringify(deliverables),
        maxOrder + 1,
        b.enabled === false ? 0 : 1
      );
    res.status(201).json({ id: Number(result.lastInsertRowid) });
  });

  app.put('/api/admin/services/:id', requireAdmin, (req, res) => {
    const id = Number(req.params.id);
    const b = (req.body || {}) as Record<string, unknown>;
    const title = String(b.title || '').trim();
    const description = String(b.description || '').trim();
    const imageUrl = String(b.imageUrl || '').trim();
    if (!Number.isInteger(id) || !title || !description) {
      res.status(400).json({ error: 'Valid service ID, name, and description are required.' });
      return;
    }
    if (imageUrl && !isSafeAssetUrl(imageUrl)) {
      res.status(400).json({ error: 'Invalid image URL.' });
      return;
    }
    const deliverables = Array.isArray(b.deliverables)
      ? b.deliverables.map((x) => String(x).trim()).filter(Boolean)
      : [];
    db.prepare(
      `UPDATE services SET title = ?, description = ?, icon_name = ?, image_url = ?, learn_more_text = ?, contact_text = ?, deliverables_json = ?, enabled = ? WHERE id = ?`
    ).run(
      title,
      description,
      String(b.iconName || 'Globe'),
      imageUrl,
      String(b.learnMoreText || 'Learn More').trim() || 'Learn More',
      String(b.contactText || 'Contact Now').trim() || 'Contact Now',
      JSON.stringify(deliverables),
      b.enabled === false ? 0 : 1,
      id
    );
    res.json({ ok: true });
  });

  app.delete('/api/admin/services/:id', requireAdmin, (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) {
      res.status(400).json({ error: 'Invalid ID.' });
      return;
    }
    db.prepare('DELETE FROM services WHERE id = ?').run(id);
    res.json({ ok: true });
  });

  app.post('/api/admin/services/reorder', requireAdmin, (req, res) => {
    const ids = Array.isArray(req.body?.ids) ? (req.body.ids as number[]) : [];
    const stmt = db.prepare('UPDATE services SET sort_order = ? WHERE id = ?');
    ids.forEach((id, idx) => stmt.run(idx, Number(id)));
    res.json({ ok: true });
  });

  // Why Choose Us CRUD + Reorder
  app.post('/api/admin/why-choose-us', requireAdmin, (req, res) => {
    const b = (req.body || {}) as Record<string, unknown>;
    const title = String(b.title || '').trim();
    const description = String(b.description || '').trim();
    if (!title || !description) {
      res.status(400).json({ error: 'Title and description are required.' });
      return;
    }
    const maxOrder = (db.prepare('SELECT COALESCE(MAX(sort_order), -1) as m FROM why_choose_us').get() as { m: number }).m;
    const result = db
      .prepare(`INSERT INTO why_choose_us (title, description, icon_name, sort_order, enabled) VALUES (?, ?, ?, ?, ?)`)
      .run(title, description, String(b.iconName || 'ShieldCheck'), maxOrder + 1, b.enabled === false ? 0 : 1);
    res.status(201).json({ id: Number(result.lastInsertRowid) });
  });

  app.put('/api/admin/why-choose-us/:id', requireAdmin, (req, res) => {
    const id = Number(req.params.id);
    const b = (req.body || {}) as Record<string, unknown>;
    const title = String(b.title || '').trim();
    const description = String(b.description || '').trim();
    if (!Number.isInteger(id) || !title || !description) {
      res.status(400).json({ error: 'Valid ID, title, and description are required.' });
      return;
    }
    db.prepare(`UPDATE why_choose_us SET title = ?, description = ?, icon_name = ?, enabled = ? WHERE id = ?`).run(
      title,
      description,
      String(b.iconName || 'ShieldCheck'),
      b.enabled === false ? 0 : 1,
      id
    );
    res.json({ ok: true });
  });

  app.delete('/api/admin/why-choose-us/:id', requireAdmin, (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) {
      res.status(400).json({ error: 'Invalid ID.' });
      return;
    }
    db.prepare('DELETE FROM why_choose_us WHERE id = ?').run(id);
    res.json({ ok: true });
  });

  app.post('/api/admin/why-choose-us/reorder', requireAdmin, (req, res) => {
    const ids = Array.isArray(req.body?.ids) ? (req.body.ids as number[]) : [];
    const stmt = db.prepare('UPDATE why_choose_us SET sort_order = ? WHERE id = ?');
    ids.forEach((id, idx) => stmt.run(idx, Number(id)));
    res.json({ ok: true });
  });

  // Projects CRUD + Reorder
  app.post('/api/admin/projects', requireAdmin, (req, res) => {
    const b = (req.body || {}) as Record<string, unknown>;
    const name = String(b.name || '').trim();
    const description = String(b.description || '').trim();
    const imageUrl = String(b.imageUrl || '').trim();
    const liveUrl = sanitizeHttpUrl(String(b.liveUrl || ''));
    if (!name || !description) {
      res.status(400).json({ error: 'Project name and description are required.' });
      return;
    }
    if (imageUrl && !isSafeAssetUrl(imageUrl)) {
      res.status(400).json({ error: 'Invalid project image URL.' });
      return;
    }
    const maxOrder = (db.prepare('SELECT COALESCE(MAX(sort_order), -1) as m FROM projects').get() as { m: number }).m;
    const result = db
      .prepare(
        `INSERT INTO projects (name, description, category, image_url, live_url, sort_order, enabled) VALUES (?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        name,
        description,
        String(b.category || 'Web Development').trim() || 'Web Development',
        imageUrl,
        liveUrl,
        maxOrder + 1,
        b.enabled === false ? 0 : 1
      );
    res.status(201).json({ id: Number(result.lastInsertRowid) });
  });

  app.put('/api/admin/projects/:id', requireAdmin, (req, res) => {
    const id = Number(req.params.id);
    const b = (req.body || {}) as Record<string, unknown>;
    const name = String(b.name || '').trim();
    const description = String(b.description || '').trim();
    const imageUrl = String(b.imageUrl || '').trim();
    const liveUrl = sanitizeHttpUrl(String(b.liveUrl || ''));
    if (!Number.isInteger(id) || !name || !description) {
      res.status(400).json({ error: 'Valid project ID, name, and description are required.' });
      return;
    }
    if (imageUrl && !isSafeAssetUrl(imageUrl)) {
      res.status(400).json({ error: 'Invalid project image URL.' });
      return;
    }
    db.prepare(
      `UPDATE projects SET name = ?, description = ?, category = ?, image_url = ?, live_url = ?, enabled = ? WHERE id = ?`
    ).run(
      name,
      description,
      String(b.category || 'Web Development').trim() || 'Web Development',
      imageUrl,
      liveUrl,
      b.enabled === false ? 0 : 1,
      id
    );
    res.json({ ok: true });
  });

  app.delete('/api/admin/projects/:id', requireAdmin, (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) {
      res.status(400).json({ error: 'Invalid ID.' });
      return;
    }
    db.prepare('DELETE FROM projects WHERE id = ?').run(id);
    res.json({ ok: true });
  });

  app.post('/api/admin/projects/reorder', requireAdmin, (req, res) => {
    const ids = Array.isArray(req.body?.ids) ? (req.body.ids as number[]) : [];
    const stmt = db.prepare('UPDATE projects SET sort_order = ? WHERE id = ?');
    ids.forEach((id, idx) => stmt.run(idx, Number(id)));
    res.json({ ok: true });
  });

  // Pricing CRUD + Reorder
  app.post('/api/admin/pricing', requireAdmin, (req, res) => {
    const b = (req.body || {}) as Record<string, unknown>;
    const name = String(b.name || '').trim();
    const price = String(b.price || '').trim();
    const description = String(b.description || '').trim();
    if (!name || !price || !description) {
      res.status(400).json({ error: 'Package name, price label, and description are required.' });
      return;
    }
    const maxOrder = (db.prepare('SELECT COALESCE(MAX(sort_order), -1) as m FROM pricing_packages').get() as { m: number }).m;
    const features = Array.isArray(b.features)
      ? b.features.map((f) => String(f).trim()).filter(Boolean)
      : [];
    const result = db
      .prepare(
        `INSERT INTO pricing_packages (name, price, description, features_json, contact_button_text, highlighted, sort_order, enabled)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        name,
        price,
        description,
        JSON.stringify(features),
        String(b.contactButtonText || 'Contact Now').trim() || 'Contact Now',
        b.highlighted ? 1 : 0,
        maxOrder + 1,
        b.enabled === false ? 0 : 1
      );
    res.status(201).json({ id: Number(result.lastInsertRowid) });
  });

  app.put('/api/admin/pricing/:id', requireAdmin, (req, res) => {
    const id = Number(req.params.id);
    const b = (req.body || {}) as Record<string, unknown>;
    const name = String(b.name || '').trim();
    const price = String(b.price || '').trim();
    const description = String(b.description || '').trim();
    if (!Number.isInteger(id) || !name || !price || !description) {
      res.status(400).json({ error: 'Valid package ID, name, price label, and description are required.' });
      return;
    }
    const features = Array.isArray(b.features)
      ? b.features.map((f) => String(f).trim()).filter(Boolean)
      : [];
    db.prepare(
      `UPDATE pricing_packages SET name = ?, price = ?, description = ?, features_json = ?, contact_button_text = ?, highlighted = ?, enabled = ? WHERE id = ?`
    ).run(
      name,
      price,
      description,
      JSON.stringify(features),
      String(b.contactButtonText || 'Contact Now').trim() || 'Contact Now',
      b.highlighted ? 1 : 0,
      b.enabled === false ? 0 : 1,
      id
    );
    res.json({ ok: true });
  });

  app.delete('/api/admin/pricing/:id', requireAdmin, (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) {
      res.status(400).json({ error: 'Invalid ID.' });
      return;
    }
    db.prepare('DELETE FROM pricing_packages WHERE id = ?').run(id);
    res.json({ ok: true });
  });

  app.post('/api/admin/pricing/reorder', requireAdmin, (req, res) => {
    const ids = Array.isArray(req.body?.ids) ? (req.body.ids as number[]) : [];
    const stmt = db.prepare('UPDATE pricing_packages SET sort_order = ? WHERE id = ?');
    ids.forEach((id, idx) => stmt.run(idx, Number(id)));
    res.json({ ok: true });
  });

  // Navigation bulk update (labels, visibility, order)
  app.put('/api/admin/navigation', requireAdmin, (req, res) => {
    const items = Array.isArray(req.body?.items) ? (req.body.items as NavItem[]) : [];
    const updateStmt = db.prepare(
      `UPDATE nav_items SET label = ?, href = ?, icon_name = ?, sort_order = ?, enabled = ? WHERE id = ?`
    );
    items.forEach((item, idx) => {
      updateStmt.run(
        String(item.label || '').trim() || 'Section',
        sanitizeHttpUrl(String(item.href || '#home')) || '#home',
        String(item.iconName || 'Home'),
        idx,
        item.enabled ? 1 : 0,
        Number(item.id)
      );
    });
    res.json({ ok: true });
  });

  // Inquiries management
  app.patch('/api/admin/inquiries/:id', requireAdmin, (req, res) => {
    const id = Number(req.params.id);
    const status = String(req.body?.status || 'new');
    if (!Number.isInteger(id) || !['new', 'contacted', 'archived'].includes(status)) {
      res.status(400).json({ error: 'Invalid inquiry ID or status.' });
      return;
    }
    db.prepare('UPDATE inquiries SET status = ? WHERE id = ?').run(status, id);
    res.json({ ok: true });
  });

  app.delete('/api/admin/inquiries/:id', requireAdmin, (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) {
      res.status(400).json({ error: 'Invalid ID.' });
      return;
    }
    db.prepare('DELETE FROM inquiries WHERE id = ?').run(id);
    res.json({ ok: true });
  });

  // Frontend serving (Vite dev middleware in dev, dist static in production)
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`NEXORA TECHNOLOGIES KOPPA server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
