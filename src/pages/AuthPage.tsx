import { useState } from 'react';
import {
  Store,
  Mail,
  Lock,
  User,
  MapPin,
  LoaderCircle,
  AlertCircle,
  Phone,
} from 'lucide-react';
import { supabase, CITIES } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';

interface AuthPageProps {
  onBack: () => void;
}

type Mode = 'login' | 'register';

export default function AuthPage({ onBack }: AuthPageProps) {
  const { refreshProfile } = useAuth();
  const [mode, setMode] = useState<Mode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState(CITIES[0]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;
    setError(null);
    setInfo(null);
    setLoading(true);

    if (mode === 'register') {
      if (displayName.trim().length < 2) {
        setError('نام نمایشی باید حداقل ۲ کاراکتر باشد.');
        setLoading(false);
        return;
      }
      const { data, error: err } = await supabase.auth.signUp({
        email: email.trim(),
        password,
      });
      if (err) {
        setError(
          err.message.includes('already registered')
            ? 'این ایمیل قبلاً ثبت شده است. وارد شوید.'
            : 'ثبت‌نام ناموفق بود. رمز باید حداقل ۶ کاراکتر باشد.'
        );
        setLoading(false);
        return;
      }
      if (data.user) {
        await supabase.from('profiles').upsert({
          id: data.user.id,
          display_name: displayName.trim(),
          phone: phone.trim(),
          city,
        });
      }
      if (!data.session) {
        const { error: signinErr } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (signinErr) {
          setInfo('حساب ساخته شد؛ حالا وارد شوید.');
          setMode('login');
          setLoading(false);
          return;
        }
      }
      await refreshProfile();
      onBack();
      setLoading(false);
      return;
    }

    const { error: err } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (err) {
      setError('ایمیل یا رمز عبور اشتباه است.');
      setLoading(false);
      return;
    }
    await refreshProfile();
    onBack();
    setLoading(false);
  }

  const inputCls =
    'w-full rounded-xl border border-emerald-900/10 bg-stone-50 py-3 pr-10 pl-3 text-sm outline-none transition focus:border-emerald-600 focus:bg-white focus:ring-2 focus:ring-emerald-600/20';

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-emerald-950 via-emerald-900 to-teal-950 p-4">
      <div
        className="anim-pop w-full max-w-md rounded-3xl bg-white p-8 shadow-2xl shadow-emerald-950/40"
        style={{ transform: 'perspective(1200px) rotateX(1.5deg)' }}
      >
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="anim-pop flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-600 to-emerald-800 shadow-lg shadow-emerald-900/30">
            <Store className="h-7 w-7 text-white" />
          </div>
          <h1 className="mt-4 text-xl font-bold text-stone-900">
            {mode === 'login' ? 'ورود به کهنه فروشی' : 'ساخت حساب جدید'}
          </h1>
          <p className="mt-1 text-xs text-stone-400">
            {mode === 'login'
              ? 'با ایمیل و رمز عبور خود وارد شوید'
              : 'برای ثبت آگهی و چت، حساب بسازید'}
          </p>
        </div>

        <div className="mb-5 grid grid-cols-2 gap-1 rounded-xl bg-stone-100 p-1">
          {(
            [
              { key: 'login', label: 'ورود' },
              { key: 'register', label: 'ثبت‌نام' },
            ] as const
          ).map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setMode(t.key)}
              className={`rounded-lg py-2 text-sm font-bold transition ${
                mode === t.key ? 'bg-white text-emerald-800 shadow' : 'text-stone-500'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <form onSubmit={submit} className="space-y-3.5">
          {mode === 'register' && (
            <>
              <div className="relative">
                <User className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-700/50" />
                <input
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="نام نمایشی"
                  required
                  className={inputCls}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="relative">
                  <Phone className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-700/50" />
                  <input
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="شماره تماس"
                    dir="ltr"
                    className={`${inputCls} text-right`}
                  />
                </div>
                <div className="relative">
                  <MapPin className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-700/50" />
                  <select
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className={`${inputCls} appearance-none`}
                  >
                    {CITIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </>
          )}
          <div className="relative">
            <Mail className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-700/50" />
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="ایمیل"
              dir="ltr"
              required
              className={`${inputCls} text-right`}
            />
          </div>
          <div className="relative">
            <Lock className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-700/50" />
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="رمز عبور"
              dir="ltr"
              required
              minLength={6}
              className={`${inputCls} text-right`}
            />
          </div>

          {error && (
            <p className="flex items-center gap-1.5 rounded-xl bg-red-50 px-3 py-2.5 text-xs font-bold text-red-700">
              <AlertCircle className="h-4 w-4 shrink-0" />
              {error}
            </p>
          )}
          {info && (
            <p className="rounded-xl bg-emerald-50 px-3 py-2.5 text-xs font-bold text-emerald-700">{info}</p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="btn-3d flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 py-3.5 font-bold text-white disabled:opacity-60 disabled:shadow-none"
          >
            {loading && <LoaderCircle className="h-5 w-5 animate-spin" />}
            {mode === 'login' ? 'ورود' : 'ساخت حساب'}
          </button>
        </form>

        <button
          onClick={onBack}
          className="mt-4 w-full rounded-xl py-2.5 text-sm font-bold text-stone-500 transition hover:bg-stone-50 hover:text-stone-700"
        >
          بازگشت به فروشگاه
        </button>
      </div>
    </div>
  );
}
