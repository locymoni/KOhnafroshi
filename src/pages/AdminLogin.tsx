import { useState } from 'react';
import { Lock, Mail, LoaderCircle, AlertCircle, Store } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';

interface AdminLoginProps {
  onSuccess: () => void;
  onBack: () => void;
}

export default function AdminLogin({ onSuccess, onBack }: AdminLoginProps) {
  const { refreshProfile } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;
    setLoading(true);
    setError(null);
    const { error: err } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (err) {
      setLoading(false);
      setError('ایمیل یا رمز عبور اشتباه است.');
      return;
    }
    const { data: isAdmin, error: rpcErr } = await supabase.rpc('is_admin');
    if (rpcErr || isAdmin !== true) {
      await supabase.auth.signOut();
      setLoading(false);
      setError('این حساب دسترسی مدیریتی ندارد.');
      return;
    }
    setLoading(false);
    await refreshProfile();
    onSuccess();
  }

  const inputCls =
    'w-full rounded-xl border border-emerald-900/10 bg-stone-50 py-3 pr-10 pl-3 text-sm outline-none transition focus:border-emerald-600 focus:bg-white focus:ring-2 focus:ring-emerald-600/20';

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-emerald-950 via-emerald-900 to-teal-950 p-4">
      <div
        className="anim-pop w-full max-w-sm rounded-3xl bg-white p-8 shadow-2xl shadow-emerald-950/40"
        style={{ transform: 'perspective(1200px) rotateX(2deg)' }}
      >
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-600 to-emerald-800 shadow-lg shadow-emerald-900/30">
            <Store className="h-7 w-7 text-white" />
          </div>
          <h1 className="mt-4 text-xl font-bold text-stone-900">پنل مدیریت کهنه فروشی</h1>
          <p className="mt-1 text-xs text-stone-400">برای ورود، اطلاعات حساب مدیریتی را وارد کنید</p>
        </div>

        <form onSubmit={submit} className="space-y-3.5">
          <div className="relative">
            <Mail className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-700/50" />
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="ایمیل مدیر"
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
              className={`${inputCls} text-right`}
            />
          </div>

          {error && (
            <p className="flex items-center gap-1.5 rounded-xl bg-red-50 px-3 py-2.5 text-xs font-bold text-red-700">
              <AlertCircle className="h-4 w-4 shrink-0" />
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="btn-3d flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 py-3.5 font-bold text-white disabled:opacity-60 disabled:shadow-none"
          >
            {loading ? <LoaderCircle className="h-5 w-5 animate-spin" /> : <Lock className="h-5 w-5" />}
            {loading ? 'در حال ورود...' : 'ورود به پنل'}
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
