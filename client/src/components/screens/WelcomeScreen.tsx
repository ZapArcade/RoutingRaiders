import { useSpaceInvaders } from "@/lib/stores/useSpaceInvaders";
import { useAudioManager } from "@/lib/stores/useAudioManager";
import { Smartphone, Keyboard, Gamepad2, Zap, Target, Heart, Volume2 } from "lucide-react";

export function WelcomeScreen() {
  const { userName, initializeGame } = useSpaceInvaders();
  const { initAudio, startBackgroundMusic, isMuted, toggleMute } = useAudioManager();

  const handleStartGame = () => {
    initAudio();
    startBackgroundMusic();
    initializeGame();
  };

  return (
    <div className="min-h-screen bg-black flex items-center justify-center p-4">
      <div className="w-full max-w-2xl">
        <div className="text-center mb-6">
          <h1 className="text-4xl font-bold text-green-400 mb-2 font-mono">
            ⚡ BITCOIN SPACE INVADERS ⚡
          </h1>
          <p className="text-gray-400">
            Welcome, <span className="text-yellow-400 font-bold">{userName}</span>!
          </p>
        </div>

        <div className="bg-gray-900 border border-green-500 rounded-lg p-6 mb-6">
          <h2 className="text-xl font-bold text-green-400 mb-4 flex items-center gap-2">
            <Keyboard size={24} />
            Controls
          </h2>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-black/50 border border-gray-700 rounded-lg p-4">
              <div className="flex items-center gap-2 text-purple-400 mb-2">
                <Keyboard size={20} />
                <span className="font-bold">Keyboard</span>
              </div>
              <ul className="text-gray-300 text-sm space-y-1">
                <li>← → Arrow keys to move</li>
                <li>SPACE to shoot</li>
                <li>ESC to pause</li>
              </ul>
            </div>
            
            <div className="bg-black/50 border border-gray-700 rounded-lg p-4">
              <div className="flex items-center gap-2 text-blue-400 mb-2">
                <Smartphone size={20} />
                <span className="font-bold">Mobile</span>
              </div>
              <ul className="text-gray-300 text-sm space-y-1">
                <li>Swipe left/right to move</li>
                <li>Tap to shoot</li>
              </ul>
            </div>
            
            <div className="bg-black/50 border border-gray-700 rounded-lg p-4">
              <div className="flex items-center gap-2 text-orange-400 mb-2">
                <Gamepad2 size={20} />
                <span className="font-bold">Controller</span>
              </div>
              <ul className="text-gray-300 text-sm space-y-1">
                <li>Left stick to move</li>
                <li>A/X button to shoot</li>
              </ul>
            </div>
          </div>
        </div>

        <div className="bg-gray-900 border border-yellow-500 rounded-lg p-6 mb-6">
          <h2 className="text-xl font-bold text-yellow-400 mb-4 flex items-center gap-2">
            <Zap size={24} />
            Lightning Channel Rules
          </h2>
          
          <div className="space-y-4">
            <div className="flex items-start gap-3">
              <div className="bg-cyan-500/20 p-2 rounded-lg">
                <Target className="text-cyan-400" size={20} />
              </div>
              <div>
                <h3 className="text-cyan-400 font-bold">Your Shots (Outgoing)</h3>
                <p className="text-gray-300 text-sm">
                  Each shot costs 6 sats from your outgoing capacity.
                  When outgoing reaches 0, you can't shoot until enemies fire back!
                </p>
              </div>
            </div>
            
            <div className="flex items-start gap-3">
              <div className="bg-orange-500/20 p-2 rounded-lg">
                <Zap className="text-orange-400" size={20} />
              </div>
              <div>
                <h3 className="text-orange-400 font-bold">Enemy Shots (Incoming)</h3>
                <p className="text-gray-300 text-sm">
                  Enemy shots use their incoming capacity.
                  This rebalances sats back to your outgoing capacity!
                </p>
              </div>
            </div>
            
            <div className="flex items-start gap-3">
              <div className="bg-green-500/20 p-2 rounded-lg">
                <Heart className="text-green-400" size={20} />
              </div>
              <div>
                <h3 className="text-green-400 font-bold">Wave Reset</h3>
                <p className="text-gray-300 text-sm">
                  Channel resets to 25/25 after each wave. Complete waves quickly to maintain balance!
                </p>
              </div>
            </div>
          </div>
          
          <div className="mt-4 bg-red-900/30 border border-red-500 rounded-lg p-3">
            <p className="text-red-400 text-sm font-bold">⚠️ Strategic Tip:</p>
            <p className="text-gray-300 text-sm">
              Don't spam shots! Let enemies fire occasionally to rebalance your channel.
              Running out of outgoing capacity leaves you defenseless!
            </p>
          </div>
        </div>

        <div className="bg-gray-900 border border-purple-500 rounded-lg p-6 mb-6">
          <h2 className="text-xl font-bold text-purple-400 mb-4">Game Rules</h2>
          <ul className="text-gray-300 space-y-2 text-sm">
            <li>• Destroy all aliens to complete a wave</li>
            <li>• Each new wave starts lower and moves faster</li>
            <li>• Aliens speed up as their numbers decrease</li>
            <li>• You have 3 lives - game over when all are lost</li>
            <li>• Aliens reaching the bottom costs you a life</li>
            <li>• Your score is submitted to the Gamestr leaderboard!</li>
          </ul>
        </div>

        <div className="flex flex-col gap-4">
          <button
            onClick={handleStartGame}
            className="w-full bg-green-500 hover:bg-green-400 text-black font-bold py-4 px-6 rounded-lg text-xl flex items-center justify-center gap-2 transition-all transform hover:scale-105"
          >
            <Zap size={24} />
            START GAME
          </button>
          
          <button
            onClick={toggleMute}
            className="w-full bg-gray-800 hover:bg-gray-700 text-gray-300 py-2 px-4 rounded-lg flex items-center justify-center gap-2 transition-colors"
          >
            <Volume2 size={20} />
            {isMuted ? "Sound: OFF" : "Sound: ON"}
          </button>
        </div>
      </div>
    </div>
  );
}
