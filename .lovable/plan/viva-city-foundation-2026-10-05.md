# VIVA CITY foundation

Build the first playable foundation for an original Nigerian virtual-life world using the already connected Lovable Cloud database and authentication.

## Player-facing work
- Replace the template home with a branded sign-in / registration experience; include Google, password recovery, confirmation-email, loading, and error states.
- Route signed-in players to character creation or their city based on their saved record. Add protected game, profile, inventory, and admin pages, plus public password reset.
- Create a character using validated username, display name, gender, birth date, and an original profile-style avatar; show live player details, balances, stats, locations, and a responsive city map in the game.
- Add nine clickable city destinations, secure travel, an empty inventory view, profile details, and a role-gated admin foundation.

## Data and safety
- Use Cloud authentication, database tables, row-level security, authenticated server functions, and narrowly scoped database functions for fixed-value character creation and location travel.
- Store player records, locations, item catalog, inventory, and roles in the database. Protect wallet and stats from client writes; keep admin roles separate and grant none by default.
- Seed the nine initial fictional locations and secure access paths in the schema rollout; add location realtime updates with cleanup.

## Technical approach
- Preserve the TanStack Start app and its generated Cloud integration. Organize routes, reusable game UI, typed database models, and client-safe server-function declarations into focused modules.
- Use an original black-and-gold urban visual system, responsive layout, restrained motion, and bespoke profile/map visuals. Keep the requested game systems as foundations only.
- Verify Cloud migration and RLS, type/build diagnostics, public and protected routes, and the primary auth-to-character-to-game flow where the available test session permits.
