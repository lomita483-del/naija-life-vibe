import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { WorldMap } from "@/components/WorldMap";
import { getCurrentUser, getMyPlayer, type Player } from "@/lib/game";

export const Route = createFileRoute("/game")({ component: Game });

function Game() {
  const navigate = useNavigate();
  const [player, setPlayer] = useState<Player | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const user = await getCurrentUser();
        if (!user) {
          await navigate({ to: "/login" });
          return;
        }
        const currentPlayer = await getMyPlayer();
        if (!currentPlayer) {
          await navigate({ to: "/create-character" });
          return;
        }
        setPlayer(currentPlayer);
      } catch {
        await navigate({ to: "/login" });
      }
    })();
  }, [navigate]);

  if (!player) {
    return <div className="fixed inset-0 grid place-items-center bg-[#10200f] text-sm font-black text-white">Entering OASIS CITY...</div>;
  }

  return <WorldMap player={player} onPlayerChange={setPlayer} />;
}
