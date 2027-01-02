import { useEffect, useRef, useState } from 'react';
import {
  Store,
  Plus,
  Shield,
  Phone,
  Info,
  Sparkles,
  Package,
  User as UserIcon,
  MessagesSquare,
  LogIn,
  LogOut,
  Heart,
} from 'lucide-react';
import {
  supabase,
  CATEGORIES,
  categoryLabel,
  type Ad,
  type Filters as FiltersType,
  type Settings,
} from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import AdCard from '@/components/AdCard';
import Filters from '@/components/Filters';
import AdDetail from '@/components/AdDetail';
import NewAdModal from '@/components/NewAdModal';

export type Page = 'home' | 'auth' | 'chats' | 'myads' | 'profile' | 'admin';

interface HomePageProps {
  onNavigate: (page: Page) => void;
  onOpenChat: (ad: Ad) => void;
}

export default function HomePage({ onNavigate, onOpenChat }: HomePageProps) {
  const { userId, profile, isAdmin, signOut } = useAuth();
  const [ads, setAds] = useState<Ad[]>([]);
  const [filtered, setFiltered] = useState<Ad[] | null>(null);
  const [favorites, setFavorites] = useState<Set<string>>(new Set());
  const [favOnly, setFavOnly] = useState(false);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [selected, setSelected] = useState<Ad | null>(null);
  const [showNewAd, setShowNewAd] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });

  useEffect(() => {
    load();
    const channel = supabase
      .channel('ads-live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'ads' }, load)
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  useEffect(() => {
    if (!userId) {
      setFavorites(new Set());
      return;
    }
    (async () => {
      const { data } = await supabase.from('favorites').select('ad_id').eq('user_id', userId);
      setFavorites(new Set(((data as { ad_id: string }[]) ?? []).map((f) => f.ad_id)));
    })();
  }, [userId]);

  async function load() {
    setLoading(true);
    const [adsRes, settingsRes] = await Promise.all([
      supabase
        .from('ads')
        .select('*')
        .eq('status', 'approved')
        .eq('is_active', true)
        .order('created_at', { ascending: false })
        .range(0, 199),
      supabase.from('settings').select('*').eq('id', 1).maybeSingle(),
    ]);
    if (adsRes.error) {
      setError('خطا در بارگذاری آگهی‌ها. لطفاً صفحه را دوباره باز کنید.');
      setAds([]);
    } else {
      setError(null);
      setAds((adsRes.data as Ad[]) ?? []);
    }
    if (!settingsRes.error && settingsRes.data) setSettings(settingsRes.data as Settings);
    setLoading(false);
  }

  function handleFilter(f: FiltersType) {
    const q = f.query.trim();
    let result = ads;
    if (f.category !== 'all') result = result.filter((a) => a.category === f.category);
    if (f.city !== 'all') result = result.filter((a) => a.city === f.city);
    if (q) result = result.filter((a) => a.title.includes(q) || a.description.includes(q));
    setFiltered(result);
  }

  function handleTilt(e: React.MouseEvent<HTMLDivElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ x: py * -8, y: px * 12 });
  }

  async function toggleFav(adId: string) {
    if (!userId) {
      onNavigate('auth');
      return;
    }
    const has = favorites.has(adId);
    const next = new Set(favorites);
    if (has) {
      next.delete(adId);
      await supabase.from('favorites').delete().eq('user_id', userId).eq('ad_id', adId);
    } else {
      next.add(adId);
      await supabase.from('favorites').insert({ user_id: userId, ad_id: adId });
    }
    setFavorites(next);
  }

  const shown = (filtered ?? ads).filter((a) => (favOnly ? favorites.has(a.id) : true));

  return (
    <div className="min-h-screen bg-[#f4f6f5] pb-24">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-emerald-900/10 bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <button onClick={() => onNavigate('home')} className="flex items-center gap-2">
            <div className="anim-pop flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-600 to-emerald-800 shadow-lg shadow-emerald-900/25">
              <Store className="h-5 w-5 text-white" />
            </div>
            <div className="text-right">
              <h1 className="text-lg font-bold leading-tight text-emerald-950">
                {settings?.shop_name || 'کهنه فروشی'}
              </h1>
              <p className="text-[11px] text-stone-500">بازار آنلاین افغانستان</p>
            </div>
          </button>
          <div className="flex items-center gap-2">
            {userId ? (
              <>
                <button
                  onClick={() => onNavigate('chats')}
                  title="گفتگوها"
                  className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-900/15 bg-white text-emerald-900 transition hover:bg-emerald-50"
                >
                  <MessagesSquare className="h-4.5 w-4.5" />
                </button>
                <button
                  onClick={() => onNavigate('myads')}
                  title="آگهی‌های من"
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-900/15 bg-white text-emerald-900 transition hover:bg-emerald-50"
                >
                  <Package className="h-4.5 w-4.5" />
                </button>
                <button
                  onClick={() => onNavigate('profile')}
                  title="حساب کاربری"
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-900/15 bg-white text-emerald-900 transition hover:bg-emerald-50"
                >
                  <UserIcon className="h-4.5 w-4.5" />
                </button>
                <button
                  onClick={() => signOut()}
                  title="خروج"
                  className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-50 text-red-600 transition hover:bg-red-100"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </>
            ) : (
              <button
                onClick={() => onNavigate('auth')}
                className="btn-3d flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-sm font-bold text-white"
              >
                <LogIn className="h-4 w-4" />
                ورود / ثبت‌نام
              </button>
            )}
            <button
              onClick={() => setShowNewAd(true)}
              className="btn-3d flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-sm font-bold text-white"
            >
              <Plus className="h-4 w-4" />
              <span className="hidden sm:inline">ثبت آگهی</span>
            </button>
            {isAdmin ? (
              <button
                onClick={() => onNavigate('admin')}
                title="پنل مدیریت"
                className="flex items-center gap-1.5 rounded-xl border border-emerald-900/15 bg-white px-3 py-2 text-xs font-bold text-emerald-900 transition hover:bg-emerald-50"
              >
                <Shield className="h-4 w-4" />
                <span className="hidden sm:inline">مدیریت</span>
              </button>
            ) : (
              <button
                onClick={() => onNavigate('admin')}
                title="ورود مدیر"
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-900/15 bg-white text-emerald-900 transition hover:bg-emerald-50"
              >
                <Shield className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div
          className="anim-spin-slow pointer-events-none absolute -top-32 left-1/2 h-[420px] w-[420px] -translate-x-1/2 rounded-full bg-[conic-gradient(from_0deg,rgba(16,185,129,0.12),transparent,rgba(16,185,129,0.12),transparent)]"
          aria-hidden
        />
        <div className="mx-auto max-w-6xl px-4 py-10 md:py-14">
          <div
            onMouseMove={handleTilt}
            onMouseLeave={() => setTilt({ x: 0, y: 0 })}
            className="tilt-hero relative mx-auto max-w-2xl text-center"
            style={{ transform: `perspective(1000px) rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)` }}
          >
            <div className="anim-float-up mb-3 inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">
              <Sparkles className="h-3.5 w-3.5" />
              بزرگ‌ترین بازار دست دوم افغانستان
            </div>
            <h2
              className="shine-text anim-float-up text-4xl font-bold leading-[1.25] md:text-5xl"
              style={{ animationDelay: '80ms' }}
            >
              هر چیزی که لازم داری،
              <br />
              دست دوم ولی تازه
            </h2>
            <p
              className="anim-float-up mx-auto mt-4 max-w-md text-sm leading-7 text-stone-500 md:text-base"
              style={{ animationDelay: '160ms' }}
            >
              از کابل تا هرات و مزار — آگهی خودت را رایگان ثبت کن، با فروشنده چت کن
              و معامله را حضوری انجام بده.
            </p>
            <div
              className="anim-float-up mt-6 flex flex-wrap items-center justify-center gap-3"
              style={{ animationDelay: '240ms' }}
            >
              <button
                onClick={() => setShowNewAd(true)}
                className="btn-3d flex items-center gap-2 rounded-xl bg-emerald-700 px-6 py-3 font-bold text-white"
              >
                <Plus className="h-5 w-5" />
                ثبت آگهی رایگان
              </button>
              <a
                href="#ads"
                className="flex items-center gap-2 rounded-xl bg-white px-6 py-3 font-bold text-emerald-900 shadow-md shadow-emerald-900/5 ring-1 ring-emerald-900/10 transition hover:bg-emerald-50"
              >
                <Package className="h-5 w-5" />
                مشاهده آگهی‌ها
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Category chips */}
      <section className="mx-auto max-w-6xl px-4">
        <div className="anim-float-up flex gap-2 overflow-x-auto pb-2">
          {CATEGORIES.map((c, i) => (
            <button
              key={c.key}
              onClick={() => handleFilter({ category: c.key, city: 'all', query: '' })}
              style={{ animationDelay: `${i * 40}ms` }}
              className="anim-float-up flex shrink-0 items-center gap-1.5 rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-stone-600 shadow-sm ring-1 ring-emerald-900/5 transition hover:-translate-y-0.5 hover:text-emerald-800 hover:shadow-md"
            >
              <span className="text-base">{c.icon}</span>
              {c.label}
            </button>
          ))}
        </div>
      </section>

      {/* Ads */}
      <main id="ads" className="mx-auto max-w-6xl px-4 pt-4">
        <Filters onFilter={handleFilter} />

        <div className="mb-3 mt-5 flex items-center justify-between">
          <p className="text-sm font-bold text-stone-500">
            {loading ? '' : `${shown.length} آگهی`}
          </p>
          {userId && (
            <button
              onClick={() => setFavOnly(!favOnly)}
              className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                favOnly ? 'bg-red-50 text-red-600 ring-1 ring-red-200' : 'bg-white text-stone-500 ring-1 ring-emerald-900/10 hover:text-red-600'
              }`}
            >
              <Heart className={`h-3.5 w-3.5 ${favOnly ? 'fill-red-500' : ''}`} />
              نشان‌شده‌ها
            </button>
          )}
        </div>

        {loading ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-72 animate-pulse rounded-2xl bg-white/70 ring-1 ring-emerald-900/5" />
            ))}
          </div>
        ) : error ? (
          <div className="rounded-2xl bg-red-50 p-8 text-center text-sm font-bold text-red-700 ring-1 ring-red-200">
            {error}
          </div>
        ) : shown.length === 0 ? (
          <div className="anim-pop rounded-2xl bg-white p-12 text-center ring-1 ring-emerald-900/5">
            <Package className="mx-auto h-12 w-12 text-emerald-900/20" />
            <p className="mt-4 font-bold text-stone-600">هنوز آگهی‌ای یافت نشد</p>
            <p className="mt-1 text-sm text-stone-400">اولین آگهی را ثبت کنید یا فیلترها را تغییر دهید.</p>
            <button
              onClick={() => (userId ? setShowNewAd(true) : onNavigate('auth'))}
              className="btn-3d mt-5 inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-bold text-white"
            >
              <Plus className="h-4 w-4" />
              ثبت آگهی
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {shown.map((ad, i) => (
              <div key={ad.id} className="relative">
                <AdCard ad={ad} index={i} onClick={() => setSelected(ad)} />
                <button
                  onClick={() => toggleFav(ad.id)}
                  title="نشان کردن"
                  className="absolute left-3 top-3 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 shadow transition hover:scale-110"
                >
                  <Heart
                    className={`h-4 w-4 transition ${
                      favorites.has(ad.id) ? 'fill-red-500 text-red-500' : 'text-stone-400'
                    }`}
                  />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* About */}
        {settings?.about && (
          <section className="mt-12 rounded-2xl bg-gradient-to-br from-emerald-800 to-emerald-950 p-8 text-white shadow-xl shadow-emerald-900/20">
            <div className="flex items-start gap-4">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/10">
                <Info className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold">درباره {settings.shop_name || 'کهنه فروشی'}</h3>
                <p className="mt-2 text-sm leading-7 text-emerald-50/90">{settings.about}</p>
              </div>
            </div>
          </section>
        )}
      </main>

      {/* Footer */}
      <footer className="mt-16 border-t border-emerald-900/10 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-8 text-sm text-stone-500 md:flex-row">
          <div className="flex items-center gap-2">
            <Store className="h-4 w-4 text-emerald-700" />
            <span className="font-bold text-stone-700">{settings?.shop_name || 'کهنه فروشی'}</span>
          </div>
          {profile?.display_name && userId && (
            <span className="text-xs">کاربر: {profile.display_name}</span>
          )}
          {settings?.shop_phone && (
            <a href={`tel:${settings.shop_phone}`} className="flex items-center gap-1.5 transition hover:text-emerald-700" dir="ltr">
              <Phone className="h-4 w-4" />
              {settings.shop_phone}
            </a>
          )}
        </div>
      </footer>

      {/* Sticky bottom bar (mobile-like) */}
      {userId && (
        <nav className="fixed bottom-0 right-0 left-0 z-30 flex items-center justify-around border-t border-emerald-900/10 bg-white/90 py-2 backdrop-blur-md md:hidden">
          {[
            { page: 'home' as Page, icon: Store, label: 'فروشگاه' },
            { page: 'chats' as Page, icon: MessagesSquare, label: 'گفتگوها' },
            { page: 'myads' as Page, icon: Package, label: 'آگهی‌های من' },
            { page: 'profile' as Page, icon: UserIcon, label: 'حساب' },
          ].map(({ page, icon: Icon, label }) => (
            <button
              key={page}
              onClick={() => onNavigate(page)}
              className="flex flex-col items-center gap-0.5 px-4 py-1 text-[10px] font-bold text-stone-500 transition hover:text-emerald-700"
            >
              <Icon className="h-5 w-5" />
              {label}
            </button>
          ))}
        </nav>
      )}

      {/* Modals */}
      {selected && (
        <AdDetail ad={selected} onClose={() => setSelected(null)} onStartChat={onOpenChat} />
      )}
      {showNewAd && <NewAdModal onClose={() => setShowNewAd(false)} onPosted={() => setShowNewAd(false)} />}
    </div>
  );
}

export { categoryLabel };
