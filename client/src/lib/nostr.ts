import { generateSecretKey, getPublicKey, nip19, finalizeEvent, SimplePool } from "nostr-tools";

declare global {
  interface Window {
    nostr?: {
      getPublicKey: () => Promise<string>;
      signEvent: (event: any) => Promise<any>;
      getRelays?: () => Promise<{ [url: string]: { read: boolean; write: boolean } }>;
      nip04?: {
        encrypt: (pubkey: string, plaintext: string) => Promise<string>;
        decrypt: (pubkey: string, ciphertext: string) => Promise<string>;
      };
    };
    webln?: {
      enable: () => Promise<void>;
      sendPayment: (paymentRequest: string) => Promise<{ preimage: string }>;
      makeInvoice?: (args: { amount: number; defaultMemo?: string }) => Promise<{ paymentRequest: string }>;
    };
  }
}

export const RELAYS = [
  "wss://relay.damus.io",
  "wss://relay.nostr.band",
  "wss://nos.lol",
  "wss://relay.primal.net",
];

const pool = new SimplePool();

export interface NostrUser {
  pubkey: string;
  npub: string;
  nsec?: string;
  name?: string;
  loginMethod: "extension" | "nsec" | "bunker" | "anonymous";
}

function hexToUint8Array(hex: string): Uint8Array {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < hex.length; i += 2) {
    bytes[i / 2] = parseInt(hex.substr(i, 2), 16);
  }
  return bytes;
}

function uint8ArrayToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function simpleHash(str: string): string {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  const result = Math.abs(hash).toString(16).padStart(64, "0");
  return result.substring(0, 64);
}

export async function loginWithExtension(): Promise<NostrUser | null> {
  if (!window.nostr) {
    throw new Error("No Nostr extension found. Please install a Nostr extension like Alby or nos2x.");
  }
  
  try {
    const pubkey = await window.nostr.getPublicKey();
    const npub = nip19.npubEncode(pubkey);
    
    const profile = await fetchProfile(pubkey);
    
    return {
      pubkey,
      npub,
      name: profile?.name || profile?.display_name,
      loginMethod: "extension",
    };
  } catch (error) {
    console.error("Extension login error:", error);
    throw error;
  }
}

export async function loginWithNsec(nsec: string): Promise<NostrUser | null> {
  try {
    let secretKey: Uint8Array;
    
    if (nsec.startsWith("nsec")) {
      const decoded = nip19.decode(nsec);
      if (decoded.type !== "nsec") {
        throw new Error("Invalid nsec format");
      }
      secretKey = decoded.data as Uint8Array;
    } else {
      secretKey = hexToUint8Array(nsec);
    }
    
    const pubkey = getPublicKey(secretKey);
    const npub = nip19.npubEncode(pubkey);
    
    const profile = await fetchProfile(pubkey);
    
    return {
      pubkey,
      npub,
      nsec: nip19.nsecEncode(secretKey),
      name: profile?.name || profile?.display_name,
      loginMethod: "nsec",
    };
  } catch (error) {
    console.error("Nsec login error:", error);
    throw new Error("Invalid private key format");
  }
}

export function generateNewAccount(): { nsec: string; npub: string; pubkey: string } {
  const secretKey = generateSecretKey();
  const pubkey = getPublicKey(secretKey);
  
  return {
    nsec: nip19.nsecEncode(secretKey),
    npub: nip19.npubEncode(pubkey),
    pubkey,
  };
}

export async function fetchProfile(pubkey: string): Promise<any | null> {
  try {
    const events = await pool.querySync(RELAYS, {
      kinds: [0],
      authors: [pubkey],
      limit: 1,
    });
    
    if (events.length > 0) {
      return JSON.parse(events[0].content);
    }
    return null;
  } catch (error) {
    console.error("Error fetching profile:", error);
    return null;
  }
}

export async function publishScore(
  score: number,
  level: number,
  pubkey: string,
  signEvent: (event: any) => Promise<any>
): Promise<string | null> {
  try {
    const event = {
      kind: 30762,
      created_at: Math.floor(Date.now() / 1000),
      content: `New high score: ${score} points on level ${level}!`,
      tags: [
        ["d", `bitcoin-space-invaders:${pubkey}:level-${level}`],
        ["game", "bitcoin-space-invaders"],
        ["score", score.toString()],
        ["p", pubkey],
        ["state", "active"],
        ["level", level.toString()],
        ["mode", "single-player"],
        ["t", "test"],
      ],
    };
    
    const signedEvent = await signEvent(event);
    
    await Promise.any(pool.publish(RELAYS, signedEvent));
    
    console.log("Score published to Gamestr:", signedEvent.id);
    return signedEvent.id;
  } catch (error) {
    console.error("Error publishing score:", error);
    return null;
  }
}

export async function signEventWithNsec(event: any, nsec: string): Promise<any> {
  let secretKey: Uint8Array;
  
  if (nsec.startsWith("nsec")) {
    const decoded = nip19.decode(nsec);
    secretKey = decoded.data as Uint8Array;
  } else {
    secretKey = hexToUint8Array(nsec);
  }
  
  return finalizeEvent(event, secretKey);
}

export async function signEventWithExtension(event: any): Promise<any> {
  if (!window.nostr) {
    throw new Error("No Nostr extension found");
  }
  return window.nostr.signEvent(event);
}

export function generateAnonymousPubkey(pseudonym: string): string {
  return simpleHash(`anonymous:${pseudonym}:${Date.now()}`);
}
