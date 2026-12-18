<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

The city presence subscription is owned by one shared client-side manager in `src/lib/game.ts`, so simultaneous or StrictMode-remounted map views cannot attach handlers to an already-subscribed Realtime channel.

Installability uses a manifest and static icons only; do not add an app-shell service worker unless offline use is explicitly requested, to preserve live Supabase behavior and avoid stale preview assets.

Keep TypeScript strict compiler options enabled; repair diagnostics with local narrowing and accurate types to preserve safety checks.

The game is built on three.js with the `3d-game` skill. Before any change to the game, its rendering or its performance, small fixes included, read that skill when it is in your skill list. Why: flicker, freezes and lag in a three.js scene have causes that the obvious fix misses.
