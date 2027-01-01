import { useEffect, useState } from 'react';
import { Package, Eye, EyeOff, Trash2, CheckCircle2 } from 'lucide-react';
import { supabase, formatPrice, timeAgo, type Ad } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import AdCard from '@/components/AdCard';
import AdDetail from '@/components/AdDetail';

export default function MyAdsPage({ onNew }: { onNew: () => void }) {
  const { userId } = useAuth();
  const [ads, setAds] = useState<Ad[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Ad | null>(null);

  useEffect(() => {
    if (!userId) return;
    load();
    const channel = supabase
      .channel('my-ads')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'ads' }, load)
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);

  async function load() {
    setLoading(true);
    const { data, error } = await supabase
      .from('ads')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });
    if (!error) setAds((data as Ad[]) ?? []);
    setLoading(false);
  }

  async function setActive(ad: Ad, is_active: boolean) {
    setAds((prev) => prev.map((a) => (a.id === ad.id ? { ...a, is_active } : a)));
    await supabase.from('ads').update({ is_active }).eq('id', ad.id);
  }

  async function remove(ad: Ad) {
    if (!window.confirm('این آگهی حذف شود؟')) return;
    setAds((prev) => prev.filter((a) => a.id !== ad.id));
    await supabase.from('ads').delete().eq('id', ad.id);
  }

  const statusBadge = (ad: Ad) => {
    if (ad.status === 'pending')
      return <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-700">در انتظار تأیید</span>;
    if (ad.status === 'rejected')
      return <span className="rounded-full bg-red-50 px-2.5 py-1 text-[11px] font-bold text-red-600">رد شده</span>;
    return <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700">منتشر شده</span>;
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl space-y-3 px-4 py-8">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="h-24 animate-pulse rounded-2xl bg-white/70" />
        ))}
      </div>
    );
  }

  if (ads.length === 0) {
    return (
      <div className="anim-pop mx-auto max-w-2xl px-4 py-16 text-center">
        <Package className="mx-auto h-14 w-14 text-emerald-900/15" />
        <p className="mt-4 font-bold text-stone-600">هنوز آگهی ثبت نکرده‌اید</p>
        <button
          onClick={onNew}
          className="btn-3d mt-5 rounded-xl bg-emerald-700 px-6 py-3 text-sm font-bold text-white"
        >
          ثبت اولین آگهی
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="anim-float-up mb-6 text-xl font-bold text-stone-900">آگهی‌های من</h1>
      <div className="space-y-3">
        {ads.map((ad, i) => (
          <div
            key={ad.id}
            style={{ animationDelay: `${Math.min(i, 8) * 50}ms` }}
            className="anim-float-up flex items-center gap-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-emerald-900/5"
          >
            <button onClick={() => setSelected(ad)} className="min-w-0 flex-1 text-right">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="truncate text-sm font-bold text-stone-800">{ad.title}</h3>
                {statusBadge(ad)}
              </div>
              <p className="mt-1 text-sm font-bold text-emerald-700">{formatPrice(ad.price)}</p>
              <div className="mt-1 flex items-center gap-3 text-[11px] text-stone-400">
                <span className="flex items-center gap-1">
                  <Eye className="h-3 w-3" />
                  {ad.views_count} بازدید
                </span>
                <span>{timeAgo(ad.created_at)}</span>
              </div>
            </button>
            <div className="flex shrink-0 items-center gap-2">
              {ad.is_active ? (
                <button
                  onClick={() => setActive(ad, false)}
                  title="غیرفعال کردن"
                  className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600 transition hover:bg-amber-100"
                >
                  <EyeOff className="h-4 w-4" />
                </button>
              ) : (
                <button
                  onClick={() => setActive(ad, true)}
                  title="فعال کردن"
                  className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 transition hover:bg-emerald-100"
                >
                  <CheckCircle2 className="h-4 w-4" />
                </button>
              )}
              <button
                onClick={() => remove(ad)}
                title="حذف"
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-red-50 text-red-600 transition hover:bg-red-100"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
      {selected && <AdDetail ad={selected} onClose={() => setSelected(null)} ownView />}
    </div>
  );
}
