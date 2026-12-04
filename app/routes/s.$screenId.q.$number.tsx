// Step 3 — Answer the question for this number (max 80 chars).
import { useState } from "react";
import { data, Form, redirect, useNavigate, useNavigation } from "react-router";
import type { Route } from "./+types/s.$screenId.q.$number";
import { getQuestion, getScreen, sql } from "~/lib/db.server";
import { requireParticipant } from "~/lib/guard.server";
import { HEX, isColor, MAX_ANSWER, MAX_NUMBER, ON_COLOR } from "~/lib/people";
import { randomNumber } from "~/lib/random";

function parseNumber(raw: string) {
  const n = Number(raw);
  if (!Number.isInteger(n) || n < 1 || n > MAX_NUMBER) throw data("Pick a number from 1 to 3000", { status: 404 });
  return n;
}

export async function loader({ params, request }: Route.LoaderArgs) {
  const me = await requireParticipant(request, params.screenId);
  const question = await getQuestion(parseNumber(params.number));
  return { me, question };
}

export async function action({ params, request }: Route.ActionArgs) {
  const me = await requireParticipant(request, params.screenId);
  const n = parseNumber(params.number);
  await getScreen(params.screenId);
  const text = String((await request.formData()).get("text") ?? "")
    .replace(/\s+/g, " ")
    .trim();
  if (!text) return data({ error: "Write a few words first." }, { status: 400 });
  if (text.length > MAX_ANSWER) return data({ error: `Keep it under ${MAX_ANSWER} characters.` }, { status: 400 });
  const rows = await sql.query(
    `INSERT INTO answers (participant_id, number, text, screen_id) VALUES ($1, $2, $3, $4) RETURNING id`,
    [me.id, n, text, params.screenId],
  );
  return redirect(`/s/${params.screenId}/a/${rows[0].id}`);
}

export default function Answer({ loaderData, actionData, params }: Route.ComponentProps) {
  const { me, question } = loaderData;
  const navigate = useNavigate();
  const busy = useNavigation().state === "submitting";
  const [text, setText] = useState("");
  const c = isColor(me.color) ? me.color : "coral";

  return (
    <main className="flex flex-1 flex-col">
      <div
        className="mt-4 inline-flex self-start rounded-2xl px-4 py-1.5 text-4xl font-black tabular-nums"
        style={{ background: HEX[c], color: ON_COLOR[c] }}
      >
        #{question.number}
      </div>
      <h1 className="mt-4 text-[34px] font-extrabold leading-[1.05] tracking-tight">{question.text}</h1>

      <Form method="post" className="mt-6 flex flex-1 flex-col">
        <label htmlFor="text" className="sr-only">
          Your answer
        </label>
        <textarea
          id="text"
          name="text"
          required
          rows={3}
          maxLength={MAX_ANSWER}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="A few words is perfect"
          className="resize-none rounded-2xl border border-line bg-white px-4 py-3.5 text-xl font-semibold outline-none focus:border-ink"
          aria-describedby="count"
        />
        <div className="mt-1.5 flex justify-between text-sm text-muted">
          <span>Shows on the hallway screen with your first name.</span>
          <span id="count" className="tabular-nums">
            {text.length}/{MAX_ANSWER}
          </span>
        </div>
        {actionData?.error && (
          <p role="alert" className="mt-2 font-semibold text-coral">
            {actionData.error}
          </p>
        )}

        <div className="mt-auto grid gap-2 pt-8">
          <button
            disabled={busy || !text.trim()}
            className="w-full rounded-2xl bg-ink py-4 text-lg font-bold text-paper disabled:opacity-30"
          >
            {busy ? "Sending…" : "Send to the screen"}
          </button>
          <button
            type="button"
            onClick={() => {
              setText("");
              navigate(`/s/${params.screenId}/q/${randomNumber(question.number)}`, { replace: true });
            }}
            className="w-full py-3 text-base font-semibold text-muted underline underline-offset-4"
          >
            Skip, give me another number
          </button>
        </div>
      </Form>
    </main>
  );
}
