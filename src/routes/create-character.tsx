import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { CharacterStudio } from "@/components/CharacterStudio";
import { getCurrentUser, getMyPlayer } from "@/lib/game";

export const Route = createFileRoute("/create-character")({
  validateSearch: (s: Record<string, unknown>): { guest?: number } => (s["guest"] ? { guest: 1 } : {}),
  component: CreateCharacter,
  head: () => ({
    meta: [
      { title: "Create your character — Michael City RP" },
      { name: "description", content: "Design your character and choose a name before stepping into Michael City." },
      { property: "og:title", content: "Create your character — Michael City RP" },
      { property: "og:description", content: "Design your character and choose a name before stepping into Michael City." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
});

function CreateCharacter() {
  const navigate = useNavigate();
  const guest = Route.useSearch().guest === 1;
  const [ready, setReady] = useState(guest);
  useEffect(() => {
    if (guest) return;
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
  }, [navigate, guest]);
  return ready ? <CharacterStudio guest={guest} /> : <div className="min-h-screen bg-[#070807] text-white grid place-items-center"><p className="text-sm text-white/40">Preparing character creation...</p></div>;
}
