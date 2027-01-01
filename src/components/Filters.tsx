import { useEffect, useRef, useState } from 'react';
import { Search, MapPin, Layers } from 'lucide-react';
import { CATEGORIES, CITIES, type Filters } from '@/lib/supabase';

interface FiltersProps {
  onFilter: (opts: Filters) => void;
}

export default function Filters({ onFilter }: FiltersProps) {
  const [category, setCategory] = useState('all');
  const [city, setCity] = useState('all');
  const [query, setQuery] = useState('');
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      onFilter({ category, city, query });
    }, 250);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [category, city, query, onFilter]);

  return (
    <div className="anim-float-up rounded-2xl bg-white p-4 shadow-lg shadow-emerald-900/5 ring-1 ring-emerald-900/5">
      <div className="mb-3 flex items-center gap-2 text-sm font-bold text-emerald-900">
        <Layers className="h-4 w-4" />
        <span>جست‌وجو در آگهی‌ها</span>
      </div>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        <div className="relative">
          <Search className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-700/50" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="چه چیزی می‌خواهید؟"
            className="w-full rounded-xl border border-emerald-900/10 bg-stone-50 py-2.5 pr-9 pl-3 text-sm outline-none transition focus:border-emerald-600 focus:bg-white focus:ring-2 focus:ring-emerald-600/20"
          />
        </div>
        <div className="relative">
          <Layers className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-700/50" />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full appearance-none rounded-xl border border-emerald-900/10 bg-stone-50 py-2.5 pr-9 pl-3 text-sm outline-none transition focus:border-emerald-600 focus:bg-white focus:ring-2 focus:ring-emerald-600/20"
          >
            <option value="all">همه دسته‌ها</option>
            {CATEGORIES.map((c) => (
              <option key={c.key} value={c.key}>
                {c.label}
              </option>
            ))}
          </select>
        </div>
        <div className="relative">
          <MapPin className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-700/50" />
          <select
            value={city}
            onChange={(e) => setCity(e.target.value)}
            className="w-full appearance-none rounded-xl border border-emerald-900/10 bg-stone-50 py-2.5 pr-9 pl-3 text-sm outline-none transition focus:border-emerald-600 focus:bg-white focus:ring-2 focus:ring-emerald-600/20"
          >
            <option value="all">همه شهرها</option>
            {CITIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
}
