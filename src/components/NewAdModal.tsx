import { useRef, useState } from 'react';
import {
  X,
  Send,
  CheckCircle2,
  LoaderCircle,
  ImagePlus,
  Trash2,
  Star,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { supabase, CATEGORIES, CITIES } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import { useToast } from '@/lib/toast';

interface NewAdModalProps {
  onClose: () => void;
  onPosted: () => void;
}

const MAX_IMAGES = 5;
const MAX_SIZE = 5 * 1024 * 1024; // 5MB

export default function NewAdModal({ onClose, onPosted }: NewAdModalProps) {
  const { profile, userId } = useAuth();
  const { toast } = useToast();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [category, setCategory] = useState('mobile');
  const [city, setCity] = useState(CITIES[0]);
  const [phone, setPhone] = useState(profile?.phone ?? '');
  const [images, setImages] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<number | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const valid = title.trim().length >= 3 && phone.trim().length >= 8 && (price === '' || /^\d+$/.test(price.trim()));

  async function pickFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    setUploading(true);
    setError(null);
    const added: string[] = [];
    for (const file of Array.from(files)) {
      if (images.length + added.length >= MAX_IMAGES) {
        toast('info', `حداکثر ${MAX_IMAGES} تصویر مجاز است.`);
        break;
      }
      if (file.size > MAX_SIZE) {
        toast('error', `تصویر «${file.name}» بزرگ‌تر از ۵ مگابایت است.`);
        continue;
      }
      if (!file.type.startsWith('image/')) continue;
      const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
      const path = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const { error: upErr } = await supabase.storage.from('ad-images').upload(path, file, {
        cacheControl: '3600',
        contentType: file.type,
      });
      if (upErr) {
        toast('error', 'آپلود تصویر ناموفق بود. اتصال اینترنت را بررسی کنید.');
        continue;
      }
      const { data } = supabase.storage.from('ad-images').getPublicUrl(path);
      added.push(data.publicUrl);
    }
    if (added.length > 0) {
      setImages((prev) => [...prev, ...added]);
      toast('success', `${added.length} تصویر آپلود شد.`);
    }
    setUploading(false);
  }

  async function removeImage(idx: number) {
    const url = images[idx];
    setImages((prev) => prev.filter((_, i) => i !== idx));
    // best-effort storage cleanup
    const marker = `/${userId}/`;
    const pathStart = url.indexOf(marker);
    if (pathStart !== -1) {
      const path = url.slice(pathStart + marker.length).split('?')[0];
      await supabase.storage.from('ad-images').remove([`${userId}/${path}`]);
    }
  }

  function moveImage(idx: number, dir: -1 | 1) {
    setImages((prev) => {
      const next = [...prev];
      const target = idx + dir;
      if (target < 0 || target >= next.length) return prev;
      [next[idx], next[target]] = [next[target], next[idx]];
      return next;
    });
  }

  async function submit() {
    if (!valid || saving) return;
    setSaving(true);
    setError(null);
    toast('loading', 'در حال ارسال آگهی...', true);
    const payload = {
      title: title.trim(),
      description: description.trim(),
      price: price.trim() === '' ? 0 : Number(price.trim()),
      category,
      city,
      phone: phone.trim(),
      image_url: images[0] || null,
      images,
      status: 'pending' as const,
    };
    const { error: err } = await supabase.from('ads').insert(payload);
    if (err) {
      toast('error', 'ثبت آگهی ناموفق بود. دوباره تلاش کنید.');
      setError('ثبت آگهی ناموفق بود. لطفاً دوباره تلاش کنید.');
      setSaving(false);
      return;
    }
    setSaving(false);
    setDone(true);
    setTimeout(onPosted, 1600);
  }

  const inputCls =
    'w-full rounded-xl border border-emerald-900/10 bg-stone-50 px-3 py-2.5 text-sm outline-none transition focus:border-emerald-600 focus:bg-white focus:ring-2 focus:ring-emerald-600/20';

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-stone-950/50 backdrop-blur-sm sm:items-center sm:p-6"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="anim-pop max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-white p-6 shadow-2xl sm:rounded-3xl"
      >
        {done ? (
          <div className="flex flex-col items-center py-10 text-center">
            <CheckCircle2 className="anim-pop h-16 w-16 text-emerald-600" />
            <h2 className="mt-4 text-lg font-bold text-stone-800">آگهی شما ثبت شد!</h2>
            <p className="mt-2 text-sm leading-6 text-stone-500">
              آگهی پس از تأیید مدیر در صفحه اصلی نمایش داده می‌شود.
            </p>
          </div>
        ) : (
          <>
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-lg font-bold text-stone-900">ثبت آگهی جدید</h2>
              <button
                onClick={onClose}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-stone-100 text-stone-500 transition hover:bg-stone-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* images */}
            <div className="mb-5">
              <div className="grid grid-cols-3 gap-2">
                {images.map((url, i) => (
                  <div key={url} className="group relative aspect-square overflow-hidden rounded-xl bg-stone-100 ring-1 ring-emerald-900/10">
                    <img src={url} alt="" className="h-full w-full object-cover" />
                    {i === 0 && (
                      <span className="absolute right-1 top-1 flex items-center gap-0.5 rounded-full bg-amber-500 px-1.5 py-0.5 text-[9px] font-bold text-white shadow">
                        <Star className="h-2.5 w-2.5 fill-white" />
                        کاور
                      </span>
                    )}
                    <div className="absolute inset-x-1 bottom-1 flex items-center justify-between opacity-0 transition group-hover:opacity-100">
                      <button
                        onClick={() => moveImage(i, -1)}
                        disabled={i === 0}
                        className="flex h-6 w-6 items-center justify-center rounded-full bg-white/90 text-stone-700 disabled:opacity-40"
                      >
                        <ChevronRight className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={() => removeImage(i)}
                        className="flex h-6 w-6 items-center justify-center rounded-full bg-red-500/90 text-white"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                      <button
                        onClick={() => moveImage(i, 1)}
                        disabled={i === images.length - 1}
                        className="flex h-6 w-6 items-center justify-center rounded-full bg-white/90 text-stone-700 disabled:opacity-40"
                      >
                        <ChevronLeft className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <button
                      onClick={() => setPreview(i)}
                      className="absolute inset-0 cursor-zoom-in"
                      aria-label="بزرگ‌نمایی"
                    />
                  </div>
                ))}
                {images.length < MAX_IMAGES && (
                  <button
                    onClick={() => fileRef.current?.click()}
                    disabled={uploading}
                    className="flex aspect-square flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-emerald-900/20 bg-stone-50 text-emerald-800 transition hover:border-emerald-600 hover:bg-emerald-50 disabled:opacity-50"
                  >
                    {uploading ? (
                      <LoaderCircle className="h-6 w-6 animate-spin" />
                    ) : (
                      <ImagePlus className="h-6 w-6" />
                    )}
                    <span className="text-[10px] font-bold">
                      {uploading ? 'در حال آپلود...' : 'افزودن عکس'}
                    </span>
                  </button>
                )}
              </div>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                multiple
                hidden
                onChange={(e) => {
                  pickFiles(e.target.files);
                  e.target.value = '';
                }}
              />
              <p className="mt-1.5 text-[10px] text-stone-400">
                تا {MAX_IMAGES} عکس — اولین عکس کاور آگهی می‌شود. حداکثر ۵ مگابایت.
              </p>
            </div>

            <div className="space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-bold text-stone-600">عنوان آگهی *</label>
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="مثلاً آیفون ۱۳ پرو مکس سالم"
                  className={inputCls}
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-stone-600">توضیحات</label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={3}
                  placeholder="وضعیت کالا، مدت استفاده، دلیل فروش..."
                  className={inputCls}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-bold text-stone-600">قیمت (افغانی)</label>
                  <input
                    value={price}
                    onChange={(e) => setPrice(e.target.value.replace(/[^\d]/g, ''))}
                    inputMode="numeric"
                    placeholder="خالی = توافقی"
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-stone-600">دسته‌بندی</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className={`${inputCls} appearance-none`}
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c.key} value={c.key}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-bold text-stone-600">شهر</label>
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
                <div>
                  <label className="mb-1 block text-xs font-bold text-stone-600">شماره واتساپ *</label>
                  <input
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    inputMode="tel"
                    placeholder="۹۳۷۰۰۰۰۰۰۰+"
                    dir="ltr"
                    className={`${inputCls} text-right`}
                  />
                </div>
              </div>

              {error && (
                <p className="rounded-xl bg-red-50 px-3 py-2 text-xs font-bold text-red-700">{error}</p>
              )}

              <button
                onClick={submit}
                disabled={!valid || saving || uploading}
                className="btn-3d flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 py-3.5 font-bold text-white disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none"
              >
                {saving ? <LoaderCircle className="h-5 w-5 animate-spin" /> : <Send className="h-5 w-5" />}
                {saving ? 'در حال ثبت...' : 'ثبت آگهی'}
              </button>
              <p className="text-center text-[11px] text-stone-400">
                آگهی شما پس از بررسی و تأیید مدیر منتشر می‌شود.
              </p>
            </div>
          </>
        )}
      </div>

      {/* image full preview */}
      {preview !== null && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-stone-950/90 p-6"
          onClick={() => setPreview(null)}
        >
          <img src={images[preview]} alt="" className="anim-pop max-h-full max-w-full rounded-2xl object-contain" />
          <button
            onClick={() => setPreview(null)}
            className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      )}
    </div>
  );
}
