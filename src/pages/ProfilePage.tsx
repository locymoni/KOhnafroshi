import { useEffect, useState } from 'react';
import {
  User as UserIcon,
  Save,
  LoaderCircle,
  CheckCircle2,
  KeyRound,
  AlertCircle,
} from 'lucide-react';
import { supabase, CITIES } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';

export default function ProfilePage() {
  const { profile, userId, refreshProfile } = useAuth();
  const [displayName, setDisplayName] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState(CITIES[0]);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [newPass, setNewPass] = useState('');
  const [passMsg, setPassMsg] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    if (profile) {
      setDisplayName(profile.display_name);
      setPhone(profile.phone);
      setCity(profile.city || CITIES[0]);
    }
  }, [profile]);

  async function saveProfile() {
    if (saving) return;
    if (displayName.trim().length < 2) {
      setError('نام نمایشی باید حداقل ۲ کاراکتر باشد.');
      return;
    }
    setSaving(true);
    setError(null);
    const { error: err } = await supabase
      .from('profiles')
      .update({ display_name: displayName.trim(), phone: phone.trim(), city })
      .eq('id', userId);
    setSaving(false);
    if (err) {
      setError('ذخیره ناموفق بود.');
      return;
    }
    await refreshProfile();
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  async function changePassword(e: React.FormEvent) {
    e.preventDefault();
    if (newPass.length < 6) {
      setPassMsg({ ok: false, text: 'رمز باید حداقل ۶ کاراکتر باشد.' });
      return;
    }
    const { error: err } = await supabase.auth.updateUser({ password: newPass });
    if (err) {
      setPassMsg({ ok: false, text: 'تغییر رمز ناموفق بود.' });
    } else {
      setPassMsg({ ok: true, text: 'رمز عبور تغییر کرد.' });
      setNewPass('');
    }
  }

  if (!profile) return null;

  const inputCls =
    'w-full rounded-xl border border-emerald-900/10 bg-stone-50 px-3 py-2.5 text-sm outline-none transition focus:border-emerald-600 focus:bg-white focus:ring-2 focus:ring-emerald-600/20';

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <div className="anim-float-up rounded-3xl bg-white p-6 shadow-lg shadow-emerald-900/5 ring-1 ring-emerald-900/5">
        <div className="mb-6 flex items-center gap-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-600 to-emerald-800 text-white shadow-lg shadow-emerald-900/25">
            <UserIcon className="h-8 w-8" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-stone-900">{profile.display_name}</h1>
            <p className="text-xs text-stone-400">{profile.city || 'افغانستان'}</p>
          </div>
        </div>

        <div className="space-y-3.5">
          <div>
            <label className="mb-1 block text-xs font-bold text-stone-600">نام نمایشی</label>
            <input value={displayName} onChange={(e) => setDisplayName(e.target.value)} className={inputCls} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-bold text-stone-600">شماره تماس</label>
              <input value={phone} onChange={(e) => setPhone(e.target.value)} dir="ltr" className={`${inputCls} text-right`} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-stone-600">شهر</label>
              <select value={city} onChange={(e) => setCity(e.target.value)} className={`${inputCls} appearance-none`}>
                {CITIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {error && <p className="rounded-xl bg-red-50 px-3 py-2 text-xs font-bold text-red-700">{error}</p>}

          <button
            onClick={saveProfile}
            disabled={saving}
            className="btn-3d flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-6 py-3 text-sm font-bold text-white disabled:opacity-60"
          >
            {saving ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            ذخیره تغییرات
          </button>
          {saved && (
            <p className="flex items-center gap-1.5 text-xs font-bold text-emerald-700">
              <CheckCircle2 className="h-4 w-4" />
              ذخیره شد.
            </p>
          )}
        </div>
      </div>

      <form
        onSubmit={changePassword}
        className="anim-float-up mt-6 rounded-3xl bg-white p-6 shadow-lg shadow-emerald-900/5 ring-1 ring-emerald-900/5"
        style={{ animationDelay: '100ms' }}
      >
        <h2 className="mb-3 flex items-center gap-2 text-sm font-bold text-stone-800">
          <KeyRound className="h-4 w-4 text-emerald-700" />
          تغییر رمز عبور
        </h2>
        <div className="flex flex-col gap-3 sm:flex-row">
          <input
            type="password"
            value={newPass}
            onChange={(e) => setNewPass(e.target.value)}
            placeholder="رمز عبور جدید"
            dir="ltr"
            className={`${inputCls} sm:flex-1`}
          />
          <button type="submit" className="btn-3d rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-bold text-white">
            تغییر رمز
          </button>
        </div>
        {passMsg && (
          <p
            className={`mt-2.5 flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold ${
              passMsg.ok ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
            }`}
          >
            {passMsg.ok ? <CheckCircle2 className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />}
            {passMsg.text}
          </p>
        )}
      </form>
    </div>
  );
}
