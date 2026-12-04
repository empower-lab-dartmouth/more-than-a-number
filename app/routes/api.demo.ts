// Resource route: POST /api/demo { screenId } → maybe adds one simulated answer (DEMO=1 only).
import type { Route } from "./+types/api.demo";
import { getScreen } from "~/lib/db.server";
import { DEMO, demoTick } from "~/lib/demo.server";

export async function action({ request }: Route.ActionArgs) {
  if (!DEMO) return new Response(null, { status: 404 });
  const form = await request.formData();
  const screen = await getScreen(String(form.get("screenId") ?? ""));
  const id = await demoTick(screen.id);
  return Response.json({ added: id }, { headers: { "Cache-Control": "no-store" } });
}
