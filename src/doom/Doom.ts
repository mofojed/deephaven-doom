import doomUrl from "./doom.wasm?url";
import iwadUrl from "./doom1.wad?url";

// Width of the game screen. Not sure how to set this dynamically, or if it's possible to.
const WIDTH = 640;
const HEIGHT = 400;

const AUDIO_CHUNK_FRAMES = 1024;
const AUDIO_LEAD_SECONDS = 0.1;

type DoomInstance = {
  exit: () => void;
  main: () => void;
  malloc: (size: number) => number;
  add_browser_event: (event: number, keyCode: number) => void;
  doom_loop_step: () => void;
  doom_iwad_buffer: (length: number) => number;
  doom_audio_mix: (out: number, frames: number, rate: number) => void;
};

async function fetchBytes(url: string): Promise<Uint8Array> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Could not load ${url}: HTTP ${response.status}`);
  }
  return new Uint8Array(await response.arrayBuffer());
}

function exitInstance(doomInstance: DoomInstance) {
  try {
    doomInstance.exit();
  } catch (e) {
    // exit never returns, so the wasm traps with `unreachable` once Doom has shut down
    if (!(e instanceof WebAssembly.RuntimeError)) {
      throw e;
    }
  }
}

function getDoomKeyCode(event: KeyboardEvent): number {
  const { keyCode } = event;

  // Doom seems to use mostly the same keycodes, except for the following (maybe I'm missing a few.)
  switch (keyCode) {
    case 8:
      return 127; // KEY_BACKSPACE
    case 17:
      return 0x80 + 0x1d; // KEY_RCTRL
    case 18:
      return 0x80 + 0x38; // KEY_RALT
    case 37:
      return 0xac; // KEY_LEFTARROW
    case 38:
      return 0xad; // KEY_UPARROW
    case 39:
      return 0xae; // KEY_RIGHTARROW
    case 40:
      return 0xaf; // KEY_DOWNARROW
    default:
      if (keyCode >= 65 /*A*/ && keyCode <= 90 /*Z*/) {
        return keyCode + 32; // ASCII to lower case
      }
      if (keyCode >= 112 /*F1*/ && keyCode <= 123 /*F12*/) {
        return keyCode + 75; // KEY_F1
      }
      return keyCode;
  }
}

/** Every running Doom, so they can all be muted at once */
const runningDooms = new Set<Doom>();
let allMuted = false;

/**
 * Mute or unmute every Doom on the page, including ones started later.
 * The site uses this to mute the page in its iframe.
 */
export function setAllMuted(muted: boolean) {
  allMuted = muted;
  runningDooms.forEach((doom) => doom.setMuted(muted));
}

class Doom {
  private readonly onUpdate: (imageData: ImageData) => void;
  private readonly memory: WebAssembly.Memory;
  private animationFrameId: number | null = null;
  private pendingInstance: Promise<DoomInstance> | null = null;
  private doomInstance: DoomInstance | null = null;
  private audioContext: AudioContext | null = null;
  private audioGain: GainNode | null = null;
  private muted = allMuted;
  private audioPointer = 0;
  private audioNextTime = 0;
  private audioMutedSince = 0;

  /**
   * Create a new Doom instance
   *
   * @param onUpdate Callback to update the screen with new image data
   */
  constructor(onUpdate: (imageData: ImageData) => void) {
    this.consoleErrorString = this.consoleErrorString.bind(this);
    this.consoleLogString = this.consoleLogString.bind(this);
    this.handleDrawScreen = this.handleDrawScreen.bind(this);
    this.keyDown = this.keyDown.bind(this);
    this.keyUp = this.keyUp.bind(this);
    this.onUpdate = onUpdate;

    this.memory = new WebAssembly.Memory({ initial: 108 });
  }

  /** Start the Doom instance and loop rendering */
  async start() {
    if (this.pendingInstance != null) {
      throw new Error("Doom instance already starting");
    }

    const pendingInstance = this.createInstance();
    this.pendingInstance = pendingInstance;
    // Register before loading, so muting during the load applies when the sound starts
    runningDooms.add(this);
    const doomInstance = await this.pendingInstance;
    if (pendingInstance !== this.pendingInstance) {
      console.log("Instance was cancelled before it started");
      exitInstance(doomInstance);
      return;
    }

    doomInstance.main();

    this.doomInstance = doomInstance;

    this.startAudio(doomInstance);
    this.startRenderLoop();
  }

  private async createInstance(): Promise<DoomInstance> {
    const [wasm, iwad] = await Promise.all([
      this.instantiate(),
      fetchBytes(iwadUrl),
    ]);

    // The IWAD is not compiled into doom.wasm, so copy it into Doom's memory before calling main
    const iwadPointer = wasm.doom_iwad_buffer(iwad.length);
    new Uint8Array(this.memory.buffer, iwadPointer, iwad.length).set(iwad);

    return wasm;
  }

  private async instantiate(): Promise<DoomInstance> {
    const response = await fetch(doomUrl);

    const wasm = await WebAssembly.instantiateStreaming(response, {
      env: { memory: this.memory },
      js: {
        js_console_log: this.consoleLogString,
        js_stdout: this.consoleLogString,
        js_stderr: this.consoleErrorString,
        js_milliseconds_since_start: () => performance.now(),
        js_draw_screen: this.handleDrawScreen,
      },
    });

    console.log("Obj is", wasm);
    console.log("instance is", wasm.instance);
    console.log("module is ", wasm.module);
    console.log("exports is", wasm.instance.exports);

    return wasm.instance.exports as DoomInstance;
  }

  /** Stop the render loop */
  async stop() {
    runningDooms.delete(this);
    this.stopRenderLoop();
    this.pendingInstance = null;
    this.audioContext?.close();
    this.audioContext = null;
    this.audioGain = null;
    if (this.doomInstance !== null) {
      exitInstance(this.doomInstance);
      this.doomInstance = null;
    }
  }

  private startRenderLoop() {
    const render = () => {
      if (this.doomInstance === null) {
        throw new Error("Doom instance is null");
      }
      this.doomInstance.doom_loop_step();
      this.pumpAudio(this.doomInstance);
      this.animationFrameId = window.requestAnimationFrame(render);
    };

    this.animationFrameId = window.requestAnimationFrame(render);
  }

  private startAudio(doomInstance: DoomInstance) {
    this.audioContext = new AudioContext();
    this.audioGain = this.audioContext.createGain();
    this.audioGain.gain.value = this.muted ? 0 : 1;
    this.audioGain.connect(this.audioContext.destination);
    this.audioPointer = doomInstance.malloc(AUDIO_CHUNK_FRAMES * 4);
    this.audioMutedSince = performance.now();
    this.audioNextTime = 0;
  }

  /**
   * Mute or unmute the sound. Doom keeps mixing while muted, so the music stays in time.
   * Unmuting from a click also counts as the user interaction browsers need to start audio.
   */
  setMuted(muted: boolean) {
    this.muted = muted;
    if (this.audioGain !== null) {
      this.audioGain.gain.value = muted ? 0 : 1;
    }
    if (!muted) {
      this.resumeAudio();
    }
  }

  /** Browsers only start audio after the user interacts with the page */
  private resumeAudio() {
    if (this.audioContext !== null && this.audioContext.state !== "running") {
      this.audioContext.resume();
    }
  }

  private mixAudio(doomInstance: DoomInstance, rate: number): Int16Array {
    doomInstance.doom_audio_mix(this.audioPointer, AUDIO_CHUNK_FRAMES, rate);
    return new Int16Array(
      this.memory.buffer,
      this.audioPointer,
      AUDIO_CHUNK_FRAMES * 2
    );
  }

  /** Mix Doom's sound and schedule it to play slightly ahead of time */
  private pumpAudio(doomInstance: DoomInstance) {
    const audioContext = this.audioContext;
    if (audioContext === null) {
      return;
    }
    const rate = audioContext.sampleRate;
    const chunkMs = (AUDIO_CHUNK_FRAMES / rate) * 1000;
    if (audioContext.state !== "running") {
      // Mix and drop audio while muted, so music keeps time with the game and sounds don't pile up
      const now = performance.now();
      let frames = Math.floor(((now - this.audioMutedSince) / 1000) * rate);
      if (frames > rate) {
        // Animation frames stop in background tabs, so don't try to catch up on all of it
        this.audioMutedSince = now - chunkMs;
        frames = AUDIO_CHUNK_FRAMES;
      }
      while (frames >= AUDIO_CHUNK_FRAMES) {
        this.mixAudio(doomInstance, rate);
        frames -= AUDIO_CHUNK_FRAMES;
        this.audioMutedSince += chunkMs;
      }
      this.audioNextTime = 0;
      return;
    }
    this.audioMutedSince = performance.now();
    if (this.audioNextTime <= audioContext.currentTime) {
      this.audioNextTime = audioContext.currentTime + 0.02;
    }
    while (
      this.audioNextTime <
      audioContext.currentTime + AUDIO_LEAD_SECONDS
    ) {
      const samples = this.mixAudio(doomInstance, rate);
      const buffer = audioContext.createBuffer(2, AUDIO_CHUNK_FRAMES, rate);
      const left = buffer.getChannelData(0);
      const right = buffer.getChannelData(1);
      for (let i = 0; i < AUDIO_CHUNK_FRAMES; i += 1) {
        left[i] = samples[i * 2] / 32768;
        right[i] = samples[i * 2 + 1] / 32768;
      }
      const source = audioContext.createBufferSource();
      source.buffer = buffer;
      source.connect(this.audioGain ?? audioContext.destination);
      source.start(this.audioNextTime);
      this.audioNextTime += AUDIO_CHUNK_FRAMES / rate;
    }
  }

  /** Send a keydown event to the doom instance */
  keyDown(event: KeyboardEvent) {
    if (this.doomInstance === null) {
      throw new Error("Doom instance is null");
    }
    this.resumeAudio();
    this.doomInstance.add_browser_event(0, getDoomKeyCode(event));
    event.preventDefault();
    event.stopPropagation();
  }

  /** Send a keyup event to the doom instance */
  keyUp(event: KeyboardEvent) {
    if (this.doomInstance === null) {
      throw new Error("Doom instance is null");
    }
    this.doomInstance.add_browser_event(1, getDoomKeyCode(event));
    event.preventDefault();
    event.stopPropagation();
  }

  private stopRenderLoop() {
    if (this.animationFrameId !== null) {
      window.cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
  }

  private readWasmString(offset: number, length: number): string {
    const bytes = new Uint8Array(this.memory.buffer, offset, length);
    return new TextDecoder("utf8").decode(bytes);
  }

  private consoleLogString(offset: number, length: number): void {
    const string = this.readWasmString(offset, length);
    console.log('"' + string + '"');
  }

  private consoleErrorString(offset: number, length: number): void {
    const string = this.readWasmString(offset, length);
    console.error('"' + string + '"');
  }

  private handleDrawScreen(ptr: number): void {
    const rawData = new Uint8ClampedArray(
      this.memory.buffer,
      ptr,
      WIDTH * HEIGHT * 4
    );

    const imageData = new ImageData(rawData, WIDTH, HEIGHT);

    this.onUpdate(imageData);
  }
}

export default Doom;
