import { AppUpdate } from "@/components/AppUpdate";
import { AppRelease } from "@/components/AppRelease";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";
import { Toaster } from "@/components/ui/sonner";
import { ServerGate } from "@/components/ServerGate";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          This page didn't load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can try refreshing or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=1280, viewport-fit=cover" },
      { name: "theme-color", content: "#080a08" },
      { name: "mobile-web-app-capable", content: "yes" },
      { name: "application-name", content: "Oasis City RP" },
      { name: "apple-mobile-web-app-title", content: "Oasis City" },
      { name: "apple-mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-status-bar-style", content: "black-translucent" },
      { title: "Oasis City RP — Nigerian City Life Simulation" },
      { name: "description", content: "Oasis City RP — a persistent Nigerian urban life simulation." },
      { name: "author", content: "Oasis City RP" },
      { property: "og:title", content: "Oasis City RP" },
      { property: "og:description", content: "A persistent Nigerian urban life simulation." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "manifest", href: "/manifest.webmanifest" },
      { rel: "apple-touch-icon", href: "/icons/apple-touch-icon.png", sizes: "180x180" },
      { rel: "icon", href: "/favicon.png", type: "image/png", sizes: "64x64" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

/** The game is desktop-only: phones get the 1280px desktop layout. If the browser is switched to "desktop site" (which ignores the
 *  viewport tag and reports a plain desktop user agent on a small screen) the layout goes wider still, 1920px, for the densest desktop view. */
function useDesktopOnly() {
  useEffect(() => {
    try {
      const ua = navigator.userAgent, small = Math.min(screen.width, screen.height) < 1000;
      const touch = navigator.maxTouchPoints > 0, mobileUa = /Mobi|iPhone|iPod|Android.+Mobile/i.test(ua);
      const desktopSite = small && touch && !mobileUa;
      const meta = document.querySelector('meta[name="viewport"]');
      if (meta) meta.setAttribute("content", "width=" + (desktopSite ? 1920 : 1280) + ", viewport-fit=cover");
      document.documentElement.dataset["layout"] = desktopSite ? "ultra-desktop" : "desktop";
    } catch { /* keep the static viewport tag */ }
  }, []);
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  useDesktopOnly();

  return (
    <QueryClientProvider client={queryClient}>
      {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
      <ServerGate><Outlet /></ServerGate>
      <AppUpdate />
      <AppRelease />
      <Toaster position="top-center" richColors visibleToasts={1} duration={3200} offset={96} toastOptions={{ style: { fontSize: "12px", padding: "8px 12px", maxWidth: "86vw" } }} style={{ zIndex: 2147483000 }} />
    </QueryClientProvider>
  );
}
