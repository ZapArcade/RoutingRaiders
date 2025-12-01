import { useState } from "react";
import { useSpaceInvaders } from "@/lib/stores/useSpaceInvaders";
import {
  loginWithExtension,
  loginWithNsec,
  generateNewAccount,
  generateAnonymousPubkey,
} from "@/lib/nostr";
import { Zap, Key, Globe, UserCircle, Copy, Check, Loader2 } from "lucide-react";

type AuthMode = "select" | "extension" | "nsec" | "bunker" | "signup" | "anonymous";

export function AuthScreen() {
  const [mode, setMode] = useState<AuthMode>("select");
  const [nsecInput, setNsecInput] = useState("");
  const [bunkerInput, setBunkerInput] = useState("");
  const [pseudonym, setPseudonym] = useState("");
  const [newAccount, setNewAccount] = useState<{ nsec: string; npub: string; pubkey: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { setUserPubkey, setUserName, setIsAnonymous, setPhase } = useSpaceInvaders();

  const handleExtensionLogin = async () => {
    setLoading(true);
    setError(null);
    try {
      const user = await loginWithExtension();
      if (user) {
        setUserPubkey(user.pubkey);
        setUserName(user.name || user.npub.substring(0, 12) + "...");
        setIsAnonymous(false);
        setPhase("payment");
      }
    } catch (err: any) {
      setError(err.message || "Failed to connect with extension");
    } finally {
      setLoading(false);
    }
  };

  const handleNsecLogin = async () => {
    if (!nsecInput.trim()) {
      setError("Please enter your private key");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const user = await loginWithNsec(nsecInput);
      if (user) {
        setUserPubkey(user.pubkey);
        setUserName(user.name || user.npub.substring(0, 12) + "...");
        setIsAnonymous(false);
        localStorage.setItem("nostr_nsec", nsecInput);
        setPhase("payment");
      }
    } catch (err: any) {
      setError(err.message || "Invalid private key");
    } finally {
      setLoading(false);
    }
  };

  const handleBunkerLogin = async () => {
    if (!bunkerInput.trim()) {
      setError("Please enter your bunker connection string");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      setError("Bunker connection is not fully implemented yet. Please use another login method.");
    } catch (err: any) {
      setError(err.message || "Failed to connect to bunker");
    } finally {
      setLoading(false);
    }
  };

  const handleSignUp = () => {
    const account = generateNewAccount();
    setNewAccount(account);
  };

  const handleCopyNsec = () => {
    if (newAccount) {
      navigator.clipboard.writeText(newAccount.nsec);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleConfirmSignUp = () => {
    if (newAccount) {
      setUserPubkey(newAccount.pubkey);
      setUserName(newAccount.npub.substring(0, 12) + "...");
      setIsAnonymous(false);
      localStorage.setItem("nostr_nsec", newAccount.nsec);
      setPhase("payment");
    }
  };

  const handleAnonymousPlay = () => {
    if (!pseudonym.trim()) {
      setError("Please enter a pseudonym");
      return;
    }
    const anonPubkey = generateAnonymousPubkey(pseudonym);
    setUserPubkey(anonPubkey);
    setUserName(pseudonym);
    setIsAnonymous(true);
    setPhase("payment");
  };

  return (
    <div className="min-h-screen bg-black flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-green-400 mb-2 font-mono">
            ⚡ BITCOIN SPACE INVADERS ⚡
          </h1>
          <p className="text-gray-400">Defend Earth. Balance your channel. Stack sats.</p>
        </div>

        {mode === "select" && (
          <div className="bg-gray-900 border border-gray-700 rounded-lg p-6 space-y-4">
            <h2 className="text-xl font-bold text-white text-center mb-4">Connect with NOSTR</h2>
            
            <button
              onClick={() => setMode("extension")}
              className="w-full bg-purple-600 hover:bg-purple-500 text-white font-bold py-3 px-4 rounded-lg flex items-center justify-center gap-2 transition-colors"
            >
              <Globe size={20} />
              Browser Extension (Alby, nos2x)
            </button>
            
            <button
              onClick={() => setMode("nsec")}
              className="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold py-3 px-4 rounded-lg flex items-center justify-center gap-2 transition-colors"
            >
              <Key size={20} />
              Private Key (nsec)
            </button>
            
            <button
              onClick={() => setMode("bunker")}
              className="w-full bg-orange-600 hover:bg-orange-500 text-white font-bold py-3 px-4 rounded-lg flex items-center justify-center gap-2 transition-colors"
            >
              <Zap size={20} />
              NOSTR Bunker
            </button>
            
            <div className="relative py-2">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gray-600"></div>
              </div>
              <div className="relative flex justify-center">
                <span className="bg-gray-900 px-4 text-gray-400 text-sm">or</span>
              </div>
            </div>
            
            <button
              onClick={() => setMode("signup")}
              className="w-full bg-green-600 hover:bg-green-500 text-white font-bold py-3 px-4 rounded-lg flex items-center justify-center gap-2 transition-colors"
            >
              <UserCircle size={20} />
              New to NOSTR? Sign Up
            </button>
            
            <button
              onClick={() => setMode("anonymous")}
              className="w-full bg-gray-700 hover:bg-gray-600 text-white font-bold py-3 px-4 rounded-lg flex items-center justify-center gap-2 transition-colors"
            >
              <UserCircle size={20} />
              Play Anonymously
            </button>
          </div>
        )}

        {mode === "extension" && (
          <div className="bg-gray-900 border border-gray-700 rounded-lg p-6 space-y-4">
            <h2 className="text-xl font-bold text-white text-center mb-4">Browser Extension Login</h2>
            <p className="text-gray-400 text-center text-sm">
              Make sure you have a NOSTR extension installed (like Alby or nos2x)
            </p>
            
            {error && (
              <div className="bg-red-900/50 border border-red-500 text-red-400 p-3 rounded-lg text-sm">
                {error}
              </div>
            )}
            
            <button
              onClick={handleExtensionLogin}
              disabled={loading}
              className="w-full bg-purple-600 hover:bg-purple-500 disabled:bg-purple-800 text-white font-bold py-3 px-4 rounded-lg flex items-center justify-center gap-2 transition-colors"
            >
              {loading ? <Loader2 className="animate-spin" size={20} /> : <Globe size={20} />}
              {loading ? "Connecting..." : "Connect Extension"}
            </button>
            
            <button
              onClick={() => { setMode("select"); setError(null); }}
              className="w-full bg-gray-700 hover:bg-gray-600 text-white py-2 px-4 rounded-lg transition-colors"
            >
              Back
            </button>
          </div>
        )}

        {mode === "nsec" && (
          <div className="bg-gray-900 border border-gray-700 rounded-lg p-6 space-y-4">
            <h2 className="text-xl font-bold text-white text-center mb-4">Login with Private Key</h2>
            <p className="text-gray-400 text-center text-sm">
              Enter your NOSTR private key (nsec or hex format)
            </p>
            
            {error && (
              <div className="bg-red-900/50 border border-red-500 text-red-400 p-3 rounded-lg text-sm">
                {error}
              </div>
            )}
            
            <input
              type="password"
              value={nsecInput}
              onChange={(e) => setNsecInput(e.target.value)}
              placeholder="nsec1... or hex private key"
              className="w-full bg-gray-800 border border-gray-600 rounded-lg px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-blue-500"
            />
            
            <button
              onClick={handleNsecLogin}
              disabled={loading}
              className="w-full bg-blue-600 hover:bg-blue-500 disabled:bg-blue-800 text-white font-bold py-3 px-4 rounded-lg flex items-center justify-center gap-2 transition-colors"
            >
              {loading ? <Loader2 className="animate-spin" size={20} /> : <Key size={20} />}
              {loading ? "Logging in..." : "Login"}
            </button>
            
            <button
              onClick={() => { setMode("select"); setError(null); setNsecInput(""); }}
              className="w-full bg-gray-700 hover:bg-gray-600 text-white py-2 px-4 rounded-lg transition-colors"
            >
              Back
            </button>
          </div>
        )}

        {mode === "bunker" && (
          <div className="bg-gray-900 border border-gray-700 rounded-lg p-6 space-y-4">
            <h2 className="text-xl font-bold text-white text-center mb-4">NOSTR Bunker Login</h2>
            <p className="text-gray-400 text-center text-sm">
              Enter your bunker connection string (bunker://...)
            </p>
            
            {error && (
              <div className="bg-red-900/50 border border-red-500 text-red-400 p-3 rounded-lg text-sm">
                {error}
              </div>
            )}
            
            <input
              type="text"
              value={bunkerInput}
              onChange={(e) => setBunkerInput(e.target.value)}
              placeholder="bunker://..."
              className="w-full bg-gray-800 border border-gray-600 rounded-lg px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-orange-500"
            />
            
            <button
              onClick={handleBunkerLogin}
              disabled={loading}
              className="w-full bg-orange-600 hover:bg-orange-500 disabled:bg-orange-800 text-white font-bold py-3 px-4 rounded-lg flex items-center justify-center gap-2 transition-colors"
            >
              {loading ? <Loader2 className="animate-spin" size={20} /> : <Zap size={20} />}
              {loading ? "Connecting..." : "Connect Bunker"}
            </button>
            
            <button
              onClick={() => { setMode("select"); setError(null); setBunkerInput(""); }}
              className="w-full bg-gray-700 hover:bg-gray-600 text-white py-2 px-4 rounded-lg transition-colors"
            >
              Back
            </button>
          </div>
        )}

        {mode === "signup" && (
          <div className="bg-gray-900 border border-gray-700 rounded-lg p-6 space-y-4">
            <h2 className="text-xl font-bold text-white text-center mb-4">Create NOSTR Account</h2>
            
            {!newAccount ? (
              <>
                <p className="text-gray-400 text-center text-sm">
                  Generate a new NOSTR keypair to get started
                </p>
                <button
                  onClick={handleSignUp}
                  className="w-full bg-green-600 hover:bg-green-500 text-white font-bold py-3 px-4 rounded-lg flex items-center justify-center gap-2 transition-colors"
                >
                  <Key size={20} />
                  Generate New Keys
                </button>
              </>
            ) : (
              <>
                <div className="bg-yellow-900/30 border border-yellow-500 p-4 rounded-lg">
                  <p className="text-yellow-400 text-sm font-bold mb-2">⚠️ IMPORTANT: Save your private key!</p>
                  <p className="text-yellow-200 text-xs">
                    Your private key is the only way to access your account. Store it securely and never share it.
                  </p>
                </div>
                
                <div className="space-y-2">
                  <label className="text-gray-400 text-sm">Your Private Key (nsec):</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newAccount.nsec}
                      readOnly
                      className="flex-1 bg-gray-800 border border-gray-600 rounded-lg px-3 py-2 text-green-400 font-mono text-xs"
                    />
                    <button
                      onClick={handleCopyNsec}
                      className="bg-gray-700 hover:bg-gray-600 p-2 rounded-lg transition-colors"
                    >
                      {copied ? <Check size={20} className="text-green-400" /> : <Copy size={20} className="text-gray-400" />}
                    </button>
                  </div>
                </div>
                
                <div className="space-y-2">
                  <label className="text-gray-400 text-sm">Your Public Key (npub):</label>
                  <input
                    type="text"
                    value={newAccount.npub}
                    readOnly
                    className="w-full bg-gray-800 border border-gray-600 rounded-lg px-3 py-2 text-blue-400 font-mono text-xs"
                  />
                </div>
                
                <button
                  onClick={handleConfirmSignUp}
                  className="w-full bg-green-600 hover:bg-green-500 text-white font-bold py-3 px-4 rounded-lg transition-colors"
                >
                  I've Saved My Key - Continue
                </button>
              </>
            )}
            
            <button
              onClick={() => { setMode("select"); setNewAccount(null); }}
              className="w-full bg-gray-700 hover:bg-gray-600 text-white py-2 px-4 rounded-lg transition-colors"
            >
              Back
            </button>
          </div>
        )}

        {mode === "anonymous" && (
          <div className="bg-gray-900 border border-gray-700 rounded-lg p-6 space-y-4">
            <h2 className="text-xl font-bold text-white text-center mb-4">Play Anonymously</h2>
            <p className="text-gray-400 text-center text-sm">
              Enter a pseudonym to appear on the leaderboard
            </p>
            
            {error && (
              <div className="bg-red-900/50 border border-red-500 text-red-400 p-3 rounded-lg text-sm">
                {error}
              </div>
            )}
            
            <input
              type="text"
              value={pseudonym}
              onChange={(e) => setPseudonym(e.target.value)}
              placeholder="Enter your pseudonym"
              maxLength={20}
              className="w-full bg-gray-800 border border-gray-600 rounded-lg px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-gray-500"
            />
            
            <button
              onClick={handleAnonymousPlay}
              className="w-full bg-gray-600 hover:bg-gray-500 text-white font-bold py-3 px-4 rounded-lg flex items-center justify-center gap-2 transition-colors"
            >
              <UserCircle size={20} />
              Continue as {pseudonym || "Anonymous"}
            </button>
            
            <button
              onClick={() => { setMode("select"); setError(null); setPseudonym(""); }}
              className="w-full bg-gray-700 hover:bg-gray-600 text-white py-2 px-4 rounded-lg transition-colors"
            >
              Back
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
