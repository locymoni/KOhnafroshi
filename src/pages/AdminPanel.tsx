import { useEffect, useState } from 'react';
import {
  Store,
  LogOut,
  LoaderCircle,
  CheckCircle2,
  XCircle,
  Trash2,
  Eye,
  EyeOff,
  Settings as SettingsIcon,
  Package,
  KeyRound,
  ImageOff,
  MapPin,
  Users,
  BarChart3,
  ShieldBan,
  MessagesSquare,
} from 'lucide-react';
import {
  supabase,
  categoryLabel,
  formatPrice,
  timeAgo,
  type Ad,
  type AdminUserRow,
  type ChatMessage,
  type Settings,
} from '@/lib/supabase';
import { useAuth } from '@/lib/auth';

interface AdminPanelProps {
  onBack: () => void;
}

type Tab = 'stats' | 'pending' | 'approved' | 'users' | 'messages' | 'settings';

export default function AdminPanel({ onBack }: AdminPanelProps) {
  const { signOut } = useAuth();
  const [tab, setTab] = useState<Tab>('stats');
  const [ads, setAds] = useState<Ad[]>([]);
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  // settings form
  const [shopName, setShopName] = useState('');
  const [shopPhone, setShopPhone] = useState('');
  const [about, setAbout] = useState('');
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsSaved, setSettingsSaved] = useState(false);

  // password form
  const [pwOpen, setPwOpen] = useState(false);
  const [newPass, setNewPass] = useState('');
  const [passSaving, setPassSaving] = useState(false);
  const [passMsg, setPassMsg] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    loadAds();
    loadUsers();
    loadSettings();
  }, []);

  async function loadAds() {
    setLoading(true);
    const { data, error: err } = await supabase
      .from('ads')
      .select('*')
      .order('created_at', { ascending: false })
      .range(0, 299);
    if (err) {
      setError('خطا در دریافت آگهی‌ها.');
      setAds([]);
    } else {
      setError(null);
      setAds((data as Ad[]) ?? []);
    }
    setLoading(false);
  }

  async function loadUsers() {
    const { data, error: err } = await supabase.rpc('admin_users_list');
    if (!err) setUsers((data as AdminUserRow[]) ?? []);
  }

  async function loadSettings() {
    const { data } = await supabase.from('settings').select('*').eq('id', 1).maybeSingle();
    if (data) {
      const s = data as Settings;
      setSettings(s);
      setShopName(s.shop_name);
      setShopPhone(s.shop_phone);
      setAbout(s.about);
    }
  }

  async function updateAd(id: string, status: Ad['status']) {
    setBusyId(id);
    await supabase.from('ads').update({ status }).eq('id', id);
    setBusyId(null);
    setAds((prev) => prev.map((a) => (a.id === id ? { ...a, status } : a)));
  }

  async function deleteAd(id: string) {
    if (!window.confirm('این آگهی برای همیشه حذف شود؟')) return;
    setBusyId(id);
    await supabase.from('ads').delete().eq('id', id);
    setBusyId(null);
    setAds((prev) => prev.filter((a) => a.id !== id));
  }

  async function toggleBan(user: AdminUserRow) {
    setBusyId(user.id);
    const { error: err } = await supabase
      .from('profiles')
      .update({ is_banned: !user.is_banned })
      .eq('id', user.id);
    setBusyId(null);
    if (!err) {
      setUsers((prev) =>
        prev.map((u) => (u.id === user.id ? { ...u, is_banned: !user.is_banned } : u))
      );
    }
  }

  async function saveSettings() {
    setSavingSettings(true);
    setSettingsSaved(false);
    const { error: err } = await supabase
      .from('settings')
      .update({
        shop_name: shopName,
        shop_phone: shopPhone,
        about,
        updated_at: new Date().toISOString(),
      })
      .eq('id', 1);
    setSavingSettings(false);
    if (!err) {
      setSettingsSaved(true);
      setTimeout(() => setSettingsSaved(false), 2500);
    }
  }

  async function changePassword(e: React.FormEvent) {
    e.preventDefault();
    if (passSaving) return;
    if (newPass.length < 6) {
      setPassMsg({ ok: false, text: 'رمز عبور باید حداقل ۶ کاراکتر باشد.' });
      return;
    }
    setPassSaving(true);
    setPassMsg(null);
    const { error: err } = await supabase.auth.updateUser({ password: newPass });
    setPassSaving(false);
    if (err) {
      setPassMsg({ ok: false, text: 'تغییر رمز ناموفق بود. دوباره تلاش کنید.' });
    } else {
      setPassMsg({ ok: true, text: 'رمز عبور با موفقیت تغییر کرد.' });
      setNewPass('');
      setTimeout(() => setPwOpen(false), 1500);
    }
  }

  const pending = ads.filter((a) => a.status === 'pending');
  const approved = ads.filter((a) => a.status === 'approved' && a.is_active);
  const list = tab === 'pending' ? pending : approved;
  const totalViews = ads.reduce((sum, a) => sum + a.views_count, 0);

  const inputCls =
    'w-full rounded-xl border border-emerald-900/10 bg-stone-50 px-3 py-2.5 text-sm outline-none transition focus:border-emerald-600 focus:bg-white focus:ring-2 focus:ring-emerald-600/20';

  const tabs = [
    { key: 'stats', label: 'آمار کلی', icon: BarChart3 },
    { key: 'pending', label: `در انتظار تأیید (${pending.length})`, icon: EyeOff },
    { key: 'approved', label: 'منتشرشده', icon: Eye },
    { key: 'users', label: `کاربران (${users.length})`, icon: Users },
    { key: 'messages', label: 'پیام‌ها', icon: MessagesSquare },
    { key: 'settings', label: 'تنظیمات فروشگاه', icon: SettingsIcon },
  ] as const;

  return (
    <div className="min-h-screen bg-[#f4f6f5] pb-20">
      <header className="sticky top-0 z-30 border-b border-emerald-900/10 bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-600 to-emerald-800">
              <Store className="h-4 w-4 text-white" />
            </div>
            <div>
              <h1 className="text-base font-bold text-emerald-950">پنل مدیریت</h1>
              <p className="text-[11px] text-stone-500">{settings?.shop_name || 'کهنه فروشی'}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setPwOpen(!pwOpen)}
              className="flex items-center gap-1.5 rounded-xl border border-emerald-900/15 bg-white px-3 py-2 text-xs font-bold text-emerald-900 transition hover:bg-emerald-50"
            >
              <KeyRound className="h-3.5 w-3.5" />
              تغییر رمز
            </button>
            <button
              onClick={onBack}
              className="hidden items-center gap-1.5 rounded-xl border border-emerald-900/15 bg-white px-3 py-2 text-xs font-bold text-emerald-900 transition hover:bg-emerald-50 sm:flex"
            >
              مشاهده فروشگاه
            </button>
            <button
              onClick={signOut}
              title="خروج"
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-red-50 text-red-600 transition hover:bg-red-100"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pt-6">
        {pwOpen && (
          <form
            onSubmit={changePassword}
            className="anim-pop mb-6 rounded-2xl bg-white p-5 shadow ring-1 ring-emerald-900/5"
          >
            <h2 className="mb-3 flex items-center gap-2 text-sm font-bold text-stone-800">
              <KeyRound className="h-4 w-4 text-emerald-700" />
              تغییر رمز عبور مدیر
            </h2>
            <div className="flex flex-col gap-3 sm:flex-row">
              <input
                type="password"
                value={newPass}
                onChange={(e) => setNewPass(e.target.value)}
                placeholder="رمز عبور جدید (حداقل ۶ کاراکتر)"
                dir="ltr"
                className={`${inputCls} sm:flex-1`}
              />
              <button
                type="submit"
                disabled={passSaving}
                className="btn-3d flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-bold text-white disabled:opacity-60"
              >
                {passSaving && <LoaderCircle className="h-4 w-4 animate-spin" />}
                ذخیره رمز جدید
              </button>
            </div>
            {passMsg && (
              <p
                className={`mt-2.5 rounded-xl px-3 py-2 text-xs font-bold ${
                  passMsg.ok ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
                }`}
              >
                {passMsg.text}
              </p>
            )}
          </form>
        )}

        {/* Tabs */}
        <div className="mb-6 flex gap-2 overflow-x-auto pb-1">
          {tabs.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              onClick={() => setTab(key as Tab)}
              className={`flex shrink-0 items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold transition ${
                tab === key
                  ? 'bg-emerald-700 text-white shadow-md shadow-emerald-900/20'
                  : 'bg-white text-stone-600 ring-1 ring-emerald-900/10 hover:bg-emerald-50'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
            </button>
          ))}
        </div>

        {/* ---------- stats ---------- */}
        {tab === 'stats' && (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {[
              { label: 'کل کاربران', value: users.length, icon: Users },
              { label: 'آگهی‌های منتشرشده', value: approved.length, icon: Package },
              { label: 'در انتظار تأیید', value: pending.length, icon: EyeOff },
              { label: 'مجموع بازدیدها', value: totalViews, icon: BarChart3 },
            ].map(({ label, value, icon: Icon }, i) => (
              <div
                key={label}
                style={{ animationDelay: `${i * 70}ms` }}
                className="card-3d anim-float-up rounded-2xl bg-white p-5 shadow-sm ring-1 ring-emerald-900/5"
              >
                <Icon className="h-6 w-6 text-emerald-700" />
                <p className="mt-3 text-2xl font-bold text-stone-900">
                  {new Intl.NumberFormat('fa-AF').format(value)}
                </p>
                <p className="mt-1 text-xs text-stone-400">{label}</p>
              </div>
            ))}
          </div>
        )}

        {/* ---------- users ---------- */}
        {tab === 'users' && (
          <div className="space-y-3">
            {users.length === 0 ? (
              <div className="anim-pop rounded-2xl bg-white p-12 text-center ring-1 ring-emerald-900/5">
                <Users className="mx-auto h-10 w-10 text-emerald-900/20" />
                <p className="mt-3 text-sm font-bold text-stone-500">هنوز کاربری ثبت‌نام نکرده است.</p>
              </div>
            ) : (
              users.map((u, i) => (
                <div
                  key={u.id}
                  style={{ animationDelay: `${Math.min(i, 10) * 40}ms` }}
                  className="anim-float-up flex items-center gap-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-emerald-900/5"
                >
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-emerald-100 to-emerald-200 text-sm font-bold text-emerald-800">
                    {(u.display_name || '؟').charAt(0)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate text-sm font-bold text-stone-800">
                        {u.display_name || 'بدون نام'}
                      </p>
                      {u.is_banned && (
                        <span className="rounded-full bg-red-50 px-2 py-0.5 text-[10px] font-bold text-red-600">
                          مسدود
                        </span>
                      )}
                    </div>
                    <p className="truncate text-xs text-stone-400" dir="ltr">
                      {u.email || '—'}
                    </p>
                    <div className="mt-0.5 flex flex-wrap items-center gap-x-3 text-[11px] text-stone-400">
                      <span className="flex items-center gap-0.5">
                        <MapPin className="h-3 w-3" />
                        {u.city || '—'}
                      </span>
                      <span dir="ltr">{u.phone || ''}</span>
                      <span>عضویت: {timeAgo(u.created_at)}</span>
                    </div>
                  </div>
                  {u.email !== undefined && u.email !== null && (
                    <button
                      onClick={() => toggleBan(u)}
                      disabled={busyId === u.id}
                      title={u.is_banned ? 'رفع مسدودی' : 'مسدود کردن'}
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition disabled:opacity-50 ${
                        u.is_banned
                          ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                          : 'bg-red-50 text-red-600 hover:bg-red-100'
                      }`}
                    >
                      <ShieldBan className="h-4 w-4" />
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {/* ---------- messages moderation ---------- */}
        {tab === 'messages' && <AdminMessages />}

        {/* ---------- settings ---------- */}
        {tab === 'settings' && (
          <div className="anim-pop rounded-2xl bg-white p-6 shadow ring-1 ring-emerald-900/5">
            <h2 className="mb-4 flex items-center gap-2 text-sm font-bold text-stone-800">
              <SettingsIcon className="h-4 w-4 text-emerald-700" />
              تنظیمات فروشگاه
            </h2>
            <div className="grid gap-3.5 md:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold text-stone-600">نام فروشگاه</label>
                <input value={shopName} onChange={(e) => setShopName(e.target.value)} className={inputCls} />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-stone-600">شماره تماس فروشگاه</label>
                <input
                  value={shopPhone}
                  onChange={(e) => setShopPhone(e.target.value)}
                  dir="ltr"
                  className={`${inputCls} text-right`}
                />
              </div>
              <div className="md:col-span-2">
                <label className="mb-1 block text-xs font-bold text-stone-600">متن درباره ما</label>
                <textarea value={about} onChange={(e) => setAbout(e.target.value)} rows={4} className={inputCls} />
              </div>
            </div>
            <button
              onClick={saveSettings}
              disabled={savingSettings}
              className="btn-3d mt-4 flex items-center gap-2 rounded-xl bg-emerald-700 px-6 py-2.5 text-sm font-bold text-white disabled:opacity-60"
            >
              {savingSettings && <LoaderCircle className="h-4 w-4 animate-spin" />}
              ذخیره تنظیمات
            </button>
            {settingsSaved && (
              <p className="mt-3 flex items-center gap-1.5 text-xs font-bold text-emerald-700">
                <CheckCircle2 className="h-4 w-4" />
                تنظیمات ذخیره شد.
              </p>
            )}
          </div>
        )}

        {/* ---------- ad lists (pending / approved) ---------- */}
        {(tab === 'pending' || tab === 'approved') && (
          <>
            {error && (
              <div className="mb-4 rounded-2xl bg-red-50 p-4 text-sm font-bold text-red-700 ring-1 ring-red-200">
                {error}
              </div>
            )}
            {loading ? (
              <div className="space-y-3">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="h-28 animate-pulse rounded-2xl bg-white/70" />
                ))}
              </div>
            ) : list.length === 0 ? (
              <div className="anim-pop rounded-2xl bg-white p-12 text-center ring-1 ring-emerald-900/5">
                <Package className="mx-auto h-10 w-10 text-emerald-900/20" />
                <p className="mt-3 text-sm font-bold text-stone-500">
                  {tab === 'pending' ? 'هیچ آگهی در انتظار تأییدی وجود ندارد.' : 'هنوز آگهی منتشرشده‌ای نیست.'}
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {list.map((ad, i) => (
                  <div
                    key={ad.id}
                    style={{ animationDelay: `${Math.min(i, 8) * 50}ms` }}
                    className="anim-float-up flex flex-col gap-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-emerald-900/5 sm:flex-row sm:items-center"
                  >
                    <div className="flex h-20 w-full shrink-0 items-center justify-center overflow-hidden rounded-xl bg-stone-100 sm:w-28">
                      {ad.image_url ? (
                        <img src={ad.image_url} alt="" className="h-full w-full object-cover" />
                      ) : (
                        <ImageOff className="h-6 w-6 text-stone-300" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="truncate text-sm font-bold text-stone-800">{ad.title}</h3>
                      <p className="mt-0.5 text-sm font-bold text-emerald-700">{formatPrice(ad.price)}</p>
                      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-stone-400">
                        <span>{categoryLabel(ad.category)}</span>
                        <span className="flex items-center gap-0.5">
                          <MapPin className="h-3 w-3" />
                          {ad.city}
                        </span>
                        <span dir="ltr">{ad.phone}</span>
                        <span>{timeAgo(ad.created_at)}</span>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      {ad.status !== 'approved' && (
                        <button
                          onClick={() => updateAd(ad.id, 'approved')}
                          disabled={busyId === ad.id}
                          title="تأیید و انتشار"
                          className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 transition hover:bg-emerald-100 disabled:opacity-50"
                        >
                          <CheckCircle2 className="h-4 w-4" />
                        </button>
                      )}
                      {ad.status !== 'rejected' && (
                        <button
                          onClick={() => updateAd(ad.id, 'rejected')}
                          disabled={busyId === ad.id}
                          title="رد کردن"
                          className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600 transition hover:bg-amber-100 disabled:opacity-50"
                        >
                          <XCircle className="h-4 w-4" />
                        </button>
                      )}
                      <button
                        onClick={() => deleteAd(ad.id)}
                        disabled={busyId === ad.id}
                        title="حذف"
                        className="flex h-9 w-9 items-center justify-center rounded-xl bg-red-50 text-red-600 transition hover:bg-red-100 disabled:opacity-50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}

/* ---------- messages moderation (admin) ---------- */
function AdminMessages() {
  const [msgs, setMsgs] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const { data } = await supabase
        .from('messages')
        .select('*')
        .order('created_at', { ascending: false })
        .range(0, 49);
      setMsgs((data as ChatMessage[]) ?? []);
      setLoading(false);
    })();
  }, []);

  async function remove(id: string) {
    if (!window.confirm('این پیام حذف شود؟')) return;
    setMsgs((prev) => prev.filter((m) => m.id !== id));
    await supabase.from('messages').delete().eq('id', id);
  }

  if (loading) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-16 animate-pulse rounded-2xl bg-white/70" />
        ))}
      </div>
    );
  }

  if (msgs.length === 0) {
    return (
      <div className="anim-pop rounded-2xl bg-white p-12 text-center ring-1 ring-emerald-900/5">
        <MessagesSquare className="mx-auto h-10 w-10 text-emerald-900/20" />
        <p className="mt-3 text-sm font-bold text-stone-500">هیچ پیامی رد و بدل نشده است.</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {msgs.map((m, i) => (
        <div
          key={m.id}
          style={{ animationDelay: `${Math.min(i, 10) * 40}ms` }}
          className="anim-float-up flex items-start justify-between gap-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-emerald-900/5"
        >
          <div className="min-w-0">
            <p className="text-sm leading-6 text-stone-700">{m.body}</p>
            <p className="mt-1 text-[11px] text-stone-400">{timeAgo(m.created_at)}</p>
          </div>
          <button
            onClick={() => remove(m.id)}
            title="حذف پیام"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-600 transition hover:bg-red-100"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      ))}
    </div>
  );
}
