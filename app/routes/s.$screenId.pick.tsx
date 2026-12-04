// Step 2 — Pick a number: keypad 1–MAX_NUMBER, surprise me, popular here.
import { useState } from "react";
import { Link, useNavigate } from "react-router";
import type { Route } from "./+types/s.$screenId.pick";
import { sql } from "~/lib/db.server";
import { requireParticipant } from "~/lib/guard.server";
import { HEX, isColor, MAX_NUMBER } from "~/lib/people";
import { randomNumber } from "~/lib/random";

export async function loader({ params, request }: Route.LoaderArgs) {
  const me = await requireParticipant(request, params.screenId);
  const popular = await sql.query(
    `SELECT number, count(*)::int AS n FROM answers
     WHERE NOT hidden AND screen_id = $1
     GROUP BY number ORDER BY n DESC, max(created_at) DESC LIMIT 6`,
    [params.screenId],
  );
  return { me, popular: popular as { number: number; n: number }[] };
}

export default function Pick({ loaderData, params }: Route.ComponentProps) {
  const { me, popular } = loaderData;
  const navigate = useNavigate();
  const [value, setValue] = useState("");
  const color = isColor(me.color) ? HEX[me.color] : HEX.coral;
  const n = Number(value);
  const valid = Number.isInteger(n) && n >= 1 && n <= MAX_NUMBER;
  const go = (num: number) => navigate(`/s/${params.screenId}/q/${num}`);

  const press = (d: string) =>
    setValue((v) => {
      const next = (v + d).replace(/^0+/, "");
      return Number(next) > MAX_NUMBER ? v : next;
    });

  const keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9"];
  const keyClass =
    "h-14 rounded-2xl bg-white text-2xl font-bold ring-1 ring-line active:bg-line";

  return (
    <main className="flex flex-1 flex-col">
      <h1 className="mt-4 text-[26px] font-extrabold leading-none tracking-tight">Pick a number</h1>
      <p className="mt-2 text-muted">Any number from 1 to {MAX_NUMBER}. Same number, same question, for everyone.</p>

      {/* A real input: type directly (opens the numeric keyboard) or use the keypad below. */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (valid) go(n);
        }}
        className="mt-5 flex h-20 items-center justify-center rounded-3xl text-5xl font-black tabular-nums tracking-tight"
        style={{ background: value ? color : "white", color: value ? (me.color === "blue" || me.color === "purple" ? "#fff" : "#1E1A16") : "#6B6259" }}
      >
        <label htmlFor="number" className="sr-only">
          Number from 1 to {MAX_NUMBER}
        </label>
        <span aria-hidden>#</span>
        <input
          id="number"
          inputMode="numeric"
          pattern="[0-9]*"
          autoComplete="off"
          placeholder="–"
          value={value}
          onChange={(e) => {
            const digits = e.target.value.replace(/\D/g, "").replace(/^0+/, "");
            if (Number(digits) <= MAX_NUMBER) setValue(digits);
          }}
          aria-describedby="number-hint"
          className="w-[4.2ch] bg-transparent text-center outline-offset-4 placeholder:text-muted"
          style={{ width: `${Math.max(1, value.length) + 0.4}ch` }}
        />
        <span id="number-hint" className="sr-only">
          Press Enter to see the question.
        </span>
      </form>

      <div className="mt-4 grid grid-cols-3 gap-2" role="group" aria-label="Number keypad">
        {keys.map((k) => (
          <button key={k} type="button" className={keyClass} onClick={() => press(k)}>
            {k}
          </button>
        ))}
        <button type="button" className={`${keyClass} text-base`} onClick={() => setValue("")} aria-label="Clear">
          Clear
        </button>
        <button type="button" className={keyClass} onClick={() => press("0")}>
          0
        </button>
        <button type="button" className={keyClass} onClick={() => setValue((v) => v.slice(0, -1))} aria-label="Delete last digit">
          ⌫
        </button>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => go(randomNumber())}
          className="rounded-2xl border-2 border-ink py-3.5 text-base font-bold"
        >
          Surprise me
        </button>
        <button
          type="button"
          disabled={!valid}
          onClick={() => go(n)}
          className="rounded-2xl bg-ink py-3.5 text-base font-bold text-paper disabled:opacity-30"
        >
          See question
        </button>
      </div>

      {popular.length > 0 && (
        <section className="mt-6">
          <h2 className="text-sm font-semibold uppercase tracking-widest text-muted">Popular here</h2>
          <div className="mt-2 flex flex-wrap gap-2">
            {popular.map((p) => (
              <Link
                key={p.number}
                to={`/s/${params.screenId}/q/${p.number}`}
                aria-label={`Number ${p.number}, ${p.n} ${p.n === 1 ? "answer" : "answers"} here`}
                className="rounded-full bg-white px-4 py-2 font-bold ring-1 ring-line"
              >
                #{p.number} <span className="font-medium text-muted">· {p.n}</span>
              </Link>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
