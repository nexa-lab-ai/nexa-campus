// Canlı ofis: Supabase'teki live_status tablosunu yalnız OKUR (anon/publishable anahtar, RLS yazmayı kapatır).
// Değişkenler yoksa bu modül hiçbir ağ isteği yapmaz ve supabase-js hiç yüklenmez: site simülasyonla çalışır.
// Bağlantı hatası da sessizce simülasyona düşer.

export const LIVE_STATES = ['working', 'thinking', 'idle', 'done', 'error', 'offline'] as const;
export const LIVE_ACTIONS = [
  'arastiriyor',
  'inceliyor',
  'tasarliyor',
  'kodluyor',
  'test-ediyor',
  'calistiriyor',
  'planliyor',
  'ekip-yonetiyor',
  'dusunuyor',
  'bitirdi'
] as const;
export const LIVE_TOOLS = [
  'Read',
  'Grep',
  'Glob',
  'Edit',
  'Write',
  'Bash',
  'WebSearch',
  'WebFetch',
  'Task',
  'TodoWrite',
  'Entegrasyon',
  'Diğer'
] as const;
export type LiveState = (typeof LIVE_STATES)[number];
export type LiveAction = (typeof LIVE_ACTIONS)[number];
export type LiveTool = (typeof LIVE_TOOLS)[number];

export type LiveStatus = {
  slot: string;
  /** live_slots.display_name (ör. "Friday"); yoksa null */
  name: string | null;
  state: LiveState;
  action: LiveAction | null;
  tool: LiveTool | null;
  task: string | null;
  doneCount: number;
  /** updated_at, epoch ms */
  at: number;
};

/** Bu süreden eski satır (daemon zorla kapandı, ağ koptu) canlı sayılmaz: ajan simülasyona döner. */
export const FRESH_MS = 2 * 60 * 1000;

/** Tazelik gerçek saatle ölçülür (kampüs saati ?at= ile sabitlenebilir, bu kural sabitlenmez). */
export const isFresh = (s: LiveStatus | undefined, now = Date.now()): s is LiveStatus =>
  !!s && s.state !== 'offline' && now - s.at < FRESH_MS && s.at - now < FRESH_MS;

export const ACTION_TEXT: Record<LiveAction, string> = {
  arastiriyor: 'araştırıyor',
  inceliyor: 'inceliyor',
  tasarliyor: 'tasarlıyor',
  kodluyor: 'kodluyor',
  'test-ediyor': 'test ediyor',
  calistiriyor: 'çalıştırıyor',
  planliyor: 'planlıyor',
  'ekip-yonetiyor': 'ekibini yönetiyor',
  dusunuyor: 'düşünüyor',
  bitirdi: 'görevi bitirdi'
};
export const ACTION_EMOJI: Record<LiveAction, string> = {
  arastiriyor: '🔎',
  inceliyor: '📖',
  tasarliyor: '🎨',
  kodluyor: '⌨️',
  'test-ediyor': '🧪',
  calistiriyor: '⚙️',
  planliyor: '📝',
  'ekip-yonetiyor': '👥',
  dusunuyor: '🧠',
  bitirdi: '✅'
};

const env = import.meta.env;
const URL_ = (env.VITE_SUPABASE_URL || '').trim();
const KEY = (env.VITE_SUPABASE_ANON_KEY || env.VITE_SUPABASE_PUBLISHABLE_KEY || '').trim();
/** Değişkenler build sırasında verildiyse true; yoksa canlı katman hiç yüklenmez. */
export const LIVE_ENABLED = /^https:\/\//.test(URL_) && KEY.length > 0;

const oneOf = <T extends string>(list: readonly T[], v: unknown): T | null =>
  typeof v === 'string' && (list as readonly string[]).includes(v) ? (v as T) : null;
const SLOT_RE = /^[a-z0-9-]{2,24}$/;
const TASK_RE = /^[\p{L}\p{N} ._·-]{1,32}$/u;
const NAME_RE = /^[\p{L}\p{N} ._-]{1,24}$/u;

type Row = Record<string, unknown>;
/** Veritabanı zaten CHECK ile kısıtlıyor; tarayıcı yine de beklenmeyen satırı atar. */
export function parseStatus(r: Row, names: Record<string, string>): LiveStatus | null {
  const slot = typeof r.slot === 'string' && SLOT_RE.test(r.slot) ? r.slot : null;
  const state = oneOf(LIVE_STATES, r.state);
  const at = typeof r.updated_at === 'string' ? Date.parse(r.updated_at) : NaN;
  if (!slot || !state || !Number.isFinite(at)) return null;
  return {
    slot,
    name: names[slot] ?? null,
    state,
    action: oneOf(LIVE_ACTIONS, r.action),
    tool: oneOf(LIVE_TOOLS, r.tool),
    task: typeof r.task === 'string' && TASK_RE.test(r.task) ? r.task : null,
    doneCount: Number.isInteger(r.done_count) ? (r.done_count as number) : 0,
    at
  };
}

export type LiveSnapshot = Record<string, LiveStatus>;
type Listener = (snap: LiveSnapshot) => void;

// Tek bağlantı, birden çok dinleyici (hero ve #/lab kampüsü aynı kanalı paylaşır).
const listeners = new Set<Listener>();
let snapshot: LiveSnapshot = {};
let stopConn: (() => void) | null = null;

const emit = () => {
  for (const l of listeners) l(snapshot);
};

function connect() {
  let closed = false;
  let cleanup: (() => void) | null = null;
  (async () => {
    try {
      const { createClient } = await import('@supabase/supabase-js');
      if (closed) return;
      const sb = createClient(URL_, KEY, {
        auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }
      });
      const names: Record<string, string> = {};
      const apply = (r: Row) => {
        const s = parseStatus(r, names);
        if (!s) return;
        snapshot = { ...snapshot, [s.slot]: s };
        emit();
      };
      const load = async () => {
        const [slots, status] = await Promise.all([
          sb.from('live_slots').select('slot, display_name'),
          sb.from('live_status').select('slot, state, action, tool, task, done_count, updated_at')
        ]);
        if (closed) return;
        for (const r of slots.data ?? [])
          if (typeof r.display_name === 'string' && NAME_RE.test(r.display_name)) names[r.slot] = r.display_name;
        for (const r of status.data ?? []) apply(r);
      };
      // Durum yalnız Realtime kanalı açıkken gösterilir: kanal kurulunca (ve her yeniden kurulduğunda) tablo
      // baştan okunur; kanal düşerse görüntü donmuş "canlı" kalmasın diye hemen simülasyona dönülür.
      const channel = sb
        .channel('live_status')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'live_status' }, p => {
          if (p.new && typeof p.new === 'object') apply(p.new as Row);
        })
        .subscribe(status => {
          if (closed) return;
          if (status === 'SUBSCRIBED') load().catch(() => {});
          else {
            snapshot = {};
            emit();
          }
        });
      cleanup = () => {
        void sb.removeChannel(channel);
      };
    } catch {
      // ağ yok, anahtar yanlış, kota doldu…: sessizce simülasyon
    }
  })();
  return () => {
    closed = true;
    cleanup?.();
  };
}

/**
 * Canlı duruma abone ol. Dönen fonksiyon aboneliği bırakır; son dinleyici gidince kanal kapanır
 * (sekme gizli / kampüs ekran dışında). Canlı katman kapalıysa hiçbir şey yapmaz.
 */
export function subscribeLive(listener: Listener): () => void {
  if (!LIVE_ENABLED) return () => {};
  listeners.add(listener);
  if (Object.keys(snapshot).length) listener(snapshot);
  if (!stopConn) stopConn = connect();
  return () => {
    listeners.delete(listener);
    if (!listeners.size && stopConn) {
      stopConn();
      stopConn = null;
    }
  };
}
