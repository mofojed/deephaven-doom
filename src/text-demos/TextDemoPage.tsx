import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { DEMOS } from "./demos";
import { GRIDS, TextGrid } from "./grids";
import { Renderer } from "./grids/TextGridProps";
import { TextDemo, TextDemoInstance } from "./TextDemo";
import { createFrame } from "./TextFrame";
import "./TextDemoPage.css";
import "./grids/TextGrids.css";

function TextDemoView({ demo, grid }: { demo: TextDemo; grid: TextGrid }) {
  const frame = useMemo(() => createFrame(), []);
  const rendererRef = useRef<Renderer | null>(null);
  const instanceRef = useRef<TextDemoInstance | null>(null);
  const [isMuted, setIsMuted] = useState(false);

  const setRenderer = useCallback((renderer: Renderer | null) => {
    rendererRef.current = renderer;
  }, []);

  // Runs after the grid's effects, so the grid has registered its renderer
  useEffect(() => {
    let busy = false;
    const instance = demo.create(frame);
    instanceRef.current = instance;
    instance.start({
      ready: () => !busy && rendererRef.current != null,
      render: () => {
        const result = rendererRef.current?.();
        if (result instanceof Promise) {
          busy = true;
          result.finally(() => {
            busy = false;
          });
        }
      },
    });

    const { keyDown, keyUp } = instance;
    if (keyDown == null || keyUp == null) {
      return () => instance.stop();
    }
    // Capture keys before the grid does, so arrow keys steer Doom instead of the selection
    window.addEventListener("keydown", keyDown, true);
    window.addEventListener("keyup", keyUp, true);
    return () => {
      instance.stop();
      window.removeEventListener("keydown", keyDown, true);
      window.removeEventListener("keyup", keyUp, true);
    };
  }, [demo, frame]);

  const handleMuteClick = useCallback(() => {
    instanceRef.current?.setMuted?.(!isMuted);
    setIsMuted(!isMuted);
  }, [isMuted]);

  const Grid = grid.component;
  return (
    <>
      <p className="text-demo-description">
        {demo.description}
        {demo.id.startsWith("doom") && (
          <button type="button" className="doom-mute" onClick={handleMuteClick} aria-pressed={isMuted}>
            {isMuted ? "🔇 Unmute" : "🔊 Mute"}
          </button>
        )}
      </p>
      <div className="text-demo-grid">
        <Grid frame={frame} setRenderer={setRenderer} />
      </div>
    </>
  );
}

function TextDemoPage() {
  const { demoId, gridId } = useParams();
  const demo = DEMOS.find(({ id }) => id === demoId);
  const grid = GRIDS.find(({ id }) => id === gridId);

  return (
    <div className="text-demo-page">
      <nav className="text-demo-nav">
        <div>
          {DEMOS.map(({ id, name }) => (
            <Link key={id} to={`/text/${id}/${gridId ?? GRIDS[0].id}`} className={id === demoId ? "active" : ""}>
              {name}
            </Link>
          ))}
        </div>
        <div>
          {GRIDS.map(({ id, name }) => (
            <Link key={id} to={`/text/${demoId ?? DEMOS[0].id}/${id}`} className={id === gridId ? "active" : ""}>
              {name}
            </Link>
          ))}
        </div>
      </nav>
      {demo && grid ? (
        // Start everything fresh when the demo or grid changes
        <TextDemoView key={`${demo.id}/${grid.id}`} demo={demo} grid={grid} />
      ) : (
        <p>Unknown demo or grid. Pick one above.</p>
      )}
    </div>
  );
}

export default TextDemoPage;
