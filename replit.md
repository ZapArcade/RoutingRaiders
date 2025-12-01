# Bitcoin Space Invaders

A faithful Space Invaders replica with an added Lightning Network channel balancing mechanic and NOSTR integration.

## Overview

This game combines the classic arcade gameplay of Space Invaders with Bitcoin Lightning Network concepts:
- **Channel Balancing**: Manage your Lightning channel capacity as you play
- **NOSTR Integration**: Login with NOSTR, publish scores to Gamestr leaderboard
- **Lightning Payments**: Pay 210 sats via WebLN or NWC to start playing

## Recent Changes

- **2024-12-01**: Initial implementation
  - Full Space Invaders gameplay with aliens, player, and bullets
  - Channel balancing mechanic (25/25 capacity, 6 sats per shot)
  - NOSTR authentication (extension, nsec, bunker, anonymous)
  - Lightning payment integration (WebLN, NWC, invoice)
  - Gamestr leaderboard integration (kind 30762 events)
  - Mobile touch controls and gamepad support
  - Sound effects and background music

## Project Architecture

```
client/
├── public/
│   └── sounds/         # Audio files (background.mp3, hit.mp3, success.mp3)
├── src/
│   ├── components/
│   │   ├── game/       # Game components
│   │   │   ├── SpaceInvadersGame.tsx  # Main game canvas
│   │   │   └── GameUI.tsx              # HUD overlay
│   │   ├── screens/    # Screen components
│   │   │   ├── AuthScreen.tsx          # NOSTR login
│   │   │   ├── PaymentScreen.tsx       # Lightning payment
│   │   │   ├── WelcomeScreen.tsx       # Game instructions
│   │   │   └── GameOverScreen.tsx      # Score submission
│   │   └── ui/         # UI components (shadcn/ui)
│   ├── lib/
│   │   ├── stores/     # Zustand stores
│   │   │   ├── useSpaceInvaders.tsx    # Game state
│   │   │   └── useAudioManager.tsx     # Audio management
│   │   ├── nostr.ts    # NOSTR utilities
│   │   ├── lightning.ts # Lightning utilities
│   │   └── utils.ts    # General utilities
│   ├── App.tsx         # Main app component
│   └── main.tsx        # Entry point
server/                 # Express server (for development)
script/
└── build-static.ts     # Static build for GitHub Pages
```

## Game Rules

### Classic Space Invaders
- Destroy all aliens to complete a wave
- Each new wave starts lower and moves faster
- Aliens speed up as their numbers decrease
- You have 3 lives - game over when all are lost
- Aliens reaching the bottom costs you a life

### Channel Balancing (New Mechanic)
- Channel starts at 25/25 (outgoing/incoming)
- Your shots cost 6 sats from outgoing capacity
- Enemy shots cost 6 sats from incoming capacity
- When outgoing reaches 0, you can't shoot
- Channel resets to 25/25 after each wave

### Controls
- **Keyboard**: Left/Right arrows to move, Space to shoot, ESC to pause
- **Mobile**: Swipe left/right to move, tap to shoot
- **Controller**: Left stick to move, A/X to shoot

## User Preferences

- Dark theme throughout for arcade feel
- Green/yellow/orange color scheme for retro aesthetic
- Monospace fonts for score display
- Sound muted by default until user interaction

## Technical Details

### NOSTR Integration
- Uses nostr-tools for key management and event signing
- Supports browser extensions (Alby, nos2x), nsec keys, and bunker
- Publishes scores as kind 30762 events to Gamestr

### Lightning Integration
- WebLN for browser wallet payments
- LNURL-pay for generating invoices
- Payment to mustardmoose1@primal.net (210 sats)

### Static Deployment
The game is fully static and can be deployed to GitHub Pages:
1. Build: `npm run build:static` (creates dist-static/)
2. Deploy the dist-static folder to your gh-pages branch
3. No backend required - all NOSTR/Lightning happens client-side

## Development

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for static deployment
npm run build:static
```
