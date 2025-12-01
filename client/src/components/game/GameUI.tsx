import { useSpaceInvaders } from "@/lib/stores/useSpaceInvaders";
import { useAudioManager } from "@/lib/stores/useAudioManager";
import { Volume2, VolumeX, Pause, Play } from "lucide-react";

export function GameUI() {
  const { score, highScore, level, player, channel, phase, setPhase } = useSpaceInvaders();
  const { isMuted, toggleMute } = useAudioManager();

  const outgoingPercent = (channel.outgoing / 50) * 100;
  const incomingPercent = (channel.incoming / 50) * 100;

  return (
    <div className="absolute inset-0 pointer-events-none">
      <div className="absolute top-4 left-4 right-4 flex justify-between items-start pointer-events-auto">
        <div className="bg-black/80 border border-green-500 rounded-lg p-3 text-green-400 font-mono">
          <div className="text-sm opacity-70">SCORE</div>
          <div className="text-2xl font-bold">{score.toLocaleString()}</div>
          <div className="text-xs opacity-50 mt-1">HIGH: {highScore.toLocaleString()}</div>
        </div>
        
        <div className="bg-black/80 border border-yellow-500 rounded-lg p-3 text-yellow-400 font-mono text-center">
          <div className="text-sm opacity-70">WAVE</div>
          <div className="text-2xl font-bold">{level}</div>
        </div>
        
        <div className="flex flex-col gap-2">
          <div className="bg-black/80 border border-red-500 rounded-lg p-3 text-red-400 font-mono">
            <div className="text-sm opacity-70">LIVES</div>
            <div className="text-xl">{"♥".repeat(player.lives)}{"♡".repeat(3 - player.lives)}</div>
          </div>
          
          <div className="flex gap-2">
            <button
              onClick={() => setPhase(phase === "paused" ? "playing" : "paused")}
              className="bg-black/80 border border-blue-500 rounded-lg p-2 text-blue-400 hover:bg-blue-500/20 transition-colors"
            >
              {phase === "paused" ? <Play size={20} /> : <Pause size={20} />}
            </button>
            <button
              onClick={toggleMute}
              className="bg-black/80 border border-purple-500 rounded-lg p-2 text-purple-400 hover:bg-purple-500/20 transition-colors"
            >
              {isMuted ? <VolumeX size={20} /> : <Volume2 size={20} />}
            </button>
          </div>
        </div>
      </div>
      
      <div className="absolute bottom-4 left-4 right-4">
        <div className="bg-black/80 border border-orange-500 rounded-lg p-3">
          <div className="text-center text-orange-400 font-mono text-sm mb-2">LIGHTNING CHANNEL</div>
          <div className="flex gap-4 items-center">
            <div className="flex-1">
              <div className="flex justify-between text-xs text-cyan-400 mb-1">
                <span>OUTGOING (Your Zaps)</span>
                <span>{channel.outgoing}/50</span>
              </div>
              <div className="h-3 bg-gray-800 rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all duration-200 ${
                    channel.outgoing < 10 ? "bg-red-500" : channel.outgoing < 20 ? "bg-yellow-500" : "bg-cyan-500"
                  }`}
                  style={{ width: `${outgoingPercent}%` }}
                />
              </div>
            </div>
            
            <div className="text-2xl text-orange-500">⚡</div>
            
            <div className="flex-1">
              <div className="flex justify-between text-xs text-orange-400 mb-1">
                <span>INCOMING (Enemy Zaps)</span>
                <span>{channel.incoming}/50</span>
              </div>
              <div className="h-3 bg-gray-800 rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all duration-200 ${
                    channel.incoming < 10 ? "bg-red-500" : channel.incoming < 20 ? "bg-yellow-500" : "bg-orange-500"
                  }`}
                  style={{ width: `${incomingPercent}%` }}
                />
              </div>
            </div>
          </div>
          <div className="text-center text-xs text-gray-400 mt-2">
            Your shots use 6 outgoing | Enemy shots use 6 incoming | Channel resets each wave
          </div>
        </div>
      </div>
      
      {phase === "paused" && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/50 pointer-events-auto">
          <div className="bg-black/90 border-2 border-yellow-500 rounded-lg p-8 text-center">
            <h2 className="text-3xl font-bold text-yellow-400 mb-4">PAUSED</h2>
            <p className="text-gray-400 mb-4">Press ESC or click to resume</p>
            <button
              onClick={() => setPhase("playing")}
              className="bg-yellow-500 text-black font-bold px-6 py-2 rounded-lg hover:bg-yellow-400 transition-colors"
            >
              RESUME
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
