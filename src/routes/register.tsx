import { createFileRoute } from "@tanstack/react-router";
import { AuthPage } from "@/components/AuthPage";

export const Route = createFileRoute("/register")({
  component: () => <AuthPage mode="register" />,
  head: () => ({
    meta: [
      { title: "Create an account — Oasis City Life" },
      { name: "description", content: "Create your Oasis City Life account and start your life in the city." },
      { property: "og:title", content: "Create an account — Oasis City Life" },
      { property: "og:description", content: "Create your Oasis City Life account and start your life in the city." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
});
