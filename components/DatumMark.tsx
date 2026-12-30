"use client";

import React, { useEffect, useRef, useState } from "react";

interface DatumMarkProps {
  theme: "dark" | "light";
  size?: number;
  className?: string;
}

export default function DatumMark({
  theme,
  size = 34,
  className = "",
}: DatumMarkProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const img = new Image();
    img.crossOrigin = "anonymous";

    img.onload = () => {
      if (cancelled) return;
      const canvas = canvasRef.current;
      if (!canvas) return;

      const srcW = img.naturalWidth || 256;
      const srcH = img.naturalHeight || 256;

      // Sample onto an offscreen canvas to strip white background & crop tightly to the head icon
      const off = document.createElement("canvas");
      const workSize = 240;
      off.width = workSize;
      off.height = workSize;
      const octx = off.getContext("2d");
      if (!octx) return;

      const aspect = srcW / Math.max(srcH, 1);
      let drawW = workSize;
      let drawH = workSize;
      let offX = 0;
      let offY = 0;
      if (aspect > 1) {
        drawH = workSize / aspect;
        offY = (workSize - drawH) * 0.5;
      } else {
        drawW = workSize * aspect;
        offX = (workSize - drawW) * 0.5;
      }
      octx.drawImage(img, offX, offY, drawW, drawH);

      const imgData = octx.getImageData(0, 0, workSize, workSize);
      const d = imgData.data;

      let minX = workSize;
      let maxX = 0;
      let minY = workSize;
      let maxY = 0;
      const rowCounts = new Int32Array(workSize);

      for (let y = 0; y < workSize; y++) {
        for (let x = 0; x < workSize; x++) {
          const i = (y * workSize + x) * 4;
          const r = d[i];
          const g = d[i + 1];
          const b = d[i + 2];
          const a = d[i + 3];

          // Softly knock out white/near-white background pixels while preserving crisp anti-aliased edges
          const lum = 0.299 * r + 0.587 * g + 0.114 * b;
          const sat = Math.max(r, g, b) - Math.min(r, g, b);
          if (a < 20 || (lum > 234 && sat < 24)) {
            d[i + 3] = 0;
            continue;
          }

          if (lum > 205 && sat < 35) {
            const fade = Math.max(0, (234 - lum) / 29);
            d[i + 3] = Math.round(a * fade);
          }

          // Lift deep navy strokes in dark mode so the neural mesh stays crisp against #05070C
          if (theme === "dark" && b > r + 12 && lum < 120) {
            d[i] = Math.min(255, Math.round(r * 1.65 + 48));
            d[i + 1] = Math.min(255, Math.round(g * 1.75 + 64));
            d[i + 2] = Math.min(255, Math.round(b * 1.55 + 95));
          }

          if (d[i + 3] > 35) {
            rowCounts[y]++;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
          }
        }
      }

      if (maxY <= minY) return;

      // Auto-crop below the icon if the "DATUM" wordmark sits beneath a blank gap
      const totalH = maxY - minY;
      let iconMaxY = maxY;
      const gapStart = minY + Math.floor(totalH * 0.58);
      const gapEnd = minY + Math.floor(totalH * 0.9);
      for (let y = gapStart; y <= gapEnd; y++) {
        if (
          rowCounts[y] <= 1 &&
          rowCounts[Math.min(y + 1, workSize - 1)] <= 1
        ) {
          iconMaxY = y;
          break;
        }
      }

      for (let y = minY; y <= iconMaxY; y++) {
        for (let x = 0; x < workSize; x++) {
          const i = (y * workSize + x) * 4;
          if (d[i + 3] > 35) {
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
          }
        }
      }

      octx.putImageData(imgData, 0, 0);

      const cropW = Math.max(maxX - minX + 2, 1);
      const cropH = Math.max(iconMaxY - minY + 2, 1);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.round(size * dpr);
      canvas.height = Math.round(size * dpr);
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const pad = 2 * dpr;
      const avail = size * dpr - pad * 2;
      const scale = Math.min(avail / cropW, avail / cropH);
      const destW = cropW * scale;
      const destH = cropH * scale;
      const destX = (canvas.width - destW) * 0.5;
      const destY = (canvas.height - destH) * 0.5;

      ctx.drawImage(
        off,
        minX,
        minY,
        cropW,
        cropH,
        destX,
        destY,
        destW,
        destH
      );
      setReady(true);
    };

    img.src = "/datum.png";
    return () => {
      cancelled = true;
    };
  }, [theme, size]);

  return (
    <canvas
      ref={canvasRef}
      width={size}
      height={size}
      style={{
        width: size,
        height: size,
        opacity: ready ? 1 : 0,
        transition: "opacity 200ms ease",
      }}
      className={`block shrink-0 ${className}`}
      aria-label="DATUM emblem"
    />
  );
}