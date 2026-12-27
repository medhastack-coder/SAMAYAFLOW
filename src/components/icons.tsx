import {
  Activity,
  Apple,
  Briefcase,
  Calendar,
  CreditCard,
  Filter,
  Flower2,
  Globe,
  Hand,
  IndianRupee,
  Mail,
  MessageCircle,
  MessageSquare,
  Scissors,
  Send,
  Sparkles,
  Star,
  Sun,
  Tag,
  Target,
  Users,
  Video,
  Wallet,
  Webhook,
  Zap,
  type LucideIcon,
  type LucideProps,
} from 'lucide-react';
import type { IconKey, Workspace } from '@/types/domain';

/** The API refers to icons by key; this maps each key to its Lucide component. */
export const ICONS: Record<IconKey, LucideIcon> = {
  hand: Hand,
  activity: Activity,
  video: Video,
  sun: Sun,
  sparkles: Sparkles,
  apple: Apple,
  star: Star,
  calendar: Calendar,
  mail: Mail,
  users: Users,
  'credit-card': CreditCard,
  'indian-rupee': IndianRupee,
  wallet: Wallet,
  target: Target,
  filter: Filter,
  zap: Zap,
  webhook: Webhook,
  'message-square': MessageSquare,
  'message-circle': MessageCircle,
  send: Send,
  tag: Tag,
  globe: Globe,
};

export function AppIcon({ name, ...props }: { name: IconKey } & LucideProps) {
  const Icon = ICONS[name] ?? Star;
  return <Icon {...props} />;
}

export const WORKSPACE_ICONS: Record<NonNullable<Workspace['icon']>, LucideIcon> = { flower: Flower2, scissors: Scissors, briefcase: Briefcase };
