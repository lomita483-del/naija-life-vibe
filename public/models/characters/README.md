# Player character GLB assets

Upload the rigged character model to:

- `public/models/characters/player.glb`

The model should use a humanoid skeleton and include embedded animation clips. The runtime looks for clip names containing these words (case-insensitive):

- `idle` (or `breathing` / `standing`)
- `walk` (or `walking` / `run`)
- `eat` (or `eating` / `chew`)
- `sleep` (or `sleeping` / `lie`)
- `bathe` (or `bath` / `shower`)
- `sit` (or `sitting`)
- `work` (or `typing` / `working`)

Use mesh/material names containing `skin`, `face`, `body`, `hair`, `shirt`, `jacket`, `cloth`, `outfit`, or `torso` so the existing character customization values can tint the matching parts. Keep the model facing +Z and centered at ground level. The same GLB is used for the player and nearby players.
