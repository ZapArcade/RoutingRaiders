import { useState, useEffect } from "react";
import { useSpaceInvaders } from "@/lib/stores/useSpaceInvaders";
import { payWithWebLN, payWithNWC, generateInvoiceForManualPayment, getPaymentAmount, checkPaymentStatus } from "@/lib/lightning";
import { Zap, Wallet, QrCode, Loader2, Copy, Check, ExternalLink } from "lucide-react";

type PaymentMode = "select" | "webln" | "nwc" | "invoice";

export function PaymentScreen() {
  const [mode, setMode] = useState<PaymentMode>("select");
  const [nwcInput, setNwcInput] = useState("");
  const [invoice, setInvoice] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [checkingPayment, setCheckingPayment] = useState(false);

  const { userName, isAnonymous, setHasPaid, setPhase } = useSpaceInvaders();
  const paymentAmount = getPaymentAmount();

  const handleWebLNPayment = async () => {
    setLoading(true);
    setError(null);
    try {
      const success = await payWithWebLN();
      if (success) {
        setHasPaid(true);
        setPhase("welcome");
      }
    } catch (err: any) {
      if (err.message?.includes("WebLN not available")) {
        setError("No Lightning wallet found. Please install Alby or another WebLN-compatible wallet.");
      } else if (err.message?.includes("User rejected")) {
        setError("Payment was cancelled.");
      } else {
        setError(err.message || "Payment failed. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleNWCPayment = async () => {
    if (!nwcInput.trim()) {
      setError("Please enter your NWC connection string");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const success = await payWithNWC(nwcInput);
      if (success) {
        setHasPaid(true);
        setPhase("welcome");
      }
    } catch (err: any) {
      setError(err.message || "NWC connection failed");
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateInvoice = async () => {
    setLoading(true);
    setError(null);
    try {
      const inv = await generateInvoiceForManualPayment();
      setInvoice(inv);
      // Start automatic payment verification immediately
      setTimeout(() => setCheckingPayment(true), 500);
    } catch (err: any) {
      setError(err.message || "Failed to generate invoice");
    } finally {
      setLoading(false);
    }
  };

  const handleCopyInvoice = () => {
    if (invoice) {
      navigator.clipboard.writeText(invoice);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleSkipPayment = () => {
    setHasPaid(true);
    setPhase("welcome");
  };

  useEffect(() => {
    if (!checkingPayment || !invoice) return;
    
    let mounted = true;
    let checkCount = 0;
    const maxChecks = 300; // 5 minutes at 1 second intervals
    
    const verifyPayment = async () => {
      try {
        checkCount++;
        
        // Check every 2 seconds instead of 1 to reduce API calls
        if (checkCount % 2 === 0) {
          console.log(`Verifying payment (${Math.floor(checkCount / 2)}/150)...`);
          const isPaid = await checkPaymentStatus(invoice);
          
          if (mounted && isPaid) {
            console.log("Payment verified!");
            setHasPaid(true);
            setPhase("welcome");
            return;
          }
        }
        
        // Timeout after 5 minutes
        if (checkCount >= maxChecks) {
          if (mounted) {
            setCheckingPayment(false);
            setError("Payment verification timeout - please try again");
          }
          return;
        }
        
        // Continue checking
        setTimeout(verifyPayment, 1000);
      } catch (err) {
        console.error("Error verifying payment:", err);
        if (checkCount < maxChecks && mounted) {
          setTimeout(verifyPayment, 1000);
        }
      }
    };
    
    verifyPayment();
    
    return () => {
      mounted = false;
    };
  }, [checkingPayment, invoice, setHasPaid, setPhase]);

  return (
    <div className="min-h-screen bg-black flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-yellow-400 mb-2 font-mono">
            ⚡ ZAP TO PLAY ⚡
          </h1>
          <p className="text-gray-400">
            Welcome, <span className="text-green-400">{userName}</span>
            {isAnonymous && <span className="text-gray-500 text-sm"> (Anonymous)</span>}
          </p>
        </div>

        <div className="bg-gray-900 border border-yellow-500 rounded-lg p-6 mb-4">
          <div className="text-center mb-4">
            <div className="text-5xl mb-2">⚡</div>
            <div className="text-3xl font-bold text-yellow-400">{paymentAmount} sats</div>
            <p className="text-gray-400 text-sm mt-2">One-time payment to start playing</p>
          </div>
        </div>

        {mode === "select" && (
          <div className="space-y-4">
            <button
              onClick={() => { setMode("webln"); handleWebLNPayment(); }}
              className="w-full bg-yellow-500 hover:bg-yellow-400 text-black font-bold py-3 px-4 rounded-lg flex items-center justify-center gap-2 transition-colors"
            >
              <Wallet size={20} />
              Pay with WebLN (Alby, etc.)
            </button>
            
            <button
              onClick={() => setMode("nwc")}
              className="w-full bg-orange-600 hover:bg-orange-500 text-white font-bold py-3 px-4 rounded-lg flex items-center justify-center gap-2 transition-colors"
            >
              <Zap size={20} />
              NOSTR Wallet Connect (NWC)
            </button>
            
            <button
              onClick={() => { setMode("invoice"); handleGenerateInvoice(); }}
              className="w-full bg-purple-600 hover:bg-purple-500 text-white font-bold py-3 px-4 rounded-lg flex items-center justify-center gap-2 transition-colors"
            >
              <QrCode size={20} />
              Pay Lightning Invoice
            </button>
            
            <div className="relative py-2">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gray-700"></div>
              </div>
              <div className="relative flex justify-center">
                <span className="bg-black px-4 text-gray-500 text-xs">DEMO MODE</span>
              </div>
            </div>
            
            <button
              onClick={handleSkipPayment}
              className="w-full bg-gray-800 hover:bg-gray-700 text-gray-400 py-2 px-4 rounded-lg text-sm transition-colors"
            >
              Skip Payment (Demo)
            </button>
          </div>
        )}

        {mode === "webln" && (
          <div className="bg-gray-900 border border-gray-700 rounded-lg p-6 space-y-4">
            <h3 className="text-xl font-bold text-white text-center">WebLN Payment</h3>
            
            {loading && (
              <div className="text-center py-4">
                <Loader2 className="animate-spin mx-auto text-yellow-400" size={40} />
                <p className="text-gray-400 mt-2">Processing payment...</p>
              </div>
            )}
            
            {error && (
              <div className="bg-red-900/50 border border-red-500 text-red-400 p-3 rounded-lg text-sm">
                {error}
              </div>
            )}
            
            {!loading && (
              <button
                onClick={handleWebLNPayment}
                className="w-full bg-yellow-500 hover:bg-yellow-400 text-black font-bold py-3 px-4 rounded-lg flex items-center justify-center gap-2 transition-colors"
              >
                <Wallet size={20} />
                Try Again
              </button>
            )}
            
            <button
              onClick={() => { setMode("select"); setError(null); }}
              className="w-full bg-gray-700 hover:bg-gray-600 text-white py-2 px-4 rounded-lg transition-colors"
            >
              Back
            </button>
          </div>
        )}

        {mode === "nwc" && (
          <div className="bg-gray-900 border border-gray-700 rounded-lg p-6 space-y-4">
            <h3 className="text-xl font-bold text-white text-center">NOSTR Wallet Connect</h3>
            <p className="text-gray-400 text-center text-sm">
              Enter your NWC connection string
            </p>
            
            {error && (
              <div className="bg-red-900/50 border border-red-500 text-red-400 p-3 rounded-lg text-sm">
                {error}
              </div>
            )}
            
            <input
              type="text"
              value={nwcInput}
              onChange={(e) => setNwcInput(e.target.value)}
              placeholder="nostr+walletconnect://..."
              className="w-full bg-gray-800 border border-gray-600 rounded-lg px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-orange-500 font-mono text-xs"
            />
            
            <button
              onClick={handleNWCPayment}
              disabled={loading}
              className="w-full bg-orange-600 hover:bg-orange-500 disabled:bg-orange-800 text-white font-bold py-3 px-4 rounded-lg flex items-center justify-center gap-2 transition-colors"
            >
              {loading ? <Loader2 className="animate-spin" size={20} /> : <Zap size={20} />}
              {loading ? "Connecting..." : "Connect & Pay"}
            </button>
            
            <button
              onClick={() => { setMode("select"); setError(null); setNwcInput(""); }}
              className="w-full bg-gray-700 hover:bg-gray-600 text-white py-2 px-4 rounded-lg transition-colors"
            >
              Back
            </button>
          </div>
        )}

        {mode === "invoice" && (
          <div className="bg-gray-900 border border-gray-700 rounded-lg p-6 space-y-4">
            <h3 className="text-xl font-bold text-white text-center">Lightning Invoice</h3>
            
            {loading && (
              <div className="text-center py-4">
                <Loader2 className="animate-spin mx-auto text-purple-400" size={40} />
                <p className="text-gray-400 mt-2">Generating invoice...</p>
              </div>
            )}
            
            {error && (
              <div className="bg-red-900/50 border border-red-500 text-red-400 p-3 rounded-lg text-sm">
                {error}
              </div>
            )}
            
            {invoice && (
              <>
                <div className="bg-gray-800 border border-gray-600 rounded-lg p-4 flex flex-col items-center">
                  <p className="text-gray-400 text-xs mb-3">Scan with any Lightning wallet:</p>
                  <img 
                    src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(`lightning:${invoice}`)}`}
                    alt="Lightning Invoice QR Code"
                    className="border-2 border-purple-500 rounded-lg"
                  />
                  <p className="text-gray-400 text-xs mt-3">Or copy the invoice:</p>
                  <div className="break-all text-purple-400 font-mono text-xs text-center max-w-xs">
                    {invoice.substring(0, 50)}...
                  </div>
                </div>
                
                <div className="flex gap-2">
                  <button
                    onClick={handleCopyInvoice}
                    className="flex-1 bg-purple-600 hover:bg-purple-500 text-white font-bold py-2 px-4 rounded-lg flex items-center justify-center gap-2 transition-colors"
                  >
                    {copied ? <Check size={18} /> : <Copy size={18} />}
                    {copied ? "Copied!" : "Copy Invoice"}
                  </button>
                  <a
                    href={`lightning:${invoice}`}
                    className="flex-1 bg-yellow-500 hover:bg-yellow-400 text-black font-bold py-2 px-4 rounded-lg flex items-center justify-center gap-2 transition-colors"
                  >
                    <ExternalLink size={18} />
                    Open Wallet
                  </a>
                </div>
                
                {checkingPayment ? (
                  <div className="text-center text-green-400 text-sm bg-green-900/20 border border-green-500 rounded-lg p-4 space-y-2">
                    <Loader2 className="animate-spin inline mr-2" size={18} />
                    <p className="font-bold">Waiting for payment confirmation...</p>
                    <p className="text-xs text-gray-400">Do not close this window</p>
                  </div>
                ) : (
                  <>
                    <button
                      onClick={() => {
                        setCheckingPayment(true);
                        setError(null);
                      }}
                      className="w-full bg-green-600 hover:bg-green-500 text-white font-bold py-2 px-4 rounded-lg transition-colors"
                    >
                      Check Payment Status
                    </button>
                    
                    <button
                      onClick={handleSkipPayment}
                      className="w-full bg-gray-700 hover:bg-gray-600 text-gray-400 py-2 px-4 rounded-lg transition-colors text-sm"
                    >
                      Skip Payment (Demo)
                    </button>
                  </>
                )}
              </>
            )}
            
            <button
              onClick={() => { setMode("select"); setError(null); setInvoice(null); setCheckingPayment(false); }}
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
