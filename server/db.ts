import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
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
} from '../src/types/site.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
export const UPLOADS_DIR = path.resolve(DATA_DIR, 'uploads');
const DB_PATH = path.resolve(DATA_DIR, 'nexora.db');

fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

export const db = new DatabaseSync(DB_PATH);
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

db.exec(`
  CREATE TABLE IF NOT EXISTS site_sections (
    section_key TEXT PRIMARY KEY,
    data_json TEXT NOT NULL,
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS services (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    icon_name TEXT NOT NULL DEFAULT 'Globe',
    image_url TEXT NOT NULL DEFAULT '',
    learn_more_text TEXT NOT NULL DEFAULT 'Learn More',
    contact_text TEXT NOT NULL DEFAULT 'Contact Now',
    deliverables_json TEXT NOT NULL DEFAULT '[]',
    sort_order INTEGER NOT NULL DEFAULT 0,
    enabled INTEGER NOT NULL DEFAULT 1
  );

  CREATE TABLE IF NOT EXISTS why_choose_us (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    icon_name TEXT NOT NULL DEFAULT 'ShieldCheck',
    sort_order INTEGER NOT NULL DEFAULT 0,
    enabled INTEGER NOT NULL DEFAULT 1
  );

  CREATE TABLE IF NOT EXISTS projects (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    description TEXT NOT NULL,
    category TEXT NOT NULL DEFAULT 'Web Development',
    image_url TEXT NOT NULL DEFAULT '',
    live_url TEXT NOT NULL DEFAULT '',
    sort_order INTEGER NOT NULL DEFAULT 0,
    enabled INTEGER NOT NULL DEFAULT 1
  );

  CREATE TABLE IF NOT EXISTS pricing_packages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    price TEXT NOT NULL,
    description TEXT NOT NULL,
    features_json TEXT NOT NULL DEFAULT '[]',
    contact_button_text TEXT NOT NULL DEFAULT 'Contact Now',
    highlighted INTEGER NOT NULL DEFAULT 0,
    sort_order INTEGER NOT NULL DEFAULT 0,
    enabled INTEGER NOT NULL DEFAULT 1
  );

  CREATE TABLE IF NOT EXISTS nav_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    section_key TEXT NOT NULL,
    label TEXT NOT NULL,
    href TEXT NOT NULL,
    icon_name TEXT NOT NULL DEFAULT 'Home',
    sort_order INTEGER NOT NULL DEFAULT 0,
    enabled INTEGER NOT NULL DEFAULT 1
  );

  CREATE TABLE IF NOT EXISTS inquiries (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    phone TEXT NOT NULL,
    service TEXT NOT NULL,
    message TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'new',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS admin_config (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    username TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS admin_sessions (
    token_hash TEXT PRIMARY KEY,
    username TEXT NOT NULL,
    expires_at INTEGER NOT NULL,
    created_at INTEGER NOT NULL
  );
`);

const DEFAULT_HOME: HomeContent = {
  brandName: 'NEXORA TECHNOLOGIES KOPPA',
  headline: 'WE BUILD YOUR DIGITAL FUTURE.',
  subheading:
    'Transform your ideas into powerful digital experiences with modern websites and innovative technology solutions.',
  primaryCtaText: 'CONTACT NOW',
  primaryCtaTarget: '#contact',
  secondaryCtaText: 'EXPLORE OUR SERVICES',
  secondaryCtaTarget: '#services',
  heroImageUrl: '/src/assets/images/hero_tech_showcase_1796658745238.jpg',
  locationLabel: 'Koppa, Karnataka, India',
};

const DEFAULT_ABOUT: AboutContent = {
  title: 'Engineering Digital Growth from Koppa, Karnataka',
  subtitle:
    'NEXORA TECHNOLOGIES KOPPA helps businesses, entrepreneurs, and individuals build an authoritative online presence.',
  description:
    'Based in Koppa, Karnataka, NEXORA TECHNOLOGIES KOPPA is a dedicated web development and digital solutions partner for growing businesses, local enterprises, startups, and independent professionals.',
  missionStatement:
    'We combine clean software engineering, responsive interface design, and practical local support so every website we deliver loads fast, works across every screen, and drives real customer inquiries.',
  locationText: 'Koppa, Chikkamagaluru District, Karnataka, India',
  imageUrl: '/src/assets/images/about_koppa_studio_1796658747476.jpg',
  highlights: [
    'Modern Web Engineering',
    'Mobile-First Interfaces',
    'Direct Local Support in Koppa',
    'Built for Speed & Search Visibility',
  ],
};

const DEFAULT_CONTACT: ContactInfo = {
  businessName: 'NEXORA TECHNOLOGIES KOPPA',
  location: 'Koppa, Karnataka, India',
  phone: '9481033743',
  whatsapp: '9481033743',
  instagramHandle: 'nexora_technologies_koppa',
  instagramUrl: 'https://www.instagram.com/nexora_technologies_koppa',
  email: '',
  heading: 'Ready to Launch Your Website?',
  subheading:
    'Connect directly with NEXORA TECHNOLOGIES KOPPA via phone, WhatsApp, Instagram, or send your project inquiry below.',
  primaryButtonText: 'CONTACT NOW',
};

const DEFAULT_SETTINGS: WebsiteSettings = {
  siteTitle: 'NEXORA TECHNOLOGIES KOPPA – Website Development & Digital Solutions',
  metaDescription:
    'NEXORA TECHNOLOGIES KOPPA builds modern, responsive business websites, e-commerce platforms, and digital solutions in Koppa, Karnataka.',
  logoUrl: '',
  sidebarCtaText: 'CONTACT NOW',
  footerTagline: 'Websites, E-Commerce & Digital Solutions in Koppa, Karnataka.',
  sectionsEnabled: {
    home: true,
    about: true,
    services: true,
    whyChooseUs: true,
    projects: true,
    pricing: true,
    contact: true,
  },
};

function seedIfEmpty() {
  const upsertSection = db.prepare(
    `INSERT OR IGNORE INTO site_sections (section_key, data_json) VALUES (?, ?)`
  );
  upsertSection.run('home', JSON.stringify(DEFAULT_HOME));
  upsertSection.run('about', JSON.stringify(DEFAULT_ABOUT));
  upsertSection.run('contact', JSON.stringify(DEFAULT_CONTACT));
  upsertSection.run('settings', JSON.stringify(DEFAULT_SETTINGS));

  const serviceCount = (db.prepare('SELECT COUNT(*) as c FROM services').get() as { c: number }).c;
  if (serviceCount === 0) {
    const insertService = db.prepare(`
      INSERT INTO services (title, description, icon_name, image_url, learn_more_text, contact_text, deliverables_json, sort_order, enabled)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)
    `);
    const initialServices = [
      {
        title: 'Business Website Development',
        description:
          'Complete, conversion-focused websites built for shops, agencies, clinics, and service providers to attract customers and showcase credibility.',
        iconName: 'Building2',
        deliverables: ['Responsive multi-page layout', 'WhatsApp & call integration', 'Search-friendly structure', 'Fast page loading'],
      },
      {
        title: 'Personal Portfolio Websites',
        description:
          'Clean, memorable digital portfolios for creators, consultants, engineers, and freelancers to present work and capture client leads.',
        iconName: 'UserCheck',
        deliverables: ['Custom personal branding', 'Interactive project gallery', 'Direct inquiry form', 'Mobile-optimized reading'],
      },
      {
        title: 'Company Websites',
        description:
          'Structured corporate portals that communicate your company vision, leadership, capabilities, and compliance standards with authority.',
        iconName: 'Briefcase',
        deliverables: ['Corporate architecture', 'Capabilities & team pages', 'Document & media support', 'Scalable CMS ready'],
      },
      {
        title: 'E-Commerce Website Development',
        description:
          'Online storefronts designed for product discovery, smooth mobile browsing, catalog management, and direct order workflows.',
        iconName: 'ShoppingBag',
        deliverables: ['Product catalog & filters', 'Cart & order inquiry flow', 'Mobile-friendly checkout UI', 'Inventory management ready'],
      },
      {
        title: 'Landing Page Development',
        description:
          'Focused campaign and product launch pages engineered to highlight value clearly and turn ad or social traffic into inquiries.',
        iconName: 'Rocket',
        deliverables: ['Single-goal conversion layout', 'Lead capture validation', 'High visual clarity', 'Analytics-ready markup'],
      },
      {
        title: 'Custom Website Solutions',
        description:
          'Tailored web applications, booking workflows, dashboards, and custom databases built around your exact business operations.',
        iconName: 'Code2',
        deliverables: ['Bespoke frontend & backend', 'Admin management panels', 'Role-based access control', 'Custom API integrations'],
      },
      {
        title: 'Website Redesign',
        description:
          'Modernize outdated, slow, or non-responsive websites with crisp typography, mobile compatibility, and cleaner customer journeys.',
        iconName: 'RefreshCw',
        deliverables: ['UI/UX modernization', 'Mobile layout overhaul', 'Speed & SEO cleanup', 'Content migration'],
      },
      {
        title: 'Digital Solutions for Local Businesses',
        description:
          'Practical digital presence packages tailored for Koppa and Malnad businesses—connecting Google visibility, WhatsApp ordering, and modern web pages.',
        iconName: 'MapPin',
        deliverables: ['Local business showcase', 'Direct WhatsApp order links', 'Map & direction setup', 'Ongoing local guidance'],
      },
    ];
    initialServices.forEach((s, idx) => {
      insertService.run(
        s.title,
        s.description,
        s.iconName,
        '',
        'Learn More',
        'Contact Now',
        JSON.stringify(s.deliverables),
        idx
      );
    });
  }

  const whyCount = (db.prepare('SELECT COUNT(*) as c FROM why_choose_us').get() as { c: number }).c;
  if (whyCount === 0) {
    const insertWhy = db.prepare(`
      INSERT INTO why_choose_us (title, description, icon_name, sort_order, enabled)
      VALUES (?, ?, ?, ?, 1)
    `);
    const initialWhy = [
      {
        title: 'Modern and Responsive Designs',
        description: 'Clean interfaces engineered to adapt seamlessly across phones, tablets, laptops, and large monitors.',
        iconName: 'LayoutGrid',
      },
      {
        title: 'Affordable Website Solutions',
        description: 'Transparent, practical packages structured for growing entrepreneurs and established regional businesses alike.',
        iconName: 'Wallet',
      },
      {
        title: 'Mobile and Desktop Compatibility',
        description: 'Every layout, button, and form is tested for smooth touch interaction on Android, iOS, and desktop browsers.',
        iconName: 'Smartphone',
      },
      {
        title: 'Professional UI/UX',
        description: 'Clear visual hierarchy, legible typography, and purposeful navigation that guides visitors directly to contact you.',
        iconName: 'Sparkles',
      },
      {
        title: 'Customized Solutions',
        description: 'No rigid cookie-cutter constraints—every page, feature, and workflow is adapted to your business goals.',
        iconName: 'Sliders',
      },
      {
        title: 'Reliable Support',
        description: 'Accessible local communication in Koppa for updates, maintenance, technical guidance, and ongoing improvements.',
        iconName: 'Headphones',
      },
    ];
    initialWhy.forEach((item, idx) => {
      insertWhy.run(item.title, item.description, item.iconName, idx);
    });
  }

  const projectCount = (db.prepare('SELECT COUNT(*) as c FROM projects').get() as { c: number }).c;
  if (projectCount === 0) {
    const insertProject = db.prepare(`
      INSERT INTO projects (name, description, category, image_url, live_url, sort_order, enabled)
      VALUES (?, ?, ?, ?, ?, ?, 1)
    `);
    const initialProjects = [
      {
        name: 'Malnad Spice & Estate Store',
        description:
          'Clean e-commerce storefront showcasing specialty coffee, spices, and estate products with direct WhatsApp ordering and mobile catalog filtering.',
        category: 'E-Commerce Website',
        imageUrl: '/src/assets/images/project_malnad_commerce_1796658747919.jpg',
        liveUrl: '',
      },
      {
        name: 'Sahyadri Agro & Enterprise Portal',
        description:
          'Corporate business website with structured service divisions, inquiry capture, and mobile-responsive client information architecture.',
        category: 'Company Website',
        imageUrl: '/src/assets/images/project_corporate_portal_1796658747034.jpg',
        liveUrl: '',
      },
      {
        name: 'Koppa Retreat & Estate Stay',
        description:
          'Responsive hospitality website highlighting accommodations, local sightseeing guides, and instant phone and WhatsApp booking inquiries.',
        category: 'Business Website',
        imageUrl: '/src/assets/images/project_local_hospitality_1796658748370.jpg',
        liveUrl: '',
      },
    ];
    initialProjects.forEach((p, idx) => {
      insertProject.run(p.name, p.description, p.category, p.imageUrl, p.liveUrl, idx);
    });
  }

  const pricingCount = (db.prepare('SELECT COUNT(*) as c FROM pricing_packages').get() as { c: number }).c;
  if (pricingCount === 0) {
    const insertPricing = db.prepare(`
      INSERT INTO pricing_packages (name, price, description, features_json, contact_button_text, highlighted, sort_order, enabled)
      VALUES (?, ?, ?, ?, ?, ?, ?, 1)
    `);
    const initialPricing = [
      {
        name: 'Starter Presence',
        price: 'Contact for Pricing',
        description: 'Ideal for individuals, freelancers, and new local shops launching their first online presence.',
        features: [
          'Responsive single or multi-section layout',
          'WhatsApp & direct phone call integration',
          'Clean mobile & desktop compatibility',
          'Basic search metadata setup',
        ],
        contactButtonText: 'Contact Now',
        highlighted: 0,
      },
      {
        name: 'Business Growth',
        price: 'Custom Quote',
        description: 'Built for established businesses seeking full service pages, portfolio showcases, and lead generation.',
        features: [
          'Complete multi-page business architecture',
          'Custom UI/UX design & visual polish',
          'Lead capture form & WhatsApp routing',
          'Admin-manageable content support',
        ],
        contactButtonText: 'Contact Now',
        highlighted: 1,
      },
      {
        name: 'E-Commerce & Custom',
        price: 'Tailored Quote',
        description: 'Designed for online stores, custom portals, and businesses needing tailored web applications.',
        features: [
          'Product catalog or custom workflows',
          'Dedicated admin dashboard & database',
          'Performance & security hardening',
          'Priority technical support',
        ],
        contactButtonText: 'Contact Now',
        highlighted: 0,
      },
    ];
    initialPricing.forEach((pkg, idx) => {
      insertPricing.run(
        pkg.name,
        pkg.price,
        pkg.description,
        JSON.stringify(pkg.features),
        pkg.contactButtonText,
        pkg.highlighted,
        idx
      );
    });
  }

  const navCount = (db.prepare('SELECT COUNT(*) as c FROM nav_items').get() as { c: number }).c;
  if (navCount === 0) {
    const insertNav = db.prepare(`
      INSERT INTO nav_items (section_key, label, href, icon_name, sort_order, enabled)
      VALUES (?, ?, ?, ?, ?, 1)
    `);
    const initialNav = [
      { sectionKey: 'home', label: 'Home', href: '#home', iconName: 'Home' },
      { sectionKey: 'about', label: 'About Us', href: '#about', iconName: 'Info' },
      { sectionKey: 'services', label: 'Our Services', href: '#services', iconName: 'Layers' },
      { sectionKey: 'whyChooseUs', label: 'Why Choose Us', href: '#why-choose-us', iconName: 'CheckCircle2' },
      { sectionKey: 'projects', label: 'Our Projects', href: '#projects', iconName: 'FolderKanban' },
      { sectionKey: 'pricing', label: 'Pricing / Packages', href: '#pricing', iconName: 'Tag' },
      { sectionKey: 'contact', label: 'Contact Us', href: '#contact', iconName: 'PhoneCall' },
    ];
    initialNav.forEach((n, idx) => {
      insertNav.run(n.sectionKey, n.label, n.href, n.iconName, idx);
    });
  }
}

seedIfEmpty();

function parseJsonSafe<T>(raw: string | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function getSectionData<T>(key: string, fallback: T): T {
  const row = db
    .prepare('SELECT data_json FROM site_sections WHERE section_key = ?')
    .get(key) as { data_json: string } | undefined;
  return parseJsonSafe<T>(row?.data_json, fallback);
}

export function saveSectionData<T>(key: string, data: T): void {
  db.prepare(
    `INSERT INTO site_sections (section_key, data_json, updated_at)
     VALUES (?, ?, datetime('now'))
     ON CONFLICT(section_key) DO UPDATE SET data_json = excluded.data_json, updated_at = datetime('now')`
  ).run(key, JSON.stringify(data));
}

export function getAllServices(includeDisabled = false): ServiceItem[] {
  const sql = includeDisabled
    ? 'SELECT * FROM services ORDER BY sort_order ASC, id ASC'
    : 'SELECT * FROM services WHERE enabled = 1 ORDER BY sort_order ASC, id ASC';
  const rows = db.prepare(sql).all() as Array<Record<string, unknown>>;
  return rows.map((r) => ({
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
}

export function getAllWhyChoose(includeDisabled = false): WhyChooseItem[] {
  const sql = includeDisabled
    ? 'SELECT * FROM why_choose_us ORDER BY sort_order ASC, id ASC'
    : 'SELECT * FROM why_choose_us WHERE enabled = 1 ORDER BY sort_order ASC, id ASC';
  const rows = db.prepare(sql).all() as Array<Record<string, unknown>>;
  return rows.map((r) => ({
    id: Number(r.id),
    title: String(r.title),
    description: String(r.description),
    iconName: String(r.icon_name),
    sortOrder: Number(r.sort_order),
    enabled: Boolean(r.enabled),
  }));
}

export function getAllProjects(includeDisabled = false): ProjectItem[] {
  const sql = includeDisabled
    ? 'SELECT * FROM projects ORDER BY sort_order ASC, id ASC'
    : 'SELECT * FROM projects WHERE enabled = 1 ORDER BY sort_order ASC, id ASC';
  const rows = db.prepare(sql).all() as Array<Record<string, unknown>>;
  return rows.map((r) => ({
    id: Number(r.id),
    name: String(r.name),
    description: String(r.description),
    category: String(r.category || 'Web Development'),
    imageUrl: String(r.image_url || ''),
    liveUrl: String(r.live_url || ''),
    sortOrder: Number(r.sort_order),
    enabled: Boolean(r.enabled),
  }));
}

export function getAllPricing(includeDisabled = false): PricingPackage[] {
  const sql = includeDisabled
    ? 'SELECT * FROM pricing_packages ORDER BY sort_order ASC, id ASC'
    : 'SELECT * FROM pricing_packages WHERE enabled = 1 ORDER BY sort_order ASC, id ASC';
  const rows = db.prepare(sql).all() as Array<Record<string, unknown>>;
  return rows.map((r) => ({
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
}

export function getAllNavItems(includeDisabled = false): NavItem[] {
  const sql = includeDisabled
    ? 'SELECT * FROM nav_items ORDER BY sort_order ASC, id ASC'
    : 'SELECT * FROM nav_items WHERE enabled = 1 ORDER BY sort_order ASC, id ASC';
  const rows = db.prepare(sql).all() as Array<Record<string, unknown>>;
  return rows.map((r) => ({
    id: Number(r.id),
    sectionKey: String(r.section_key),
    label: String(r.label),
    href: String(r.href),
    iconName: String(r.icon_name),
    sortOrder: Number(r.sort_order),
    enabled: Boolean(r.enabled),
  }));
}

export function getAllInquiries(): InquiryItem[] {
  const rows = db
    .prepare('SELECT * FROM inquiries ORDER BY id DESC LIMIT 200')
    .all() as Array<Record<string, unknown>>;
  return rows.map((r) => ({
    id: Number(r.id),
    name: String(r.name),
    phone: String(r.phone),
    service: String(r.service),
    message: String(r.message),
    status: (String(r.status || 'new') as InquiryItem['status']),
    createdAt: String(r.created_at),
  }));
}

export function getPublicSiteData(includeDisabled = false): PublicSiteData {
  const home = getSectionData<HomeContent>('home', DEFAULT_HOME);
  const about = getSectionData<AboutContent>('about', DEFAULT_ABOUT);
  const contact = getSectionData<ContactInfo>('contact', DEFAULT_CONTACT);
  const settings = getSectionData<WebsiteSettings>('settings', DEFAULT_SETTINGS);
  return {
    home,
    about,
    services: getAllServices(includeDisabled),
    whyChooseUs: getAllWhyChoose(includeDisabled),
    projects: getAllProjects(includeDisabled),
    pricing: getAllPricing(includeDisabled),
    contact,
    navigation: getAllNavItems(includeDisabled),
    settings,
  };
}
