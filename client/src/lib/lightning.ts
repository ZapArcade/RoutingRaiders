const LIGHTNING_ADDRESS = "RoutingRaiders@coinos.io";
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

// Check payment status using Coinos API
export async function checkPaymentStatus(invoice: string): Promise<boolean> {
  try {
    // For Coinos invoices, we can check the payment status using the invoice endpoint
    // Coinos stores the invoice and we can query its status via API
    
    // Try to check via Coinos API directly
    try {
      const response = await fetch(`https://api.coinos.io/api/v1/invoice`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ invoice }),
      });
      
      if (response.ok) {
        const data = await response.json();
        console.log("Coinos payment check:", data);
        
        // Check if paid
        if (data.paid === true || data.status === "completed" || data.status === "paid") {
          return true;
        }
      }
    } catch (e) {
      console.log("Coinos direct API failed");
    }
    
    // Fallback: Try using invoice hash
    try {
      // Extract payment hash from invoice if possible
      const phMatch = invoice.match(/ph([a-f0-9]{64})/i);
      const paymentHash = phMatch ? phMatch[1] : null;
      
      if (paymentHash) {
        const response = await fetch(`https://api.coinos.io/api/v1/invoices/${paymentHash}`, {
          method: "GET",
          headers: { "Content-Type": "application/json" },
        });
        
        if (response.ok) {
          const data = await response.json();
          return data.paid === true || data.status === "completed";
        }
      }
    } catch (e) {
      console.log("Coinos fallback check failed");
    }
    
    // Try lnurl-based verification
    try {
      const response = await fetch(`https://api.coinos.io/api/v1/lnurl/pay/verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ invoice }),
      });
      
      if (response.ok) {
        const data = await response.json();
        return data.paid === true;
      }
    } catch (e) {
      console.log("LNURL verification failed");
    }
    
    return false;
  } catch (error) {
    console.error("Error checking payment status:", error);
    return false;
  }
}

// Parse invoice and extract payment details
function parseInvoice(invoice: string): { paymentHash?: string; expiresAt?: number; amount?: number } {
  try {
    // Decode the invoice using bech32
    const { bech32 } = require("bech32");
    const decoded = bech32.decode(invoice);
    
    let paymentHash: string | undefined;
    let expiresAt: number | undefined;
    let amount: number | undefined;
    
    // Extract from hrp (human readable part)
    const matches = invoice.match(/lnbc(\d+)?/);
    if (matches && matches[1]) {
      amount = parseInt(matches[1]);
    }
    
    // Extract payment hash from data part
    const phMatch = invoice.match(/ph([a-f0-9]{64})/i);
    if (phMatch) {
      paymentHash = phMatch[1];
    }
    
    return { paymentHash, expiresAt, amount };
  } catch (e) {
    return {};
  }
}


