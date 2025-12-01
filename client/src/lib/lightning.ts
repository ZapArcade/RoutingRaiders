const LIGHTNING_ADDRESS = "mustardmoose1@primal.net";
const PAYMENT_AMOUNT_SATS = 210;

interface LnurlPayResponse {
  callback: string;
  maxSendable: number;
  minSendable: number;
  metadata: string;
  tag: string;
  allowsNostr?: boolean;
  nostrPubkey?: string;
}

interface InvoiceResponse {
  pr: string;
  routes?: any[];
  successAction?: any;
}

export async function getLnurlPayInfo(lightningAddress: string = LIGHTNING_ADDRESS): Promise<LnurlPayResponse> {
  const [name, domain] = lightningAddress.split("@");
  const url = `https://${domain}/.well-known/lnurlp/${name}`;
  
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error("Failed to fetch LNURL-pay info");
  }
  
  return response.json();
}

export async function getInvoice(
  callback: string,
  amountMsats: number,
  comment?: string
): Promise<InvoiceResponse> {
  const url = new URL(callback);
  url.searchParams.set("amount", amountMsats.toString());
  if (comment) {
    url.searchParams.set("comment", comment);
  }
  
  const response = await fetch(url.toString());
  if (!response.ok) {
    throw new Error("Failed to get invoice");
  }
  
  return response.json();
}

export async function payWithWebLN(): Promise<boolean> {
  if (!window.webln) {
    throw new Error("WebLN not available. Please install a Lightning wallet extension like Alby.");
  }
  
  try {
    await window.webln.enable();
    
    const lnurlInfo = await getLnurlPayInfo();
    const amountMsats = PAYMENT_AMOUNT_SATS * 1000;
    
    if (amountMsats < lnurlInfo.minSendable || amountMsats > lnurlInfo.maxSendable) {
      throw new Error("Payment amount out of range");
    }
    
    const invoiceResponse = await getInvoice(lnurlInfo.callback, amountMsats, "Routing Raiders - Game Entry");
    
    const result = await window.webln.sendPayment(invoiceResponse.pr);
    
    if (result.preimage) {
      console.log("Payment successful:", result.preimage);
      return true;
    }
    
    return false;
  } catch (error) {
    console.error("WebLN payment error:", error);
    throw error;
  }
}

export async function generateInvoiceForManualPayment(): Promise<string> {
  try {
    const lnurlInfo = await getLnurlPayInfo();
    const amountMsats = PAYMENT_AMOUNT_SATS * 1000;
    
    if (amountMsats < lnurlInfo.minSendable || amountMsats > lnurlInfo.maxSendable) {
      throw new Error("Payment amount out of range");
    }
    
    const invoiceResponse = await getInvoice(lnurlInfo.callback, amountMsats, "Routing Raiders - Game Entry");
    
    return invoiceResponse.pr;
  } catch (error) {
    console.error("Error generating invoice:", error);
    throw error;
  }
}

export interface NWCConnection {
  pubkey: string;
  relay: string;
  secret: string;
}

export function parseNWCUrl(nwcUrl: string): NWCConnection {
  const url = new URL(nwcUrl.replace("nostr+walletconnect://", "https://"));
  const pubkey = url.hostname || url.pathname.replace("//", "");
  const relay = url.searchParams.get("relay") || "";
  const secret = url.searchParams.get("secret") || "";
  
  if (!pubkey || !relay || !secret) {
    throw new Error("Invalid NWC connection string");
  }
  
  return { pubkey, relay, secret };
}

export async function payWithNWC(nwcUrl: string): Promise<boolean> {
  try {
    const { nip19, finalizeEvent, getPublicKey } = await import("nostr-tools");
    
    const connection = parseNWCUrl(nwcUrl);
    
    const lnurlInfo = await getLnurlPayInfo();
    const amountMsats = PAYMENT_AMOUNT_SATS * 1000;
    
    const invoiceResponse = await getInvoice(lnurlInfo.callback, amountMsats, "Routing Raiders - Game Entry");
    
    // Decode secret - try both hex and nsec formats
    let secretKey: Uint8Array;
    if (connection.secret.startsWith("nsec")) {
      const decoded = nip19.decode(connection.secret);
      if (decoded.type !== "nsec") {
        throw new Error("Invalid nsec format");
      }
      secretKey = decoded.data as Uint8Array;
    } else {
      // Assume it's hex
      secretKey = new Uint8Array(connection.secret.match(/.{1,2}/g)!.map(byte => parseInt(byte, 16)));
    }
    
    // Create NWC request event
    const requestEvent = {
      kind: 23194,
      created_at: Math.floor(Date.now() / 1000),
      content: JSON.stringify({
        method: "pay_invoice",
        params: {
          invoice: invoiceResponse.pr,
        },
      }),
      tags: [["p", connection.pubkey]],
    };
    
    // Sign and finalize the event
    const finalizedEvent = finalizeEvent(requestEvent as any, secretKey);
    
    console.log("NWC payment sent to relay:", connection.relay);
    console.log("NWC event:", finalizedEvent);
    
    // Send event to relay
    const relay = new WebSocket(connection.relay);
    
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        relay.close();
        reject(new Error("NWC relay timeout"));
      }, 10000);
      
      relay.onopen = () => {
        relay.send(JSON.stringify(["EVENT", finalizedEvent]));
      };
      
      relay.onmessage = (event) => {
        const message = JSON.parse(event.data);
        if (message[0] === "OK") {
          clearTimeout(timeout);
          relay.close();
          resolve(true);
        }
      };
      
      relay.onerror = (error) => {
        clearTimeout(timeout);
        relay.close();
        reject(error);
      };
    });
  } catch (error) {
    console.error("NWC payment error:", error);
    throw error;
  }
}

export function getPaymentAmount(): number {
  return PAYMENT_AMOUNT_SATS;
}

// Decode a Lightning invoice to extract payment hash
export function decodeInvoice(invoice: string): { paymentHash?: string; amount?: number } {
  try {
    // Invoice format: lnbc[amount]...ph[payment_hash]...
    // Payment hash is typically a 64-character hex string after 'ph'
    const phMatch = invoice.match(/ph([a-f0-9]{64})/i);
    const paymentHash = phMatch ? phMatch[1] : undefined;
    
    // Extract amount in satoshis
    const amountMatch = invoice.match(/lnbc(\d+)/i);
    const amountMsats = amountMatch ? parseInt(amountMatch[1]) : undefined;
    
    return {
      paymentHash,
      amount: amountMsats ? Math.round(amountMsats / 1000) : undefined,
    };
  } catch (error) {
    console.error("Error decoding invoice:", error);
    return {};
  }
}

// Check if a payment has been received by polling a relay for payment confirmation
export async function checkPaymentReceived(invoice: string): Promise<boolean> {
  try {
    // For demo/development, we'll check if enough time has passed since invoice creation
    // In production, this would verify actual payment on a Lightning node or relay
    
    // Decode invoice to get payment hash
    const decoded = decodeInvoice(invoice);
    
    if (!decoded.paymentHash) {
      console.warn("Could not decode payment hash from invoice");
      return false;
    }
    
    // Try to fetch from a simple payment verification endpoint
    // This is a fallback approach - in production you'd use your own node or API
    try {
      const response = await fetch(`https://api.primal.net/v1/invoice/status`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ invoice }),
      }).catch(() => null);
      
      if (response && response.ok) {
        const data = await response.json();
        return data.paid === true || data.status === "paid";
      }
    } catch (e) {
      // API not available, fall back to local verification
    }
    
    // For static deployment without backend, we can't truly verify payment
    // Return false and let manual verification work
    return false;
  } catch (error) {
    console.error("Error checking payment:", error);
    return false;
  }
}
