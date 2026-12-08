import { useCallback, useEffect, useRef, useState } from "react";

type Size = { width: number; height: number };

type BenchFrameProps = {
  src: string;
  title: string;
  /** Called about once a second with the frame rate, or null while the page loads */
  onFps: (fps: number | null) => void;
  /** Called with the page's window once it loads */
  onPageLoad?: (page: Window) => void;
};

/**
 * Shows a page of bench.html in an iframe, so each page loads on its own and is torn down
 * completely when it changes. The iframe is sized to the page's content, and scaled down to
 * fit if the screen is narrower.
 */
function BenchFrame({ src, title, onFps, onPageLoad }: BenchFrameProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [available, setAvailable] = useState(0);
  const [content, setContent] = useState<Size | null>(null);
  const cleanupRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    if (wrap == null) return;
    const observer = new ResizeObserver(([entry]) => setAvailable(entry.contentRect.width));
    observer.observe(wrap);
    return () => observer.disconnect();
  }, []);

  // Count frames. The iframe shares this page's main thread, so a slow grid slows this down too.
  useEffect(() => {
    let frames = 0;
    let start = performance.now();
    let id = requestAnimationFrame(function tick(now) {
      frames++;
      if (now - start >= 1000) {
        onFps(content == null ? null : (frames * 1000) / (now - start));
        frames = 0;
        start = now;
      }
      id = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(id);
  }, [onFps, content]);

  const handleLoad = useCallback(() => {
    cleanupRef.current?.();
    const page = iframeRef.current?.contentWindow as (Window & typeof globalThis) | null;
    const root = page?.document.getElementById("root");
    if (page == null || root == null) return;
    onPageLoad?.(page);
    // Use the iframe's own ResizeObserver to watch its document. Round up, so a fraction of a
    // pixel never leaves the page taller than the iframe.
    const observer = new page.ResizeObserver(() => {
      const { width, height } = root.getBoundingClientRect();
      if (width > 0 && height > 0) {
        setContent({ width: Math.ceil(width), height: Math.ceil(height) });
      }
    });
    observer.observe(root);
    cleanupRef.current = () => observer.disconnect();
  }, [onPageLoad]);

  useEffect(() => () => cleanupRef.current?.(), []);

  const width = content?.width ?? Math.max(available, 320);
  const height = content?.height ?? 600;
  const scale = content == null || available === 0 ? 1 : Math.min(1, available / width);

  return (
    <div ref={wrapRef} className="bench-frame" style={{ height: Math.ceil(height * scale) }}>
      <iframe
        ref={iframeRef}
        src={src}
        title={title}
        onLoad={handleLoad}
        scrolling="no"
        style={{
          width,
          height,
          left: Math.max(0, (available - width * scale) / 2),
          transform: scale < 1 ? `scale(${scale})` : undefined,
          visibility: content == null ? "hidden" : undefined,
        }}
      />
      {content == null && <div className="bench-frame-loading">Loading…</div>}
      {scale < 1 && (
        <div className="bench-frame-scale" title="The page is scaled down to fit your window">
          Scaled to {Math.round(scale * 100)}%
        </div>
      )}
    </div>
  );
}

export default BenchFrame;
