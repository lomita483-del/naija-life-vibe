// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - TanStack devtools (dev-only, first), tanstackStart, viteReact, tailwindcss, tsConfigPaths,
//     nitro (build-only using cloudflare as a default target), VITE_* env injection, @ path alias,
//     React/TanStack dedupe, error logger plugins, and sandbox detection (port/host/strictPort).
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";

// The dev-only TanStack devtools plugin injects `data-tsd-source="file:line:col"` onto every
// JSX element for its "Go to Source" feature. react-three-fiber treats that attribute as a
// nested prop path (data -> tsd -> source) and throws "Cannot set data-tsd-source", blanking
// every R3F canvas. Strip the attribute after the injector runs; it only ever comes from the
// injector, so a targeted regex is safe. Production builds never inject it.
function stripTsdSourceAttributes() {
  return {
    name: "strip-data-tsd-source-r3f-fix",
    enforce: "post" as const,
    apply: "serve" as const,
    transform(code: string, id: string) {
      if (!/\.[jt]sx($|\?)/.test(id)) return null;
      if (!code.includes("data-tsd-source")) return null;
      // The injector emits either a JSX attribute (`data-tsd-source="..."`) or a
      // compiled props-object key (`"data-tsd-source": "..."`). Strip both forms.
      const out = code
        // Compiled JSX normally quotes this key; tolerate unquoted keys and expression values too.
        .replace(/(?:["']?data-tsd-source["']?)\\s*:\\s*(?:"[^"]*"|'[^']*'|\\{[^}]*\\}|[^,}]+)\\s*,?/g, "")
        // Also remove raw JSX attributes if the devtools injector runs before JSX compilation.
        .replace(/\\sdata-tsd-source=(?:"[^"]*"|'[^']*'|\\{[^}]*\\})/g, "");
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
