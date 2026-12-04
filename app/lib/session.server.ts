import { createCookie } from "react-router";

export const participantCookie = createCookie("mtan_participant", {
  path: "/",
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
  maxAge: 60 * 60 * 24 * 14, // the whole conference week, plus some
  secrets: [process.env.SESSION_SECRET ?? "dev-only-secret"],
});

export async function participantId(request: Request): Promise<string | undefined> {
  const v = await participantCookie.parse(request.headers.get("Cookie"));
  return typeof v === "string" ? v : undefined;
}
