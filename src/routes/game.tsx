import {
  createFileRoute,
  useNavigate,
} from "@tanstack/react-router";
import { useEffect, useState } from "react";

import { GameShell } from "@/components/GameShell";
import {
  getCurrentUser,
  getMyPlayer,
} from "@/lib/game";

export const Route = createFileRoute("/game")({
  component: Game,
});

function Game() {
  const navigate = useNavigate();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    async function check() {
      const user = await getCurrentUser();

      if (!user) {
        await navigate({ to: "/login" });
        return;
      }

      const player = await getMyPlayer();

      if (!player) {
        await navigate({
          to: "/create-character",
        });
        return;
      }

      setReady(true);
    }

    void check().catch(() =>
      navigate({ to: "/login" })
    );
  }, [navigate]);

  if (!ready) return null;

  return (
    <GameShell>
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[.25em] text-amber-300">
          Home
        </p>

        <h1 className="mt-2 text-3xl font-black tracking-tight">
          Welcome to VIVA CITY.
        </h1>

        <p className="mt-2 text-sm text-white/45">
          Choose a destination below and start exploring your
          new life.
        </p>
      </div>
    </GameShell>
  );
}
