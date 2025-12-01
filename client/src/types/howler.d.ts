declare module "howler" {
  export class Howl {
    constructor(options: HowlOptions);
    play(spriteOrId?: string | number): number;
    pause(id?: number): this;
    stop(id?: number): this;
    mute(muted?: boolean, id?: number): this | boolean;
    volume(volume?: number, id?: number): this | number;
    fade(from: number, to: number, duration: number, id?: number): this;
    rate(rate?: number, id?: number): this | number;
    seek(seek?: number, id?: number): this | number;
    loop(loop?: boolean, id?: number): this | boolean;
    state(): "unloaded" | "loading" | "loaded";
    playing(id?: number): boolean;
    duration(id?: number): number;
    on(event: string, fn: (...args: any[]) => void, id?: number): this;
    once(event: string, fn: (...args: any[]) => void, id?: number): this;
    off(event: string, fn?: (...args: any[]) => void, id?: number): this;
    load(): this;
    unload(): void;
  }

  export interface HowlOptions {
    src: string | string[];
    volume?: number;
    html5?: boolean;
    loop?: boolean;
    preload?: boolean | "metadata";
    autoplay?: boolean;
    mute?: boolean;
    sprite?: { [key: string]: [number, number] | [number, number, boolean] };
    rate?: number;
    pool?: number;
    format?: string[];
    xhr?: {
      method?: string;
      headers?: { [key: string]: string };
      withCredentials?: boolean;
    };
    onload?: () => void;
    onloaderror?: (soundId: number, error: any) => void;
    onplayerror?: (soundId: number, error: any) => void;
    onplay?: (soundId: number) => void;
    onend?: (soundId: number) => void;
    onpause?: (soundId: number) => void;
    onstop?: (soundId: number) => void;
    onmute?: (soundId: number) => void;
    onvolume?: (soundId: number) => void;
    onrate?: (soundId: number) => void;
    onseek?: (soundId: number) => void;
    onfade?: (soundId: number) => void;
    onunlock?: (soundId: number) => void;
  }

  export const Howler: {
    mute(muted: boolean): typeof Howler;
    volume(volume?: number): typeof Howler | number;
    stop(): typeof Howler;
    codecs(ext: string): boolean;
    unload(): typeof Howler;
    usingWebAudio: boolean;
    html5PoolSize: number;
    noAudio: boolean;
    autoUnlock: boolean;
    autoSuspend: boolean;
    ctx: AudioContext;
    masterGain: GainNode;
  };
}
