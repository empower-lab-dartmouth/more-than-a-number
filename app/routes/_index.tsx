import { Link } from "react-router";
import type { Route } from "./+types/_index";
import { sql } from "~/lib/db.server";
import { LogoMark } from "~/components/Logo";

export async function loader() {
  const screens = await sql.query(`SELECT id, name FROM screens ORDER BY name`);
  return { screens: screens as { id: string; name: string }[] };
}

export default function Home({ loaderData }: Route.ComponentProps) {
  return (
    <main className="mx-auto max-w-md px-6 py-12">
      <LogoMark variant="onLight" className="h-12 w-auto" title={null} />
      <p className="mt-8 text-sm font-semibold uppercase tracking-widest text-muted">CHI 2027 · Pittsburgh</p>
      <h1 className="mt-2 text-5xl font-extrabold leading-[0.95] tracking-tight">More Than a Number</h1>
      <p className="mt-4 text-lg text-muted">Pick a number. Wear it. Ask about it.</p>

      <h2 className="mt-10 text-sm font-semibold uppercase tracking-widest text-muted">On your phone</h2>
      <ul className="mt-3 grid gap-2">
        {loaderData.screens.map((s) => (
          <li key={s.id}>
            <Link
              to={`/s/${s.id}`}
              className="flex items-center justify-between rounded-2xl bg-white px-5 py-4 text-lg font-semibold ring-1 ring-line"
            >
              I'm near {s.name} <span aria-hidden>→</span>
            </Link>
          </li>
        ))}
      </ul>

      <h2 className="mt-10 text-sm font-semibold uppercase tracking-widest text-muted">Hallway screens</h2>
      <ul className="mt-3 grid gap-2">
        {loaderData.screens.map((s) => (
          <li key={s.id}>
            <Link to={`/screen/${s.id}`} className="text-lg font-semibold underline underline-offset-4">
              Open the {s.name} screen
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
