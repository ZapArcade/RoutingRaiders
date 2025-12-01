import { create } from "zustand";
import { Howl, Howler } from "howler";

interface AudioManagerState {
  isMuted: boolean;
  backgroundMusic: Howl | null;
  shootSound: Howl | null;
  explosionSound: Howl | null;
  playerHitSound: Howl | null;
  gameOverSound: Howl | null;
  levelUpSound: Howl | null;
  
  initAudio: () => void;
  toggleMute: () => void;
  playShoot: () => void;
  playExplosion: () => void;
  playPlayerHit: () => void;
  playGameOver: () => void;
  playLevelUp: () => void;
  startBackgroundMusic: () => void;
  stopBackgroundMusic: () => void;
}

export const useAudioManager = create<AudioManagerState>((set, get) => ({
  isMuted: false,
  backgroundMusic: null,
  shootSound: null,
  explosionSound: null,
  playerHitSound: null,
  gameOverSound: null,
  levelUpSound: null,
  
  initAudio: () => {
    const backgroundMusic = new Howl({
      src: ["/sounds/background.mp3"],
      loop: true,
      volume: 0.3,
      html5: true,
    });
    
    const shootSound = new Howl({
      src: ["/sounds/hit.mp3"],
      volume: 0.4,
      rate: 2.0,
    });
    
    const explosionSound = new Howl({
      src: ["/sounds/hit.mp3"],
      volume: 0.5,
      rate: 0.8,
    });
    
    const playerHitSound = new Howl({
      src: ["/sounds/hit.mp3"],
      volume: 0.6,
      rate: 0.5,
    });
    
    const gameOverSound = new Howl({
      src: ["/sounds/hit.mp3"],
      volume: 0.7,
      rate: 0.3,
    });
    
    const levelUpSound = new Howl({
      src: ["/sounds/success.mp3"],
      volume: 0.6,
    });
    
    set({
      backgroundMusic,
      shootSound,
      explosionSound,
      playerHitSound,
      gameOverSound,
      levelUpSound,
    });
  },
  
  toggleMute: () => {
    const { isMuted } = get();
    const newMuted = !isMuted;
    Howler.mute(newMuted);
    set({ isMuted: newMuted });
  },
  
  playShoot: () => {
    const { shootSound, isMuted } = get();
    if (shootSound && !isMuted) {
      shootSound.play();
    }
  },
  
  playExplosion: () => {
    const { explosionSound, isMuted } = get();
    if (explosionSound && !isMuted) {
      explosionSound.play();
    }
  },
  
  playPlayerHit: () => {
    const { playerHitSound, isMuted } = get();
    if (playerHitSound && !isMuted) {
      playerHitSound.play();
    }
  },
  
  playGameOver: () => {
    const { gameOverSound, isMuted, backgroundMusic } = get();
    if (backgroundMusic) {
      backgroundMusic.stop();
    }
    if (gameOverSound && !isMuted) {
      gameOverSound.play();
    }
  },
  
  playLevelUp: () => {
    const { levelUpSound, isMuted } = get();
    if (levelUpSound && !isMuted) {
      levelUpSound.play();
    }
  },
  
  startBackgroundMusic: () => {
    const { backgroundMusic, isMuted } = get();
    if (backgroundMusic && !isMuted) {
      backgroundMusic.play();
    }
  },
  
  stopBackgroundMusic: () => {
    const { backgroundMusic } = get();
    if (backgroundMusic) {
      backgroundMusic.stop();
    }
  },
}));
