# Oasis City Life

Build the foundation of an original Nigerian multiplayer life-simulation browser game.



IMPORTANT:



- Do NOT copy Lagos Life's code, assets, branding, UI, characters, map, or proprietary content.

- This should be an original game inspired by the concept of a Nigerian virtual-life multiplayer world.

- Build this as a scalable production-quality web application.

- Use React + TypeScript.

- Use Supabase for authentication, PostgreSQL database, and realtime functionality.

- Do not use mock data for core player data.

- Do not create fake API responses where Supabase can be used.

- Keep the architecture modular because we will add many game systems later.

- Do not implement jobs, businesses, vehicles, crime, police, dating, elections, or advanced multiplayer systems yet. Those will be added in later prompts.



GAME CONCEPT:



Create an online Nigerian life simulation game where players create a character and live inside a virtual Nigerian city.



The player should eventually be able to:



- Create a character

- Own/rent a home

- Get jobs

- Earn and spend virtual money

- Buy items

- Own vehicles

- Visit different locations

- Interact with other players

- Chat

- Build relationships

- Complete activities and missions

- Participate in the city's economy and social systems



For this first version, build only the foundation.



==================================================



1. AUTHENTICATION

   ==================================================



Implement Supabase authentication.



Support:



- Email/password registration

- Email/password login

- Logout

- Persistent sessions

- Protected game routes

- Password reset

- Proper loading and error states



Create a clean authentication UI with:



- Login

- Register

- Forgot password



After registration, automatically determine whether the player has completed character creation.



If they have not created a character, send them to:



/create-character



If they already have a character, send them to:



/game



==================================================

2. DATABASE



Create the initial Supabase database structure.



Create a players table containing at minimum:



- id

- user_id

- username

- display_name

- avatar

- gender

- date_of_birth

- balance

- energy

- health

- hunger

- location_id

- created_at

- updated_at



Use UUIDs where appropriate.



The user_id must reference the authenticated Supabase user.



Add proper Row Level Security.



Players must only be able to modify their own private player information.



Do not allow users to directly modify sensitive economic fields such as balance from the client.



Prepare the architecture so future server-side functions can safely modify money, health, inventory and other game statistics.



==================================================

3. CHARACTER CREATION



Create a polished character creation screen.



The player should be able to choose:



- Username

- Display name

- Gender

- Date of birth

- Avatar



Create several original avatar options using simple generated/profile-style visuals rather than copyrighted characters.



Validate usernames.



Username requirements:



- Unique

- 3–20 characters

- Letters, numbers and underscore only



Display name:



- 2–30 characters



When the player finishes character creation:



- Create their player record in Supabase

- Give them an initial balance of ₦50,000

- Give them 100 health

- Give them 100 energy

- Give them 100 hunger

- Assign them to the default starting location

- Redirect them to /game



The initial money should be created securely and not simply trusted from client-side input.



==================================================

4. GAME WORLD



Create the initial game interface at:



/game



The world should represent an ORIGINAL fictional Nigerian city.



Do not call the city Lagos.



Use a temporary original name such as:



"VIVA CITY"



Design the world as a modern Nigerian urban environment.



The first version should contain several clickable locations:



- City Centre

- Residential Area

- Market

- Bus Terminal

- Beach

- Nightlife District

- Hospital

- Police Station

- Bank



These are only locations for now.



Do not implement the actual gameplay systems for these locations yet.



Each location should have:



- id

- name

- description

- icon

- visual representation

- coordinates or map position



Store locations in Supabase so they can later be managed dynamically.



==================================================

5. GAME UI



Create a premium modern game interface.



Design direction:



- Dark luxury Nigerian urban aesthetic

- Black/dark background

- Gold accents

- Subtle glassmorphism

- Clean typography

- Responsive design

- Mobile-first but also optimized for desktop

- Smooth animations

- No excessive gradients

- No childish cartoon appearance



The main game screen should contain:



TOP BAR:



- Player avatar

- Display name

- Username

- Balance

- Health

- Energy

- Hunger

- Notification icon

- Settings

- Logout



MAIN AREA:



- Interactive city/world map

- Clickable locations

- Current player location

- Location information when selected



BOTTOM/MAIN NAVIGATION:



- Home

- City

- Inventory

- Profile



Inventory and Profile can initially be placeholder pages with proper routing.



==================================================

6. PLAYER PROFILE



Create:



/profile



Display:



- Avatar

- Display name

- Username

- Gender

- Date of birth

- Current location

- Balance

- Health

- Energy

- Hunger

- Account creation date



Do not expose sensitive authentication information.



==================================================

7. INVENTORY FOUNDATION



Create the database foundation for a future inventory system.



Create an inventory table containing:



- id

- player_id

- item_id

- quantity

- created_at

- updated_at



Create an items table containing:



- id

- name

- description

- category

- price

- image

- stackable

- created_at



Do not add a large number of items yet.



Create the Inventory page and show:



"Your inventory is empty."



The architecture must be ready for future items.



==================================================

8. PLAYER LOCATIONS



Create a locations table.



Each player must have a current location.



When the player clicks a location, display:



- Location name

- Description

- "Travel" button



For this first version, clicking Travel should update the player's current location securely through Supabase.



Display:



"Travelling to [location]..."



Then update the player's current location.



Do not build complex travel mechanics yet.



==================================================

9. SECURITY



Security is extremely important.



Use Supabase Row Level Security.



Do not trust the client with:



- Money changes

- Health changes

- Energy changes

- Hunger changes

- Inventory ownership

- Admin privileges



Prepare secure server-side architecture for future game actions.



Never expose Supabase service-role keys in frontend code.



==================================================

10. ADMIN FOUNDATION



Create a basic protected admin route:



/admin



For now, only create the structure.



Create an admin role architecture that can later manage:



- Players

- Locations

- Items

- Economy

- Reports

- Game settings



Do not make every registered user an admin.



Use a secure database-backed role system.



==================================================

11. CODE QUALITY



Organize the project cleanly.



Use reusable components.



Separate:



- UI components

- Database queries

- Game logic

- Authentication

- Types

- Utilities

- Supabase functions



Use TypeScript types for database entities.



Avoid putting the entire application inside one component.



Do not duplicate code unnecessarily.



==================================================

12. IMPORTANT DEVELOPMENT RULE



Before modifying anything, inspect the existing project structure and determine whether Supabase is already connected.



If Supabase is already configured:



- Reuse the existing configuration.

- Do not create a second Supabase project.

- Do not overwrite existing authentication configuration unnecessarily.



If the project is empty:



- Set up the required Supabase integration.



After implementation:



- Check for TypeScript errors.

- Check for broken imports.

- Check routing.

- Check authentication flow.

- Check database queries.

- Check RLS policies.

- Make sure the application builds successfully.



Do not move on to advanced game systems until this foundation is stable.



The final result should be a working original Nigerian virtual-life game foundation with:



Authentication

→ Character Creation

→ Player Database

→ Virtual Wallet foundation

→ Player Stats

→ Interactive City

→ Locations

→ Travel

→ Profile

→ Inventory foundation

→ Admin foundation



Make the UI feel like a serious commercial game rather than a generic dashboard.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/163d9620-05ad-42f3-a230-9351d41620e0).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
