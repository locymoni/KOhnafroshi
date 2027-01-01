import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export interface Ad {
  id: string;
  title: string;
  description: string;
  price: number;
  category: string;
  city: string;
  phone: string;
  image_url: string | null;
  images: string[];
  is_featured: boolean;
  status: 'pending' | 'approved' | 'rejected';
  user_id: string;
  is_active: boolean;
  views_count: number;
  created_at: string;
}

export interface Profile {
  id: string;
  display_name: string;
  phone: string;
  city: string;
  is_banned: boolean;
  created_at: string;
}

export interface AdminUserRow extends Profile {
  email: string | null;
}

export interface ChatMessage {
  id: string;
  ad_id: string;
  sender_id: string;
  receiver_id: string;
  body: string;
  image_url: string | null;
  is_read: boolean;
  seen_at: string | null;
  created_at: string;
}

export interface Settings {
  shop_name: string;
  shop_phone: string;
  about: string;
}

export interface Filters {
  category: string;
  city: string;
  query: string;
}

export const CATEGORIES = [
  { key: 'vehicles', label: 'وسایل نقلیه', icon: '🚗' },
  { key: 'mobile', label: 'موبایل و تبلت', icon: '📱' },
  { key: 'computer', label: 'کامپیوتر و لپ‌تاپ', icon: '💻' },
  { key: 'home', label: 'خانه و آشپزخانه', icon: '🛋️' },
  { key: 'fashion', label: 'مد و پوشاک', icon: '👕' },
  { key: 'kids', label: 'کودکان و سیسمونی', icon: '🧸' },
  { key: 'realestate', label: 'املاک و اجاره', icon: '🏠' },
  { key: 'jobs', label: 'کار و استخدام', icon: '💼' },
  { key: 'services', label: 'خدمات', icon: '🛠️' },
  { key: 'agriculture', label: 'کشاورزی و دام', icon: '🌾' },
  { key: 'hobby', label: 'سرگرمی و فراغت', icon: '⚽' },
  { key: 'other', label: 'متفرقه', icon: '📦' },
] as const;

// Provinces & major cities of Afghanistan
export const CITIES = [
  'کابل',
  'هرات',
  'مزار شریف',
  'قندهار',
  'جلال‌آباد',
  'کندز',
  'غزنی',
  'بلخ',
  'بامیان',
  'چاریکار',
  'فیض‌آباد',
  'شبرغان',
  'میمنه',
  'ترخون',
  'گردیز',
  'لشکرگاه',
  'خوست',
  'فراه',
  'نیلی',
  'سایر',
];

export function categoryLabel(key: string): string {
  return CATEGORIES.find((c) => c.key === key)?.label ?? 'متفرقه';
}

export function categoryIcon(key: string): string {
  return CATEGORIES.find((c) => c.key === key)?.icon ?? '📦';
}

export function formatPrice(price: number): string {
  if (price === 0) return 'توافقی';
  return new Intl.NumberFormat('fa-AF').format(price) + ' افغانی';
}

export function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'لحظاتی پیش';
  if (mins < 60) return `${mins} دقیقه پیش`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} ساعت پیش`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days} روز پیش`;
  const months = Math.floor(days / 30);
  return `${months} ماه پیش`;
}
