// Step 4 — Look up: your answer is on the screen; see what others said for the same number (live).
import { Link } from "react-router";
import type { Route } from "./+types/s.$screenId.a.$answerId";
import { answersForNumber, getAnswer, getScreen } from "~/lib/db.server";
import { realtimeUrl, sealLive } from "~/lib/realtime.server";
import { useLiveRows, useNow } from "~/lib/live";
import { HEX, isColor, ON_COLOR, tagLabel, timeAgo, type AnswerRow } from "~/lib/people";

export async function loader({ params }: Route.LoaderArgs) {
  const answer = await getAnswer(params.answerId);
  const [screen, others, sealed] = await Promise.all([
    getScreen(answer.screen_id),
    answersForNumber(answer.number),
    sealLive("number", answer.number),
  ]);
  return { answer, screen, others, sealed, realtimeUrl };
}

export default function LookUp({ loaderData, params }: Route.ComponentProps) {
  const { answer, screen } = loaderData;
  const { rows } = useLiveRows({
    kind: "number",
    param: answer.number,
    initialRows: loaderData.others,
    sealed: loaderData.sealed,
    realtimeUrl: loaderData.realtimeUrl,
  });
  const now = useNow();
  const others = rows.filter((r) => r.id !== answer.id);
  const c = isColor(answer.color) ? answer.color : "coral";

  return (
    <main className="flex flex-1 flex-col">
      <p className="mt-6 text-sm font-semibold uppercase tracking-widest text-muted">Look up 👀</p>
      <h1 className="mt-1 text-[26px] font-extrabold leading-[1.05] tracking-tight">
        Your answer is on the {screen.name} screen right now
      </h1>

      <figure className="anim-rise mt-5 rounded-3xl p-5" style={{ background: HEX[c], color: ON_COLOR[c] }}>
        <figcaption className="text-sm font-semibold opacity-80">
          #{answer.number} · {answer.question}
        </figcaption>
        <blockquote className="mt-1.5 text-xl font-semibold leading-snug">{answer.text}</blockquote>
      </figure>

      <section className="mt-8" aria-live="polite">
        <h2 className="text-sm font-semibold uppercase tracking-widest text-muted">
          {others.length > 0 ? `Others who answered #${answer.number}` : `You're the first to answer #${answer.number}`}
        </h2>
        <ul className="mt-3 grid gap-2">
          {others.slice(0, 8).map((r) => (
            <OtherAnswer key={r.id} row={r} now={now} />
          ))}
        </ul>
      </section>

      <div className="mt-auto grid gap-2 pt-8">
        <Link
          to={`/s/${params.screenId}/wear/${answer.id}`}
          className="block w-full rounded-2xl bg-ink py-3.5 text-center text-base font-bold text-paper"
        >
          Wear your {answer.number}
        </Link>
        <Link
          to={`/s/${params.screenId}/pick`}
          className="block w-full rounded-2xl border-2 border-ink py-3 text-center text-base font-bold"
        >
          Answer another number
        </Link>
      </div>
    </main>
  );
}

function OtherAnswer({ row, now }: { row: AnswerRow; now: number }) {
  const c = isColor(row.color) ? row.color : "coral";
  return (
    <li className="anim-rise rounded-2xl bg-white p-4 ring-1 ring-line">
      <p className="text-base font-semibold leading-snug">{row.text}</p>
      <p className="mt-1.5 flex items-center gap-2 text-sm text-muted">
        <span aria-hidden className="size-2.5 rounded-full" style={{ background: HEX[c] }} />
        {row.first_name ?? "Someone"} · {tagLabel(row.tag)} · {timeAgo(row.created_at, now)}
      </p>
    </li>
  );
}
