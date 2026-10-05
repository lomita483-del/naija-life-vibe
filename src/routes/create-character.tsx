import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { CharacterForm } from "@/components/CharacterForm";
import { getCurrentUser, getMyPlayer } from "@/lib/game";

export const Route = createFileRoute("/create-character")({ component: CreateCharacter });

function CreateCharacter() {
  const navigate = useNavigate();
  const [ready, setReady] = useState(false);
  useEffect(() => {
    async function check() {
      try {
        const user = await getCurrentUser();
        if (!user) { await navigate({ to: "/login" }); return; }
        const player = await getMyPlayer();
        if (player) { await navigate({ to: "/game" }); return; }
        setReady(true);
      } catch { await navigate({ to: "/login" }); }
    }
    void check();
  }, [navigate]);
  return ready ? <CharacterForm /> : <div className="min-h-screen bg-[#070807] text-white grid place-items-center"><p className="text-sm text-white/40">Preparing character creation...</p></div>;
}