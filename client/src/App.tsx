import { useEffect } from "react";
import { useSpaceInvaders } from "@/lib/stores/useSpaceInvaders";
import { AuthScreen } from "@/components/screens/AuthScreen";
import { PaymentScreen } from "@/components/screens/PaymentScreen";
import { WelcomeScreen } from "@/components/screens/WelcomeScreen";
import { GameOverScreen } from "@/components/screens/GameOverScreen";
import { SpaceInvadersGame } from "@/components/game/SpaceInvadersGame";
import { GameUI } from "@/components/game/GameUI";
import "@fontsource/inter";

function App() {
  const { phase } = useSpaceInvaders();

  useEffect(() => {
    document.body.style.overflow = "hidden";
    document.body.style.touchAction = "none";
    
    return () => {
      document.body.style.overflow = "";
      document.body.style.touchAction = "";
    };
  }, []);

  if (phase === "auth") {
    return <AuthScreen />;
  }

  if (phase === "payment") {
    return <PaymentScreen />;
  }

  if (phase === "welcome") {
    return <WelcomeScreen />;
  }

  if (phase === "gameOver") {
    return <GameOverScreen />;
  }

  return (
    <div className="w-screen h-screen bg-black flex items-center justify-center overflow-hidden">
      <div className="relative w-full h-full flex items-center justify-center">
        <SpaceInvadersGame />
        <GameUI />
      </div>
    </div>
  );
}

export default App;
