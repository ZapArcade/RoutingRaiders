import { useState, useEffect } from "react";
import { useSpaceInvaders } from "@/lib/stores/useSpaceInvaders";
import { useAudioManager } from "@/lib/stores/useAudioManager";
import {
  publishScore,
  signEventWithNsec,
  signEventWithExtension,
  RELAYS,
} from "@/lib/nostr";
import { Trophy, RefreshCw, Home, Loader2, Check, Share2 } from "lucide-react";

export function GameOverScreen() {
  const [publishing, setPublishing] = useState(false);
  const [published, setPublished] = useState(false);
  const [publishError, setPublishError] = useState<string | null>(null);
  
  const { score, highScore, level, userPubkey, isAnonymous, initializeGame, setPhase, resetGame } = useSpaceInvaders();
  const { playGameOver, initAudio, startBackgroundMusic } = useAudioManager();
  
  const isNewHighScore = score === highScore && score > 0;

  useEffect(() => {
    playGameOver();
  }, [playGameOver]);

  const handlePublishScore = async () => {
    if (!userPubkey || publishing || published) return;
    
    setPublishing(true);
    setPublishError(null);
    
    try {
      let signEvent: (event: any) => Promise<any>;
      
      if (isAnonymous) {
        setPublishError("Anonymous players cannot publish to leaderboard");
        setPublishing(false);
        return;
      }
      
      const storedNsec = localStorage.getItem("nostr_nsec");
      
      if (storedNsec) {
        signEvent = (event) => signEventWithNsec(event, storedNsec);
      } else if (window.nostr) {
        signEvent = signEventWithExtension;
      } else {
        setPublishError("No signing method available");
        setPublishing(false);
        return;
      }
      
      const eventId = await publishScore(score, level, userPubkey, signEvent);
      
      if (eventId) {
        setPublished(true);
        console.log("Score published with event ID:", eventId);
      } else {
        setPublishError("Failed to publish score");
      }
    } catch (error: any) {
      console.error("Publish error:", error);
      setPublishError(error.message || "Failed to publish score");
    } finally {
      setPublishing(false);
    }
  };

  const handlePlayAgain = () => {
    initAudio();
    startBackgroundMusic();
    initializeGame();
  };

  const handleMainMenu = () => {
    resetGame();
    setPhase("welcome");
  };

  const handleShare = () => {
    const text = `I just scored ${score.toLocaleString()} points on Level ${level} in Bitcoin Space Invaders! ⚡🎮\n\nCan you beat my score?\n\n#BitcoinSpaceInvaders #Nostr #Gaming`;
    
    if (navigator.share) {
      navigator.share({
        title: "Bitcoin Space Invaders Score",
        text,
      }).catch(console.error);
    } else {
      navigator.clipboard.writeText(text);
    }
  };

  return (
    <div className="min-h-screen bg-black flex items-center justify-center p-4">
      <div className="w-full max-w-md text-center">
        <div className="mb-8">
          <h1 className="text-5xl font-bold text-red-500 mb-4 font-mono animate-pulse">
            GAME OVER
          </h1>
          
          {isNewHighScore && (
            <div className="bg-yellow-500/20 border-2 border-yellow-500 rounded-lg p-4 mb-4 animate-bounce">
              <Trophy className="mx-auto text-yellow-400 mb-2" size={40} />
              <p className="text-yellow-400 font-bold text-xl">NEW HIGH SCORE!</p>
            </div>
          )}
        </div>

        <div className="bg-gray-900 border border-gray-700 rounded-lg p-6 mb-6">
          <div className="grid grid-cols-2 gap-4 mb-4">
            <div className="bg-black/50 rounded-lg p-4">
              <p className="text-gray-400 text-sm">FINAL SCORE</p>
              <p className="text-3xl font-bold text-green-400">{score.toLocaleString()}</p>
            </div>
            <div className="bg-black/50 rounded-lg p-4">
              <p className="text-gray-400 text-sm">LEVEL REACHED</p>
              <p className="text-3xl font-bold text-yellow-400">{level}</p>
            </div>
          </div>
          
          <div className="bg-black/50 rounded-lg p-3">
            <p className="text-gray-400 text-sm">HIGH SCORE</p>
            <p className="text-xl font-bold text-purple-400">{highScore.toLocaleString()}</p>
          </div>
        </div>

        {!isAnonymous && userPubkey && (
          <div className="bg-gray-900 border border-purple-500 rounded-lg p-4 mb-6">
            <h3 className="text-purple-400 font-bold mb-3">Gamestr Leaderboard</h3>
            
            {publishError && (
              <div className="bg-red-900/50 border border-red-500 text-red-400 p-2 rounded-lg text-sm mb-3">
                {publishError}
              </div>
            )}
            
            {published ? (
              <div className="flex items-center justify-center gap-2 text-green-400">
                <Check size={20} />
                <span>Score published to Gamestr!</span>
              </div>
            ) : (
              <button
                onClick={handlePublishScore}
                disabled={publishing}
                className="w-full bg-purple-600 hover:bg-purple-500 disabled:bg-purple-800 text-white font-bold py-2 px-4 rounded-lg flex items-center justify-center gap-2 transition-colors"
              >
                {publishing ? (
                  <>
                    <Loader2 className="animate-spin" size={18} />
                    Publishing...
                  </>
                ) : (
                  <>
                    <Trophy size={18} />
                    Publish Score to Leaderboard
                  </>
                )}
              </button>
            )}
          </div>
        )}

        <div className="space-y-3">
          <button
            onClick={handlePlayAgain}
            className="w-full bg-green-500 hover:bg-green-400 text-black font-bold py-3 px-4 rounded-lg flex items-center justify-center gap-2 transition-all transform hover:scale-105"
          >
            <RefreshCw size={20} />
            PLAY AGAIN
          </button>
          
          <button
            onClick={handleShare}
            className="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold py-3 px-4 rounded-lg flex items-center justify-center gap-2 transition-colors"
          >
            <Share2 size={20} />
            SHARE SCORE
          </button>
          
          <button
            onClick={handleMainMenu}
            className="w-full bg-gray-700 hover:bg-gray-600 text-white py-2 px-4 rounded-lg flex items-center justify-center gap-2 transition-colors"
          >
            <Home size={18} />
            Main Menu
          </button>
        </div>

        <div className="mt-8 text-gray-500 text-xs">
          <p>Published to NOSTR relays:</p>
          <p className="font-mono">{RELAYS.slice(0, 2).join(", ")}</p>
        </div>
      </div>
    </div>
  );
}
