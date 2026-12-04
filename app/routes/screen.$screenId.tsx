// Hallway screen (16:9).
// Left: question of the hour — the SAME question on every screen, rotating hourly (SPOTLIGHT_SECONDS) —
//       with a rotating 2×2 of answers from anywhere.
// Right: the 4 newest answers from people at THIS screen. If the screen has been quiet,
//        empty rows are filled with recent answers from other locations ("from Hall B").
// Bottom: QR banner.
// Designed on a fixed 1280×720 stage that scales to fit any display.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useRevalidator } from "react-router";
import QRCode from "qrcode";
import type { Route } from "./+types/screen.$screenId";
import { answersForNumber, currentSpotlight, elsewhereFor, feedFor, getScreen } from "~/lib/db.server";
import { realtimeUrl, sealLive } from "~/lib/realtime.server";
import { DEMO } from "~/lib/demo.server";
import { useLiveRows, useNow } from "~/lib/live";
import { LogoMark } from "~/components/Logo";
import { HEX, isColor, ON_COLOR, tagLabel, timeAgo, type AnswerRow } from "~/lib/people";

const SWAP_MS = 6000;
const JUST_NOW_MS = 12_000;
const LOCAL_FRESH_MS = 20 * 60_000; // local answers older than this make room for other locations
const RECHECK_MS = 2 * 60_000; // picks up admin overrides of the question of the hour

export const meta: Route.MetaFunction = ({ loaderData }) => [
  { title: `${loaderData?.screen.name ?? "Screen"} · More Than a Number` },
];

function publicOrigin(request: Request) {
  if (process.env.PUBLIC_URL) return process.env.PUBLIC_URL.replace(/\/$/, "");
  const url = new URL(request.url);
  const proto = request.headers.get("x-forwarded-proto") ?? url.protocol.replace(":", "");
  const host = request.headers.get("x-forwarded-host") ?? url.host;
  return `${proto}://${host}`;
}

export async function loader({ params, request }: Route.LoaderArgs) {
  const [screen, spotlight] = await Promise.all([getScreen(params.screenId), currentSpotlight()]);
  const joinUrl = `${publicOrigin(request)}/s/${screen.id}`;
  const [spotlightRows, feedRows, elsewhereRows, sealedSpotlight, sealedFeed, sealedElsewhere, qr] = await Promise.all([
    answersForNumber(spotlight.number),
    feedFor(screen.id),
    elsewhereFor(screen.id),
    sealLive("number", spotlight.number),
    sealLive("feed", screen.id),
    sealLive("elsewhere", screen.id),
    QRCode.toString(joinUrl, { type: "svg", margin: 0, errorCorrectionLevel: "M", color: { dark: "#1E1A16", light: "#FFFFFF" } }),
  ]);
  return {
    screen,
    spotlight,
    spotlightRows,
    feedRows,
    elsewhereRows,
    sealedSpotlight,
    sealedFeed,
    sealedElsewhere,
    realtimeUrl,
    qr,
    joinUrl,
    demo: DEMO,
  };
}

export default function HallwayScreen({ loaderData }: Route.ComponentProps) {
  const { screen, spotlight, realtimeUrl } = loaderData;
  const spot = useLiveRows({
    kind: "number",
    param: spotlight.number,
    initialRows: loaderData.spotlightRows,
    sealed: loaderData.sealedSpotlight,
    realtimeUrl,
  });
  const feed = useLiveRows({
    kind: "feed",
    param: screen.id,
    initialRows: loaderData.feedRows,
    sealed: loaderData.sealedFeed,
    realtimeUrl,
  });
  const elsewhere = useLiveRows({
    kind: "elsewhere",
    param: screen.id,
    initialRows: loaderData.elsewhereRows,
    sealed: loaderData.sealedElsewhere,
    realtimeUrl,
  });
  useHourlyRotation(spotlight.nextChangeAt);
  useDemoTicks(loaderData.demo, screen.id);
  const scale = useStageScale();
  const now = useNow(10_000);
  const justNow = useJustArrived(feed.rows);
  const rows = useMemo(() => mergeFeed(feed.rows, elsewhere.rows, now), [feed.rows, elsewhere.rows, now]);

  return (
    <div className="fixed inset-0 flex items-center justify-center overflow-hidden bg-ink">
      <div
        className="relative flex h-[720px] w-[1280px] shrink-0 flex-col overflow-hidden bg-paper"
        style={{ transform: `scale(${scale})`, transformOrigin: "center" }}
      >
        <div className="flex min-h-0 flex-1">
          <QuestionOfTheHour key={spotlight.number} number={spotlight.number} question={spotlight.text} pool={spot.rows} />
          <LiveFeed rows={rows} justNow={justNow} now={now} mode={feed.mode} />
        </div>
        <Banner qr={loaderData.qr} joinUrl={loaderData.joinUrl} />
      </div>
    </div>
  );
}

/* ---------- Left: question of the hour ---------- */

function QuestionOfTheHour({ number, question, pool }: { number: number; question: string; pool: AnswerRow[] }) {
  const slots = useRoundRobin(pool, 4);
  const qSize = question.length > 52 ? 48 : question.length > 36 ? 54 : 60;
  return (
    <section className="flex w-[58%] flex-col px-12 pb-9 pt-10" aria-label="Question of the hour">
      <p className="flex items-center gap-3 text-[15px] font-bold uppercase tracking-[0.18em] text-muted">
        Question of the hour <span className="h-px flex-1 bg-line" /> #{number}
      </p>
      <h1
        className="mt-4 line-clamp-3 font-extrabold leading-[1.02] tracking-tight"
        style={{ fontSize: qSize }}
      >
        {question}
      </h1>
      <div className="mt-auto grid grid-cols-2 grid-rows-2 gap-x-8 gap-y-6 pt-6">
        {Array.from({ length: 4 }, (_, i) => {
          const r = slots[i];
          return r ? (
            <figure key={r.id} className="anim-swap flex min-h-0 flex-col border-t-2 border-ink/90 pt-3">
              <blockquote className="line-clamp-3 text-[26px] font-semibold leading-[1.15]">{r.text}</blockquote>
              <figcaption className="mt-2 flex items-center gap-2 text-[15px] font-medium text-muted">
                <Dot color={r.color} size={12} />
                {r.first_name ?? "Someone"} · {tagLabel(r.tag)}
              </figcaption>
            </figure>
          ) : (
            <div key={`empty-${i}`} className="border-t-2 border-dashed border-line pt-3 text-[20px] font-semibold text-muted">
              Your answer here?
            </div>
          );
        })}
      </div>
    </section>
  );
}

/* ---------- Right: live at this screen ---------- */

function LiveFeed({
  rows,
  justNow,
  now,
  mode,
}: {
  rows: AnswerRow[];
  justNow: Set<string>;
  now: number;
  mode: string;
}) {
  return (
    <section className="flex w-[42%] flex-col bg-white px-9 pb-7 pt-10" aria-label="Live at this screen" aria-live="polite">
      <p className="flex items-center gap-2.5 text-[15px] font-bold uppercase tracking-[0.18em] text-muted">
        <span
          className={`size-2.5 rounded-full ${mode === "polling" ? "bg-yellow" : "bg-green"}`}
          title={mode}
          aria-hidden
        />
        Live at this screen
      </p>
      <ol className="mt-3 flex min-h-0 flex-1 flex-col divide-y divide-line">
        {rows.slice(0, 4).map((r) => {
          const fresh = justNow.has(r.id);
          const c = isColor(r.color) ? r.color : "coral";
          return (
            <li
              key={r.id}
              className={`relative flex h-[124px] shrink-0 flex-col justify-center ${fresh ? "anim-rise pl-5" : ""}`}
            >
              {fresh && (
                <span
                  aria-hidden
                  className="absolute inset-y-4 left-0 w-1.5 rounded-full"
                  style={{ background: HEX[c] }}
                />
              )}
              <p className="line-clamp-1 text-[15px] font-medium text-muted">
                {fresh && (
                  <span
                    className="mr-2 rounded-full px-2 py-0.5 text-[12px] font-bold tracking-wider"
                    style={{ background: HEX[c], color: ON_COLOR[c] }}
                  >
                    JUST NOW
                  </span>
                )}
                <span className="font-bold">#{r.number}</span> {r.question}
              </p>
              <p className="mt-1 line-clamp-2 text-[24px] font-semibold leading-[1.15]">{r.text}</p>
              <p className="mt-1 flex items-center gap-2 text-[14px] text-muted">
                <Dot color={r.color} size={10} />
                {r.first_name ?? "Someone"} · {r.screen_name ? `at ${r.screen_name}` : tagLabel(r.tag)} ·{" "}
                {fresh ? "just now" : timeAgo(r.created_at, now)}
              </p>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

/* ---------- Bottom banner ---------- */

function Banner({ qr, joinUrl }: { qr: string; joinUrl: string }) {
  return (
    <footer className="flex h-[104px] shrink-0 items-center gap-6 bg-ink px-12 text-paper">
      <div
        className="size-[76px] shrink-0 rounded-lg bg-white p-1.5 [&>svg]:size-full"
        role="img"
        aria-label={`QR code to join: ${joinUrl}`}
        dangerouslySetInnerHTML={{ __html: qr }}
      />
      <p className="text-[32px] font-extrabold tracking-tight">Pick a number. Wear it. Ask about it.</p>
      <div className="ml-auto flex items-center gap-4">
        <div className="text-right leading-tight">
          <p className="text-[18px] font-extrabold">More Than a Number</p>
          <p className="text-[15px] text-paper/70">CHI 2027 · Pittsburgh</p>
        </div>
        <LogoMark variant="onDark" className="h-10 w-auto" title={null} />
      </div>
    </footer>
  );
}

function Dot({ color, size }: { color: string; size: number }) {
  return (
    <span
      aria-hidden
      className="inline-block shrink-0 rounded-full"
      style={{ width: size, height: size, background: isColor(color) ? HEX[color] : HEX.coral }}
    />
  );
}

/* ---------- Feed merging ---------- */

/**
 * Up to 4 rows, newest first. Recent local answers always win; if there are fewer
 * than 4, fill with answers from other screens, then with older local answers.
 */
function mergeFeed(local: AnswerRow[], elsewhere: AnswerRow[], now: number) {
  const t = (r: AnswerRow) => new Date(r.created_at).getTime();
  const fresh = local.filter((r) => now - t(r) < LOCAL_FRESH_MS);
  const stale = local.filter((r) => now - t(r) >= LOCAL_FRESH_MS);
  const picked = [...fresh];
  for (const r of [...elsewhere, ...stale]) {
    if (picked.length >= 4) break;
    picked.push(r);
  }
  return picked.sort((a, b) => t(b) - t(a));
}

/* ---------- Hooks ---------- */

/** Reload the screen's data at the top of the hour (new question) and every few minutes. */
function useHourlyRotation(nextChangeAt: number) {
  const revalidator = useRevalidator();
  const ref = useRef(revalidator);
  ref.current = revalidator;
  useEffect(() => {
    const reload = () => {
      if (ref.current.state === "idle") ref.current.revalidate();
    };
    const atHour = setTimeout(reload, Math.max(1000, nextChangeAt - Date.now() + 1500));
    const every = setInterval(reload, RECHECK_MS);
    return () => {
      clearTimeout(atHour);
      clearInterval(every);
    };
  }, [nextChangeAt]);
}

/** Demo mode: keep nudging the server to add simulated answers (it rate-limits). ?demo=0 opts a screen out. */
function useDemoTicks(enabled: boolean, screenId: string) {
  useEffect(() => {
    if (!enabled || new URLSearchParams(location.search).get("demo") === "0") return;
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      const body = new FormData();
      body.set("screenId", screenId);
      fetch("/api/demo", { method: "POST", body }).catch(() => {});
      timer = setTimeout(tick, 2500 + Math.random() * 3000);
    };
    timer = setTimeout(tick, 2000);
    return () => clearTimeout(timer);
  }, [enabled, screenId]);
}

/** Scale the fixed 1280×720 stage to fit the viewport. */
function useStageScale() {
  const [scale, setScale] = useState(1);
  const iso = typeof window === "undefined" ? useEffect : useLayoutEffect;
  iso(() => {
    const fit = () => setScale(Math.min(window.innerWidth / 1280, window.innerHeight / 720));
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);
  return scale;
}

/** Ids that appeared after mount, kept for JUST_NOW_MS so the screen can celebrate them. */
function useJustArrived(rows: AnswerRow[]) {
  const known = useRef<Set<string> | null>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const [fresh, setFresh] = useState<Set<string>>(new Set());
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  useEffect(() => {
    if (!known.current) {
      known.current = new Set(rows.map((r) => r.id));
      return;
    }
    const arrived = rows.filter((r) => !known.current!.has(r.id)).map((r) => r.id);
    if (!arrived.length) return;
    arrived.forEach((id) => known.current!.add(id));
    setFresh((prev) => new Set([...prev, ...arrived]));
    // Each arrival expires on its own timer; later arrivals must not cancel it.
    timers.current.push(
      setTimeout(() => {
        setFresh((prev) => {
          const next = new Set(prev);
          arrived.forEach((id) => next.delete(id));
          return next;
        });
      }, JUST_NOW_MS),
    );
  }, [rows]);
  return fresh;
}

/**
 * Shows `size` answers from `pool`; every SWAP_MS one slot (round-robin) swaps to an
 * answer not currently shown. New arrivals jump the queue. No answer is featured.
 */
function useRoundRobin(pool: AnswerRow[], size: number) {
  const [slots, setSlots] = useState<AnswerRow[]>(() => pool.slice(0, size));
  const poolRef = useRef(pool);
  const seen = useRef(new Set(pool.map((r) => r.id)));
  const queue = useRef<string[]>([]);
  const cursor = useRef(size);
  const turn = useRef(0);

  useEffect(() => {
    poolRef.current = pool;
    const ids = new Set(pool.map((r) => r.id));
    for (const r of pool) {
      if (!seen.current.has(r.id)) {
        seen.current.add(r.id);
        queue.current.push(r.id);
      }
    }
    // Drop hidden/removed answers and top up empty slots immediately.
    setSlots((prev) => {
      const kept = prev.filter((r) => ids.has(r.id)).map((r) => pool.find((p) => p.id === r.id)!);
      for (const r of pool) {
        if (kept.length >= size) break;
        if (!kept.some((k) => k.id === r.id)) kept.push(r);
      }
      return kept;
    });
  }, [pool, size]);

  useEffect(() => {
    const id = setInterval(() => {
      setSlots((prev) => {
        const p = poolRef.current;
        if (p.length <= prev.length && queue.current.length === 0) return prev;
        const shown = new Set(prev.map((r) => r.id));
        let next: AnswerRow | undefined;
        while (queue.current.length && !next) {
          const qid = queue.current.shift()!;
          if (!shown.has(qid)) next = p.find((r) => r.id === qid);
        }
        for (let i = 0; i < p.length && !next; i++) {
          const cand = p[(cursor.current + i) % p.length];
          if (!shown.has(cand.id)) {
            next = cand;
            cursor.current = (cursor.current + i + 1) % p.length;
          }
        }
        if (!next) return prev;
        const slot = turn.current++ % size;
        const out = [...prev];
        out[slot] = next;
        return out;
      });
    }, SWAP_MS);
    return () => clearInterval(id);
  }, [size]);

  return slots;
}
