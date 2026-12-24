import React, { forwardRef, useEffect, useImperativeHandle, useMemo, useRef } from 'react';
import { Camera } from '../lib/camera';
import { getBox, getColorRange } from '../lib/data';
import type { Legend } from '../lib/overlay';
import { drawOverlay } from '../lib/overlay';
import { LocalizationRenderer } from '../lib/renderer';
import type { LocalizationData, Plane, ViewSettings } from '../lib/types';

/** Draw a sample of the localizations while the view moves, and all of them once it stops. */
const MOVING_LIMIT = 1_000_000;
const SETTLE_MS = 150;
const RADIANS_PER_PIXEL = 0.008;
const PAN_KEY_PIXELS = 40;
const ZOOM_STEP = 1.4;

export type ViewerHandle = {
  fit: () => void;
  zoom: (factor: number) => void;
  setPlane: (plane: Plane) => void;
  toBlob: () => Promise<Blob | null>;
};

type Props = {
  data: LocalizationData;
  settings: ViewSettings;
  legend: Legend;
  label: string;
  onError: (error: unknown) => void;
};

const Viewer = forwardRef<ViewerHandle, Props>(
  ({ data, settings, legend, label, onError }, ref) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const overlayRef = useRef<HTMLCanvasElement>(null);
    const readoutRef = useRef<HTMLDivElement>(null);
    const rendererRef = useRef<LocalizationRenderer>();
    const cameraRef = useRef(new Camera());
    const frameRef = useRef(0);
    const timerRef = useRef(0);
    const box = useMemo(() => getBox(data), [data]);

    // event listeners outlive a render, so they read the latest values from here
    const latest = useRef({ data, settings, legend, onError });
    latest.current = { data, settings, legend, onError };

    const drawing = useMemo(() => {
      const draw = (isMoving: boolean) => {
        const renderer = rendererRef.current;
        const overlay = overlayRef.current;
        if (!renderer || !overlay) return;
        const camera = cameraRef.current;
        const { data: d, settings: s, legend: l } = latest.current;
        const pixelRatio = Math.min(2, window.devicePixelRatio || 1);
        camera.zScale = s.mode === '3d' ? s.zScale : 1;
        renderer.render({
          camera,
          pixelRatio,
          colorBy: s.colorBy,
          colorRange: getColorRange(d, s.colorBy, s.filters),
          colormap: s.colormap,
          sigmaNm: s.sigmaNm,
          brightness: s.brightness,
          filters: s.filters,
          limit: isMoving ? MOVING_LIMIT : Infinity,
          updateLevel: !isMoving,
        });

        overlay.width = Math.round(camera.width * pixelRatio);
        overlay.height = Math.round(camera.height * pixelRatio);
        const ctx = overlay.getContext('2d')!;
        ctx.scale(pixelRatio, pixelRatio);
        drawOverlay(ctx, camera, l, s.mode === '3d' ? getBox(d) : undefined);
      };

      const schedule = (isMoving: boolean) => {
        cancelAnimationFrame(frameRef.current);
        window.clearTimeout(timerRef.current);
        frameRef.current = requestAnimationFrame(() => draw(isMoving));
        if (isMoving) timerRef.current = window.setTimeout(() => schedule(false), SETTLE_MS);
      };

      return { draw, schedule };
    }, []);

    // create the renderer, again if the browser takes the GPU context away
    useEffect(() => {
      const canvas = canvasRef.current!;
      const container = containerRef.current!;
      const start = () => {
        try {
          const renderer = new LocalizationRenderer(canvas);
          renderer.setData(data);
          rendererRef.current = renderer;
        } catch (e) {
          latest.current.onError(e);
        }
      };
      const handleLost = (event: Event) => {
        event.preventDefault();
        rendererRef.current = undefined;
      };
      const handleRestored = () => {
        start();
        drawing.schedule(false);
      };
      canvas.addEventListener('webglcontextlost', handleLost);
      canvas.addEventListener('webglcontextrestored', handleRestored);
      start();

      const camera = cameraRef.current;
      let isFitted = false;
      const observer = new ResizeObserver(() => {
        camera.width = Math.max(1, container.clientWidth);
        camera.height = Math.max(1, container.clientHeight);
        if (!isFitted) {
          camera.fit(getBox(data));
          isFitted = true;
        }
        drawing.schedule(false);
      });
      observer.observe(container);

      return () => {
        observer.disconnect();
        cancelAnimationFrame(frameRef.current);
        window.clearTimeout(timerRef.current);
        canvas.removeEventListener('webglcontextlost', handleLost);
        canvas.removeEventListener('webglcontextrestored', handleRestored);
        rendererRef.current?.dispose();
        rendererRef.current = undefined;
      };
    }, [data, drawing]);

    useEffect(() => {
      const camera = cameraRef.current;
      if (settings.mode === '3d') camera.setOblique();
      else camera.setPlane('xy');
      camera.zScale = settings.mode === '3d' ? latest.current.settings.zScale : 1;
      camera.fit(box);
      if (readoutRef.current) readoutRef.current.textContent = '';
    }, [settings.mode, box]);

    useEffect(() => {
      drawing.schedule(true);
    }, [settings, legend, drawing]);

    // React attaches wheel listeners as passive, which can't stop the page from scrolling
    useEffect(() => {
      const container = containerRef.current!;
      const handleWheel = (event: WheelEvent) => {
        event.preventDefault();
        const rect = container.getBoundingClientRect();
        const pixels = event.deltaMode === WheelEvent.DOM_DELTA_LINE ? 16 : 1;
        const factor = Math.exp(-Math.max(-200, Math.min(200, event.deltaY * pixels)) * 0.002);
        cameraRef.current.zoom(factor, event.clientX - rect.left, event.clientY - rect.top);
        drawing.schedule(true);
      };
      container.addEventListener('wheel', handleWheel, { passive: false });
      return () => container.removeEventListener('wheel', handleWheel);
    }, [drawing]);

    useImperativeHandle(
      ref,
      () => ({
        fit: () => {
          cameraRef.current.fit(box);
          drawing.schedule(true);
        },
        zoom: (factor) => {
          cameraRef.current.zoom(factor);
          drawing.schedule(true);
        },
        setPlane: (plane) => {
          cameraRef.current.setPlane(plane);
          cameraRef.current.fit(box);
          drawing.schedule(true);
        },
        toBlob: () => {
          // the picture on the canvas is gone after this task, so draw and copy it at once
          drawing.draw(false);
          const image = document.createElement('canvas');
          image.width = canvasRef.current!.width;
          image.height = canvasRef.current!.height;
          const ctx = image.getContext('2d')!;
          ctx.drawImage(canvasRef.current!, 0, 0);
          ctx.drawImage(overlayRef.current!, 0, 0);
          return new Promise((resolve) => {
            image.toBlob(resolve, 'image/png');
          });
        },
      }),
      [box, drawing],
    );

    const dragRef = useRef<{ x: number; y: number; isPan: boolean }>();

    const handlePointerDown = (event: React.PointerEvent) => {
      const isPan = settings.mode === '2d' || event.button !== 0 || event.shiftKey;
      dragRef.current = { x: event.clientX, y: event.clientY, isPan };
      event.currentTarget.setPointerCapture(event.pointerId);
    };

    const handlePointerMove = (event: React.PointerEvent) => {
      const camera = cameraRef.current;
      const drag = dragRef.current;
      if (drag) {
        const dx = event.clientX - drag.x;
        const dy = event.clientY - drag.y;
        if (drag.isPan) camera.pan(dx, dy);
        else camera.turn(0, dx * RADIANS_PER_PIXEL, dy * RADIANS_PER_PIXEL);
        drag.x = event.clientX;
        drag.y = event.clientY;
        drawing.schedule(true);
      }
      if (readoutRef.current && settings.mode === '2d') {
        const rect = event.currentTarget.getBoundingClientRect();
        const [x, y] = camera.unproject(event.clientX - rect.left, event.clientY - rect.top);
        readoutRef.current.textContent = `X ${x.toFixed(3)} µm   Y ${y.toFixed(3)} µm`;
      }
    };

    const stopDrag = () => {
      dragRef.current = undefined;
    };

    const handleKeyDown = (event: React.KeyboardEvent) => {
      const camera = cameraRef.current;
      const direction = {
        ArrowLeft: [1, 0],
        ArrowRight: [-1, 0],
        ArrowUp: [0, 1],
        ArrowDown: [0, -1],
      }[event.key];
      if (direction) camera.pan(direction[0] * PAN_KEY_PIXELS, direction[1] * PAN_KEY_PIXELS);
      else if (event.key === '+' || event.key === '=') camera.zoom(ZOOM_STEP);
      else if (event.key === '-') camera.zoom(1 / ZOOM_STEP);
      else if (event.key === '0') camera.fit(box);
      else return;
      event.preventDefault();
      drawing.schedule(true);
    };

    const layer: React.CSSProperties = {
      position: 'absolute',
      inset: 0,
      width: '100%',
      height: '100%',
    };

    return (
      <div
        ref={containerRef}
        role="application"
        aria-label={label}
        tabIndex={0}
        style={{
          position: 'relative',
          width: '100%',
          height: '100%',
          overflow: 'hidden',
          background: '#000',
          cursor: settings.mode === '2d' ? 'crosshair' : 'grab',
          touchAction: 'none',
        }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={stopDrag}
        onPointerCancel={stopDrag}
        onPointerLeave={() => {
          if (readoutRef.current) readoutRef.current.textContent = '';
        }}
        onContextMenu={(event) => event.preventDefault()}
        onKeyDown={handleKeyDown}
      >
        <canvas ref={canvasRef} style={layer} />
        <canvas ref={overlayRef} style={{ ...layer, pointerEvents: 'none' }} />
        <div
          ref={readoutRef}
          style={{
            position: 'absolute',
            top: 12,
            left: 16,
            color: 'rgba(255, 255, 255, 0.9)',
            fontSize: 12,
            fontVariantNumeric: 'tabular-nums',
            whiteSpace: 'pre',
            pointerEvents: 'none',
          }}
        />
      </div>
    );
  },
);

export default Viewer;
