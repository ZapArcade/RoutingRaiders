import { useEffect, useRef, useCallback } from "react";
import { useSpaceInvaders } from "@/lib/stores/useSpaceInvaders";
import { useAudioManager } from "@/lib/stores/useAudioManager";

const GAME_WIDTH = 1200;
const GAME_HEIGHT = 900;
const PLAYER_WIDTH = 50;
const PLAYER_HEIGHT = 30;
const BULLET_WIDTH = 4;
const BULLET_HEIGHT = 15;
const ALIEN_WIDTH = 40;
const ALIEN_HEIGHT = 30;
const PLAYER_SPEED = 8;
const BULLET_SPEED = 10;
const ALIEN_BULLET_SPEED = 5;

export function SpaceInvadersGame() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameLoopRef = useRef<number>();
  const keysPressed = useRef<Set<string>>(new Set());
  const lastPlayerShot = useRef<number>(0);
  const lastGamepadShot = useRef<number>(0);
  const touchStartX = useRef<number | null>(null);
  const animationTime = useRef<number>(0);
  const explosions = useRef<Array<{ x: number; y: number; startTime: number }>>([]);
  
  const { playShoot, playExplosion, playPlayerHit, playLevelUp } = useAudioManager();

  const shoot = useCallback(() => {
    const now = Date.now();
    if (now - lastPlayerShot.current < 300) return;
    
    const state = useSpaceInvaders.getState();
    if (state.phase !== "playing") return;
    
    if (state.playerShoot()) {
      lastPlayerShot.current = now;
      const bullet = {
        id: `player-bullet-${now}`,
        x: state.player.x,
        y: GAME_HEIGHT - 80,
        isPlayerBullet: true,
      };
      state.addBullet(bullet);
      playShoot();
    }
  }, [playShoot]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const state = useSpaceInvaders.getState();
      
      keysPressed.current.add(e.code);
      
      if (e.code === "Space" && state.phase === "playing") {
        e.preventDefault();
        shoot();
      }
      
      if (e.code === "Escape" && (state.phase === "playing" || state.phase === "paused")) {
        state.setPhase(state.phase === "paused" ? "playing" : "paused");
      }
    };
    
    const handleKeyUp = (e: KeyboardEvent) => {
      keysPressed.current.delete(e.code);
    };
    
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
    };
  }, [shoot]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const handleTouchStart = (e: TouchEvent) => {
      const state = useSpaceInvaders.getState();
      if (state.phase !== "playing") return;
      
      e.preventDefault();
      touchStartX.current = e.touches[0].clientX;
    };
    
    const handleTouchMove = (e: TouchEvent) => {
      const state = useSpaceInvaders.getState();
      if (state.phase !== "playing") return;
      if (touchStartX.current === null) return;
      
      e.preventDefault();
      const currentX = e.touches[0].clientX;
      const diff = currentX - touchStartX.current;
      const rect = canvas.getBoundingClientRect();
      const scaleX = GAME_WIDTH / rect.width;
      
      const newX = Math.max(
        PLAYER_WIDTH / 2,
        Math.min(GAME_WIDTH - PLAYER_WIDTH / 2, state.player.x + diff * scaleX * 0.5)
      );
      state.setPlayer({ x: newX });
      touchStartX.current = currentX;
    };
    
    const handleTouchEnd = (e: TouchEvent) => {
      const state = useSpaceInvaders.getState();
      if (state.phase !== "playing") return;
      
      e.preventDefault();
      if (e.changedTouches.length > 0) {
        shoot();
      }
      touchStartX.current = null;
    };
    
    canvas.addEventListener("touchstart", handleTouchStart, { passive: false });
    canvas.addEventListener("touchmove", handleTouchMove, { passive: false });
    canvas.addEventListener("touchend", handleTouchEnd, { passive: false });
    
    return () => {
      canvas.removeEventListener("touchstart", handleTouchStart);
      canvas.removeEventListener("touchmove", handleTouchMove);
      canvas.removeEventListener("touchend", handleTouchEnd);
    };
  }, [shoot]);

  useEffect(() => {
    let gamepadIndex: number | null = null;
    
    const handleGamepadConnected = (e: GamepadEvent) => {
      gamepadIndex = e.gamepad.index;
      console.log("Gamepad connected:", e.gamepad.id);
    };
    
    const handleGamepadDisconnected = () => {
      gamepadIndex = null;
      console.log("Gamepad disconnected");
    };
    
    window.addEventListener("gamepadconnected", handleGamepadConnected);
    window.addEventListener("gamepaddisconnected", handleGamepadDisconnected);
    
    const pollGamepad = () => {
      if (gamepadIndex === null) return;
      
      const state = useSpaceInvaders.getState();
      if (state.phase !== "playing") return;
      
      const gamepads = navigator.getGamepads();
      const gamepad = gamepads[gamepadIndex];
      if (!gamepad) return;
      
      const leftStick = gamepad.axes[0];
      if (Math.abs(leftStick) > 0.1) {
        const newX = Math.max(
          PLAYER_WIDTH / 2,
          Math.min(GAME_WIDTH - PLAYER_WIDTH / 2, state.player.x + leftStick * PLAYER_SPEED)
        );
        state.setPlayer({ x: newX });
      }
      
      const now = Date.now();
      if ((gamepad.buttons[0].pressed || gamepad.buttons[2].pressed) && now - lastGamepadShot.current > 300) {
        lastGamepadShot.current = now;
        shoot();
      }
    };
    
    const gamepadLoop = setInterval(pollGamepad, 16);
    
    return () => {
      window.removeEventListener("gamepadconnected", handleGamepadConnected);
      window.removeEventListener("gamepaddisconnected", handleGamepadDisconnected);
      clearInterval(gamepadLoop);
    };
  }, [shoot]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    
    const gameLoop = () => {
      const state = useSpaceInvaders.getState();
      const now = Date.now();
      
      if (state.phase !== "playing") {
        ctx.fillStyle = "#000000";
        ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
        
        ctx.fillStyle = "#00FF00";
        ctx.font = "24px monospace";
        ctx.textAlign = "center";
        
        if (state.phase === "paused") {
          ctx.fillText("PAUSED", GAME_WIDTH / 2, GAME_HEIGHT / 2);
          ctx.font = "16px monospace";
          ctx.fillText("Press ESC to resume", GAME_WIDTH / 2, GAME_HEIGHT / 2 + 30);
        }
        
        gameLoopRef.current = requestAnimationFrame(gameLoop);
        return;
      }
      
      animationTime.current += 1;
      
      if (keysPressed.current.has("ArrowLeft") || keysPressed.current.has("KeyA")) {
        const newX = Math.max(PLAYER_WIDTH / 2, state.player.x - PLAYER_SPEED);
        state.setPlayer({ x: newX });
      }
      if (keysPressed.current.has("ArrowRight") || keysPressed.current.has("KeyD")) {
        const newX = Math.min(GAME_WIDTH - PLAYER_WIDTH / 2, state.player.x + PLAYER_SPEED);
        state.setPlayer({ x: newX });
      }
      
      const updatedBullets = state.bullets.map((bullet) => ({
        ...bullet,
        y: bullet.isPlayerBullet ? bullet.y - BULLET_SPEED : bullet.y + ALIEN_BULLET_SPEED,
      })).filter((bullet) => bullet.y > 0 && bullet.y < GAME_HEIGHT);
      
      const hitBulletIds: Set<string> = new Set();
      const killedAlienIds: Set<string> = new Set();
      let scoreToAdd = 0;
      let playerHit = false;
      
      for (const bullet of updatedBullets) {
        if (hitBulletIds.has(bullet.id)) continue;
        
        if (bullet.isPlayerBullet) {
          for (const alien of state.aliens) {
            if (!alien.alive || killedAlienIds.has(alien.id)) continue;
            
            if (
              bullet.x > alien.x - ALIEN_WIDTH / 2 &&
              bullet.x < alien.x + ALIEN_WIDTH / 2 &&
              bullet.y > alien.y - ALIEN_HEIGHT / 2 &&
              bullet.y < alien.y + ALIEN_HEIGHT / 2
            ) {
              killedAlienIds.add(alien.id);
              hitBulletIds.add(bullet.id);
              scoreToAdd += alien.type === 3 ? 30 : alien.type === 2 ? 20 : 10;
              playExplosion();
              break;
            }
          }
        } else {
          const playerX = state.player.x;
          if (
            bullet.x > playerX - PLAYER_WIDTH / 2 &&
            bullet.x < playerX + PLAYER_WIDTH / 2 &&
            bullet.y > GAME_HEIGHT - 70 - PLAYER_HEIGHT / 2 &&
            bullet.y < GAME_HEIGHT - 70 + PLAYER_HEIGHT / 2
          ) {
            hitBulletIds.add(bullet.id);
            playerHit = true;
          }
        }
      }
      
      if (playerHit) {
        playPlayerHit();
        playExplosion();
        explosions.current.push({
          x: state.player.x,
          y: GAME_HEIGHT - 70,
          startTime: now,
        });
        state.loseLife();
        gameLoopRef.current = requestAnimationFrame(gameLoop);
        return;
      }
      
      if (scoreToAdd > 0) {
        state.addScore(scoreToAdd);
      }
      
      const newAliens = state.aliens.map((alien) => ({
        ...alien,
        alive: alien.alive && !killedAlienIds.has(alien.id),
      }));
      
      const finalBullets = updatedBullets.filter((b) => !hitBulletIds.has(b.id));
      state.setBullets(finalBullets);
      
      const livingAliens = newAliens.filter((a) => a.alive);
      
      if (livingAliens.length === 0) {
        playLevelUp();
        state.nextWave();
        gameLoopRef.current = requestAnimationFrame(gameLoop);
        return;
      }
      
      let needsToDropAndReverse = false;
      const movedAliens = newAliens.map((alien) => {
        if (!alien.alive) return alien;
        
        const newX = alien.x + state.alienDirection * state.alienSpeed;
        
        if (newX <= ALIEN_WIDTH / 2 || newX >= GAME_WIDTH - ALIEN_WIDTH / 2) {
          needsToDropAndReverse = true;
        }
        
        return { ...alien, x: newX };
      });
      
      if (needsToDropAndReverse) {
        const droppedAliens = movedAliens.map((alien) => ({
          ...alien,
          x: alien.x - state.alienDirection * state.alienSpeed,
          y: alien.alive ? alien.y + 20 : alien.y,
        }));
        state.setAliens(droppedAliens);
        state.setAlienDirection(-state.alienDirection);
        
        const lowestAlien = droppedAliens.reduce(
          (lowest, alien) => (alien.alive && alien.y > lowest ? alien.y : lowest),
          0
        );
        if (lowestAlien >= GAME_HEIGHT - 100) {
          playPlayerHit();
          state.loseLife();
          gameLoopRef.current = requestAnimationFrame(gameLoop);
          return;
        }
      } else {
        state.setAliens(movedAliens);
      }
      
      const shootInterval = Math.max(300, 1500 - (55 - livingAliens.length) * 30 - state.level * 100);
      
      if (now - state.lastAlienShot > shootInterval && state.channel.incoming >= 1) {
        const columns = new Map<number, typeof livingAliens[0]>();
        
        for (const alien of livingAliens) {
          const col = Math.round(alien.x / 50);
          if (!columns.has(col) || alien.y > columns.get(col)!.y) {
            columns.set(col, alien);
          }
        }
        
        const bottomAliens = Array.from(columns.values());
        
        if (bottomAliens.length > 0) {
          const shooter = bottomAliens[Math.floor(Math.random() * bottomAliens.length)];
          const newBullet = {
            id: `alien-bullet-${now}`,
            x: shooter.x,
            y: shooter.y + ALIEN_HEIGHT / 2,
            isPlayerBullet: false,
          };
          state.addBullet(newBullet);
          state.enemyShoot();
          state.setLastAlienShot(now);
        }
      }
      
      ctx.fillStyle = "#000000";
      ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
      
      for (let i = 0; i < 50; i++) {
        const starX = (i * 137 + animationTime.current * 0.1) % GAME_WIDTH;
        const starY = (i * 97) % GAME_HEIGHT;
        ctx.fillStyle = `rgba(255, 255, 255, ${0.3 + (i % 3) * 0.2})`;
        ctx.fillRect(starX, starY, 2, 2);
      }
      
      // Draw explosions
      explosions.current = explosions.current.filter(exp => {
        const age = now - exp.startTime;
        if (age > 400) return false;
        
        const progress = age / 400;
        const size = 60 * (1 - progress);
        const alpha = 1 - progress;
        
        // Outer ring (orange)
        ctx.fillStyle = `rgba(255, 165, 0, ${alpha * 0.8})`;
        ctx.beginPath();
        ctx.arc(exp.x, exp.y, size, 0, Math.PI * 2);
        ctx.fill();
        
        // Inner ring (yellow)
        ctx.fillStyle = `rgba(255, 255, 0, ${alpha * 0.6})`;
        ctx.beginPath();
        ctx.arc(exp.x, exp.y, size * 0.6, 0, Math.PI * 2);
        ctx.fill();
        
        // Center (white)
        ctx.fillStyle = `rgba(255, 255, 255, ${alpha * 0.4})`;
        ctx.beginPath();
        ctx.arc(exp.x, exp.y, size * 0.3, 0, Math.PI * 2);
        ctx.fill();
        
        return true;
      });
      
      const currentPlayer = useSpaceInvaders.getState().player;
      ctx.fillStyle = "#00FF00";
      ctx.beginPath();
      ctx.moveTo(currentPlayer.x, GAME_HEIGHT - 70 - PLAYER_HEIGHT / 2);
      ctx.lineTo(currentPlayer.x - PLAYER_WIDTH / 2 + 3, GAME_HEIGHT - 70 + PLAYER_HEIGHT / 2);
      ctx.lineTo(currentPlayer.x + PLAYER_WIDTH / 2 - 3, GAME_HEIGHT - 70 + PLAYER_HEIGHT / 2);
      ctx.closePath();
      ctx.fill();
      
      ctx.fillStyle = "#00FF00";
      ctx.fillRect(currentPlayer.x - 3, GAME_HEIGHT - 70 - PLAYER_HEIGHT / 2 - 10, 6, 10);
      
      const currentAliens = useSpaceInvaders.getState().aliens;
      for (const alien of currentAliens) {
        if (!alien.alive) continue;
        
        const colors = ["#FF0000", "#FFFF00", "#FF00FF"];
        ctx.fillStyle = colors[alien.type - 1] || "#FFFFFF";
        
        const wobble = Math.sin(animationTime.current * 0.1 + alien.x * 0.1) * 2;
        
        ctx.beginPath();
        ctx.arc(alien.x, alien.y + wobble, ALIEN_WIDTH / 2.5, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.fillStyle = "#000000";
        ctx.fillRect(alien.x - 8, alien.y - 5 + wobble, 5, 5);
        ctx.fillRect(alien.x + 3, alien.y - 5 + wobble, 5, 5);
        
        const legOffset = Math.sin(animationTime.current * 0.2) * 3;
        ctx.fillStyle = colors[alien.type - 1] || "#FFFFFF";
        ctx.fillRect(alien.x - 12, alien.y + 10 + wobble + legOffset, 4, 8);
        ctx.fillRect(alien.x + 8, alien.y + 10 + wobble - legOffset, 4, 8);
      }
      
      const currentBullets = useSpaceInvaders.getState().bullets;
      for (const bullet of currentBullets) {
        if (bullet.isPlayerBullet) {
          ctx.fillStyle = "#00FFFF";
          ctx.shadowColor = "#00FFFF";
          ctx.shadowBlur = 10;
        } else {
          ctx.fillStyle = "#FF6600";
          ctx.shadowColor = "#FF6600";
          ctx.shadowBlur = 10;
        }
        ctx.fillRect(bullet.x - BULLET_WIDTH / 2, bullet.y - BULLET_HEIGHT / 2, BULLET_WIDTH, BULLET_HEIGHT);
        ctx.shadowBlur = 0;
      }
      
      gameLoopRef.current = requestAnimationFrame(gameLoop);
    };
    
    gameLoopRef.current = requestAnimationFrame(gameLoop);
    
    return () => {
      if (gameLoopRef.current) {
        cancelAnimationFrame(gameLoopRef.current);
      }
    };
  }, [playExplosion, playPlayerHit, playLevelUp]);

  return (
    <canvas
      ref={canvasRef}
      width={GAME_WIDTH}
      height={GAME_HEIGHT}
      className="border-2 border-green-500 rounded-lg shadow-2xl shadow-green-500/20 max-w-full"
      style={{
        imageRendering: "pixelated",
        touchAction: "none",
      }}
    />
  );
}
