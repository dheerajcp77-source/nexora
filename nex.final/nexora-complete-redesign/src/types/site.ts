export interface HomeContent {
  brandName: string;
  headline: string;
  subheading: string;
  primaryCtaText: string;
  primaryCtaTarget: string;
  secondaryCtaText: string;
  secondaryCtaTarget: string;
  heroImageUrl: string;
  locationLabel: string;
}

export interface AboutContent {
  title: string;
  subtitle: string;
  description: string;
  missionStatement: string;
  locationText: string;
  imageUrl: string;
  highlights: string[];
}

export interface ServiceItem {
  id: number;
  title: string;
  description: string;
  iconName: string;
  imageUrl: string;
  learnMoreText: string;
  contactText: string;
  deliverables: string[];
  sortOrder: number;
  enabled: boolean;
}

export interface WhyChooseItem {
  id: number;
  title: string;
  description: string;
  iconName: string;
  sortOrder: number;
  enabled: boolean;
}

export interface ProjectItem {
  id: number;
  name: string;
  description: string;
  category: string;
  imageUrl: string;
  liveUrl: string;
  sortOrder: number;
  enabled: boolean;
}

export interface PricingPackage {
  id: number;
  name: string;
  price: string;
  description: string;
  features: string[];
  contactButtonText: string;
  highlighted: boolean;
  sortOrder: number;
  enabled: boolean;
}

export interface ContactInfo {
  businessName: string;
  location: string;
  phone: string;
  whatsapp: string;
  instagramHandle: string;
  instagramUrl: string;
  email: string;
  heading: string;
  subheading: string;
  primaryButtonText: string;
}

export interface NavItem {
  id: number;
  sectionKey: string;
  label: string;
  href: string;
  iconName: string;
  sortOrder: number;
  enabled: boolean;
}

export interface WebsiteSettings {
  siteTitle: string;
  metaDescription: string;
  logoUrl: string;
  sidebarCtaText: string;
  footerTagline: string;
  sectionsEnabled: {
    home: boolean;
    about: boolean;
    services: boolean;
    whyChooseUs: boolean;
    projects: boolean;
    pricing: boolean;
    contact: boolean;
  };
}

export interface InquiryItem {
  id: number;
  name: string;
  phone: string;
  service: string;
  message: string;
  status: 'new' | 'contacted' | 'archived';
  createdAt: string;
}

export interface PublicSiteData {
  home: HomeContent;
  about: AboutContent;
  services: ServiceItem[];
  whyChooseUs: WhyChooseItem[];
  projects: ProjectItem[];
  pricing: PricingPackage[];
  contact: ContactInfo;
  navigation: NavItem[];
  settings: WebsiteSettings;
}

export interface AdminAuthStatus {
  authenticated: boolean;
  setupRequired: boolean;
  usernameHint: string;
  dbConfigured?: boolean;
  notice?: string;
}
