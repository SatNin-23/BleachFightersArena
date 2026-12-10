# Bleach Fighters Arena

An unofficial, non-commercial 2D pixel-art fighting game in the browser inspired by *Bleach*, built with React, TypeScript, HTML5 Canvas, Express + WebSockets, and Firebase.

**Play Online:** https://bleachfightersarena.ai.studio/

## Screenshots

### Title Screen
![Title Screen](screenshots/01-title-screen.png)

### Character Select (35 Fighters)
![Character Select](screenshots/02-character-select.png)

### Stage Select (14 Stages)
![Stage Select](screenshots/03-stage-select.png)

### Battle Arena
![Battle Arena](screenshots/04-battle-arena.png)

## Features

- **35 Playable Fighters** across four factions (*Soul Society*, *Substitute & Allies*, *Hueco Mundo*, and *Wandenreich*), each with custom pixel-art rigs, portraits, voice clips, specials, and Shikai/Bankai/Resurrección ultimates.
- **14 Stages** including Karakura Town, Soul Society (Seireitei), Sokyoku Hill, Hueco Mundo, Las Noches, Fake Karakura Town, Dangai, Wahrwelt, Urahara's Shop, Muken, Ichigo's Inner World, Silbern, Soul King Palace, and Rukongai.
- **Multiple Game Modes**:
  - **Arcade** (Normal & Hardcore ladders)
  - **VS CPU** (Easy, Medium, Hard, Expert)
  - **Local 2P Versus** (shared keyboard or gamepads)
  - **Training Mode** (practice combos with optional hitbox/frame-data overlays)
  - **Online Multiplayer** (WebSocket lobbies with room codes, quick match queue, and spectator support, backed by Firebase Auth & Firestore leaderboards/match history)
- **Retro Arcade Presentation**: Optional CRT curvature & scanline passes, bilingual EN/FR UI, QWERTY/AZERTY support, in-game Move List & Controls modals.

## Controls

| Action | Player 1 | Player 2 |
| --- | --- | --- |
| Move / Jump / Crouch | `W A S D` (or `Z Q S D`) | `Arrow Keys` |
| Light Attack | `C` | `J` |
| Heavy Attack | `V` | `K` |
| Dash / Shunpo | `B` | `L` |
| Special / Power | `F` | `U` |
| Ultimate 1 | `G` | `I` |
| Ultimate 2 | `H` | `O` |

Gamepads are also supported for both Player 1 and Player 2.

## Run Locally

**Prerequisites:** Node.js (v18+ recommended) and npm.

1. Install dependencies:
   ```bash
   npm install
   ```
2. (Optional) Copy `.env.example` to `.env` and configure environment variables if needed.
3. Start the development server (Express + Vite + WebSocket server):
   ```bash
   npm run dev
   ```
4. Open `http://localhost:3000` in your browser.

### Other Scripts

- `npm run build` — Build the production frontend bundle (`dist/`)
- `npm run start` — Run the server (`node server.ts`)
- `npm run lint` — Type-check with `tsc --noEmit`

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, HTML5 Canvas
- **Multiplayer Server:** Node.js, Express, `ws` (WebSockets)
- **Auth & Leaderboard:** Firebase Authentication & Cloud Firestore (`firestore.rules`)

---

*Disclaimer: Unofficial, non-commercial fan project. Bleach © Tite Kubo / Shueisha / TV Tokyo / Pierrot.*
