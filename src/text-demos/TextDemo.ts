import { TextFrame } from "./TextFrame";

/** Where a demo sends its frames. The grid draws the frame on `render`. */
export type FrameSink = {
  /** False while the grid is still drawing the last frame, so the demo should skip this one */
  ready(): boolean;
  render(): void;
};

export type TextDemoInstance = {
  start(sink: FrameSink): void;
  stop(): void;
  keyDown?(event: KeyboardEvent): void;
  keyUp?(event: KeyboardEvent): void;
  setMuted?(muted: boolean): void;
};

export type TextDemo = {
  id: string;
  name: string;
  description: string;
  /** Whether `npm run benchmark` measures this demo */
  benchmark: boolean;
  create(frame: TextFrame): TextDemoInstance;
};

/**
 * Runs a demo that draws a frame for a point in time, once per animation frame.
 * The animation follows the clock, so a slow grid skips frames rather than slowing the demo down.
 */
export function animated(
  update: (timeMs: number, deltaMs: number) => void
): TextDemoInstance {
  let animationFrameId: number | null = null;
  let lastTime: number | null = null;
  return {
    start(sink) {
      const tick = (time: number) => {
        animationFrameId = requestAnimationFrame(tick);
        if (!sink.ready()) {
          return;
        }
        // Clamp the step so a long pause, like a background tab, doesn't jump too far
        const delta = Math.min(100, lastTime == null ? 16 : time - lastTime);
        lastTime = time;
        update(time, delta);
        sink.render();
      };
      animationFrameId = requestAnimationFrame(tick);
    },
    stop() {
      if (animationFrameId != null) {
        cancelAnimationFrame(animationFrameId);
        animationFrameId = null;
      }
    },
  };
}
