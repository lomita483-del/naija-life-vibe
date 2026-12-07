# Multi-floor estate access and furnishing

## What will change
- Make Ground, 1st, and 2nd floor selection in estate homes request travel instead of swapping the view instantly. The character will walk to the staircase and visibly climb or descend before the active floor changes.
- Build the estate’s 2m × 2m elevator into a connected shaft, with animated doors and a floor panel shown only when the character is near. Elevator trips will move the character between the aligned floor levels before changing the view.
- Keep furniture and removed-wall arrangements separate for each floor, using the existing home-layout save function. Older single-floor saved layouts will remain on Ground; no duplicate tables or migration are needed.
- Preserve the current home controls and styling, and keep public-building interiors unchanged.

## Technical approach
- Add a small, testable floor-travel helper for floor labels, stair waypoints, and level-height calculations.
- Update `HomeScene.tsx` to coordinate walk-up, stair and elevator travel, vertical character/camera movement, and floor-specific layouts.
- Update the estate access core in `InteriorRoom.tsx` to match the movement paths and proximity-controlled elevator panel.
- Record the structural choice in `AGENTS.md`, track the task in `roadmap.md`, and run focused tests plus the production build. Do not publish.
