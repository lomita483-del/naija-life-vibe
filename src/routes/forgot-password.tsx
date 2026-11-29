import { createFileRoute } from "@tanstack/react-router";
import { AuthPage } from "@/components/AuthPage";
export const Route = createFileRoute("/forgot-password")({
  component: () => <AuthPage mode="forgot" />,
  head: () => ({
    meta: [
      { title: "Reset your password — Michael City RP" },
      { name: "description", content: "Request a secure password reset link for your Michael City RP account." },
      { property: "og:title", content: "Reset your password — Michael City RP" },
      { property: "og:description", content: "Request a secure password reset link for your Michael City RP account." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
});