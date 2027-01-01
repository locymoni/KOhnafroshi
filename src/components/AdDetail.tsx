import { useEffect, useState } from 'react';
import {
  X,
  Phone,
  MapPin,
  Tag,
  Clock,
  ShieldCheck,
  Eye,
  MessageSquare,
  Star,
  ChevronLeft,
  ChevronRight,
  Flag,
  User as UserIcon,
} from 'lucide-react';
import {
  supabase,
  categoryLabel,
  formatPrice,
  timeAgo,
  type Ad,
} from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import { useToast } from '@/lib/toast';

interface AdDetailProps {
  ad: Ad;
  onClose: () => void;
  /** viewer is the owner: hide contact, show views */
  ownView?: boolean;
  /** called when the user starts a chat about this ad */
  onStartChat?: (ad: Ad) => void;
  /** open the seller's public profile */
  onOpenSeller?: (sellerId: string) => void;
}

function whatsappLink(phone: string, adTitle: string): string {
  let digits = phone.replace(/[^\d+]/g, '');
  if (digits.startsWith('0')) digits = '+93' + digits.slice(1);
  else if (!digits.startsWith('+')) digits = '+' + digits;
  const text = encodeURIComponent(`سلام، درباره آگهی «${adTitle}» در کهنه فروشی پیام می‌دهم.`);
  return `https://wa.me/${digits.replace('+', '')}?text=${text}`;
}

export default function AdDetail({ ad, onClose, ownView, onStartChat, onOpenSeller }: AdDetailProps) {
  const { userId } = useAuth();
  const { toast } = useToast();
  const [views, setViews] = useState(ad.views_count);
  const [chatRequested, setChatRequested] = useState(false);
  const [gallery, setGallery] = useState<string[]>(
    ad.images?.length ? ad.images : ad.image_url ? [ad.image_url] : []
  );
  const [slide, setSlide] = useState(0);
  const [showReport, setShowReport] = useState(false);
  const [reportReason, setReportReason] = useState('');
  const [reportDone, setReportDone] = useState(false);

  useEffect(() => {
    if (ownView || userId === ad.user_id) return;
    supabase.rpc('record_ad_view', { p_ad_id: ad.id }).then(() => {
      setViews((v) => v + 1);
    });
  }, [ad.id, ownView, userId, ad.user_id]);

  const isOwner = userId === ad.user_id;

  async function submitReport(e: React.FormEvent) {
    e.preventDefault();
    if (!reportReason.trim()) return;
    const { error: err } = await supabase.from('reports').insert({
      ad_id: ad.id,
      reason: reportReason.trim(),
    });
    if (err) {
      toast('error', 'ارسال گزارش ناموفق بود.');
      return;
    }
    setShowReport(false);
    setReportDone(true);
    toast('success', 'گزارش شما ثبت شد و بررسی می‌شود. سپاسگزاریم.');
    setTimeout(() => setReportDone(false), 3000);
  }

  const img = gallery[slide];
  const phoneDigits = ad.phone.replace(/[^\d]/g, '');

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-stone-950/50 backdrop-blur-sm sm:items-center sm:p-6"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="anim-pop max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl"
      >
        {/* gallery */}
        <div className="relative">
          {img ? (
            <div className="relative h-64 bg-stone-100">
              <img src={img} alt={ad.title} className="h-full w-full object-cover" />
              {gallery.length > 1 && (
                <>
                  <button
                    onClick={() => setSlide((s) => (s + 1) % gallery.length)}
                    className="absolute left-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-stone-700 shadow transition hover:bg-white"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                  <button
                    onClick={() => setSlide((s) => (s - 1 + gallery.length) % gallery.length)}
                    className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-stone-700 shadow transition hover:bg-white"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                  <div className="absolute bottom-2 left-1/2 flex -translate-x-1/2 gap-1">
                    {gallery.map((_, i) => (
                      <button
                        key={i}
                        onClick={() => setSlide(i)}
                        className={`h-1.5 rounded-full transition-all ${
                          i === slide ? 'w-5 bg-white' : 'w-1.5 bg-white/50'
                        }`}
                      />
                    ))}
                  </div>
                </>
              )}
            </div>
          ) : (
            <div className="flex h-40 items-center justify-center bg-gradient-to-br from-emerald-50 to-stone-100">
              <Tag className="h-10 w-10 text-emerald-900/20" />
            </div>
          )}
          <button
            onClick={onClose}
            className="absolute left-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-stone-700 shadow transition hover:bg-white"
          >
            <X className="h-5 w-5" />
          </button>
          {ad.is_featured && (
            <span className="glow-pulse absolute right-3 top-3 flex items-center gap-1 rounded-full bg-amber-500 px-3 py-1 text-[11px] font-bold text-white shadow">
              <Star className="h-3 w-3 fill-white" />
              آگهی ویژه
            </span>
          )}
          {!isOwner && !ownView && (
            <button
              onClick={() => setShowReport(true)}
              title="گزارش تخلف"
              className="absolute bottom-3 left-3 flex items-center gap-1 rounded-full bg-white/90 px-2.5 py-1 text-[10px] font-bold text-stone-500 shadow transition hover:bg-red-50 hover:text-red-600"
            >
              <Flag className="h-3 w-3" />
              گزارش تخلف
            </button>
          )}
        </div>

        <div className="p-6">
          <h2 className="text-xl font-bold text-stone-900">{ad.title}</h2>
          <p className="mt-2 text-2xl font-bold text-emerald-700">{formatPrice(ad.price)}</p>

          <div className="mt-4 flex flex-wrap gap-2 text-xs">
            <span className="flex items-center gap-1 rounded-full bg-stone-100 px-3 py-1.5 text-stone-600">
              <Tag className="h-3.5 w-3.5" />
              {categoryLabel(ad.category)}
            </span>
            <span className="flex items-center gap-1 rounded-full bg-stone-100 px-3 py-1.5 text-stone-600">
              <MapPin className="h-3.5 w-3.5" />
              {ad.city || 'نامشخص'}
            </span>
            <span className="flex items-center gap-1 rounded-full bg-stone-100 px-3 py-1.5 text-stone-600">
              <Clock className="h-3.5 w-3.5" />
              {timeAgo(ad.created_at)}
            </span>
            <span className="flex items-center gap-1 rounded-full bg-stone-100 px-3 py-1.5 text-stone-600">
              <Eye className="h-3.5 w-3.5" />
              {views} بازدید
            </span>
          </div>

          <p className="mt-5 whitespace-pre-line text-sm leading-7 text-stone-600">
            {ad.description || 'بدون توضیحات'}
          </p>

          {/* seller card */}
          {!isOwner && !ownView && onOpenSeller && (
            <button
              onClick={() => onOpenSeller(ad.user_id)}
              className="card-3d mt-5 flex w-full items-center gap-3 rounded-2xl bg-stone-50 p-3.5 text-right ring-1 ring-emerald-900/5"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-emerald-100 to-emerald-200 text-emerald-800">
                <UserIcon className="h-5 w-5" />
              </div>
              <div className="flex-1">
                <p className="text-xs font-bold text-stone-700">مشاهده پروفایل فروشنده</p>
                <p className="text-[11px] text-stone-400">آگهی‌های دیگر، امتیاز و دنبال‌کردن</p>
              </div>
              <ChevronLeft className="h-4 w-4 text-stone-300" />
            </button>
          )}

          {ad.status === 'pending' && !isOwner && (
            <p className="mt-4 rounded-xl bg-amber-50 px-3 py-2.5 text-xs font-bold text-amber-700">
              این آگهی در انتظار تأیید مدیر است و هنوز عمومی نیست.
            </p>
          )}

          {!(ownView || isOwner) && (
            <div className="mt-6 grid grid-cols-2 gap-3">
              <a
                href={`tel:${ad.phone}`}
                className="btn-3d flex items-center justify-center gap-2 rounded-xl bg-emerald-700 py-3.5 text-sm font-bold text-white"
              >
                <Phone className="h-4.5 w-4.5" />
                تماس
              </a>
              <a
                href={whatsappLink(ad.phone, ad.title)}
                target="_blank"
                rel="noreferrer"
                className="btn-3d flex items-center justify-center gap-2 rounded-xl bg-[#25D366] py-3.5 text-sm font-bold text-white"
              >
                <Phone className="h-4.5 w-4.5" />
                واتساپ
              </a>
            </div>
          )}

          {onStartChat && !isOwner && !(ownView || isOwner) && (
            <button
              onClick={() => {
                setChatRequested(true);
                onStartChat(ad);
              }}
              className={`mt-3 flex w-full items-center justify-center gap-2 rounded-xl py-3.5 text-sm font-bold transition ${
                chatRequested
                  ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                  : 'bg-white text-emerald-900 ring-1 ring-emerald-900/15 hover:bg-emerald-50'
              }`}
            >
              <MessageSquare className="h-4.5 w-4.5" />
              {chatRequested ? 'در حال باز کردن گفتگو...' : 'چت با فروشنده'}
            </button>
          )}

          {(ownView || isOwner) && (
            <p className="mt-4 rounded-xl bg-emerald-50 px-3 py-2.5 text-center text-xs font-bold text-emerald-700">
              این آگهی متعلق به شماست — شماره: <span dir="ltr">{ad.phone}</span>
            </p>
          )}

          <p className="mt-3 flex items-center justify-center gap-1 text-[11px] text-stone-400">
            <ShieldCheck className="h-3.5 w-3.5" />
            هنگام معامله، سلامت کالا را حتماً حضوری بررسی کنید.
          </p>
        </div>
      </div>

      {/* report modal */}
      {showReport && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-stone-950/60 p-6 backdrop-blur-sm"
          onClick={() => setShowReport(false)}
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={submitReport}
            className="anim-pop w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl"
          >
            <h3 className="flex items-center gap-2 text-base font-bold text-stone-900">
              <Flag className="h-4 w-4 text-red-500" />
              گزارش تخلف این آگهی
            </h3>
            <p className="mt-1 text-xs text-stone-400">دلیل گزارش را بنویسید (فروش کالای تقلبی، قیمت غیرواقعی و...)</p>
            <textarea
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              rows={3}
              required
              className="mt-3 w-full rounded-xl border border-emerald-900/10 bg-stone-50 px-3 py-2.5 text-sm outline-none transition focus:border-emerald-600 focus:bg-white focus:ring-2 focus:ring-emerald-600/20"
            />
            <div className="mt-4 flex gap-3">
              <button
                type="button"
                onClick={() => setShowReport(false)}
                className="flex-1 rounded-xl bg-stone-100 py-2.5 text-sm font-bold text-stone-600 transition hover:bg-stone-200"
              >
                انصراف
              </button>
              <button type="submit" className="btn-3d flex-1 rounded-xl bg-red-600 py-2.5 text-sm font-bold text-white">
                ارسال گزارش
              </button>
            </div>
          </form>
        </div>
      )}

      {reportDone && null}
    </div>
  );
}
