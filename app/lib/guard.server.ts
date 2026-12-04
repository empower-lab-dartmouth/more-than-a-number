import { redirect } from "react-router";
import { getParticipant } from "./db.server";
import { participantId } from "./session.server";

/** Loads the participant or sends them to the join step for this screen. */
export async function requireParticipant(request: Request, screenId: string) {
  const p = await getParticipant(await participantId(request));
  if (!p) throw redirect(`/s/${screenId}`);
  return p;
}
