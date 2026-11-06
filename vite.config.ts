// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - TanStack devtools (dev-only, first), tanstackStart, viteReact, tailwindcss, tsConfigPaths,
//     nitro (build-only using cloudflare as a default target), VITE_* env injection, @ path alias,
//     React/TanStack dedupe, error logger plugins, and sandbox detection (port/host/strictPort).
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";

// TanStack devtools injects `data-tsd-source` into JSX for its "Go to Source" feature.
// R3F interprets the hyphenated attribute as a nested Three.js prop and crashes. Strip it
// from JSX before React compiles the scene; a post-compile object-key regex can miss variants.
function stripTsdSourceAttributes() {
  return {
    name: "strip-data-tsd-source-r3f-fix",
    enforce: "pre" as const,
    apply: "serve" as const,
    transform(code: string, id: string) {
      if (!/\.m?[jt]sx?($|\?)/.test(id)) return null;
      if (!code.includes("data-tsd-source")) return null;
      // Run after the devtools pre-transform but before React's JSX transform.
      const out = code.replace(/\sdata-tsd-source(?:\s*=\s*(?:"[^"]*"|'[^']*'|\{[^}]*\}))?/g, "");
      if (out === code) return null;
      return { code: out, map: null };
    },
  };
}

export default defineConfig({
  vite: {
    plugins: [stripTsdSourceAttributes()],
  },
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
  },
});
