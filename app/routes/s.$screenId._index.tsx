// Step 1 — Join: optional first name + a tag. A color is assigned. No login.
import { data, Form, redirect, useNavigation } from "react-router";
import type { Route } from "./+types/s.$screenId._index";
import { getParticipant, sql } from "~/lib/db.server";
import { participantCookie, participantId } from "~/lib/session.server";
import { COLORS, isTag, TAGS } from "~/lib/people";

export async function loader({ params, request }: Route.LoaderArgs) {
  const p = await getParticipant(await participantId(request));
  if (p) throw redirect(`/s/${params.screenId}/pick`);
  return null;
}

export async function action({ params, request }: Route.ActionArgs) {
  const form = await request.formData();
  const name = String(form.get("first_name") ?? "").trim().slice(0, 24) || null;
  const tag = form.get("tag");
  if (!isTag(tag)) return data({ error: "Pick the tag that fits you best." }, { status: 400 });
  const color = COLORS[Math.floor(Math.random() * COLORS.length)];
  const rows = await sql.query(
    `INSERT INTO participants (first_name, tag, color) VALUES ($1, $2, $3) RETURNING id`,
    [name, tag, color],
  );
  return redirect(`/s/${params.screenId}/pick`, {
    headers: { "Set-Cookie": await participantCookie.serialize(rows[0].id) },
  });
}

export default function Join({ actionData }: Route.ComponentProps) {
  const busy = useNavigation().state !== "idle";
  return (
    <main className="flex flex-1 flex-col">
      <h1 className="mt-8 text-[32px] font-extrabold leading-[1.05] tracking-tight">
        Who's behind the badge?
      </h1>
      <p className="mt-2 text-base text-muted">
        Pick a number, answer its question, and wear it. Strangers will ask.
      </p>

      <Form method="post" className="mt-8 flex flex-1 flex-col">
        <label htmlFor="first_name" className="text-sm font-semibold">
          First name <span className="font-normal text-muted">(optional)</span>
        </label>
        <input
          id="first_name"
          name="first_name"
          autoComplete="given-name"
          maxLength={24}
          className="mt-2 rounded-2xl border border-line bg-white px-4 py-3 text-base focus:border-ink"
          placeholder="Maya"
        />

        <fieldset className="mt-6">
          <legend className="text-sm font-semibold">I'm a…</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {TAGS.map((t, i) => (
              <label key={t.id} className="cursor-pointer">
                <input type="radio" name="tag" value={t.id} defaultChecked={i === 0} className="peer sr-only" />
                <span className="block rounded-full border border-line bg-white px-4 py-2 text-[15px] font-semibold peer-checked:border-ink peer-checked:bg-ink peer-checked:text-paper peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-blue">
                  {t.label}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        {actionData?.error && (
          <p role="alert" className="mt-3 font-semibold text-error">
            {actionData.error}
          </p>
        )}

        <div className="mt-auto pt-8">
          <button
            disabled={busy}
            className="w-full rounded-2xl bg-ink py-3.5 text-base font-bold text-paper disabled:opacity-60"
          >
            {busy ? "One sec…" : "Let's go"}
          </button>
          <p className="mt-3 text-center text-sm text-muted">No account. Your answers show on hallway screens.</p>
        </div>
      </Form>
    </main>
  );
}
