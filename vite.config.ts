// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - TanStack devtools (dev-only, first), tanstackStart, viteReact, tailwindcss, tsConfigPaths,
//     nitro (build-only using cloudflare as a default target), VITE_* env injection, @ path alias,
//     React/TanStack dedupe, error logger plugins, and sandbox detection (port/host/strictPort).
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";

// Lovable's Vite wrapper enables TanStack's source injector unconditionally in development.
// React Three Fiber can interpret those DOM-only source tags as Three.js object props.
function disableTanStackSourceInjection() {
  return {
    name: "disable-tanstack-source-injection-for-r3f",
    enforce: "post" as const,
    configResolved(config: { plugins: Array<{ name: string; transform?: unknown }> }) {
      const sourcePlugin = config.plugins.find(
        (plugin) => plugin.name === "@tanstack/devtools:inject-source",
      );
      if (!sourcePlugin) return;

      const transform = sourcePlugin.transform;
      if (typeof transform === "function") {
        sourcePlugin.transform = () => null;
      } else if (transform && typeof transform === "object") {
        sourcePlugin.transform = {
          ...transform,
          handler: () => null,
        };
      }
    },
  };
}

export default defineConfig({
  vite: {
    plugins: [disableTanStackSourceInjection()],
  },
  tanstackStart: {
    // ANDROID_SPA=1 (set only by the Android release workflow) builds a static single-page app that is bundled inside the APK.
    // The normal web/Lovable build is unchanged.
    ...(process.env.ANDROID_SPA ? { spa: { enabled: true } } : {}),
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
  },
});
