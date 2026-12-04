import { neon } from "@neondatabase/serverless";
import { data } from "react-router";
import type { AnswerRow } from "./people";

if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set");
export const sql = neon(process.env.DATABASE_URL);

export type Screen = { id: string; name: string };

export async function getScreen(id: string): Promise<Screen> {
  const rows = await sql.query(`SELECT id, name FROM screens WHERE id = $1`, [id]);
  if (!rows[0]) throw data("Screen not found", { status: 404 });
  return rows[0] as Screen;
}

export async function getQuestion(n: number) {
  const rows = await sql.query(`SELECT number, text, kind FROM questions WHERE number = $1`, [n]);
  if (!rows[0]) throw data("No such number", { status: 404 });
  return rows[0] as { number: number; text: string; kind: string };
}

export async function getParticipant(id: string | undefined) {
  if (!id) return null;
  const rows = await sql.query(
    `SELECT id, first_name, tag, color FROM participants WHERE id = $1`,
    [id],
  );
  return (rows[0] as { id: string; first_name: string | null; tag: string; color: string }) ?? null;
}

// Shared SELECT used by loaders and live queries, so rows look identical.
// Live queries must be deterministic: no now(), no random().
export const FEED_SQL = `
  SELECT a.id, a.number, q.text AS question, a.text, a.created_at,
         p.first_name, p.tag, p.color
  FROM answers a
  JOIN questions q ON q.number = a.number
  JOIN participants p ON p.id = a.participant_id
  WHERE a.screen_id = $1 AND NOT a.hidden
  ORDER BY a.created_at DESC
  LIMIT 4`;

export const NUMBER_SQL = `
  SELECT a.id, a.number, q.text AS question, a.text, a.created_at,
         p.first_name, p.tag, p.color
  FROM answers a
  JOIN questions q ON q.number = a.number
  JOIN participants p ON p.id = a.participant_id
  WHERE a.number = $1 AND NOT a.hidden
  ORDER BY a.created_at DESC
  LIMIT 16`;

// Recent answers from OTHER screens: fills quiet screens. Carries the location name.
export const ELSEWHERE_SQL = `
  SELECT a.id, a.number, q.text AS question, a.text, a.created_at,
         p.first_name, p.tag, p.color, s.name AS screen_name
  FROM answers a
  JOIN questions q ON q.number = a.number
  JOIN participants p ON p.id = a.participant_id
  JOIN screens s ON s.id = a.screen_id
  WHERE a.screen_id <> $1 AND NOT a.hidden
  ORDER BY a.created_at DESC
  LIMIT 4`;

export async function elsewhereFor(screenId: string) {
  return (await sql.query(ELSEWHERE_SQL, [screenId])) as AnswerRow[];
}

/**
 * How long each "question of the hour" stays up. 3600 in production; set
 * SPOTLIGHT_SECONDS lower (e.g. 120) for a demo so you can watch it rotate.
 */
export const SPOTLIGHT_SECONDS = Math.max(15, Number(process.env.SPOTLIGHT_SECONDS) || 3600);

function currentPeriod() {
  const ms = SPOTLIGHT_SECONDS * 1000;
  const index = Math.floor(Date.now() / ms);
  return { index, start: new Date(index * ms), end: (index + 1) * ms };
}

/**
 * The question of the hour, shared by every screen. An admin override for the
 * current period wins; otherwise it cycles through spotlight questions, one per period.
 */
export async function currentSpotlight() {
  const period = currentPeriod();
  const rows = await sql.query(
    `WITH pool AS (
       SELECT number, row_number() OVER (ORDER BY number) - 1 AS i, count(*) OVER () AS n
       FROM questions WHERE spotlight
     )
     SELECT q.number, q.text FROM questions q
     WHERE q.number = coalesce(
       (SELECT number FROM spotlight_overrides WHERE hour_start = $1),
       (SELECT number FROM pool WHERE i = $2::bigint % n),
       42
     )`,
    [period.start, period.index],
  );
  const r = rows[0] as { number: number; text: string };
  return { number: r.number, text: r.text, nextChangeAt: period.end };
}

export async function setSpotlightForThisHour(n: number) {
  await sql.query(
    `INSERT INTO spotlight_overrides (hour_start, number) VALUES ($1, $2)
     ON CONFLICT (hour_start) DO UPDATE SET number = EXCLUDED.number, created_at = now()`,
    [currentPeriod().start, n],
  );
}

export async function feedFor(screenId: string) {
  return (await sql.query(FEED_SQL, [screenId])) as AnswerRow[];
}
export async function answersForNumber(n: number) {
  return (await sql.query(NUMBER_SQL, [n])) as AnswerRow[];
}

export async function getAnswer(id: string) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) throw data("Answer not found", { status: 404 });
  const rows = await sql.query(
    `SELECT a.id, a.number, q.text AS question, a.text, a.created_at, a.screen_id,
            a.participant_id, p.first_name, p.tag, p.color
     FROM answers a
     JOIN questions q ON q.number = a.number
     JOIN participants p ON p.id = a.participant_id
     WHERE a.id = $1`,
    [id],
  );
  if (!rows[0]) throw data("Answer not found", { status: 404 });
  return rows[0] as AnswerRow & { screen_id: string; participant_id: string };
}
