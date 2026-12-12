import {
  BarChart3,
  Bell,
  Calendar,
  Check,
  CreditCard,
  Download,
  Egg,
  FileText,
  Filter,
  History,
  Landmark,
  type LucideIcon,
  Mail,
  MessageCircle,
  Palette,
  Receipt,
  Search,
  Settings,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Trash2,
  Truck,
  Upload,
  UserPlus,
  Users,
  Wallet,
  Warehouse,
  Zap,
} from "lucide-react";

import {
  DEFAULT_SYSTEM_UPDATE_ICON,
  type SystemUpdateIcon as SystemUpdateIconName,
} from "@/lib/system-update-content";

const ICONS: Record<SystemUpdateIconName, LucideIcon> = {
  sparkles: Sparkles,
  bell: Bell,
  calendar: Calendar,
  chart: BarChart3,
  egg: Egg,
  warehouse: Warehouse,
  truck: Truck,
  bank: Landmark,
  wallet: Wallet,
  receipt: Receipt,
  "credit-card": CreditCard,
  users: Users,
  "user-plus": UserPlus,
  "file-text": FileText,
  download: Download,
  upload: Upload,
  message: MessageCircle,
  mail: Mail,
  search: Search,
  filter: Filter,
  settings: Settings,
  shield: ShieldCheck,
  smartphone: Smartphone,
  zap: Zap,
  palette: Palette,
  history: History,
  trash: Trash2,
  check: Check,
};

interface SystemUpdateIconProps {
  name: string;
  className?: string;
}

/** Ícone de um item de novidade; nome desconhecido cai no padrão. */
export function SystemUpdateIcon({ name, className }: SystemUpdateIconProps) {
  const Icon =
    ICONS[name as SystemUpdateIconName] ?? ICONS[DEFAULT_SYSTEM_UPDATE_ICON];
  return <Icon className={className} aria-hidden />;
}
