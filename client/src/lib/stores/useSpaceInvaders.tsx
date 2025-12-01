import { create } from "zustand";
import { subscribeWithSelector } from "zustand/middleware";

export type GamePhase = "auth" | "payment" | "welcome" | "playing" | "paused" | "gameOver";

export interface Bullet {
  id: string;
  x: number;
  y: number;
  isPlayerBullet: boolean;
}

export interface Alien {
  id: string;
  x: number;
  y: number;
  type: number;
  alive: boolean;
}

export interface Player {
  x: number;
  lives: number;
}

export interface Channel {
  outgoing: number;
  incoming: number;
}

interface SpaceInvadersState {
  phase: GamePhase;
  score: number;
  level: number;
  highScore: number;
  
  player: Player;
  aliens: Alien[];
  bullets: Bullet[];
  alienDirection: number;
  alienSpeed: number;
  alienDropAmount: number;
  lastAlienShot: number;
  
  channel: Channel;
  
  userPubkey: string | null;
  userName: string | null;
  isAnonymous: boolean;
  hasPaid: boolean;
  
  setPhase: (phase: GamePhase) => void;
  setScore: (score: number) => void;
  addScore: (points: number) => void;
  setLevel: (level: number) => void;
  
  setPlayer: (player: Partial<Player>) => void;
  setAliens: (aliens: Alien[]) => void;
  setBullets: (bullets: Bullet[]) => void;
  addBullet: (bullet: Bullet) => void;
  removeBullet: (id: string) => void;
  
  setAlienDirection: (dir: number) => void;
  setAlienSpeed: (speed: number) => void;
  setLastAlienShot: (time: number) => void;
  
  setChannel: (channel: Partial<Channel>) => void;
  playerShoot: () => boolean;
  enemyShoot: () => void;
  resetChannelForWave: () => void;
  
  setUserPubkey: (pubkey: string | null) => void;
  setUserName: (name: string | null) => void;
  setIsAnonymous: (isAnonymous: boolean) => void;
  setHasPaid: (hasPaid: boolean) => void;
  
  initializeGame: () => void;
  nextWave: () => void;
  loseLife: () => void;
  resetGame: () => void;
}

const GAME_WIDTH = 1200;
const ALIEN_ROWS = 5;
const ALIEN_COLS = 11;
const ALIEN_SPACING_X = 50;
const ALIEN_SPACING_Y = 40;
const ALIEN_START_X = 100;
const ALIEN_START_Y = 80;

const createAlienGrid = (waveOffset: number = 0): Alien[] => {
  const aliens: Alien[] = [];
  for (let row = 0; row < ALIEN_ROWS; row++) {
    for (let col = 0; col < ALIEN_COLS; col++) {
      aliens.push({
        id: `alien-${row}-${col}`,
        x: ALIEN_START_X + col * ALIEN_SPACING_X,
        y: ALIEN_START_Y + row * ALIEN_SPACING_Y + waveOffset,
        type: row < 1 ? 3 : row < 3 ? 2 : 1,
        alive: true,
      });
    }
  }
  return aliens;
};

export const useSpaceInvaders = create<SpaceInvadersState>()(
  subscribeWithSelector((set, get) => ({
    phase: "auth",
    score: 0,
    level: 1,
    highScore: parseInt(localStorage.getItem("spaceInvadersHighScore") || "0"),
    
    player: { x: GAME_WIDTH / 2, lives: 3 },
    aliens: [],
    bullets: [],
    alienDirection: 1,
    alienSpeed: 1,
    alienDropAmount: 20,
    lastAlienShot: 0,
    
    channel: { outgoing: 50, incoming: 50 },
    
    userPubkey: null,
    userName: null,
    isAnonymous: false,
    hasPaid: false,
    
    setPhase: (phase) => set({ phase }),
    setScore: (score) => {
      const { highScore } = get();
      if (score > highScore) {
        localStorage.setItem("spaceInvadersHighScore", score.toString());
        set({ score, highScore: score });
      } else {
        set({ score });
      }
    },
    addScore: (points) => {
      const { score, highScore } = get();
      const newScore = score + points;
      if (newScore > highScore) {
        localStorage.setItem("spaceInvadersHighScore", newScore.toString());
        set({ score: newScore, highScore: newScore });
      } else {
        set({ score: newScore });
      }
    },
    setLevel: (level) => set({ level }),
    
    setPlayer: (player) => set((state) => ({ player: { ...state.player, ...player } })),
    setAliens: (aliens) => set({ aliens }),
    setBullets: (bullets) => set({ bullets }),
    addBullet: (bullet) => set((state) => ({ bullets: [...state.bullets, bullet] })),
    removeBullet: (id) => set((state) => ({ bullets: state.bullets.filter((b) => b.id !== id) })),
    
    setAlienDirection: (dir) => set({ alienDirection: dir }),
    setAlienSpeed: (speed) => set({ alienSpeed: speed }),
    setLastAlienShot: (time) => set({ lastAlienShot: time }),
    
    setChannel: (channel) => set((state) => ({ channel: { ...state.channel, ...channel } })),
    
    playerShoot: () => {
      const { channel } = get();
      if (channel.outgoing >= 1) {
        set({
          channel: {
            outgoing: channel.outgoing - 1,
            incoming: channel.incoming + 1,
          },
        });
        return true;
      }
      return false;
    },
    
    enemyShoot: () => {
      const { channel } = get();
      if (channel.incoming >= 1) {
        set({
          channel: {
            incoming: channel.incoming - 1,
            outgoing: channel.outgoing + 1,
          },
        });
      }
    },
    
    resetChannelForWave: () => set({ channel: { outgoing: 50, incoming: 50 } }),
    
    setUserPubkey: (pubkey) => set({ userPubkey: pubkey }),
    setUserName: (name) => set({ userName: name }),
    setIsAnonymous: (isAnonymous) => set({ isAnonymous }),
    setHasPaid: (hasPaid) => set({ hasPaid }),
    
    initializeGame: () => {
      set({
        phase: "playing",
        score: 0,
        level: 1,
        player: { x: GAME_WIDTH / 2, lives: 3 },
        aliens: createAlienGrid(0),
        bullets: [],
        alienDirection: 1,
        alienSpeed: 1,
        lastAlienShot: 0,
        channel: { outgoing: 50, incoming: 50 },
      });
    },
    
    nextWave: () => {
      const { level } = get();
      const newLevel = level + 1;
      const waveOffset = Math.min((newLevel - 1) * 20, 200);
      
      set({
        level: newLevel,
        aliens: createAlienGrid(waveOffset),
        bullets: [],
        alienDirection: 1,
        alienSpeed: 1 + (newLevel - 1) * 0.1,
        lastAlienShot: 0,
        channel: { outgoing: 50, incoming: 50 },
      });
    },
    
    loseLife: () => {
      const { player, score, highScore } = get();
      const newLives = player.lives - 1;
      
      if (newLives <= 0) {
        if (score > highScore) {
          localStorage.setItem("spaceInvadersHighScore", score.toString());
        }
        set({
          player: { ...player, lives: 0 },
          phase: "gameOver",
        });
      } else {
        set({
          player: { ...player, lives: newLives, x: GAME_WIDTH / 2 },
          bullets: [],
        });
      }
    },
    
    resetGame: () => {
      set({
        phase: "welcome",
        score: 0,
        level: 1,
        player: { x: GAME_WIDTH / 2, lives: 3 },
        aliens: [],
        bullets: [],
        alienDirection: 1,
        alienSpeed: 1,
        lastAlienShot: 0,
        channel: { outgoing: 50, incoming: 50 },
      });
    },
  }))
);
