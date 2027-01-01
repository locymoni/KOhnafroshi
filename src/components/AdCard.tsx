import { ImageOff, MapPin } from 'lucide-react';
import { categoryLabel, formatPrice, timeAgo, type Ad } from '@/lib/supabase';

interface AdCardProps {
  ad: Ad;
  index?: number;
  onClick: () => void;
}

export default function AdCard({ ad, index = 0, onClick }: AdCardProps) {
  return (
    <button
      onClick={onClick}
      style={{ animationDelay: `${Math.min(index, 8) * 60}ms` }}
      className="card-3d anim-float-up group flex w-full flex-col overflow-hidden rounded-2xl bg-white text-right shadow-md shadow-emerald-900/5 ring-1 ring-emerald-900/5"
    >
      <div className="relative flex h-44 items-center justify-center overflow-hidden bg-gradient-to-br from-emerald-50 to-stone-100">
        {ad.image_url ? (
          <img
            src={ad.image_url}
            alt={ad.title}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <ImageOff className="h-10 w-10 text-emerald-900/20" />
        )}
        <span className="absolute right-2 top-2 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-bold text-emerald-900 shadow">
          {categoryLabel(ad.category)}
        </span>
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <h3 className="line-clamp-1 text-base font-bold text-stone-800 group-hover:text-emerald-800 transition-colors">
          {ad.title}
        </h3>
        <p className="text-lg font-bold text-emerald-700">{formatPrice(ad.price)}</p>
        <div className="mt-auto flex items-center justify-between text-xs text-stone-400">
          <span className="flex items-center gap-1">
        <MapPin className="h-3.5 w-3.5" />
            {ad.city || 'نامشخص'}
          </span>
          <span>{timeAgo(ad.created_at)}</span>
        </div>
      </div>
    </button>
  );
}
