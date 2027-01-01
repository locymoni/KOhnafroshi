import { useEffect, useRef, useState } from 'react';
import {
  MessagesSquare,
  Send,
  LoaderCircle,
  ArrowRight,
  X,
  ImagePlus,
  CheckCheck,
  Check,
  Clock,
  Trash2,
} from 'lucide-react';
import { supabase, timeAgo, type Ad, type ChatMessage } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import { useToast } from '@/lib/toast';

interface ChatsPageProps {
  onClose?: () => void;
  /** when set, opens the thread with this user about this ad directly */
  openAd?: Ad | null;
}

interface Thread {
  partnerId: string;
  partnerName: string;
  adId: string;
  adTitle: string;
  lastBody: string;
  lastAt: string;
  unread: number;
}

export default function ChatsPage({ onClose, openAd }: ChatsPageProps) {
  const { userId } = useAuth();
  const { toast } = useToast();
  const [threads, setThreads] = useState<Thread[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeThread, setActiveThread] = useState<{
    partnerId: string;
    adId: string;
    adTitle: string;
    partnerName: string;
  } | null>(
    openAd
      ? { partnerId: openAd.user_id, adId: openAd.id, adTitle: openAd.title, partnerName: 'فروشنده' }
      : null
  );
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [uploadingImg, setUploadingImg] = useState(false);
  const [lightbox, setLightbox] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!userId) return;
    loadThreads();
    const channel = supabase
      .channel('messages-live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'messages' }, () => {
        loadThreads();
        if (activeThread) loadMessages(activeThread.partnerId, activeThread.adId);
      })
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);

  useEffect(() => {
    if (activeThread) loadMessages(activeThread.partnerId, activeThread.adId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeThread?.partnerId, activeThread?.adId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  async function loadThreads() {
    const { data, error } = await supabase
      .from('messages')
      .select('*, ads(title)')
      .or(`sender_id.eq.${userId},receiver_id.eq.${userId}`)
      .order('created_at', { ascending: false })
      .range(0, 299);
    if (error) {
      toast('error', 'خطا در بارگذاری گفتگوها. اتصال اینترنت را بررسی کنید.');
      setLoading(false);
      return;
    }
    const rows = (data as (ChatMessage & { ads: { title: string } | null })[]) ?? [];
    const map = new Map<string, Thread>();
    for (const m of rows) {
      const partnerId = m.sender_id === userId ? m.receiver_id : m.sender_id;
      const key = `${partnerId}:${m.ad_id}`;
      const existing = map.get(key);
      const unreadInc = m.receiver_id === userId && !m.is_read ? 1 : 0;
      if (existing) {
        existing.unread += unreadInc;
        continue;
      }
      map.set(key, {
        partnerId,
        partnerName: '',
        adId: m.ad_id,
        adTitle: m.ads?.title ?? 'آگهی',
        lastBody: m.image_url ? '🖼 تصویر' : m.body,
        lastAt: m.created_at,
        unread: unreadInc,
      });
    }
    const list = Array.from(map.values());
    const ids = Array.from(new Set(list.map((t) => t.partnerId)));
    if (ids.length > 0) {
      const { data: profs } = await supabase.from('profiles').select('id, display_name').in('id', ids);
      for (const t of list) {
        t.partnerName =
          (profs as { id: string; display_name: string }[])?.find((p) => p.id === t.partnerId)
            ?.display_name || 'کاربر';
      }
    }
    setThreads(list);
    setLoading(false);
  }

  async function loadMessages(partnerId: string, adId: string) {
    const { data, error } = await supabase
      .from('messages')
      .select('*')
      .eq('ad_id', adId)
      .or(`sender_id.eq.${userId},receiver_id.eq.${userId}`)
      .order('created_at', { ascending: true })
      .range(0, 199);
    if (error) {
      toast('error', 'خطا در بارگذاری پیام‌ها.');
      return;
    }
    const rows = ((data as ChatMessage[]) ?? []).filter(
      (m) => m.sender_id === partnerId || m.receiver_id === partnerId
    );
    setMessages(rows);
    const unread = rows.filter((m) => m.receiver_id === userId && !m.is_read);
    if (unread.length > 0) {
      await supabase
        .from('messages')
        .update({ is_read: true, seen_at: new Date().toISOString() })
        .in('id', unread.map((m) => m.id));
    }
  }

  async function sendText(e: React.FormEvent) {
    e.preventDefault();
    if (!draft.trim() || !activeThread || sending) return;
    setSending(true);
    const { error: err } = await supabase.from('messages').insert({
      ad_id: activeThread.adId,
      receiver_id: activeThread.partnerId,
      body: draft.trim(),
    });
    setSending(false);
    if (err) {
      toast('error', 'ارسال پیام ناموفق بود. اتصال اینترنت را بررسی کنید.');
      return;
    }
    setDraft('');
    loadMessages(activeThread.partnerId, activeThread.adId);
  }

  async function sendImage(file: File | undefined | null) {
    if (!file || !activeThread || uploadingImg) return;
    if (file.size > 5 * 1024 * 1024) {
      toast('error', 'تصویر باید کمتر از ۵ مگابایت باشد.');
      return;
    }
    setUploadingImg(true);
    const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
    const path = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const { error: upErr } = await supabase.storage.from('chat-images').upload(path, file, {
      cacheControl: '3600',
      contentType: file.type,
    });
    if (upErr) {
      toast('error', 'آپلود تصویر ناموفق بود.');
      setUploadingImg(false);
      return;
    }
    const { data } = supabase.storage.from('chat-images').getPublicUrl(path);
    const { error: sendErr } = await supabase.from('messages').insert({
      ad_id: activeThread.adId,
      receiver_id: activeThread.partnerId,
      body: '',
      image_url: data.publicUrl,
    });
    setUploadingImg(false);
    if (sendErr) {
      toast('error', 'ارسال تصویر ناموفق بود.');
      return;
    }
    loadMessages(activeThread.partnerId, activeThread.adId);
  }

  async function removeMsg(m: ChatMessage) {
    if (!window.confirm('این پیام حذف شود؟')) return;
    setMessages((prev) => prev.filter((x) => x.id !== m.id));
    await supabase.from('messages').delete().eq('id', m.id);
  }

  function statusIcon(m: ChatMessage) {
    if (m.seen_at) return <CheckCheck className="h-3.5 w-3.5 text-emerald-200" />;
    if (m.is_read) return <CheckCheck className="h-3.5 w-3.5 text-white/50" />;
    return <Check className="h-3.5 w-3.5 text-white/50" />;
  }

  // ---------- thread view ----------
  if (activeThread) {
    return (
      <div className="mx-auto flex h-[calc(100vh-5.5rem)] max-w-2xl flex-col px-4 py-4 md:h-[calc(100vh-5rem)]">
        <div className="mb-3 flex items-center gap-3 rounded-2xl bg-white p-3 shadow-sm ring-1 ring-emerald-900/5">
          <button
            onClick={() => setActiveThread(null)}
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-stone-100 text-stone-600 transition hover:bg-stone-200"
          >
            <ArrowRight className="h-4 w-4" />
          </button>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold text-stone-800">{activeThread.partnerName}</p>
            <p className="truncate text-[11px] text-stone-400">درباره: {activeThread.adTitle}</p>
          </div>
          {onClose && (
            <button
              onClick={onClose}
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-stone-100 text-stone-600 transition hover:bg-stone-200"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="flex-1 space-y-2 overflow-y-auto rounded-2xl bg-white p-4 shadow-sm ring-1 ring-emerald-900/5">
          {messages.length === 0 && (
            <p className="py-10 text-center text-xs text-stone-400">اولین پیام را بفرستید</p>
          )}
          {messages.map((m) => {
            const mine = m.sender_id === userId;
            return (
              <div key={m.id} className={`group flex items-end gap-1.5 ${mine ? 'justify-start' : 'justify-end'}`}>
                {mine && (
                  <button
                    onClick={() => removeMsg(m)}
                    title="حذف"
                    className="mb-1 flex h-6 w-6 items-center justify-center rounded-full bg-stone-100 text-stone-400 opacity-0 transition group-hover:opacity-100 hover:bg-red-50 hover:text-red-500"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                )}
                <div
                  className={`anim-pop max-w-[75%] rounded-2xl px-3.5 py-2.5 ${
                    mine ? 'rounded-br-sm bg-emerald-700 text-white' : 'rounded-bl-sm bg-stone-100 text-stone-800'
                  }`}
                >
                  {m.image_url && (
                    <img
                      src={m.image_url}
                      alt="تصویر پیام"
                      onClick={() => setLightbox(m.image_url)}
                      className="mb-1.5 max-h-56 cursor-zoom-in rounded-xl object-cover"
                    />
                  )}
                  {m.body && <p className="whitespace-pre-line text-sm leading-6">{m.body}</p>}
                  <div
                    className={`mt-1 flex items-center justify-end gap-1 text-[10px] ${
                      mine ? 'text-emerald-200/80' : 'text-stone-400'
                    }`}
                  >
                    <span>
                      {new Date(m.created_at).toLocaleTimeString('fa-AF', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                    {mine && (m.seen_at ? <CheckCheck className="h-3 w-3 text-emerald-300" /> : <Clock className="h-3 w-3 opacity-50" />)}
                  </div>
                </div>
              </div>
            );
          })}
          <div ref={bottomRef} />
        </div>

        <form onSubmit={sendText} className="mt-3 flex items-center gap-2">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            disabled={uploadingImg}
            title="ارسال تصویر"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-stone-100 text-stone-600 transition hover:bg-stone-200 disabled:opacity-50"
          >
            {uploadingImg ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4.5 w-4.5" />}
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            hidden
            onChange={(e) => {
              sendImage(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="پیام خود را بنویسید..."
            className="flex-1 rounded-xl border border-emerald-900/10 bg-white px-4 py-3 text-sm shadow-sm outline-none transition focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20"
          />
          <button
            type="submit"
            disabled={sending || !draft.trim()}
            className="btn-3d flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-700 text-white disabled:opacity-50"
          >
            {sending ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4 -scale-x-100" />}
          </button>
        </form>
      </div>
    );
  }

  // ---------- threads list ----------
  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <div className="mb-5 flex items-center justify-between">
        <h1 className="flex items-center gap-2 text-xl font-bold text-stone-900">
          <MessagesSquare className="h-5 w-5 text-emerald-700" />
          گفتگوها
        </h1>
        {onClose && (
          <button
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-stone-100 text-stone-600 transition hover:bg-stone-200"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="shimmer h-20 rounded-2xl" />
          ))}
        </div>
      ) : threads.length === 0 ? (
        <div className="anim-pop rounded-3xl bg-white p-12 text-center ring-1 ring-emerald-900/5">
          <MessagesSquare className="mx-auto h-12 w-12 text-emerald-900/15" />
          <p className="mt-4 text-sm font-bold text-stone-500">هنوز گفتگویی ندارید</p>
          <p className="mt-1 text-xs text-stone-400">از صفحه آگهی، به فروشنده پیام بدهید.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {threads.map((t, i) => (
            <button
              key={`${t.partnerId}:${t.adId}`}
              onClick={() =>
                setActiveThread({
                  partnerId: t.partnerId,
                  adId: t.adId,
                  adTitle: t.adTitle,
                  partnerName: t.partnerName,
                })
              }
              style={{ animationDelay: `${Math.min(i, 8) * 50}ms` }}
              className="card-3d anim-float-up flex w-full items-center gap-3 rounded-2xl bg-white p-4 text-right shadow-sm ring-1 ring-emerald-900/5"
            >
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-emerald-100 to-emerald-200 text-sm font-bold text-emerald-800">
                {t.partnerName.charAt(0) || '؟'}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between">
                  <p className="truncate text-sm font-bold text-stone-800">{t.partnerName}</p>
                  {t.unread > 0 && (
                    <span className="anim-pop rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-bold text-white">
                      {t.unread}
                    </span>
                  )}
                </div>
                <p className="truncate text-[11px] text-emerald-700/80">{t.adTitle}</p>
                <p className="truncate text-xs text-stone-400">{t.lastBody}</p>
              </div>
              <span className="shrink-0 text-[10px] text-stone-300">{timeAgo(t.lastAt)}</span>
            </button>
          ))}
        </div>
      )}

      {/* image lightbox */}
      {lightbox && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-stone-950/90 p-6"
          onClick={() => setLightbox(null)}
        >
          <img src={lightbox} alt="" className="anim-pop max-h-full max-w-full rounded-2xl object-contain" />
          <button
            onClick={() => setLightbox(null)}
            className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      )}
    </div>
  );
}
