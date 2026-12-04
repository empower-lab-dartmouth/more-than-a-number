// Step 4 — Look up: your answer is on the screen now. The phone is just for answering;
// other people's answers live on the hallway screens, not on phones.
import { Link } from "react-router";
import type { Route } from "./+types/s.$screenId.a.$answerId";
import { getAnswer, getScreen } from "~/lib/db.server";
import { HEX, isColor, ON_COLOR } from "~/lib/people";

export async function loader({ params }: Route.LoaderArgs) {
  const answer = await getAnswer(params.answerId);
  const screen = await getScreen(answer.screen_id);
  return { answer, screen };
}

export default function LookUp({ loaderData, params }: Route.ComponentProps) {
  const { answer, screen } = loaderData;
  const c = isColor(answer.color) ? answer.color : "coral";

  return (
    <main className="flex flex-1 flex-col">
      <p className="mt-6 text-sm font-semibold uppercase tracking-widest text-muted">Look up 👀</p>
      <h1 className="mt-1 text-[26px] font-extrabold leading-[1.05] tracking-tight">
        Your answer is on the {screen.name} screen right now
      </h1>
      <p className="mt-2 text-base text-muted">See what the people around you said for #{answer.number}.</p>

      <figure className="anim-rise mt-5 rounded-3xl p-5" style={{ background: HEX[c], color: ON_COLOR[c] }}>
        <figcaption className="text-sm font-semibold opacity-80">
          #{answer.number} · {answer.question}
        </figcaption>
        <blockquote className="mt-1.5 text-xl font-semibold leading-snug">{answer.text}</blockquote>
      </figure>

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
