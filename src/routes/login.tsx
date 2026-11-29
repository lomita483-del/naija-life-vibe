import { createFileRoute } from "@tanstack/react-router";
import { AuthPage } from "@/components/AuthPage";

export const Route = createFileRoute("/login")({
  component: () => <AuthPage mode="login" />,
  head: () => ({
    meta: [
      { title: "Sign in — Oasis City RP" },
      { name: "description", content: "Sign in to your Oasis City RP account and return to your city." },
      { property: "og:title", content: "Sign in — Oasis City RP" },
      { property: "og:description", content: "Sign in to your Oasis City RP account and return to your city." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
});
