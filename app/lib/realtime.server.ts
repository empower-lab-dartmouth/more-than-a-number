import { createRealtime, rawSql } from "@neon/realtime/server";
import { ELSEWHERE_SQL, FEED_SQL, NUMBER_SQL } from "./db.server";
import type { AnswerRow } from "./people";

const secret = process.env.NEON_REALTIME_SECRET;

export const realtimeUrl = process.env.NEON_REALTIME_URL ?? null;

const realtime = secret
  ? createRealtime({ secret, db: "neondb", debugMode: process.env.NODE_ENV === "development" })
  : null;

export type LiveKind = "feed" | "elsewhere" | "number";

/** Seals a live query; returns null when Realtime isn't configured (polling fallback). */
export async function sealLive(kind: LiveKind, param: string | number) {
  if (!realtime) return null;
  const query =
    kind === "feed"
      ? rawSql<AnswerRow>(FEED_SQL, [String(param)])
      : kind === "elsewhere"
        ? rawSql<AnswerRow>(ELSEWHERE_SQL, [String(param)])
        : rawSql<AnswerRow>(NUMBER_SQL, [Number(param)]);
  return realtime.seal({ query });
}
