import { createFileRoute } from "@tanstack/react-router";
import { CharacterStudio } from "@/components/CharacterStudio";

export const Route = createFileRoute("/customize")({
  component: () => <CharacterStudio edit />,
  head: () => ({ meta: [
    { title: "Character Studio — Oasis City RP" },
    { name: "description", content: "Change your Oasis City character's body, face, hair, clothes and shoes with a live 3D preview." },
  ] }),
});
