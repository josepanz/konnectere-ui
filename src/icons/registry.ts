import type { ComponentType, SVGProps } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BarChart3,
  Bell,
  Briefcase,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clipboard,
  Clock,
  CreditCard,
  DollarSign,
  Download,
  Eye,
  EyeOff,
  File,
  FileText,
  Filter,
  Folder,
  Globe,
  HelpCircle,
  Home,
  Inbox,
  Info,
  Key,
  Layers,
  LayoutDashboard,
  Link,
  List,
  Lock,
  LogIn,
  LogOut,
  Mail,
  MapPin,
  Menu,
  Monitor,
  Moon,
  MoreHorizontal,
  Package,
  Palette,
  Pencil,
  Phone,
  PieChart,
  Plus,
  RefreshCw,
  Search,
  Settings,
  Shield,
  ShoppingCart,
  Star,
  Store,
  Sun,
  Table,
  Tag,
  Trash2,
  TrendingUp,
  Truck,
  Upload,
  User,
  UserPlus,
  Users,
  X,
  XCircle,
} from 'lucide-react';

/** Componente de icono: acepta las props de un `<svg>`. */
export type IconComponent = ComponentType<SVGProps<SVGSVGElement>>;

const defaultIcons = {
  activity: Activity,
  'alert-triangle': AlertTriangle,
  'arrow-left': ArrowLeft,
  'arrow-right': ArrowRight,
  'bar-chart': BarChart3,
  bell: Bell,
  briefcase: Briefcase,
  building: Building2,
  calendar: Calendar,
  check: Check,
  'check-circle': CheckCircle2,
  'chevron-down': ChevronDown,
  'chevron-left': ChevronLeft,
  'chevron-right': ChevronRight,
  'chevron-up': ChevronUp,
  clipboard: Clipboard,
  clock: Clock,
  'credit-card': CreditCard,
  'dollar-sign': DollarSign,
  download: Download,
  eye: Eye,
  'eye-off': EyeOff,
  file: File,
  'file-text': FileText,
  filter: Filter,
  folder: Folder,
  globe: Globe,
  help: HelpCircle,
  home: Home,
  inbox: Inbox,
  info: Info,
  key: Key,
  layers: Layers,
  dashboard: LayoutDashboard,
  link: Link,
  list: List,
  lock: Lock,
  'log-in': LogIn,
  'log-out': LogOut,
  mail: Mail,
  'map-pin': MapPin,
  menu: Menu,
  monitor: Monitor,
  moon: Moon,
  more: MoreHorizontal,
  package: Package,
  palette: Palette,
  pencil: Pencil,
  phone: Phone,
  'pie-chart': PieChart,
  plus: Plus,
  refresh: RefreshCw,
  search: Search,
  settings: Settings,
  shield: Shield,
  'shopping-cart': ShoppingCart,
  star: Star,
  store: Store,
  sun: Sun,
  table: Table,
  tag: Tag,
  trash: Trash2,
  'trending-up': TrendingUp,
  truck: Truck,
  upload: Upload,
  user: User,
  'user-plus': UserPlus,
  users: Users,
  x: X,
  'x-circle': XCircle,
} satisfies Record<string, IconComponent>;

/** Claves del set por defecto (autocompletado). Las claves registradas luego son `string`. */
export type DefaultIconName = keyof typeof defaultIcons;
/** Clave de icono aceptada por `<Icon>` y `NavItem.icon`; admite claves registradas en runtime. */
export type IconName = DefaultIconName | (string & {});

const registry = new Map<string, IconComponent>(Object.entries(defaultIcons));

/** Registra o reemplaza iconos. Las claves se normalizan a kebab-case minúsculas. */
export function registerIcons(icons: Record<string, IconComponent>): void {
  for (const [key, component] of Object.entries(icons)) {
    registry.set(normalizeIconKey(key), component);
  }
}

/** Resuelve un icono por clave; `undefined` si no está registrado. */
export function getIcon(name: string): IconComponent | undefined {
  return registry.get(normalizeIconKey(name));
}

/** Indica si una clave existe en el registro. */
export function hasIcon(name: string): boolean {
  return registry.has(normalizeIconKey(name));
}

/** Lista las claves registradas, ordenadas. */
export function listIcons(): string[] {
  return [...registry.keys()].sort();
}

/** Restaura el registro al set por defecto (útil en tests). */
export function resetIcons(): void {
  registry.clear();
  for (const [key, component] of Object.entries(defaultIcons)) registry.set(key, component);
}

function normalizeIconKey(key: string): string {
  return key
    .trim()
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .replace(/[\s_]+/g, '-')
    .toLowerCase();
}
