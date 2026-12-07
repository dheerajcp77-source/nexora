import {
  Briefcase,
  Building2,
  CheckCircle2,
  Code2,
  FolderKanban,
  Globe,
  Headphones,
  Home,
  Info,
  Layers,
  LayoutGrid,
  MapPin,
  PhoneCall,
  RefreshCw,
  Rocket,
  ShieldCheck,
  ShoppingBag,
  Sliders,
  Smartphone,
  Sparkles,
  Tag,
  UserCheck,
  Wallet,
} from 'lucide-react';

export const AVAILABLE_ICONS = [
  'Building2',
  'UserCheck',
  'Briefcase',
  'ShoppingBag',
  'Rocket',
  'Code2',
  'RefreshCw',
  'MapPin',
  'Globe',
  'LayoutGrid',
  'Wallet',
  'Smartphone',
  'Sparkles',
  'Sliders',
  'Headphones',
  'ShieldCheck',
  'Home',
  'Info',
  'Layers',
  'CheckCircle2',
  'FolderKanban',
  'Tag',
  'PhoneCall',
] as const;

export function DynamicIcon({ name, className = 'w-5 h-5' }: { name: string; className?: string }) {
  switch (name) {
    case 'Home':
      return <Home className={className} />;
    case 'Info':
      return <Info className={className} />;
    case 'Layers':
      return <Layers className={className} />;
    case 'CheckCircle2':
      return <CheckCircle2 className={className} />;
    case 'FolderKanban':
      return <FolderKanban className={className} />;
    case 'Tag':
      return <Tag className={className} />;
    case 'PhoneCall':
      return <PhoneCall className={className} />;
    case 'Building2':
      return <Building2 className={className} />;
    case 'UserCheck':
      return <UserCheck className={className} />;
    case 'Briefcase':
      return <Briefcase className={className} />;
    case 'ShoppingBag':
      return <ShoppingBag className={className} />;
    case 'Rocket':
      return <Rocket className={className} />;
    case 'Code2':
      return <Code2 className={className} />;
    case 'RefreshCw':
      return <RefreshCw className={className} />;
    case 'MapPin':
      return <MapPin className={className} />;
    case 'LayoutGrid':
      return <LayoutGrid className={className} />;
    case 'Wallet':
      return <Wallet className={className} />;
    case 'Smartphone':
      return <Smartphone className={className} />;
    case 'Sparkles':
      return <Sparkles className={className} />;
    case 'Sliders':
      return <Sliders className={className} />;
    case 'Headphones':
      return <Headphones className={className} />;
    case 'ShieldCheck':
      return <ShieldCheck className={className} />;
    case 'Globe':
    default:
      return <Globe className={className} />;
  }
}
