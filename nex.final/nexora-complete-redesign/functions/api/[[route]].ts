import {
  evaluateRateLimit,
  isSafeAssetUrl,
  sanitizeHttpUrl,
  validateAdminSetupInput,
  validateInquiryInput,
  type RateLimitEntry,
} from '../../src/lib/validation';
import type {
  AboutContent,
  ContactInfo,
  HomeContent,
  InquiryItem,
  NavItem,
  PricingPackage,
  ProjectItem,
  PublicSiteData,
  ServiceItem,
  WebsiteSettings,
  WhyChooseItem,
} from '../../src/types/site';
import type { CloudflareEnv, D1Database, PagesContext } from '../cf-types';
import {
  DEFAULT_ABOUT,
  DEFAULT_CONTACT,
  DEFAULT_HOME,
  DEFAULT_NAV,
  DEFAULT_PRICING,
  DEFAULT_PROJECTS,
  DEFAULT_PUBLIC_SITE_DATA,
  DEFAULT_SERVICES,
  DEFAULT_SETTINGS,
  DEFAULT_WHY_CHOOSE,
} from '../shared-defaults';

const SESSION_COOKIE_NAME = 'nexora_session';
const SESSION_TTL_MS = 2 * 60 * 60 * 1000;
const LOGIN_RATE_WINDOW_MS = 15 * 60 * 1000;
const LOGIN_RATE_MAX_ATTEMPTS = 5;

const loginAttempts = new Map<string, RateLimitEntry>();

function jsonResponse(data: unknown, status = 200, extraHeaders?: Record<string, string>): Response {
  const headers = new Headers({
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...(extraHeaders || {}),
  });
  return new Response(JSON.stringify(data), { status, headers });
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function hexToBytes(hex: string): Uint8Array {
  const clean = hex.trim();
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function timingSafeBytesEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

async function sha256Bytes(text: string): Promise<Uint8Array> {
  const enc = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest('SHA-256', enc);
  return new Uint8Array(digest);
}

async function sha256Hex(text: string): Promise<string> {
  return bytesToHex(await sha256Bytes(text));
}

async function hashPasswordPbkdf2(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: salt.buffer as ArrayBuffer,
      iterations: 100000,
      hash: 'SHA-256',
    },
    keyMaterial,
    256
  );
  return `pbkdf2:${bytesToHex(salt)}:${bytesToHex(new Uint8Array(bits))}`;
}

async function verifyPasswordPbkdf2(password: string, stored: string): Promise<boolean> {
  const parts = stored.split(':');
  if (parts.length !== 3 || parts[0] !== 'pbkdf2') return false;
  const salt = hexToBytes(parts[1]);
  const expected = hexToBytes(parts[2]);
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: salt.buffer as ArrayBuffer,
      iterations: 100000,
      hash: 'SHA-256',
    },
    keyMaterial,
    256
  );
  return timingSafeBytesEqual(new Uint8Array(bits), expected);
}

async function timingSafeStringEqual(a: string, b: string): Promise<boolean> {
  const ha = await sha256Bytes(a);
  const hb = await sha256Bytes(b);
  return timingSafeBytesEqual(ha, hb);
}

function parseCookies(cookieHeader: string | null): Record<string, string> {
  const result: Record<string, string> = {};
  if (!cookieHeader) return result;
  for (const part of cookieHeader.split(';')) {
    const eq = part.indexOf('=');
    if (eq <= 0) continue;
    const key = part.slice(0, eq).trim();
    const value = decodeURIComponent(part.slice(eq + 1).trim());
    result[key] = value;
  }
  return result;
}

function buildSessionCookie(req: Request, token: string, clear = false): string {
  const url = new URL(req.url);
  const isHttps = url.protocol === 'https:' || req.headers.get('x-forwarded-proto') === 'https';
  const val = clear ? '' : encodeURIComponent(token);
  const maxAge = clear ? '; Max-Age=0' : '';
  if (isHttps) {
    return `${SESSION_COOKIE_NAME}=${val}; Path=/; HttpOnly; Secure; SameSite=None; Partitioned${maxAge}`;
  }
  return `${SESSION_COOKIE_NAME}=${val}; Path=/; HttpOnly; SameSite=Lax${maxAge}`;
}

function verifyCsrf(req: Request): boolean {
  if (req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS') {
    return true;
  }
  const hasCustom = req.headers.get('x-requested-with') === 'XMLHttpRequest';
  const origin = req.headers.get('origin');
  const host = (req.headers.get('x-forwarded-host') || req.headers.get('host') || '')
    .split(',')[0]
    .trim();
  if (origin) {
    try {
      const originHost = new URL(origin).host;
      if (host && originHost === host) return true;
    } catch {
      return false;
    }
    return false;
  }
  return hasCustom;
}

function getClientIp(req: Request): string {
  return (
    req.headers.get('cf-connecting-ip') ||
    req.headers.get('x-forwarded-for')?.split(',')[0].trim() ||
    'unknown'
  );
}

function parseJsonSafe<T>(raw: string | undefined | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

let schemaEnsured = false;

async function ensureD1SchemaAndSeed(db: D1Database): Promise<void> {
  if (!schemaEnsured) {
    await db.batch([
      db.prepare(`CREATE TABLE IF NOT EXISTS site_sections (section_key TEXT PRIMARY KEY, data_json TEXT NOT NULL, updated_at TEXT NOT NULL DEFAULT (datetime('now')))`),
      db.prepare(`CREATE TABLE IF NOT EXISTS services (id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL, description TEXT NOT NULL, icon_name TEXT NOT NULL DEFAULT 'Globe', image_url TEXT NOT NULL DEFAULT '', learn_more_text TEXT NOT NULL DEFAULT 'Learn More', contact_text TEXT NOT NULL DEFAULT 'Contact Now', deliverables_json TEXT NOT NULL DEFAULT '[]', sort_order INTEGER NOT NULL DEFAULT 0, enabled INTEGER NOT NULL DEFAULT 1)`),
      db.prepare(`CREATE TABLE IF NOT EXISTS why_choose_us (id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL, description TEXT NOT NULL, icon_name TEXT NOT NULL DEFAULT 'ShieldCheck', sort_order INTEGER NOT NULL DEFAULT 0, enabled INTEGER NOT NULL DEFAULT 1)`),
      db.prepare(`CREATE TABLE IF NOT EXISTS projects (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, description TEXT NOT NULL, category TEXT NOT NULL DEFAULT 'Web Development', image_url TEXT NOT NULL DEFAULT '', live_url TEXT NOT NULL DEFAULT '', sort_order INTEGER NOT NULL DEFAULT 0, enabled INTEGER NOT NULL DEFAULT 1)`),
      db.prepare(`CREATE TABLE IF NOT EXISTS pricing_packages (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, price TEXT NOT NULL, description TEXT NOT NULL, features_json TEXT NOT NULL DEFAULT '[]', contact_button_text TEXT NOT NULL DEFAULT 'Contact Now', highlighted INTEGER NOT NULL DEFAULT 0, sort_order INTEGER NOT NULL DEFAULT 0, enabled INTEGER NOT NULL DEFAULT 1)`),
      db.prepare(`CREATE TABLE IF NOT EXISTS nav_items (id INTEGER PRIMARY KEY AUTOINCREMENT, section_key TEXT NOT NULL, label TEXT NOT NULL, href TEXT NOT NULL, icon_name TEXT NOT NULL DEFAULT 'Home', sort_order INTEGER NOT NULL DEFAULT 0, enabled INTEGER NOT NULL DEFAULT 1)`),
      db.prepare(`CREATE TABLE IF NOT EXISTS inquiries (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, phone TEXT NOT NULL, service TEXT NOT NULL, message TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'new', created_at TEXT NOT NULL DEFAULT (datetime('now')))`),
      db.prepare(`CREATE TABLE IF NOT EXISTS admin_config (id INTEGER PRIMARY KEY CHECK (id = 1), username TEXT NOT NULL, password_hash TEXT NOT NULL, updated_at TEXT NOT NULL DEFAULT (datetime('now')))`),
      db.prepare(`CREATE TABLE IF NOT EXISTS admin_sessions (token_hash TEXT PRIMARY KEY, username TEXT NOT NULL, expires_at INTEGER NOT NULL, created_at INTEGER NOT NULL)`),
      db.prepare(`CREATE TABLE IF NOT EXISTS uploaded_assets (asset_key TEXT PRIMARY KEY, content_type TEXT NOT NULL, data_base64 TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT (datetime('now')))`),
    ]);
    schemaEnsured = true;
  }

  // Idempotent seed checks
  await db.batch([
    db.prepare(`INSERT OR IGNORE INTO site_sections (section_key, data_json) VALUES (?, ?)`).bind('home', JSON.stringify(DEFAULT_HOME)),
    db.prepare(`INSERT OR IGNORE INTO site_sections (section_key, data_json) VALUES (?, ?)`).bind('about', JSON.stringify(DEFAULT_ABOUT)),
    db.prepare(`INSERT OR IGNORE INTO site_sections (section_key, data_json) VALUES (?, ?)`).bind('contact', JSON.stringify(DEFAULT_CONTACT)),
    db.prepare(`INSERT OR IGNORE INTO site_sections (section_key, data_json) VALUES (?, ?)`).bind('settings', JSON.stringify(DEFAULT_SETTINGS)),
  ]);

  const svcCount = await db.prepare('SELECT COUNT(*) as c FROM services').first<{ c: number }>();
  if ((svcCount?.c || 0) === 0) {
    await db.batch(
      DEFAULT_SERVICES.map((s) =>
        db
          .prepare(
            `INSERT INTO services (title, description, icon_name, image_url, learn_more_text, contact_text, deliverables_json, sort_order, enabled) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)`
          )
          .bind(
            s.title,
            s.description,
            s.iconName,
            s.imageUrl,
            s.learnMoreText,
            s.contactText,
            JSON.stringify(s.deliverables),
            s.sortOrder
          )
      )
    );
  }

  const whyCount = await db.prepare('SELECT COUNT(*) as c FROM why_choose_us').first<{ c: number }>();
  if ((whyCount?.c || 0) === 0) {
    await db.batch(
      DEFAULT_WHY_CHOOSE.map((w) =>
        db
          .prepare(
            `INSERT INTO why_choose_us (title, description, icon_name, sort_order, enabled) VALUES (?, ?, ?, ?, 1)`
          )
          .bind(w.title, w.description, w.iconName, w.sortOrder)
      )
    );
  }

  const projCount = await db.prepare('SELECT COUNT(*) as c FROM projects').first<{ c: number }>();
  if ((projCount?.c || 0) === 0) {
    await db.batch(
      DEFAULT_PROJECTS.map((p) =>
        db
          .prepare(
            `INSERT INTO projects (name, description, category, image_url, live_url, sort_order, enabled) VALUES (?, ?, ?, ?, ?, ?, 1)`
          )
          .bind(p.name, p.description, p.category, p.imageUrl, p.liveUrl, p.sortOrder)
      )
    );
  }

  const priceCount = await db.prepare('SELECT COUNT(*) as c FROM pricing_packages').first<{ c: number }>();
  if ((priceCount?.c || 0) === 0) {
    await db.batch(
      DEFAULT_PRICING.map((pkg) =>
        db
          .prepare(
            `INSERT INTO pricing_packages (name, price, description, features_json, contact_button_text, highlighted, sort_order, enabled) VALUES (?, ?, ?, ?, ?, ?, ?, 1)`
          )
          .bind(
            pkg.name,
            pkg.price,
            pkg.description,
            JSON.stringify(pkg.features),
            pkg.contactButtonText,
            pkg.highlighted ? 1 : 0,
            pkg.sortOrder
          )
      )
    );
  }

  const navCount = await db.prepare('SELECT COUNT(*) as c FROM nav_items').first<{ c: number }>();
  if ((navCount?.c || 0) === 0) {
    await db.batch(
      DEFAULT_NAV.map((n) =>
        db
          .prepare(
            `INSERT INTO nav_items (section_key, label, href, icon_name, sort_order, enabled) VALUES (?, ?, ?, ?, ?, 1)`
          )
          .bind(n.sectionKey, n.label, n.href, n.iconName, n.sortOrder)
      )
    );
  }
}

async function getD1SiteData(db: D1Database, includeDisabled: boolean): Promise<PublicSiteData> {
  const sectionsRes = await db.prepare('SELECT section_key, data_json FROM site_sections').all<{
    section_key: string;
    data_json: string;
  }>();
  const sectionMap = new Map<string, string>();
  for (const row of sectionsRes.results) {
    sectionMap.set(row.section_key, row.data_json);
  }

  const home = parseJsonSafe<HomeContent>(sectionMap.get('home'), DEFAULT_HOME);
  const about = parseJsonSafe<AboutContent>(sectionMap.get('about'), DEFAULT_ABOUT);
  const contact = parseJsonSafe<ContactInfo>(sectionMap.get('contact'), DEFAULT_CONTACT);
  const settings = parseJsonSafe<WebsiteSettings>(sectionMap.get('settings'), DEFAULT_SETTINGS);

  const filterSql = includeDisabled ? '' : 'WHERE enabled = 1 ';

  const [servicesRes, whyRes, projRes, priceRes, navRes] = await Promise.all([
    db.prepare(`SELECT * FROM services ${filterSql}ORDER BY sort_order ASC, id ASC`).all<Record<string, unknown>>(),
    db.prepare(`SELECT * FROM why_choose_us ${filterSql}ORDER BY sort_order ASC, id ASC`).all<Record<string, unknown>>(),
    db.prepare(`SELECT * FROM projects ${filterSql}ORDER BY sort_order ASC, id ASC`).all<Record<string, unknown>>(),
    db.prepare(`SELECT * FROM pricing_packages ${filterSql}ORDER BY sort_order ASC, id ASC`).all<Record<string, unknown>>(),
    db.prepare(`SELECT * FROM nav_items ${filterSql}ORDER BY sort_order ASC, id ASC`).all<Record<string, unknown>>(),
  ]);

  const services: ServiceItem[] = servicesRes.results.map((r) => ({
    id: Number(r.id),
    title: String(r.title),
    description: String(r.description),
    iconName: String(r.icon_name),
    imageUrl: String(r.image_url || ''),
    learnMoreText: String(r.learn_more_text || 'Learn More'),
    contactText: String(r.contact_text || 'Contact Now'),
    deliverables: parseJsonSafe<string[]>(String(r.deliverables_json || '[]'), []),
    sortOrder: Number(r.sort_order),
    enabled: Boolean(r.enabled),
  }));

  const whyChooseUs: WhyChooseItem[] = whyRes.results.map((r) => ({
    id: Number(r.id),
    title: String(r.title),
    description: String(r.description),
    iconName: String(r.icon_name),
    sortOrder: Number(r.sort_order),
    enabled: Boolean(r.enabled),
  }));

  const projects: ProjectItem[] = projRes.results.map((r) => ({
    id: Number(r.id),
    name: String(r.name),
    description: String(r.description),
    category: String(r.category || 'Web Development'),
    imageUrl: String(r.image_url || ''),
    liveUrl: String(r.live_url || ''),
    sortOrder: Number(r.sort_order),
    enabled: Boolean(r.enabled),
  }));

  const pricing: PricingPackage[] = priceRes.results.map((r) => ({
    id: Number(r.id),
    name: String(r.name),
    price: String(r.price),
    description: String(r.description),
    features: parseJsonSafe<string[]>(String(r.features_json || '[]'), []),
    contactButtonText: String(r.contact_button_text || 'Contact Now'),
    highlighted: Boolean(r.highlighted),
    sortOrder: Number(r.sort_order),
    enabled: Boolean(r.enabled),
  }));

  const navigation: NavItem[] = navRes.results.map((r) => ({
    id: Number(r.id),
    sectionKey: String(r.section_key),
    label: String(r.label),
    href: String(r.href),
    iconName: String(r.icon_name),
    sortOrder: Number(r.sort_order),
    enabled: Boolean(r.enabled),
  }));

  return {
    home,
    about,
    services,
    whyChooseUs,
    projects,
    pricing,
    contact,
    navigation,
    settings,
  };
}

function getAuthorizedUsername(env: CloudflareEnv): string {
  return (env.ADMIN_USERNAME || 'nexora').trim() || 'nexora';
}

async function isSetupRequiredD1(db: D1Database, env: CloudflareEnv): Promise<boolean> {
  if ((env.ADMIN_PASSWORD || '').trim().length > 0) return false;
  const row = await db.prepare('SELECT id FROM admin_config WHERE id = 1').first<{ id: number }>();
  return !row;
}

async function getAuthenticatedAdminD1(req: Request, db: D1Database): Promise<string | null> {
  const cookies = parseCookies(req.headers.get('cookie'));
  const token = cookies[SESSION_COOKIE_NAME];
  if (!token) return null;
  const tokenHash = await sha256Hex(token);
  const now = Date.now();
  const session = await db
    .prepare('SELECT username, expires_at FROM admin_sessions WHERE token_hash = ?')
    .bind(tokenHash)
    .first<{ username: string; expires_at: number }>();
  if (!session) return null;
  if (session.expires_at < now) {
    await db.prepare('DELETE FROM admin_sessions WHERE token_hash = ?').bind(tokenHash).run();
    return null;
  }
  await db
    .prepare('UPDATE admin_sessions SET expires_at = ? WHERE token_hash = ?')
    .bind(now + SESSION_TTL_MS, tokenHash)
    .run();
  return session.username;
}

async function createSessionD1(db: D1Database, username: string): Promise<string> {
  const now = Date.now();
  await db.prepare('DELETE FROM admin_sessions WHERE expires_at < ?').bind(now).run();
  const rawBytes = crypto.getRandomValues(new Uint8Array(32));
  const rawToken = bytesToHex(rawBytes);
  const tokenHash = await sha256Hex(rawToken);
  await db
    .prepare('INSERT INTO admin_sessions (token_hash, username, expires_at, created_at) VALUES (?, ?, ?, ?)')
    .bind(tokenHash, username, now + SESSION_TTL_MS, now)
    .run();
  return rawToken;
}

function base64ToUint8Array(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export async function onRequest(context: PagesContext): Promise<Response> {
  try {
    return await handleApiRequest(context);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Internal server error';
    return jsonResponse({ error: message }, 500);
  }
}

async function handleApiRequest(context: PagesContext): Promise<Response> {
  const { request: req, env } = context;
  const url = new URL(req.url);
  const route = url.pathname.replace(/^\/api/, '') || '/';
  const method = req.method.toUpperCase();

  // Public site read: always works even if D1 isn't bound yet
  if (route === '/site' && method === 'GET') {
    if (!env.DB) {
      return jsonResponse(DEFAULT_PUBLIC_SITE_DATA);
    }
    await ensureD1SchemaAndSeed(env.DB);
    return jsonResponse(await getD1SiteData(env.DB, false));
  }

  // Auth status: always returns structured JSON even before D1 is bound
  if (route === '/admin/auth-status' && method === 'GET') {
    if (!env.DB) {
      return jsonResponse({
        authenticated: false,
        setupRequired: false,
        usernameHint: getAuthorizedUsername(env),
        dbConfigured: false,
        notice:
          'Bind a Cloudflare D1 database named DB in Cloudflare Pages Settings -> Functions -> D1 database bindings, then redeploy.',
      });
    }
    await ensureD1SchemaAndSeed(env.DB);
    const user = await getAuthenticatedAdminD1(req, env.DB);
    return jsonResponse({
      authenticated: Boolean(user),
      setupRequired: await isSetupRequiredD1(env.DB, env),
      usernameHint: getAuthorizedUsername(env),
      dbConfigured: true,
    });
  }

  if (!env.DB) {
    return jsonResponse(
      {
        error:
          'Cloudflare D1 database binding "DB" is not configured yet. Bind a D1 database named DB in Cloudflare Pages Settings -> Functions.',
      },
      503
    );
  }

  const db = env.DB;
  await ensureD1SchemaAndSeed(db);

  // Public inquiry submission
  if (route === '/inquiries' && method === 'POST') {
    const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const name = String(body.name || '').trim();
    const phone = String(body.phone || '').trim();
    const service = String(body.service || '').trim();
    const message = String(body.message || '').trim();

    const validation = validateInquiryInput({ name, phone, service, message });
    if (!validation.valid) {
      return jsonResponse(
        { error: 'Please correct the highlighted fields.', errors: validation.errors },
        400
      );
    }

    const res = await db
      .prepare(`INSERT INTO inquiries (name, phone, service, message, status) VALUES (?, ?, ?, ?, 'new')`)
      .bind(name, phone, service, message)
      .run();

    return jsonResponse(
      {
        id: Number(res.meta?.last_row_id || 0),
        message: 'Inquiry received successfully. Our team in Koppa will contact you shortly.',
      },
      201
    );
  }

  // One-time owner password setup
  if (route === '/admin/setup' && method === 'POST') {
    if (!verifyCsrf(req)) return jsonResponse({ error: 'Cross-origin request blocked.' }, 403);
    const ip = getClientIp(req);
    const limit = evaluateRateLimit(
      loginAttempts.get(ip),
      Date.now(),
      LOGIN_RATE_MAX_ATTEMPTS,
      LOGIN_RATE_WINDOW_MS
    );
    if (limit.allowed) loginAttempts.set(ip, limit.nextEntry);
    if (!limit.allowed) {
      return jsonResponse(
        { error: `Too many attempts. Try again in ${limit.retryAfterSec}s.` },
        429,
        { 'Retry-After': String(limit.retryAfterSec) }
      );
    }

    const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const username = String(body.username || '');
    const password = String(body.password || '');
    const confirmPassword = String(body.confirmPassword || '');
    const check = validateAdminSetupInput(username, password, confirmPassword);
    if (!check.valid) return jsonResponse({ error: check.error }, 400);

    const authUser = getAuthorizedUsername(env);
    if (username.trim() !== authUser) {
      return jsonResponse({ error: 'Invalid administrator username.' }, 400);
    }
    if ((env.ADMIN_PASSWORD || '').trim().length > 0) {
      return jsonResponse({ error: 'Password is already configured via environment secret.' }, 409);
    }
    const existing = await db.prepare('SELECT id FROM admin_config WHERE id = 1').first();
    if (existing) {
      return jsonResponse({ error: 'Owner password has already been claimed.' }, 409);
    }

    const hashed = await hashPasswordPbkdf2(password);
    await db
      .prepare(`INSERT INTO admin_config (id, username, password_hash, updated_at) VALUES (1, ?, ?, datetime('now'))`)
      .bind(authUser, hashed)
      .run();

    loginAttempts.delete(ip);
    const token = await createSessionD1(db, authUser);
    return jsonResponse({ authenticated: true, username: authUser }, 200, {
      'Set-Cookie': buildSessionCookie(req, token),
    });
  }

  // Admin Login
  if (route === '/admin/login' && method === 'POST') {
    if (!verifyCsrf(req)) return jsonResponse({ error: 'Cross-origin request blocked.' }, 403);
    const ip = getClientIp(req);
    const limit = evaluateRateLimit(
      loginAttempts.get(ip),
      Date.now(),
      LOGIN_RATE_MAX_ATTEMPTS,
      LOGIN_RATE_WINDOW_MS
    );
    if (limit.allowed) loginAttempts.set(ip, limit.nextEntry);
    if (!limit.allowed) {
      return jsonResponse(
        { error: `Too many failed login attempts. Try again in ${limit.retryAfterSec}s.` },
        429,
        { 'Retry-After': String(limit.retryAfterSec) }
      );
    }

    const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const username = String(body.username || '').trim();
    const password = String(body.password || '');
    if (!username || !password) {
      return jsonResponse({ error: 'Username and password are required.' }, 400);
    }

    const authUser = getAuthorizedUsername(env);
    let valid = false;
    if (username === authUser) {
      const envPw = (env.ADMIN_PASSWORD || '').trim();
      if (envPw.length > 0) {
        valid = await timingSafeStringEqual(password, envPw);
      } else {
        const row = await db
          .prepare('SELECT username, password_hash FROM admin_config WHERE id = 1')
          .first<{ username: string; password_hash: string }>();
        if (row && row.username === authUser) {
          valid = await verifyPasswordPbkdf2(password, row.password_hash);
        }
      }
    }

    if (!valid) {
      return jsonResponse({ error: 'Invalid username or password.' }, 401);
    }

    loginAttempts.delete(ip);
    const token = await createSessionD1(db, authUser);
    return jsonResponse({ authenticated: true, username: authUser }, 200, {
      'Set-Cookie': buildSessionCookie(req, token),
    });
  }

  // Admin Logout
  if (route === '/admin/logout' && method === 'POST') {
    if (!verifyCsrf(req)) return jsonResponse({ error: 'Cross-origin request blocked.' }, 403);
    const cookies = parseCookies(req.headers.get('cookie'));
    const token = cookies[SESSION_COOKIE_NAME];
    if (token) {
      await db.prepare('DELETE FROM admin_sessions WHERE token_hash = ?').bind(await sha256Hex(token)).run();
    }
    return jsonResponse({ authenticated: false }, 200, {
      'Set-Cookie': buildSessionCookie(req, '', true),
    });
  }

  // All routes below require authenticated admin + CSRF validation
  if (!route.startsWith('/admin/')) {
    return jsonResponse({ error: 'Not found' }, 404);
  }
  if (!verifyCsrf(req)) {
    return jsonResponse({ error: 'Cross-origin mutation blocked.' }, 403);
  }
  const adminUser = await getAuthenticatedAdminD1(req, db);
  if (!adminUser) {
    return jsonResponse({ error: 'Unauthorized. Please log in.' }, 401);
  }

  // Admin full site data + inquiries
  if (route === '/admin/site-data' && method === 'GET') {
    const siteData = await getD1SiteData(db, true);
    const inqRes = await db
      .prepare('SELECT * FROM inquiries ORDER BY id DESC LIMIT 200')
      .all<Record<string, unknown>>();
    const inquiries: InquiryItem[] = inqRes.results.map((r) => ({
      id: Number(r.id),
      name: String(r.name),
      phone: String(r.phone),
      service: String(r.service),
      message: String(r.message),
      status: String(r.status || 'new') as InquiryItem['status'],
      createdAt: String(r.created_at),
    }));
    return jsonResponse({ ...siteData, inquiries });
  }

  // Image upload (R2 if bound, otherwise D1 uploaded_assets)
  if (route === '/admin/upload' && method === 'POST') {
    const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const filename = String(body.filename || 'image.png');
    const dataBase64 = String(body.dataBase64 || '');
    if (!dataBase64) return jsonResponse({ error: 'No image data provided.' }, 400);

    const cleanBase64 = dataBase64.replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, '');
    let bytes: Uint8Array;
    try {
      bytes = base64ToUint8Array(cleanBase64);
    } catch {
      return jsonResponse({ error: 'Invalid base64 image payload.' }, 400);
    }
    if (bytes.length === 0 || bytes.length > 5 * 1024 * 1024) {
      return jsonResponse({ error: 'Image must be between 1 byte and 5 MB.' }, 400);
    }

    let ext = '';
    let contentType = '';
    if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) {
      ext = '.png';
      contentType = 'image/png';
    } else if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
      ext = '.jpg';
      contentType = 'image/jpeg';
    } else if (
      bytes.length >= 12 &&
      String.fromCharCode(...bytes.slice(0, 4)) === 'RIFF' &&
      String.fromCharCode(...bytes.slice(8, 12)) === 'WEBP'
    ) {
      ext = '.webp';
      contentType = 'image/webp';
    } else if (filename.toLowerCase().endsWith('.svg')) {
      const text = new TextDecoder().decode(bytes);
      if (/<script|on\w+\s*=|javascript:/i.test(text) || !/<svg[\s>]/i.test(text)) {
        return jsonResponse({ error: 'SVG contains disallowed content or is invalid.' }, 400);
      }
      ext = '.svg';
      contentType = 'image/svg+xml';
    }

    if (!ext) {
      return jsonResponse({ error: 'Unsupported image format. Use PNG, JPG, WebP, or safe SVG.' }, 400);
    }

    const randomHex = bytesToHex(crypto.getRandomValues(new Uint8Array(6)));
    const safeKey = `${Date.now()}-${randomHex}${ext}`;

    if (env.UPLOADS) {
      await env.UPLOADS.put(safeKey, bytes, { httpMetadata: { contentType } });
    } else {
      await db
        .prepare(`INSERT INTO uploaded_assets (asset_key, content_type, data_base64) VALUES (?, ?, ?)`)
        .bind(safeKey, contentType, cleanBase64)
        .run();
    }

    return jsonResponse({ url: `/uploads/${safeKey}` }, 201);
  }

  // Sections PUT
  const sectionMatch = route.match(/^\/admin\/sections\/(home|about|contact|settings)$/);
  if (sectionMatch && method === 'PUT') {
    const key = sectionMatch[1];
    const current = await getD1SiteData(db, true);
    const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;

    if (key === 'home') {
      const b = body as Partial<HomeContent>;
      if (!b.brandName?.trim() || !b.headline?.trim()) {
        return jsonResponse({ error: 'Brand name and headline are required.' }, 400);
      }
      if (b.heroImageUrl && !isSafeAssetUrl(b.heroImageUrl)) {
        return jsonResponse({ error: 'Invalid hero image URL.' }, 400);
      }
      const updated: HomeContent = {
        brandName: b.brandName.trim(),
        headline: b.headline.trim(),
        subheading: (b.subheading ?? current.home.subheading).trim(),
        primaryCtaText: (b.primaryCtaText ?? current.home.primaryCtaText).trim() || 'CONTACT NOW',
        primaryCtaTarget: sanitizeHttpUrl(b.primaryCtaTarget ?? current.home.primaryCtaTarget) || '#contact',
        secondaryCtaText: (b.secondaryCtaText ?? current.home.secondaryCtaText).trim() || 'EXPLORE OUR SERVICES',
        secondaryCtaTarget: sanitizeHttpUrl(b.secondaryCtaTarget ?? current.home.secondaryCtaTarget) || '#services',
        heroImageUrl: b.heroImageUrl !== undefined ? b.heroImageUrl.trim() : current.home.heroImageUrl,
        locationLabel: (b.locationLabel ?? current.home.locationLabel).trim(),
      };
      await db
        .prepare(
          `INSERT INTO site_sections (section_key, data_json, updated_at) VALUES ('home', ?, datetime('now'))
           ON CONFLICT(section_key) DO UPDATE SET data_json = excluded.data_json, updated_at = datetime('now')`
        )
        .bind(JSON.stringify(updated))
        .run();
      return jsonResponse(updated);
    }

    if (key === 'about') {
      const b = body as Partial<AboutContent>;
      if (!b.title?.trim() || !b.description?.trim()) {
        return jsonResponse({ error: 'About title and description are required.' }, 400);
      }
      if (b.imageUrl && !isSafeAssetUrl(b.imageUrl)) {
        return jsonResponse({ error: 'Invalid about image URL.' }, 400);
      }
      const updated: AboutContent = {
        title: b.title.trim(),
        subtitle: (b.subtitle ?? current.about.subtitle).trim(),
        description: b.description.trim(),
        missionStatement: (b.missionStatement ?? current.about.missionStatement).trim(),
        locationText: (b.locationText ?? current.about.locationText).trim(),
        imageUrl: b.imageUrl !== undefined ? b.imageUrl.trim() : current.about.imageUrl,
        highlights: Array.isArray(b.highlights)
          ? b.highlights.map((h) => String(h).trim()).filter(Boolean)
          : current.about.highlights,
      };
      await db
        .prepare(
          `INSERT INTO site_sections (section_key, data_json, updated_at) VALUES ('about', ?, datetime('now'))
           ON CONFLICT(section_key) DO UPDATE SET data_json = excluded.data_json, updated_at = datetime('now')`
        )
        .bind(JSON.stringify(updated))
        .run();
      return jsonResponse(updated);
    }

    if (key === 'contact') {
      const b = body as Partial<ContactInfo>;
      if (!b.businessName?.trim() || !b.phone?.trim()) {
        return jsonResponse({ error: 'Business name and phone number are required.' }, 400);
      }
      const updated: ContactInfo = {
        businessName: b.businessName.trim(),
        location: (b.location ?? current.contact.location).trim(),
        phone: b.phone.trim(),
        whatsapp: (b.whatsapp ?? b.phone).trim(),
        instagramHandle: (b.instagramHandle ?? current.contact.instagramHandle).trim().replace(/^@/, ''),
        instagramUrl: sanitizeHttpUrl(b.instagramUrl ?? current.contact.instagramUrl) || current.contact.instagramUrl,
        email: (b.email ?? current.contact.email).trim(),
        heading: (b.heading ?? current.contact.heading).trim(),
        subheading: (b.subheading ?? current.contact.subheading).trim(),
        primaryButtonText: (b.primaryButtonText ?? current.contact.primaryButtonText).trim() || 'CONTACT NOW',
      };
      await db
        .prepare(
          `INSERT INTO site_sections (section_key, data_json, updated_at) VALUES ('contact', ?, datetime('now'))
           ON CONFLICT(section_key) DO UPDATE SET data_json = excluded.data_json, updated_at = datetime('now')`
        )
        .bind(JSON.stringify(updated))
        .run();
      return jsonResponse(updated);
    }

    if (key === 'settings') {
      const b = body as Partial<WebsiteSettings>;
      if (b.logoUrl && !isSafeAssetUrl(b.logoUrl)) {
        return jsonResponse({ error: 'Invalid logo URL.' }, 400);
      }
      const updated: WebsiteSettings = {
        siteTitle: (b.siteTitle ?? current.settings.siteTitle).trim() || current.settings.siteTitle,
        metaDescription: (b.metaDescription ?? current.settings.metaDescription).trim(),
        logoUrl: b.logoUrl !== undefined ? b.logoUrl.trim() : current.settings.logoUrl,
        sidebarCtaText: (b.sidebarCtaText ?? current.settings.sidebarCtaText).trim() || 'CONTACT NOW',
        footerTagline: (b.footerTagline ?? current.settings.footerTagline).trim(),
        sectionsEnabled: {
          ...current.settings.sectionsEnabled,
          ...(b.sectionsEnabled || {}),
        },
      };
      await db
        .prepare(
          `INSERT INTO site_sections (section_key, data_json, updated_at) VALUES ('settings', ?, datetime('now'))
           ON CONFLICT(section_key) DO UPDATE SET data_json = excluded.data_json, updated_at = datetime('now')`
        )
        .bind(JSON.stringify(updated))
        .run();
      return jsonResponse(updated);
    }
  }

  // Services CRUD + Reorder
  if (route === '/admin/services' && method === 'POST') {
    const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const title = String(b.title || '').trim();
    const description = String(b.description || '').trim();
    const imageUrl = String(b.imageUrl || '').trim();
    if (!title || !description) return jsonResponse({ error: 'Service name and description are required.' }, 400);
    if (imageUrl && !isSafeAssetUrl(imageUrl)) return jsonResponse({ error: 'Invalid image URL.' }, 400);
    const maxRow = await db.prepare('SELECT COALESCE(MAX(sort_order), -1) as m FROM services').first<{ m: number }>();
    const deliverables = Array.isArray(b.deliverables) ? b.deliverables.map((x) => String(x).trim()).filter(Boolean) : [];
    const res = await db
      .prepare(
        `INSERT INTO services (title, description, icon_name, image_url, learn_more_text, contact_text, deliverables_json, sort_order, enabled)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        title,
        description,
        String(b.iconName || 'Globe'),
        imageUrl,
        String(b.learnMoreText || 'Learn More').trim() || 'Learn More',
        String(b.contactText || 'Contact Now').trim() || 'Contact Now',
        JSON.stringify(deliverables),
        Number(maxRow?.m ?? -1) + 1,
        b.enabled === false ? 0 : 1
      )
      .run();
    return jsonResponse({ id: Number(res.meta?.last_row_id || 0) }, 201);
  }

  if (route === '/admin/services/reorder' && method === 'POST') {
    const b = (await req.json().catch(() => ({}))) as { ids?: number[] };
    const ids = Array.isArray(b.ids) ? b.ids : [];
    if (ids.length > 0) {
      await db.batch(ids.map((id, idx) => db.prepare('UPDATE services SET sort_order = ? WHERE id = ?').bind(idx, Number(id))));
    }
    return jsonResponse({ ok: true });
  }

  const svcIdMatch = route.match(/^\/admin\/services\/(\d+)$/);
  if (svcIdMatch) {
    const id = Number(svcIdMatch[1]);
    if (method === 'PUT') {
      const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;
      const title = String(b.title || '').trim();
      const description = String(b.description || '').trim();
      const imageUrl = String(b.imageUrl || '').trim();
      if (!title || !description) return jsonResponse({ error: 'Service name and description are required.' }, 400);
      if (imageUrl && !isSafeAssetUrl(imageUrl)) return jsonResponse({ error: 'Invalid image URL.' }, 400);
      const deliverables = Array.isArray(b.deliverables) ? b.deliverables.map((x) => String(x).trim()).filter(Boolean) : [];
      await db
        .prepare(
          `UPDATE services SET title = ?, description = ?, icon_name = ?, image_url = ?, learn_more_text = ?, contact_text = ?, deliverables_json = ?, enabled = ? WHERE id = ?`
        )
        .bind(
          title,
          description,
          String(b.iconName || 'Globe'),
          imageUrl,
          String(b.learnMoreText || 'Learn More').trim() || 'Learn More',
          String(b.contactText || 'Contact Now').trim() || 'Contact Now',
          JSON.stringify(deliverables),
          b.enabled === false ? 0 : 1,
          id
        )
        .run();
      return jsonResponse({ ok: true });
    }
    if (method === 'DELETE') {
      await db.prepare('DELETE FROM services WHERE id = ?').bind(id).run();
      return jsonResponse({ ok: true });
    }
  }

  // Why Choose Us CRUD + Reorder
  if (route === '/admin/why-choose-us' && method === 'POST') {
    const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const title = String(b.title || '').trim();
    const description = String(b.description || '').trim();
    if (!title || !description) return jsonResponse({ error: 'Title and description are required.' }, 400);
    const maxRow = await db.prepare('SELECT COALESCE(MAX(sort_order), -1) as m FROM why_choose_us').first<{ m: number }>();
    const res = await db
      .prepare(`INSERT INTO why_choose_us (title, description, icon_name, sort_order, enabled) VALUES (?, ?, ?, ?, ?)`)
      .bind(title, description, String(b.iconName || 'ShieldCheck'), Number(maxRow?.m ?? -1) + 1, b.enabled === false ? 0 : 1)
      .run();
    return jsonResponse({ id: Number(res.meta?.last_row_id || 0) }, 201);
  }

  if (route === '/admin/why-choose-us/reorder' && method === 'POST') {
    const b = (await req.json().catch(() => ({}))) as { ids?: number[] };
    const ids = Array.isArray(b.ids) ? b.ids : [];
    if (ids.length > 0) {
      await db.batch(ids.map((id, idx) => db.prepare('UPDATE why_choose_us SET sort_order = ? WHERE id = ?').bind(idx, Number(id))));
    }
    return jsonResponse({ ok: true });
  }

  const whyIdMatch = route.match(/^\/admin\/why-choose-us\/(\d+)$/);
  if (whyIdMatch) {
    const id = Number(whyIdMatch[1]);
    if (method === 'PUT') {
      const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;
      const title = String(b.title || '').trim();
      const description = String(b.description || '').trim();
      if (!title || !description) return jsonResponse({ error: 'Title and description are required.' }, 400);
      await db
        .prepare(`UPDATE why_choose_us SET title = ?, description = ?, icon_name = ?, enabled = ? WHERE id = ?`)
        .bind(title, description, String(b.iconName || 'ShieldCheck'), b.enabled === false ? 0 : 1, id)
        .run();
      return jsonResponse({ ok: true });
    }
    if (method === 'DELETE') {
      await db.prepare('DELETE FROM why_choose_us WHERE id = ?').bind(id).run();
      return jsonResponse({ ok: true });
    }
  }

  // Projects CRUD + Reorder
  if (route === '/admin/projects' && method === 'POST') {
    const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const name = String(b.name || '').trim();
    const description = String(b.description || '').trim();
    const imageUrl = String(b.imageUrl || '').trim();
    const liveUrl = sanitizeHttpUrl(String(b.liveUrl || ''));
    if (!name || !description) return jsonResponse({ error: 'Project name and description are required.' }, 400);
    if (imageUrl && !isSafeAssetUrl(imageUrl)) return jsonResponse({ error: 'Invalid project image URL.' }, 400);
    const maxRow = await db.prepare('SELECT COALESCE(MAX(sort_order), -1) as m FROM projects').first<{ m: number }>();
    const res = await db
      .prepare(
        `INSERT INTO projects (name, description, category, image_url, live_url, sort_order, enabled) VALUES (?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        name,
        description,
        String(b.category || 'Web Development').trim() || 'Web Development',
        imageUrl,
        liveUrl,
        Number(maxRow?.m ?? -1) + 1,
        b.enabled === false ? 0 : 1
      )
      .run();
    return jsonResponse({ id: Number(res.meta?.last_row_id || 0) }, 201);
  }

  if (route === '/admin/projects/reorder' && method === 'POST') {
    const b = (await req.json().catch(() => ({}))) as { ids?: number[] };
    const ids = Array.isArray(b.ids) ? b.ids : [];
    if (ids.length > 0) {
      await db.batch(ids.map((id, idx) => db.prepare('UPDATE projects SET sort_order = ? WHERE id = ?').bind(idx, Number(id))));
    }
    return jsonResponse({ ok: true });
  }

  const projIdMatch = route.match(/^\/admin\/projects\/(\d+)$/);
  if (projIdMatch) {
    const id = Number(projIdMatch[1]);
    if (method === 'PUT') {
      const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;
      const name = String(b.name || '').trim();
      const description = String(b.description || '').trim();
      const imageUrl = String(b.imageUrl || '').trim();
      const liveUrl = sanitizeHttpUrl(String(b.liveUrl || ''));
      if (!name || !description) return jsonResponse({ error: 'Project name and description are required.' }, 400);
      if (imageUrl && !isSafeAssetUrl(imageUrl)) return jsonResponse({ error: 'Invalid project image URL.' }, 400);
      await db
        .prepare(
          `UPDATE projects SET name = ?, description = ?, category = ?, image_url = ?, live_url = ?, enabled = ? WHERE id = ?`
        )
        .bind(
          name,
          description,
          String(b.category || 'Web Development').trim() || 'Web Development',
          imageUrl,
          liveUrl,
          b.enabled === false ? 0 : 1,
          id
        )
        .run();
      return jsonResponse({ ok: true });
    }
    if (method === 'DELETE') {
      await db.prepare('DELETE FROM projects WHERE id = ?').bind(id).run();
      return jsonResponse({ ok: true });
    }
  }

  // Pricing CRUD + Reorder
  if (route === '/admin/pricing' && method === 'POST') {
    const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const name = String(b.name || '').trim();
    const price = String(b.price || '').trim();
    const description = String(b.description || '').trim();
    if (!name || !price || !description) {
      return jsonResponse({ error: 'Package name, price label, and description are required.' }, 400);
    }
    const maxRow = await db.prepare('SELECT COALESCE(MAX(sort_order), -1) as m FROM pricing_packages').first<{ m: number }>();
    const features = Array.isArray(b.features) ? b.features.map((f) => String(f).trim()).filter(Boolean) : [];
    const res = await db
      .prepare(
        `INSERT INTO pricing_packages (name, price, description, features_json, contact_button_text, highlighted, sort_order, enabled)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        name,
        price,
        description,
        JSON.stringify(features),
        String(b.contactButtonText || 'Contact Now').trim() || 'Contact Now',
        b.highlighted ? 1 : 0,
        Number(maxRow?.m ?? -1) + 1,
        b.enabled === false ? 0 : 1
      )
      .run();
    return jsonResponse({ id: Number(res.meta?.last_row_id || 0) }, 201);
  }

  if (route === '/admin/pricing/reorder' && method === 'POST') {
    const b = (await req.json().catch(() => ({}))) as { ids?: number[] };
    const ids = Array.isArray(b.ids) ? b.ids : [];
    if (ids.length > 0) {
      await db.batch(ids.map((id, idx) => db.prepare('UPDATE pricing_packages SET sort_order = ? WHERE id = ?').bind(idx, Number(id))));
    }
    return jsonResponse({ ok: true });
  }

  const priceIdMatch = route.match(/^\/admin\/pricing\/(\d+)$/);
  if (priceIdMatch) {
    const id = Number(priceIdMatch[1]);
    if (method === 'PUT') {
      const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;
      const name = String(b.name || '').trim();
      const price = String(b.price || '').trim();
      const description = String(b.description || '').trim();
      if (!name || !price || !description) {
        return jsonResponse({ error: 'Package name, price label, and description are required.' }, 400);
      }
      const features = Array.isArray(b.features) ? b.features.map((f) => String(f).trim()).filter(Boolean) : [];
      await db
        .prepare(
          `UPDATE pricing_packages SET name = ?, price = ?, description = ?, features_json = ?, contact_button_text = ?, highlighted = ?, enabled = ? WHERE id = ?`
        )
        .bind(
          name,
          price,
          description,
          JSON.stringify(features),
          String(b.contactButtonText || 'Contact Now').trim() || 'Contact Now',
          b.highlighted ? 1 : 0,
          b.enabled === false ? 0 : 1,
          id
        )
        .run();
      return jsonResponse({ ok: true });
    }
    if (method === 'DELETE') {
      await db.prepare('DELETE FROM pricing_packages WHERE id = ?').bind(id).run();
      return jsonResponse({ ok: true });
    }
  }

  // Navigation update
  if (route === '/admin/navigation' && method === 'PUT') {
    const b = (await req.json().catch(() => ({}))) as { items?: NavItem[] };
    const items = Array.isArray(b.items) ? b.items : [];
    if (items.length > 0) {
      await db.batch(
        items.map((item, idx) =>
          db
            .prepare(`UPDATE nav_items SET label = ?, href = ?, icon_name = ?, sort_order = ?, enabled = ? WHERE id = ?`)
            .bind(
              String(item.label || '').trim() || 'Section',
              sanitizeHttpUrl(String(item.href || '#home')) || '#home',
              String(item.iconName || 'Home'),
              idx,
              item.enabled ? 1 : 0,
              Number(item.id)
            )
        )
      );
    }
    return jsonResponse({ ok: true });
  }

  // Inquiries management
  const inqIdMatch = route.match(/^\/admin\/inquiries\/(\d+)$/);
  if (inqIdMatch) {
    const id = Number(inqIdMatch[1]);
    if (method === 'PATCH') {
      const b = (await req.json().catch(() => ({}))) as { status?: string };
      const status = String(b.status || 'new');
      if (!['new', 'contacted', 'archived'].includes(status)) {
        return jsonResponse({ error: 'Invalid inquiry status.' }, 400);
      }
      await db.prepare('UPDATE inquiries SET status = ? WHERE id = ?').bind(status, id).run();
      return jsonResponse({ ok: true });
    }
    if (method === 'DELETE') {
      await db.prepare('DELETE FROM inquiries WHERE id = ?').bind(id).run();
      return jsonResponse({ ok: true });
    }
  }

  return jsonResponse({ error: 'Not found' }, 404);
}
