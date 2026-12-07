import type {
  AboutContent,
  ContactInfo,
  HomeContent,
  NavItem,
  PricingPackage,
  ProjectItem,
  PublicSiteData,
  ServiceItem,
  WebsiteSettings,
  WhyChooseItem,
} from '../src/types/site';

export const DEFAULT_HOME: HomeContent = {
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

export const DEFAULT_ABOUT: AboutContent = {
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

export const DEFAULT_CONTACT: ContactInfo = {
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

export const DEFAULT_SETTINGS: WebsiteSettings = {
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

export const DEFAULT_SERVICES: ServiceItem[] = [
  {
    id: 1,
    title: 'Business Website Development',
    description:
      'Complete, conversion-focused websites built for shops, agencies, clinics, and service providers to attract customers and showcase credibility.',
    iconName: 'Building2',
    imageUrl: '',
    learnMoreText: 'Learn More',
    contactText: 'Contact Now',
    deliverables: ['Responsive multi-page layout', 'WhatsApp & call integration', 'Search-friendly structure', 'Fast page loading'],
    sortOrder: 0,
    enabled: true,
  },
  {
    id: 2,
    title: 'Personal Portfolio Websites',
    description:
      'Clean, memorable digital portfolios for creators, consultants, engineers, and freelancers to present work and capture client leads.',
    iconName: 'UserCheck',
    imageUrl: '',
    learnMoreText: 'Learn More',
    contactText: 'Contact Now',
    deliverables: ['Custom personal branding', 'Interactive project gallery', 'Direct inquiry form', 'Mobile-optimized reading'],
    sortOrder: 1,
    enabled: true,
  },
  {
    id: 3,
    title: 'Company Websites',
    description:
      'Structured corporate portals that communicate your company vision, leadership, capabilities, and compliance standards with authority.',
    iconName: 'Briefcase',
    imageUrl: '',
    learnMoreText: 'Learn More',
    contactText: 'Contact Now',
    deliverables: ['Corporate architecture', 'Capabilities & team pages', 'Document & media support', 'Scalable CMS ready'],
    sortOrder: 2,
    enabled: true,
  },
  {
    id: 4,
    title: 'E-Commerce Website Development',
    description:
      'Online storefronts designed for product discovery, smooth mobile browsing, catalog management, and direct order workflows.',
    iconName: 'ShoppingBag',
    imageUrl: '',
    learnMoreText: 'Learn More',
    contactText: 'Contact Now',
    deliverables: ['Product catalog & filters', 'Cart & order inquiry flow', 'Mobile-friendly checkout UI', 'Inventory management ready'],
    sortOrder: 3,
    enabled: true,
  },
  {
    id: 5,
    title: 'Landing Page Development',
    description:
      'Focused campaign and product launch pages engineered to highlight value clearly and turn ad or social traffic into inquiries.',
    iconName: 'Rocket',
    imageUrl: '',
    learnMoreText: 'Learn More',
    contactText: 'Contact Now',
    deliverables: ['Single-goal conversion layout', 'Lead capture validation', 'High visual clarity', 'Analytics-ready markup'],
    sortOrder: 4,
    enabled: true,
  },
  {
    id: 6,
    title: 'Custom Website Solutions',
    description:
      'Tailored web applications, booking workflows, dashboards, and custom databases built around your exact business operations.',
    iconName: 'Code2',
    imageUrl: '',
    learnMoreText: 'Learn More',
    contactText: 'Contact Now',
    deliverables: ['Bespoke frontend & backend', 'Admin management panels', 'Role-based access control', 'Custom API integrations'],
    sortOrder: 5,
    enabled: true,
  },
  {
    id: 7,
    title: 'Website Redesign',
    description:
      'Modernize outdated, slow, or non-responsive websites with crisp typography, mobile compatibility, and cleaner customer journeys.',
    iconName: 'RefreshCw',
    imageUrl: '',
    learnMoreText: 'Learn More',
    contactText: 'Contact Now',
    deliverables: ['UI/UX modernization', 'Mobile layout overhaul', 'Speed & SEO cleanup', 'Content migration'],
    sortOrder: 6,
    enabled: true,
  },
  {
    id: 8,
    title: 'Digital Solutions for Local Businesses',
    description:
      'Practical digital presence packages tailored for Koppa and Malnad businesses—connecting Google visibility, WhatsApp ordering, and modern web pages.',
    iconName: 'MapPin',
    imageUrl: '',
    learnMoreText: 'Learn More',
    contactText: 'Contact Now',
    deliverables: ['Local business showcase', 'Direct WhatsApp order links', 'Map & direction setup', 'Ongoing local guidance'],
    sortOrder: 7,
    enabled: true,
  },
];

export const DEFAULT_WHY_CHOOSE: WhyChooseItem[] = [
  {
    id: 1,
    title: 'Modern and Responsive Designs',
    description: 'Clean interfaces engineered to adapt seamlessly across phones, tablets, laptops, and large monitors.',
    iconName: 'LayoutGrid',
    sortOrder: 0,
    enabled: true,
  },
  {
    id: 2,
    title: 'Affordable Website Solutions',
    description: 'Transparent, practical packages structured for growing entrepreneurs and established regional businesses alike.',
    iconName: 'Wallet',
    sortOrder: 1,
    enabled: true,
  },
  {
    id: 3,
    title: 'Mobile and Desktop Compatibility',
    description: 'Every layout, button, and form is tested for smooth touch interaction on Android, iOS, and desktop browsers.',
    iconName: 'Smartphone',
    sortOrder: 2,
    enabled: true,
  },
  {
    id: 4,
    title: 'Professional UI/UX',
    description: 'Clear visual hierarchy, legible typography, and purposeful navigation that guides visitors directly to contact you.',
    iconName: 'Sparkles',
    sortOrder: 3,
    enabled: true,
  },
  {
    id: 5,
    title: 'Customized Solutions',
    description: 'No rigid cookie-cutter constraints—every page, feature, and workflow is adapted to your business goals.',
    iconName: 'Sliders',
    sortOrder: 4,
    enabled: true,
  },
  {
    id: 6,
    title: 'Reliable Support',
    description: 'Accessible local communication in Koppa for updates, maintenance, technical guidance, and ongoing improvements.',
    iconName: 'Headphones',
    sortOrder: 5,
    enabled: true,
  },
];

export const DEFAULT_PROJECTS: ProjectItem[] = [
  {
    id: 1,
    name: 'Malnad Spice & Estate Store',
    description:
      'Clean e-commerce storefront showcasing specialty coffee, spices, and estate products with direct WhatsApp ordering and mobile catalog filtering.',
    category: 'E-Commerce Website',
    imageUrl: '/src/assets/images/project_malnad_commerce_1796658747919.jpg',
    liveUrl: '',
    sortOrder: 0,
    enabled: true,
  },
  {
    id: 2,
    name: 'Sahyadri Agro & Enterprise Portal',
    description:
      'Corporate business website with structured service divisions, inquiry capture, and mobile-responsive client information architecture.',
    category: 'Company Website',
    imageUrl: '/src/assets/images/project_corporate_portal_1796658747034.jpg',
    liveUrl: '',
    sortOrder: 1,
    enabled: true,
  },
  {
    id: 3,
    name: 'Koppa Retreat & Estate Stay',
    description:
      'Responsive hospitality website highlighting accommodations, local sightseeing guides, and instant phone and WhatsApp booking inquiries.',
    category: 'Business Website',
    imageUrl: '/src/assets/images/project_local_hospitality_1796658748370.jpg',
    liveUrl: '',
    sortOrder: 2,
    enabled: true,
  },
];

export const DEFAULT_PRICING: PricingPackage[] = [
  {
    id: 1,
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
    highlighted: false,
    sortOrder: 0,
    enabled: true,
  },
  {
    id: 2,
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
    highlighted: true,
    sortOrder: 1,
    enabled: true,
  },
  {
    id: 3,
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
    highlighted: false,
    sortOrder: 2,
    enabled: true,
  },
];

export const DEFAULT_NAV: NavItem[] = [
  { id: 1, sectionKey: 'home', label: 'Home', href: '#home', iconName: 'Home', sortOrder: 0, enabled: true },
  { id: 2, sectionKey: 'about', label: 'About Us', href: '#about', iconName: 'Info', sortOrder: 1, enabled: true },
  { id: 3, sectionKey: 'services', label: 'Our Services', href: '#services', iconName: 'Layers', sortOrder: 2, enabled: true },
  { id: 4, sectionKey: 'whyChooseUs', label: 'Why Choose Us', href: '#why-choose-us', iconName: 'CheckCircle2', sortOrder: 3, enabled: true },
  { id: 5, sectionKey: 'projects', label: 'Our Projects', href: '#projects', iconName: 'FolderKanban', sortOrder: 4, enabled: true },
  { id: 6, sectionKey: 'pricing', label: 'Pricing / Packages', href: '#pricing', iconName: 'Tag', sortOrder: 5, enabled: true },
  { id: 7, sectionKey: 'contact', label: 'Contact Us', href: '#contact', iconName: 'PhoneCall', sortOrder: 6, enabled: true },
];

export const DEFAULT_PUBLIC_SITE_DATA: PublicSiteData = {
  home: DEFAULT_HOME,
  about: DEFAULT_ABOUT,
  services: DEFAULT_SERVICES,
  whyChooseUs: DEFAULT_WHY_CHOOSE,
  projects: DEFAULT_PROJECTS,
  pricing: DEFAULT_PRICING,
  contact: DEFAULT_CONTACT,
  navigation: DEFAULT_NAV,
  settings: DEFAULT_SETTINGS,
};
