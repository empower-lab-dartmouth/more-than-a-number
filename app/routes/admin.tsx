// Minimal moderation: /admin?key=ADMIN_KEY lists recent answers with hide/unhide.
// Hidden answers disappear from every screen instantly (live queries filter on NOT hidden).
import { data, Form } from "react-router";
import type { Route } from "./+types/admin";
import { currentSpotlight, getQuestion, setSpotlightForThisHour, sql } from "~/lib/db.server";
import { timeAgo } from "~/lib/people";

function checkKey(request: Request) {
  const key = new URL(request.url).searchParams.get("key");
  if (!process.env.ADMIN_KEY || key !== process.env.ADMIN_KEY) throw data("Not found", { status: 404 });
}

export const meta: Route.MetaFunction = () => [{ name: "robots", content: "noindex" }];

export async function loader({ request }: Route.LoaderArgs) {
  checkKey(request);
  const rows = await sql.query(
    `SELECT a.id, a.number, a.text, a.hidden, a.screen_id, a.created_at, p.first_name
     FROM answers a JOIN participants p ON p.id = a.participant_id
     ORDER BY a.created_at DESC LIMIT 100`,
  );
  const spotlight = await currentSpotlight();
  return { spotlight, rows: rows as { id: string; number: number; text: string; hidden: boolean; screen_id: string; created_at: Date; first_name: string | null }[] };
}

export async function action({ request }: Route.ActionArgs) {
  checkKey(request);
  const form = await request.formData();
  if (form.get("intent") === "spotlight") {
    const n = Number(form.get("number"));
    await getQuestion(n); // 404s on bad numbers
    await setSpotlightForThisHour(n);
    return null;
  }
  await sql.query(`UPDATE answers SET hidden = $2 WHERE id = $1`, [String(form.get("id")), form.get("hidden") === "true"]);
  return null;
}

export default function Admin({ loaderData }: Route.ComponentProps) {
  return (
    <main className="mx-auto max-w-3xl p-6">
      <h1 className="text-3xl font-extrabold">Moderation</h1>

      <section className="mt-6 rounded-2xl bg-white p-4 ring-1 ring-line">
        <h2 className="text-sm font-semibold uppercase tracking-widest text-muted">Question of the hour (all screens)</h2>
        <p className="mt-1 text-lg font-semibold">
          #{loaderData.spotlight.number} · {loaderData.spotlight.text}
        </p>
        <Form method="post" className="mt-3 flex gap-2">
          <input type="hidden" name="intent" value="spotlight" />
          <input
            name="number"
            type="number"
            min={1}
            max={3000}
            required
            placeholder="Number"
            className="w-32 rounded-xl border border-line px-3 py-2"
          />
          <button className="rounded-xl bg-ink px-4 py-2 font-semibold text-paper">Use for this hour</button>
        </Form>
        <p className="mt-2 text-sm text-muted">Screens pick it up within 2 minutes. Next hour returns to the rotation.</p>
      </section>
      <ul className="mt-6 divide-y divide-line rounded-2xl bg-white ring-1 ring-line">
        {loaderData.rows.map((r) => (
          <li key={r.id} className={`flex items-center gap-4 px-4 py-3 ${r.hidden ? "opacity-40" : ""}`}>
            <span className="w-14 font-bold tabular-nums">#{r.number}</span>
            <span className="flex-1">
              <span className="font-semibold">{r.text}</span>
              <span className="block text-sm text-muted">
                {r.first_name ?? "Someone"} · {r.screen_id} · {timeAgo(r.created_at)}
              </span>
            </span>
            <Form method="post">
              <input type="hidden" name="id" value={r.id} />
              <input type="hidden" name="hidden" value={String(!r.hidden)} />
              <button className="rounded-full border border-ink px-3 py-1 text-sm font-semibold">
                {r.hidden ? "Unhide" : "Hide"}
              </button>
            </Form>
          </li>
        ))}
      </ul>
    </main>
  );
}
