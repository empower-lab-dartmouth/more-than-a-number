// Step 5 — Wear it: the sticker design for your number.
import { Link } from "react-router";
import type { Route } from "./+types/s.$screenId.wear.$answerId";
import { getAnswer } from "~/lib/db.server";
import { HEX, isColor, ON_COLOR } from "~/lib/people";

export async function loader({ params }: Route.LoaderArgs) {
  return { answer: await getAnswer(params.answerId) };
}

export default function Wear({ loaderData, params }: Route.ComponentProps) {
  const { answer } = loaderData;
  const c = isColor(answer.color) ? answer.color : "coral";
  const digits = String(answer.number).length;
  return (
    <main className="flex flex-1 flex-col">
      <h1 className="mt-6 text-[26px] font-extrabold leading-[1.05] tracking-tight">Wear your {answer.number}</h1>
      <p className="mt-2 text-muted">
        Grab a sticker, write your number big, put it on your chest. When someone asks “What's your {answer.number}?”, tell them.
      </p>

      <div
        className="anim-rise mx-auto mt-8 flex aspect-square w-full max-w-[320px] flex-col items-center justify-center rounded-full shadow-[0_12px_0_rgba(30,26,22,0.12)]"
        style={{ background: HEX[c], color: ON_COLOR[c] }}
        role="img"
        aria-label={`Sticker: ask me about number ${answer.number}`}
      >
        <span className="text-lg font-bold uppercase tracking-[0.2em] opacity-80">Ask me about</span>
        <span
          className="font-black leading-none tracking-tighter tabular-nums"
          style={{ fontSize: digits >= 4 ? 112 : digits === 3 ? 136 : 168 }}
        >
          {answer.number}
        </span>
        <span className="text-sm font-semibold opacity-80">More Than a Number · CHI 2027</span>
      </div>

      <figure className="mt-8 rounded-2xl bg-white p-4 ring-1 ring-line">
        <figcaption className="text-sm font-semibold text-muted">{answer.question}</figcaption>
        <blockquote className="mt-1 text-lg font-semibold">{answer.text}</blockquote>
      </figure>

      <div className="mt-auto pt-8">
        <Link
          to={`/s/${params.screenId}/pick`}
          className="block w-full rounded-2xl bg-ink py-3.5 text-center text-base font-bold text-paper"
        >
          Answer another number
        </Link>
      </div>
    </main>
  );
}
