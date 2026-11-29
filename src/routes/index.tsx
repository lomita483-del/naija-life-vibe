import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";

import { getCurrentUser, getMyPlayer } from "@/lib/game";

export const Route = createFileRoute("/")({
  component: Index,
  head: () => ({
    meta: [
      { title: "Michael City RP — Enter Your City" },
      { name: "description", content: "Sign in or create your character to enter Michael City RP, a persistent Nigerian city-life simulation." },
      { property: "og:title", content: "Michael City RP — Enter Your City" },
      { property: "og:description", content: "Sign in or create your character to enter a persistent Nigerian city-life simulation." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
});

function Index() {
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    async function redirect() {
      try {
        const user = await getCurrentUser();
        if (!active) return;
        if (!user) {
          await navigate({ to: "/login", replace: true });
          return;
        }
        const player = await getMyPlayer();
        if (!active) return;
        await navigate({ to: player ? "/lobby" : "/create-character", replace: true });
      } catch {
        if (active) await navigate({ to: "/login", replace: true });
      }
    }
    void redirect();
    return () => { active = false; };
  }, [navigate]);

  return (
    <main className="grid min-h-screen place-items-center bg-[#070807] px-6 text-white">
      <div className="text-center">
        <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl border border-amber-300/30 bg-amber-300/10 text-sm font-black tracking-widest text-amber-300">VC</div>
        <p className="mt-5 text-xs font-semibold uppercase tracking-[.35em] text-amber-300">MICHAEL CITY</p>
        <p className="mt-2 text-sm text-white/40">Loading your city...</p>
      </div>
    </main>
  );
}