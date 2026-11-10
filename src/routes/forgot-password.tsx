import { createFileRoute } from "@tanstack/react-router";
import { AuthPage } from "@/components/AuthPage";
export const Route = createFileRoute("/forgot-password")({
  component: () => <AuthPage mode="forgot" />,
  head: () => ({
    meta: [
      { title: "Reset your password — Oasis City Life" },
      { name: "description", content: "Request a secure password reset link for your Oasis City Life account." },
      { property: "og:title", content: "Reset your password — Oasis City Life" },
      { property: "og:description", content: "Request a secure password reset link for your Oasis City Life account." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
});