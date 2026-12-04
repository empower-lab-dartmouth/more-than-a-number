// Phone layout for everyone who scanned a given screen's QR code.
import { useEffect, useRef } from "react";
import { Link, Outlet, useLocation } from "react-router";
import type { Route } from "./+types/s.$screenId";
import { getParticipant, getScreen } from "~/lib/db.server";
import { participantId } from "~/lib/session.server";
import { HEX, isColor } from "~/lib/people";
import { LogoMark } from "~/components/Logo";

export async function loader({ params, request }: Route.LoaderArgs) {
  const [screen, participant] = await Promise.all([
    getScreen(params.screenId),
    getParticipant(await participantId(request)),
  ]);
  return { screen, participant };
}

/**
 * After each in-app navigation, move focus to the new page's heading so keyboard
 * and screen reader users land on (and hear) the new step. Skipped on first load.
 */
function useFocusHeadingOnNavigate() {
  const { pathname } = useLocation();
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const h1 = document.querySelector<HTMLElement>("main h1");
    if (!h1) return;
    h1.tabIndex = -1;
    h1.focus({ preventScroll: false });
  }, [pathname]);
}

export default function PhoneLayout({ loaderData }: Route.ComponentProps) {
  const { screen, participant } = loaderData;
  useFocusHeadingOnNavigate();
  const color = participant && isColor(participant.color) ? HEX[participant.color] : null;
  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-[max(1rem,env(safe-area-inset-top))]">
      <header className="flex items-center justify-between py-2">
        <Link to={`/s/${screen.id}/pick`} className="flex items-center gap-2 text-[15px] font-extrabold tracking-tight">
          <LogoMark variant="onLight" className="h-4 w-auto" title={null} />
          More Than a Number
        </Link>
        <span className="flex items-center gap-2 text-sm font-medium text-muted">
          {color && <span aria-hidden className="size-3 rounded-full" style={{ background: color }} />}
          {participant?.first_name ? `${participant.first_name} · ` : ""}
          {screen.name}
        </span>
      </header>
      <Outlet />
    </div>
  );
}
