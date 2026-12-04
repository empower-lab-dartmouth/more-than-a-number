// Resource route: GET /api/live?kind=feed|elsewhere|number&param=...  → { sealed }
//                 add &rows=1                                → { rows } (polling fallback)
import { data } from "react-router";
import type { Route } from "./+types/api.live";
import { answersForNumber, elsewhereFor, feedFor, getScreen } from "~/lib/db.server";
import { sealLive } from "~/lib/realtime.server";
import { MAX_NUMBER } from "~/lib/people";

export async function loader({ request }: Route.LoaderArgs) {
  const url = new URL(request.url);
  const kind = url.searchParams.get("kind");
  const param = url.searchParams.get("param") ?? "";
  const wantRows = url.searchParams.has("rows");
  const headers = { "Cache-Control": "no-store" };

  if (kind === "feed") {
    await getScreen(param); // 404s on unknown screens
    if (wantRows) return Response.json({ rows: await feedFor(param) }, { headers });
    return Response.json({ sealed: await sealLive("feed", param) }, { headers });
  }
  if (kind === "elsewhere") {
    await getScreen(param);
    if (wantRows) return Response.json({ rows: await elsewhereFor(param) }, { headers });
    return Response.json({ sealed: await sealLive("elsewhere", param) }, { headers });
  }
  if (kind === "number") {
    const n = Number(param);
    if (!Number.isInteger(n) || n < 1 || n > MAX_NUMBER) throw data("Bad number", { status: 400 });
    if (wantRows) return Response.json({ rows: await answersForNumber(n) }, { headers });
    return Response.json({ sealed: await sealLive("number", n) }, { headers });
  }
  throw data("Unknown kind", { status: 400 });
}
