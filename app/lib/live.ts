import { useEffect, useRef, useState } from "react";
import { createRealtimeClient, type RealtimeClient, type SealedLiveQuery } from "@neon/realtime/client";
import type { AnswerRow } from "./people";

let client: RealtimeClient | null = null;
function getClient(url: string) {
  if (!client) client = createRealtimeClient({ url, logLevel: import.meta.env.DEV ? "info" : "warn" });
  return client;
}

type Kind = "feed" | "elsewhere" | "number";
type Mode = "connecting" | "live" | "polling";

const POLL_MS = 2500;
const WATCHDOG_MS = 6000;
const RENEW_EARLY_MS = 10_000;

/**
 * Keeps a list of answers live. Uses Neon Realtime when available and falls back
 * to polling the API if Realtime is missing, slow to connect, or errors out, so the
 * hallway screen never freezes.
 */
export function useLiveRows(opts: {
  kind: Kind;
  param: string | number;
  initialRows: AnswerRow[];
  sealed: SealedLiveQuery<AnswerRow> | null;
  realtimeUrl: string | null;
}) {
  const { kind, param, realtimeUrl } = opts;
  const [rows, setRows] = useState<AnswerRow[]>(opts.initialRows);
  const [mode, setMode] = useState<Mode>("connecting");
  const sealedRef = useRef(opts.sealed);
  sealedRef.current = opts.sealed;

  useEffect(() => {
    setRows(opts.initialRows);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kind, param]);

  useEffect(() => {
    let cancelled = false;
    let pollTimer: ReturnType<typeof setInterval> | undefined;
    let renewTimer: ReturnType<typeof setTimeout> | undefined;
    const qs = `kind=${kind}&param=${encodeURIComponent(String(param))}`;

    const poll = async () => {
      try {
        const res = await fetch(`/api/live?${qs}&rows=1`);
        if (!res.ok) return;
        const json = (await res.json()) as { rows: AnswerRow[] };
        if (!cancelled) setRows(json.rows);
      } catch {
        /* keep last rows */
      }
    };
    const startPolling = () => {
      if (pollTimer || cancelled) return;
      setMode("polling");
      poll();
      pollTimer = setInterval(poll, POLL_MS);
    };
    const stopPolling = () => {
      if (pollTimer) clearInterval(pollTimer);
      pollTimer = undefined;
    };

    const sealed = sealedRef.current;
    if (!realtimeUrl || !sealed) {
      startPolling();
      return () => {
        cancelled = true;
        stopPolling();
      };
    }

    const sub = getClient(realtimeUrl).subscribe(sealed);
    sub.onChange((snap) => {
      if (!cancelled && snap.data) setRows([...snap.data]);
    });
    sub.onStateChange((state) => {
      if (cancelled) return;
      if (state.status === "live") {
        stopPolling();
        setMode("live");
      } else if (state.status === "error") {
        console.warn("Realtime error, falling back to polling", state.error);
        startPolling();
      }
    });
    const watchdog = setTimeout(() => {
      if (sub.getState().status !== "live") startPolling();
    }, WATCHDOG_MS);

    const scheduleRenew = (expiresAt: number) => {
      renewTimer = setTimeout(renew, Math.max(0, expiresAt - Date.now() - RENEW_EARLY_MS));
    };
    const renew = async () => {
      if (cancelled) return;
      try {
        const res = await fetch(`/api/live?${qs}`);
        const json = (await res.json()) as { sealed: SealedLiveQuery<AnswerRow> };
        scheduleRenew(json.sealed.expiresAt);
        sub.renew(json.sealed).catch(startPolling);
      } catch {
        renewTimer = setTimeout(renew, 1000);
      }
    };
    scheduleRenew(sealed.expiresAt);

    return () => {
      cancelled = true;
      clearTimeout(watchdog);
      clearTimeout(renewTimer);
      stopPolling();
      sub.unsubscribe();
    };
  }, [kind, param, realtimeUrl]);

  return { rows, mode };
}

/** Re-renders every `ms` so "time ago" labels stay fresh. */
export function useNow(ms = 15_000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(id);
  }, [ms]);
  return now;
}
