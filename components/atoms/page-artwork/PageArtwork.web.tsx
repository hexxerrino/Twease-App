import { useLayoutEffect, useRef } from "react";

import { palette } from "@/components/palette";
import { useDesktopBoard } from "@/hooks/useDesktopBoard";

import { PaperBackground } from "./PaperBackground";
import { drawPaths, type Artwork } from "./artwork";

export type { Artwork } from "./artwork";

export function PageArtwork({ artwork }: { artwork: Artwork }) {
  const desktop = useDesktopBoard();

  return desktop ? <CanvasArtwork artwork={artwork} /> : <PaperBackground />;
}

function CanvasArtwork({ artwork }: { artwork: Artwork }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useLayoutEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;

    let previousSize = "";
    const draw = () => {
      const { clientWidth, clientHeight } = canvas;
      if (!clientWidth || !clientHeight) return;

      const pixelRatio = Math.min(window.devicePixelRatio || 1, 3, 4096 / Math.max(clientWidth, clientHeight));
      const size = `${clientWidth}:${clientHeight}:${pixelRatio}`;
      if (size === previousSize) return;

      const context = canvas.getContext("2d", { alpha: false });
      if (!context) return;

      canvas.width = Math.round(clientWidth * pixelRatio);
      canvas.height = Math.round(clientHeight * pixelRatio);
      context.scale(canvas.width / clientWidth, canvas.height / clientHeight);
      context.fillStyle = palette.canvas;
      context.fillRect(0, 0, clientWidth, clientHeight);

      for (const { path, clip, color, opacity, strokeWidth } of drawPaths(artwork, clientWidth, clientHeight)) {
        const shape = new Path2D(path);
        context.save();

        if (clip) context.clip(new Path2D(clip));
        context.globalAlpha = opacity;

        if (strokeWidth) {
          context.strokeStyle = color;
          context.lineWidth = strokeWidth;
          context.lineCap = "round";
          context.stroke(shape);
        } else {
          context.fillStyle = color;
          context.fill(shape);
        }

        context.restore();
      }

      previousSize = size;
    };

    draw();

    // A preloaded scene has no size until it becomes visible. Draw as soon as it does.
    const observer = new ResizeObserver(draw);
    observer.observe(canvas);
    window.addEventListener("resize", draw);

    return () => {
      observer.disconnect();
      window.removeEventListener("resize", draw);
    };
  }, [artwork]);

  return (
    <canvas
      aria-hidden="true"
      data-artwork={artwork}
      ref={ref}
      style={{
        position: "absolute",
        inset: 0,
        width: "100%",
        height: "100%",
        pointerEvents: "none",
        backgroundColor: palette.canvas,
      }}
    />
  );
}
