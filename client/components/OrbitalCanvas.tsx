"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import {
  damp,
  dampVec3,
  easeInOutSine,
  normalizeAngle,
  smootherstep,
  stepSpringVec3,
} from "@/lib/motion";

interface OrbitalCanvasProps {
  activeChapter: number;
  progressRef: React.MutableRefObject<number>;
  theme: "dark" | "light";
  reducedMotion: boolean;
  onSelectChapter?: (index: number) => void;
  onOpenSeniors?: () => void;
  onReturnFlightState?: (inFlight: boolean) => void;
}

const SAT_META = [
  { chapter: 1, code: "SAT-01", name: "Our Universe", sub: "NEURAL GRAPH" },
  { chapter: 2, code: "SAT-02", name: "Club Metrics", sub: "GAUSSIAN CURVE" },
  { chapter: 3, code: "SAT-03", name: "Events & Builds", sub: "TENSOR CUBE" },
  { chapter: 5, code: "SAT-04", name: "Community & Join", sub: "DATUM EMBLEM" },
] as const;

const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/_#";

/* --------------------------------------------------------------------------
 * EARTH SHADER — Dual-Theme
 * -------------------------------------------------------------------------- */
const EARTH_VERTEX_SHADER = `
  attribute float aLand;
  attribute float aSpark;

  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uPointSize;
  uniform vec3 uLandColor;
  uniform vec3 uOceanColor;
  uniform vec3 uRimColor;
  uniform vec3 uPrimaryColor;
  uniform vec3 uBgColor;
  uniform float uDarkMode;

  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPosition;

    vec3 localNorm = normalize(position);
    vec3 viewNorm = normalize(normalMatrix * localNorm);
    vec3 viewDir = normalize(-mvPosition.xyz);
    vec3 lightDir = normalize(vec3(-0.6, 0.72, 0.55));

    float facing = dot(viewNorm, viewDir);
    float frontMask = smoothstep(-0.18, 0.22, facing);

    float lit = clamp(dot(viewNorm, lightDir) * 0.72 + 0.38, 0.16, 1.0);
    float fresnel = pow(1.0 - max(facing, 0.0), 2.5);
    float twinkle = pow(max(0.0, sin(uTime * 1.6 + aSpark * 42.0)), 18.0) * aLand;

    if (uDarkMode > 0.5) {
      vec3 baseCol = mix(uOceanColor, mix(uLandColor, uPrimaryColor, lit * 0.42), aLand);
      vec3 rimMix = mix(baseCol * lit, uRimColor, fresnel * 0.72);
      vColor = mix(rimMix, vec3(1.0), twinkle * 0.65);

      float alpha = mix(0.24, 0.9, aLand) * mix(0.42, 1.0, lit);
      alpha = max(alpha, fresnel * 0.68);
      vAlpha = clamp(alpha + twinkle * 0.35, 0.0, 1.0) * frontMask;
    } else {
      vec3 landGrad = mix(uPrimaryColor, uLandColor, lit);
      vec3 baseCol = mix(uOceanColor, landGrad, aLand);
      vec3 shaded = mix(mix(baseCol, uBgColor, 0.36), baseCol, 0.35 + lit * 0.65);
      vec3 rimMix = mix(shaded, uRimColor, fresnel * 0.75);
      vColor = mix(rimMix, vec3(0.02, 0.72, 0.84), twinkle * 0.72);

      float alpha = mix(0.28, 0.88, aLand) * mix(0.52, 1.0, lit);
      alpha = max(alpha, fresnel * 0.72);
      vAlpha = clamp(alpha + twinkle * 0.2, 0.0, 1.0) * frontMask;
    }

    float depthScale = 12.2 / max(-mvPosition.z, 2.0);
    float sizeFactor = mix(0.8, 1.16, aLand) + fresnel * 0.2 + twinkle * 0.44;
    float lightSizeBoost = mix(1.02, 1.0, uDarkMode);
    gl_PointSize = clamp(uPointSize * lightSizeBoost * uPixelRatio * depthScale * sizeFactor, 1.35 * uPixelRatio, 4.2 * uPixelRatio);
  }
`;

const EARTH_FRAGMENT_SHADER = `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    float d = length(gl_PointCoord - vec2(0.5));
    if (d > 0.5 || vAlpha < 0.01) discard;
    float core = smoothstep(0.4, 0.12, d);
    float halo = exp(-d * d * 12.5) * 0.4;
    gl_FragColor = vec4(vColor, clamp(core + halo, 0.0, 1.0) * vAlpha);
  }
`;

/* --------------------------------------------------------------------------
 * NATURAL CRATERED MOON <-> APOLLO ASTRONAUT MORPH SHADER (Chapter 04 Seniors)
 * -------------------------------------------------------------------------- */
const HOME_MOON_VERTEX_SHADER = `
  attribute float aShade;
  attribute float aRimSpark;
  attribute vec3 aTarget;
  attribute vec3 aTargetColor;
  attribute float aTargetVisor;
  attribute float aRandom;

  uniform float uTime;
  uniform float uMorph;
  uniform float uPixelRatio;
  uniform float uPointSize;
  uniform float uDarkMode;
  uniform float uHover;
  uniform float uFocus;
  uniform float uOpacity;
  uniform vec3 uAccentColor;
  uniform vec3 uBgColor;
  uniform vec3 uMouseLocal;
  uniform float uMouseActive;

  varying vec3 vColor;
  varying float vAlpha;
  varying float vHot;

  void main() {
    float delay = aRandom * 0.22;
    float localT = smoothstep(delay, 1.0 - (0.22 - delay), clamp(uMorph, 0.0, 1.0));
    float swirl = sin(localT * 3.14159265);

    vec3 pos = mix(position, aTarget, localT);

    // Zero-G swirl drift mid-morph (matches the 4 satellites)
    float angle = aRandom * 6.283185 + uTime * 0.65;
    vec3 vortex = vec3(
      cos(angle) * sin(aRandom * 8.5 + uTime * 0.5),
      sin(angle * 1.15),
      sin(angle) * cos(aRandom * 7.2 - uTime * 0.5)
    ) * swirl * 0.34;
    pos += vortex;

    pos.y += sin(uTime * 0.85 + aRandom * 12.0) * 0.005;

    // Gentle cursor ripple when inspecting Chapter 04 Seniors
    float cursorGlow = 0.0;
    if (uMouseActive > 0.5) {
      vec3 diff = pos - uMouseLocal;
      float dist = length(diff);
      if (dist < 0.78 && dist > 0.0001) {
        cursorGlow = pow(1.0 - dist / 0.78, 2.0);
        if (dist < 0.48) {
          float falloff = 1.0 - dist / 0.48;
          pos += normalize(diff) * pow(falloff, 2.4) * 0.12;
        }
      }
    }

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPosition;

    // 1) Cratered Moon spherical shading (when localT = 0)
    vec3 localNorm = normalize(position);
    vec3 viewNorm = normalize(normalMatrix * localNorm);
    vec3 viewDir = normalize(-mvPosition.xyz);
    vec3 lightDir = normalize(vec3(-0.68, 0.55, 0.62));

    float facing = dot(viewNorm, viewDir);
    float sphereFront = smoothstep(-0.22, 0.18, facing);
    float frontMask = mix(sphereFront, 1.0, smoothstep(0.08, 0.42, localT));

    float lit = clamp(dot(viewNorm, lightDir) * 0.78 + 0.32, 0.14, 1.0);
    float fresnel = pow(1.0 - max(facing, 0.0), 2.4) * (1.0 - localT);
    float glint = pow(max(0.0, sin(uTime * 1.4 + aRimSpark * 36.0)), 14.0);

    // 2) Apollo Astronaut target shading (when localT = 1)
    float isGoldVisor = step(0.8, aTargetVisor);
    float isFlagGlow = step(0.35, aTargetVisor) * (1.0 - isGoldVisor);
    float zDepth = clamp((-mvPosition.z - 2.2) / 4.2, 0.0, 1.0);

    float hot = clamp(
      (isGoldVisor * 0.65 + isFlagGlow * 0.7) * localT +
      swirl * 0.34 +
      cursorGlow * 0.75 +
      uHover * 0.45,
      0.0,
      1.2
    );
    vHot = hot;

    if (uDarkMode > 0.5) {
      vec3 mariaCol = vec3(0.42, 0.50, 0.62);
      vec3 highlandCol = vec3(0.90, 0.94, 0.98);
      vec3 moonCol = mix(mariaCol, highlandCol, aShade) * lit;
      vec3 moonRim = mix(vec3(0.74, 0.88, 0.98), uAccentColor, 0.35 + uHover * 0.65);
      moonCol = mix(moonCol, moonRim, fresnel * (0.58 + uHover * 0.35));
      moonCol = mix(moonCol, vec3(1.0), glint * 0.3);

      vec3 goldCol = mix(vec3(0.98, 0.76, 0.24), vec3(1.0, 0.96, 0.82), glint * 0.55 + 0.15);
      vec3 flagCol = mix(uAccentColor, vec3(1.0), 0.35);
      vec3 astroCol = aTargetColor * mix(1.08, 0.66, zDepth);
      astroCol = mix(astroCol, goldCol, isGoldVisor);
      astroCol = mix(astroCol, flagCol, isFlagGlow * 0.85);

      vec3 col = mix(moonCol, astroCol, localT);
      col = mix(col, mix(uAccentColor, vec3(1.0), 0.45), clamp(cursorGlow * 0.52 + uHover * 0.24 + swirl * 0.2, 0.0, 0.85));
      vColor = col;

      float moonAlpha = clamp(mix(0.45, 0.98, lit) + fresnel * 0.45, 0.0, 1.0);
      float astroAlpha = clamp(mix(0.95, 0.62, zDepth) + (isGoldVisor + isFlagGlow) * 0.2, 0.0, 1.0);
      vAlpha = uOpacity * frontMask * mix(moonAlpha, astroAlpha, localT);
    } else {
      vec3 mariaCol = vec3(0.32, 0.43, 0.64);
      vec3 highlandCol = vec3(0.56, 0.68, 0.84);
      vec3 moonCol = mix(mariaCol, highlandCol, aShade);
      moonCol = mix(mix(moonCol, uBgColor, 0.38), moonCol, 0.4 + lit * 0.6);
      moonCol = mix(moonCol, uAccentColor, fresnel * (0.52 + uHover * 0.45));

      float sat = max(aTargetColor.r, max(aTargetColor.g, aTargetColor.b)) - min(aTargetColor.r, min(aTargetColor.g, aTargetColor.b));
      vec3 inkCol = mix(vec3(0.16, 0.28, 0.54), vec3(0.34, 0.48, 0.70), aShade);
      vec3 astroCol = mix(inkCol, aTargetColor * 0.82, smoothstep(0.16, 0.4, sat));
      astroCol = mix(astroCol, vec3(0.84, 0.56, 0.08), isGoldVisor);
      astroCol = mix(astroCol, uAccentColor, isFlagGlow * 0.85);
      astroCol = mix(astroCol, mix(astroCol, uBgColor, 0.4), zDepth * 0.75);

      vec3 col = mix(moonCol, astroCol, localT);
      col = mix(col, vec3(0.02, 0.66, 0.84), clamp(cursorGlow * 0.56 + uHover * 0.36 + swirl * 0.25, 0.0, 0.88));
      vColor = col;

      float moonAlpha = clamp(mix(0.46, 0.94, lit) + fresnel * 0.38, 0.0, 1.0);
      float astroAlpha = clamp(mix(0.92, 0.52, zDepth) + isGoldVisor * 0.12, 0.0, 1.0);
      vAlpha = uOpacity * frontMask * mix(moonAlpha, astroAlpha, localT);
    }

    float depthScale = 11.4 / max(-mvPosition.z, 1.6);
    float moonSize = 0.86 + aShade * 0.26 + fresnel * 0.2;
    float astroSize = mix(0.88, 1.12, isGoldVisor + isFlagGlow * 0.4) + hot * 0.22;
    gl_PointSize = clamp(uPointSize * uPixelRatio * depthScale * mix(moonSize, astroSize, localT), 1.3 * uPixelRatio, 4.0 * uPixelRatio);
  }
`;

const HOME_MOON_FRAGMENT_SHADER = `
  uniform float uDarkMode;
  varying vec3 vColor;
  varying float vAlpha;
  varying float vHot;

  void main() {
    float d = length(gl_PointCoord - vec2(0.5));
    if (d > 0.5 || vAlpha < 0.01) discard;

    if (uDarkMode > 0.5) {
      float core = smoothstep(0.4, 0.14, d);
      float halo = exp(-d * d * 13.5) * (0.3 + vHot * 0.3);
      vec3 col = mix(vColor, vec3(1.0), core * vHot * 0.32);
      gl_FragColor = vec4(col, clamp(core + halo, 0.0, 1.0) * vAlpha);
    } else {
      float core = smoothstep(0.44, 0.16, d);
      float halo = exp(-d * d * 15.0) * (0.18 + vHot * 0.18);
      gl_FragColor = vec4(vColor, clamp(core + halo, 0.0, 1.0) * vAlpha);
    }
  }
`;

/* --------------------------------------------------------------------------
 * SATELLITE & MORPH SHADER — Dual-Theme
 * -------------------------------------------------------------------------- */
const SAT_VERTEX_SHADER = `
  attribute vec3 aTarget;
  attribute vec3 aTargetColor;
  attribute float aRandom;
  attribute float aAccent;
  attribute float aFlow;

  uniform float uTime;
  uniform float uMorph;
  uniform float uPixelRatio;
  uniform float uPointScale;
  uniform vec3 uMouseLocal;
  uniform float uMouseActive;
  uniform vec3 uPrimaryColor;
  uniform vec3 uAccentColor;
  uniform vec3 uBgColor;
  uniform float uUseTargetColor;
  uniform float uIsImageTarget;
  uniform float uDarkMode;
  uniform float uFocus;
  uniform float uHover;
  uniform float uOpacity;
  uniform float uPulseSpeed;
  uniform float uPulseStrength;

  varying vec3 vColor;
  varying float vAlpha;
  varying float vHot;

  void main() {
    float delay = aRandom * 0.22;
    float localT = smoothstep(delay, 1.0 - (0.22 - delay), clamp(uMorph, 0.0, 1.0));
    float swirl = sin(localT * 3.14159265);

    vec3 pos = mix(position, aTarget, localT);

    float angle = aRandom * 6.283185 + uTime * 0.72;
    vec3 vortex = vec3(
      cos(angle) * sin(aRandom * 9.0 + uTime * 0.55),
      sin(angle * 1.15),
      sin(angle) * cos(aRandom * 7.5 - uTime * 0.55)
    ) * swirl * 0.36;
    pos += vortex;

    pos.y += sin(uTime * 0.85 + aRandom * 14.0) * 0.007;

    float wavePhase = fract(aFlow - uTime * uPulseSpeed);
    float pulse = pow(smoothstep(0.24, 0.0, abs(wavePhase - 0.5)), 2.4) * localT * uPulseStrength;

    vec3 diff = pos - uMouseLocal;
    float dist = length(diff);
    float repulseRadius = 0.54;
    float cursorGlow = 0.0;
    if (uMouseActive > 0.5 && dist < 0.82 && dist > 0.0001) {
      cursorGlow = pow(1.0 - dist / 0.82, 2.0);
      if (dist < repulseRadius) {
        float falloff = 1.0 - dist / repulseRadius;
        float push = pow(falloff, 2.5) * 0.14;
        pos += normalize(diff) * push;
      }
    }

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPosition;

    float zDepth = clamp((-mvPosition.z - 2.6) / 4.2, 0.0, 1.0);
    float hotBoost = clamp(pulse * 0.9 + cursorGlow * 0.75 + swirl * 0.35 + uHover * 0.45, 0.0, 1.2);
    vHot = hotBoost;

    float depthScale = 11.4 / max(-mvPosition.z, 1.8);
    float lightSatSize = mix(0.74, 1.04, localT);
    float darkSatSize = mix(0.84, 1.02, localT);
    float sizeBoost = mix(lightSatSize, darkSatSize, uDarkMode) + hotBoost * 0.26;

    gl_PointSize = clamp(
      uPointScale * uPixelRatio * depthScale * sizeBoost,
      1.25 * uPixelRatio,
      3.9 * uPixelRatio
    );

    if (uDarkMode > 0.5) {
      vec3 satCol = mix(uPrimaryColor, uAccentColor, aAccent);
      vec3 liftedTargetCol = min(vec3(1.0), aTargetColor * 1.28 + vec3(0.08, 0.14, 0.24));
      vec3 morphedCol = mix(satCol, liftedTargetCol, uUseTargetColor);

      float depthBright = mix(1.12, 0.56, zDepth);
      vec3 baseCol = mix(satCol, morphedCol, localT) * mix(1.0, depthBright, localT * 0.82);

      vec3 energyCol = mix(uAccentColor, vec3(1.0), 0.55);
      vec3 finalCol = mix(baseCol, energyCol, clamp(pulse * 0.78 + cursorGlow * 0.52 + uHover * 0.26, 0.0, 0.9));
      finalCol = mix(finalCol, uAccentColor, swirl * 0.22);

      vColor = finalCol;
      float baseAlpha = mix(0.74, 0.96, uFocus) * mix(1.0, mix(1.0, 0.54, zDepth), localT * 0.75);
      vAlpha = uOpacity * clamp(baseAlpha + hotBoost * 0.22, 0.0, 1.0);
    } else {
      vec3 brandIndigo = vec3(0.18, 0.30, 0.58);
      vec3 brandCobalt = vec3(0.05, 0.52, 0.82);
      vec3 brandTeal   = vec3(0.04, 0.67, 0.76);
      vec3 steelBlue   = vec3(0.35, 0.47, 0.64);

      vec3 satHull = mix(steelBlue, brandIndigo, aRandom * 0.45);
      vec3 satCol = mix(satHull, mix(brandCobalt, brandTeal, aRandom * 0.6), aAccent);

      float srcLum = dot(aTargetColor, vec3(0.299, 0.587, 0.114));
      float cyanBias = clamp((aTargetColor.g + aTargetColor.b) * 0.5 - aTargetColor.r, 0.0, 1.0);
      vec3 proceduralCol = mix(brandIndigo, brandCobalt, smoothstep(0.45, 0.88, srcLum));
      proceduralCol = mix(proceduralCol, brandTeal, smoothstep(0.16, 0.44, cyanBias));

      vec3 imageCol = pow(max(aTargetColor, vec3(0.001)), vec3(1.12)) * 0.94;

      vec3 lightTargetCol = mix(proceduralCol, imageCol, uIsImageTarget);
      vec3 morphedCol = mix(satCol, lightTargetCol, uUseTargetColor);

      vec3 baseCol = mix(satCol, morphedCol, localT);
      baseCol = mix(baseCol, mix(baseCol, uBgColor, 0.42), zDepth * localT * 0.78);

      vec3 energyCol = vec3(0.02, 0.68, 0.84);
      vec3 finalCol = mix(baseCol, energyCol, clamp(pulse * 0.74 + cursorGlow * 0.6 + uHover * 0.52, 0.0, 0.92));
      finalCol = mix(finalCol, brandTeal, swirl * 0.3);

      vColor = finalCol;
      float satAiriness = mix(0.58, 0.92, localT);
      float baseAlpha = satAiriness * mix(0.86, 1.0, uFocus) * mix(1.0, mix(1.0, 0.48, zDepth), localT * 0.7);
      vAlpha = uOpacity * clamp(baseAlpha + hotBoost * 0.16, 0.0, 1.0);
    }
  }
`;

const SAT_FRAGMENT_SHADER = `
  uniform float uDarkMode;
  varying vec3 vColor;
  varying float vAlpha;
  varying float vHot;

  void main() {
    float d = length(gl_PointCoord - vec2(0.5));
    if (d > 0.5 || vAlpha < 0.01) discard;

    if (uDarkMode > 0.5) {
      float core = smoothstep(0.32, 0.1, d);
      float halo = exp(-d * d * 13.5) * (0.36 + vHot * 0.34);
      float alpha = clamp(core + halo, 0.0, 1.0) * vAlpha;
      vec3 col = mix(vColor, vec3(1.0), core * vHot * 0.42);
      gl_FragColor = vec4(col, alpha);
    } else {
      float core = smoothstep(0.42, 0.16, d);
      float halo = exp(-d * d * 15.0) * (0.2 + vHot * 0.22);
      float alpha = clamp(core + halo, 0.0, 1.0) * vAlpha;
      vec3 col = mix(vColor, vec3(0.02, 0.64, 0.84), core * vHot * 0.38);
      gl_FragColor = vec4(col, alpha);
    }
  }
`;

interface TargetSample {
  positions: Float32Array;
  colors: Float32Array;
  flow: Float32Array;
}

/* --------------------------------------------------------------------------
 * CRATERED MOON SPHERE + APOLLO ASTRONAUT MORPH TARGET (Chapter 04 Seniors)
 * -------------------------------------------------------------------------- */
function sampleCrateredHomeMoon(count: number, radius: number) {
  const positions = new Float32Array(count * 3);
  const shades = new Float32Array(count);
  const sparks = new Float32Array(count);
  const randoms = new Float32Array(count);
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));

  const craters: THREE.Vector3[] = [];
  for (let c = 0; c < 9; c++) {
    const a = 0.8 + c * 1.37;
    const b = Math.sin(1.2 + c * 2.15) * 0.78;
    const rc = Math.sqrt(Math.max(0, 1 - b * b));
    craters.push(new THREE.Vector3(Math.cos(a) * rc, b, Math.sin(a) * rc).normalize());
  }

  const p = new THREE.Vector3();
  for (let i = 0; i < count; i++) {
    const y = 1 - (i / (count - 1)) * 2;
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = goldenAngle * i;
    p.set(Math.cos(theta) * r, y, Math.sin(theta) * r);

    let craterDelta = 0;
    for (let c = 0; c < craters.length; c++) {
      const d = p.distanceTo(craters[c]);
      if (d < 0.38) {
        const rim = Math.exp(-Math.pow((d - 0.3) / 0.06, 2)) * 0.065;
        const bowl = d < 0.28 ? -0.055 * (1 - d / 0.28) : 0;
        craterDelta += rim + bowl;
      }
    }

    const maria =
      Math.sin(p.x * 3.8 + 0.5) * Math.cos(p.y * 3.4 - p.z * 2.7) * 0.5 + 0.5;
    const finalR = radius * (1 + craterDelta);

    positions[i * 3] = p.x * finalR;
    positions[i * 3 + 1] = p.y * finalR;
    positions[i * 3 + 2] = p.z * finalR;

    shades[i] = THREE.MathUtils.clamp(0.32 + maria * 0.56 + craterDelta * 3.4, 0, 1);
    sparks[i] = Math.random();
    randoms[i] = Math.random();
  }

  return { positions, shades, sparks, randoms };
}

function sampleMoonAstronautTarget(count: number) {
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const visors = new Float32Array(count);

  let idx = 0;
  const scale = 1.16;
  const yOff = -0.96;

  const pushPt = (
    x: number,
    y: number,
    z: number,
    col: [number, number, number],
    visor = 0
  ) => {
    if (idx >= count) return;
    positions[idx * 3] = x * scale;
    positions[idx * 3 + 1] = (y + yOff) * scale;
    positions[idx * 3 + 2] = z * scale;
    const w = 0.92 + Math.random() * 0.1;
    colors[idx * 3] = col[0] * w;
    colors[idx * 3 + 1] = col[1] * w;
    colors[idx * 3 + 2] = col[2] * w;
    visors[idx] = visor;
    idx++;
  };

  const addCapsule = (
    a: [number, number, number],
    b: [number, number, number],
    radius: number,
    n: number,
    col: [number, number, number],
    stripeCol?: [number, number, number]
  ) => {
    const va = new THREE.Vector3(...a);
    const vb = new THREE.Vector3(...b);
    const dir = vb.clone().sub(va);
    const len = Math.max(dir.length(), 0.001);
    dir.divideScalar(len);
    const up = Math.abs(dir.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
    const u = new THREE.Vector3().crossVectors(dir, up).normalize();
    const v = new THREE.Vector3().crossVectors(dir, u).normalize();

    for (let i = 0; i < n && idx < count; i++) {
      const t = Math.random();
      const ang = Math.random() * Math.PI * 2;
      const rad = radius * (0.9 + Math.random() * 0.12);
      const px = va.x + dir.x * len * t + (u.x * Math.cos(ang) + v.x * Math.sin(ang)) * rad;
      const py = va.y + dir.y * len * t + (u.y * Math.cos(ang) + v.y * Math.sin(ang)) * rad;
      const pz = va.z + dir.z * len * t + (u.z * Math.cos(ang) + v.z * Math.sin(ang)) * rad;
      const isStripe = stripeCol && t > 0.78 && t < 0.88;
      pushPt(px, py, pz, isStripe ? stripeCol : col, 0);
    }
  };

  const addEllipsoid = (
    c: [number, number, number],
    rx: number,
    ry: number,
    rz: number,
    n: number,
    col: [number, number, number],
    visorTest = false
  ) => {
    const golden = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < n && idx < count; i++) {
      const y = 1 - (i / Math.max(n - 1, 1)) * 2;
      const rad = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = golden * i;
      const nx = Math.cos(theta) * rad;
      const nz = Math.sin(theta) * rad;

      const isVisor =
        visorTest && nz > 0.28 && Math.abs(nx) < 0.76 && y > -0.36 && y < 0.46
          ? 1.0
          : 0.0;
      const shell = isVisor > 0.5 ? 1.04 : 0.98 + Math.random() * 0.04;
      pushPt(
        c[0] + nx * rx * shell,
        c[1] + y * ry * shell,
        c[2] + nz * rz * shell,
        isVisor > 0.5 ? [0.98, 0.76, 0.24] : col,
        isVisor
      );
    }
  };

  const suitWhite: [number, number, number] = [0.94, 0.97, 1.0];
  const suitPack: [number, number, number] = [0.76, 0.84, 0.94];
  const gloveSlate: [number, number, number] = [0.56, 0.66, 0.82];
  const apolloRed: [number, number, number] = [0.94, 0.34, 0.36];
  const apolloBlue: [number, number, number] = [0.26, 0.64, 0.98];
  const cyanFlag: [number, number, number] = [0.4, 0.88, 0.98];

  // Shift astronaut slightly left so the planted flag balances the right frame
  const ax = -0.18;

  // 1) Large Apollo Helmet + Curved Gold Visor
  addEllipsoid([ax, 1.56, 0.04], 0.205, 0.215, 0.205, Math.floor(count * 0.19), suitWhite, true);

  // 2) Chunky Apollo Torso + Chest Connectors
  addCapsule([ax, 0.82, 0], [ax, 1.32, 0.02], 0.225, Math.floor(count * 0.17), suitWhite);
  const chestPorts: [[number, number, number], [number, number, number]][] = [
    [[ax - 0.085, 1.15, 0.235], apolloBlue],
    [[ax + 0.085, 1.15, 0.235], apolloBlue],
    [[ax - 0.09, 1.03, 0.23], apolloRed],
    [[ax + 0.09, 1.03, 0.23], apolloRed],
  ];
  for (const [pPos, pCol] of chestPorts) {
    addEllipsoid(pPos, 0.035, 0.035, 0.025, Math.floor(count * 0.012), pCol);
  }

  // 3) Bulky PLSS Life-Support Backpack + Antenna
  const packN = Math.floor(count * 0.11);
  for (let i = 0; i < packN; i++) {
    const face = i % 6;
    let x = (Math.random() - 0.5) * 0.38;
    let y = (Math.random() - 0.5) * 0.52;
    let z = (Math.random() - 0.5) * 0.22;
    if (face === 0) z = -0.11;
    else if (face === 1) z = 0.11;
    else if (face === 2) x = -0.19;
    else if (face === 3) x = 0.19;
    else if (face === 4) y = 0.26;
    else y = -0.26;
    pushPt(ax + x, 1.12 + y, -0.24 + z, suitPack, 0);
  }
  addCapsule(
    [ax + 0.14, 1.38, -0.24],
    [ax + 0.17, 1.84, -0.24],
    0.012,
    Math.floor(count * 0.012),
    suitPack
  );

  // 4) Arms (Left hand on hip, Right arm planting the DATUM lunar flag)
  const armSeg = Math.floor(count * 0.044);
  addCapsule([ax - 0.26, 1.3, 0.01], [ax - 0.44, 1.04, 0.08], 0.086, armSeg, suitWhite, apolloRed);
  addCapsule([ax - 0.44, 1.04, 0.08], [ax - 0.28, 0.84, 0.14], 0.078, armSeg, suitWhite, apolloRed);
  addEllipsoid([ax - 0.26, 0.82, 0.15], 0.068, 0.078, 0.06, Math.floor(count * 0.014), gloveSlate);

  addCapsule([ax + 0.26, 1.3, 0.01], [ax + 0.44, 1.2, 0.14], 0.086, armSeg, suitWhite, apolloRed);
  addCapsule([ax + 0.44, 1.2, 0.14], [ax + 0.56, 1.36, 0.2], 0.078, armSeg, suitWhite, apolloRed);
  addEllipsoid([ax + 0.58, 1.38, 0.2], 0.068, 0.078, 0.06, Math.floor(count * 0.014), gloveSlate);

  // 5) Thick Quilted Legs + Heavy Lunar Boots
  const legSeg = Math.floor(count * 0.052);
  addCapsule([ax - 0.14, 0.78, 0], [ax - 0.21, 0.42, 0.08], 0.104, legSeg, suitWhite, apolloRed);
  addCapsule([ax - 0.21, 0.42, 0.08], [ax - 0.24, 0.08, 0.05], 0.094, legSeg, suitWhite, gloveSlate);
  addEllipsoid([ax - 0.25, 0.05, 0.1], 0.095, 0.065, 0.15, Math.floor(count * 0.022), gloveSlate);

  addCapsule([ax + 0.14, 0.78, 0], [ax + 0.2, 0.42, -0.02], 0.104, legSeg, suitWhite, apolloRed);
  addCapsule([ax + 0.2, 0.42, -0.02], [ax + 0.23, 0.08, -0.05], 0.094, legSeg, suitWhite, gloveSlate);
  addEllipsoid([ax + 0.24, 0.05, 0.01], 0.095, 0.065, 0.15, Math.floor(count * 0.022), gloveSlate);

  // 6) Planted Lunar Flag (pole + top crossbar + rippling cyan banner)
  const flagX = ax + 0.6;
  const flagZ = 0.2;
  addCapsule([flagX, 0.0, flagZ], [flagX, 2.02, flagZ], 0.014, Math.floor(count * 0.024), suitPack);
  addCapsule([flagX, 2.0, flagZ], [flagX + 0.68, 2.0, flagZ], 0.01, Math.floor(count * 0.012), suitPack);
  const clothN = Math.floor(count * 0.075);
  for (let i = 0; i < clothN && idx < count; i++) {
    const u = Math.random();
    const v = Math.random();
    const wave = Math.sin(u * Math.PI * 2.2) * 0.045 * u;
    pushPt(flagX + 0.02 + u * 0.66, 1.56 + v * 0.42 + wave * 0.25, flagZ + wave, cyanFlag, 0.5);
  }

  // 7) Subtle lunar regolith disc beneath the boots using remaining budget
  while (idx < count) {
    const a = Math.random() * Math.PI * 2;
    const rad = Math.sqrt(Math.random()) * 0.92;
    const gx = rad * Math.cos(a);
    const gz = rad * Math.sin(a) * 0.65;
    const mound = Math.cos(rad * 1.45) * 0.06 - 0.03;
    pushPt(gx, mound, gz, [0.58, 0.68, 0.82], 0);
  }

  return { positions, colors, visors };
}

function sampleSatellite(
  count: number,
  tiltX: number,
  tiltZ: number
): { positions: Float32Array; accents: Float32Array } {
  const positions = new Float32Array(count * 3);
  const accents = new Float32Array(count);
  const euler = new THREE.Euler(tiltX, 0.25, tiltZ);
  const v = new THREE.Vector3();
  const scale = 0.44;

  for (let i = 0; i < count; i++) {
    const r = i / count;
    let isAccent = 0;

    if (r < 0.26) {
      const angle = Math.random() * Math.PI * 2;
      const h = (Math.random() - 0.5) * 0.72;
      const rad = 0.21 + (Math.random() - 0.5) * 0.025;
      v.set(Math.cos(angle) * rad, h, Math.sin(angle) * rad);
      isAccent = Math.abs(h) > 0.29 ? 1 : 0;
    } else if (r < 0.84) {
      const side = i % 2 === 0 ? 1 : -1;
      const u = Math.random();
      const w = Math.random() - 0.5;
      const px = side * (0.32 + u * 1.14);
      const py = w * 0.42;
      const pz = (Math.random() - 0.5) * 0.018;
      v.set(px, py, pz);
      const gridU = (u * 6) % 1;
      const gridW = ((w + 0.5) * 3) % 1;
      isAccent = gridU < 0.14 || gridW < 0.14 ? 1.0 : 0.42;
    } else {
      const angle = Math.random() * Math.PI * 2;
      const rad = Math.sqrt(Math.random()) * 0.28;
      const depth = rad * rad * 1.1;
      v.set(
        Math.cos(angle) * rad,
        -0.46 - depth * 0.5,
        Math.sin(angle) * rad + 0.16
      );
      isAccent = rad > 0.22 ? 1 : 0.2;
    }

    v.multiplyScalar(scale).applyEuler(euler);
    positions[i * 3] = v.x;
    positions[i * 3 + 1] = v.y;
    positions[i * 3 + 2] = v.z;
    accents[i] = isAccent;
  }

  return { positions, accents };
}

function sampleNeuralGraph(count: number): TargetSample {
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const flow = new Float32Array(count);

  const nodes: { pos: THREE.Vector3; layer: number }[] = [];
  const layers = [-1.1, -0.36, 0.36, 1.1];
  const counts = [4, 6, 6, 3];

  layers.forEach((x, li) => {
    const n = counts[li];
    for (let j = 0; j < n; j++) {
      const a = (j / n) * Math.PI * 2 + li * 0.52;
      const rad = li === 0 || li === 3 ? 0.54 : 0.84;
      nodes.push({
        pos: new THREE.Vector3(x, Math.cos(a) * rad, Math.sin(a) * rad),
        layer: li,
      });
    }
  });

  const edges: { a: THREE.Vector3; b: THREE.Vector3; layer: number }[] = [];
  for (let i = 0; i < nodes.length; i++) {
    for (let j = 0; j < nodes.length; j++) {
      if (nodes[j].layer === nodes[i].layer + 1 && (i + j) % 2 === 0) {
        edges.push({ a: nodes[i].pos, b: nodes[j].pos, layer: nodes[i].layer });
      }
    }
  }

  const nodeBudget = Math.floor(count * 0.44);
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));

  for (let i = 0; i < count; i++) {
    if (i < nodeBudget) {
      const node = nodes[i % nodes.length];
      const localIdx = Math.floor(i / nodes.length);
      const ptsPerNode = Math.max(1, Math.floor(nodeBudget / nodes.length));
      const y = 1 - (localIdx / Math.max(ptsPerNode - 1, 1)) * 2;
      const rad = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = goldenAngle * localIdx;
      const r = 0.115;

      positions[i * 3] = node.pos.x + Math.cos(theta) * rad * r;
      positions[i * 3 + 1] = node.pos.y + y * r;
      positions[i * 3 + 2] = node.pos.z + Math.sin(theta) * rad * r;

      flow[i] = node.layer / 3.0;
      const isInner = node.layer === 1 || node.layer === 2;
      colors[i * 3] = isInner ? 0.36 : 0.84;
      colors[i * 3 + 1] = isInner ? 0.84 : 0.92;
      colors[i * 3 + 2] = isInner ? 0.96 : 1.0;
    } else {
      const edgeIdx = (i - nodeBudget) % edges.length;
      const edge = edges[edgeIdx];
      const step = Math.floor((i - nodeBudget) / edges.length);
      const totalSteps = Math.max(1, Math.floor((count - nodeBudget) / edges.length));
      const t = (step + 0.5) / totalSteps;

      positions[i * 3] = THREE.MathUtils.lerp(edge.a.x, edge.b.x, t);
      positions[i * 3 + 1] = THREE.MathUtils.lerp(edge.a.y, edge.b.y, t);
      positions[i * 3 + 2] = THREE.MathUtils.lerp(edge.a.z, edge.b.z, t);

      flow[i] = (edge.layer + t) / 3.0;
      colors[i * 3] = 0.42;
      colors[i * 3 + 1] = 0.62;
      colors[i * 3 + 2] = 0.88;
    }
  }
  return { positions, colors, flow };
}

function sampleGaussianSurface(count: number): TargetSample {
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const flow = new Float32Array(count);
  const gridSide = Math.floor(Math.sqrt(count * 0.86));
  let idx = 0;

  for (let gx = 0; gx < gridSide && idx < count; gx++) {
    for (let gz = 0; gz < gridSide && idx < count; gz++) {
      const nx = (gx / (gridSide - 1)) * 2 - 1;
      const nz = (gz / (gridSide - 1)) * 2 - 1;
      const r2 = nx * nx + nz * nz;
      const h = Math.exp(-r2 * 2.8);
      const peak = h * 1.24 - 0.42;

      positions[idx * 3] = nx * 1.32;
      positions[idx * 3 + 1] = peak;
      positions[idx * 3 + 2] = nz * 1.32;

      flow[idx] = Math.min(1, Math.sqrt(r2) * 0.85);
      colors[idx * 3] = THREE.MathUtils.lerp(0.28, 0.84, h);
      colors[idx * 3 + 1] = THREE.MathUtils.lerp(0.48, 0.94, h);
      colors[idx * 3 + 2] = THREE.MathUtils.lerp(0.78, 1.0, h);
      idx++;
    }
  }

  while (idx < count) {
    const ring = (idx % 4) + 1;
    const rad = ring * 0.31;
    const a = (idx / count) * Math.PI * 2 * 23;
    const h = Math.exp(-(rad * rad) * 1.5);
    positions[idx * 3] = Math.cos(a) * rad * 1.05;
    positions[idx * 3 + 1] = h * 1.24 - 0.4;
    positions[idx * 3 + 2] = Math.sin(a) * rad * 1.05;
    flow[idx] = ring / 4.2;
    colors[idx * 3] = 0.4;
    colors[idx * 3 + 1] = 0.85;
    colors[idx * 3 + 2] = 0.96;
    idx++;
  }
  return { positions, colors, flow };
}

function sampleTensorCube(count: number): TargetSample {
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const flow = new Float32Array(count);
  const latticeBudget = Math.floor(count * 0.78);
  const gridN = 4;
  const span = 0.88;
  const lines: [THREE.Vector3, THREE.Vector3, boolean][] = [];

  for (let a = 0; a < gridN; a++) {
    const va = (a / (gridN - 1)) * 2 - 1;
    for (let b = 0; b < gridN; b++) {
      const vb = (b / (gridN - 1)) * 2 - 1;
      const isOuter = a === 0 || a === gridN - 1 || b === 0 || b === gridN - 1;
      lines.push([
        new THREE.Vector3(-span, va * span, vb * span),
        new THREE.Vector3(span, va * span, vb * span),
        isOuter,
      ]);
      lines.push([
        new THREE.Vector3(va * span, -span, vb * span),
        new THREE.Vector3(va * span, span, vb * span),
        isOuter,
      ]);
      lines.push([
        new THREE.Vector3(va * span, vb * span, -span),
        new THREE.Vector3(va * span, vb * span, span),
        isOuter,
      ]);
    }
  }

  for (let i = 0; i < count; i++) {
    if (i < latticeBudget) {
      const lineIdx = i % lines.length;
      const step = Math.floor(i / lines.length);
      const totalSteps = Math.max(1, Math.floor(latticeBudget / lines.length));
      const t = step / Math.max(totalSteps - 1, 1);
      const [p0, p1, isOuter] = lines[lineIdx];

      const x = THREE.MathUtils.lerp(p0.x, p1.x, t);
      const y = THREE.MathUtils.lerp(p0.y, p1.y, t);
      const z = THREE.MathUtils.lerp(p0.z, p1.z, t);

      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = z;

      flow[i] = ((x + y + z) / (span * 6) + 0.5) % 1;
      colors[i * 3] = isOuter ? 0.82 : 0.38;
      colors[i * 3 + 1] = isOuter ? 0.9 : 0.56;
      colors[i * 3 + 2] = isOuter ? 0.98 : 0.86;
    } else {
      const t = (i - latticeBudget) / Math.max(count - latticeBudget, 1);
      const a = t * Math.PI * 2;
      const rad = 1.4;
      positions[i * 3] = Math.cos(a) * rad;
      positions[i * 3 + 1] = Math.sin(a) * 0.35;
      positions[i * 3 + 2] = Math.sin(a) * rad;

      flow[i] = t;
      colors[i * 3] = 0.4;
      colors[i * 3 + 1] = 0.85;
      colors[i * 3 + 2] = 0.96;
    }
  }
  return { positions, colors, flow };
}

function sampleDatumIconProcedural(count: number): TargetSample {
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const flow = new Float32Array(count);

  const headPoly: [number, number][] = [
    [-0.14, 1.05], [-0.48, 0.98], [-0.75, 0.72], [-0.86, 0.36],
    [-0.86, 0.14], [-1.08, -0.18], [-0.84, -0.26], [-0.9, -0.44],
    [-0.82, -0.54], [-0.86, -0.66], [-0.78, -0.88], [-0.54, -1.04],
    [-0.16, -0.96], [0.14, -0.68], [0.2, 0.0], [0.15, 0.75],
  ];

  const pointInPoly = (px: number, py: number, poly: [number, number][]) => {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const xi = poly[i][0], yi = poly[i][1];
      const xj = poly[j][0], yj = poly[j][1];
      const intersect =
        yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi;
      if (intersect) inside = !inside;
    }
    return inside;
  };

  const meshNodes: [number, number][] = [
    [-0.18, 0.96], [0.24, 1.06], [0.64, 0.78], [0.2, 0.56],
    [-0.22, 0.34], [0.72, 0.18], [0.34, 0.04], [-0.36, -0.28],
    [0.02, -0.46], [0.56, -0.4], [0.32, -0.64], [0.52, -1.04],
  ];

  const meshEdges: [number, number][] = [
    [0, 1], [1, 2], [0, 3], [1, 3], [2, 3], [2, 5],
    [3, 4], [3, 6], [5, 6], [4, 7], [6, 8], [7, 8],
    [5, 9], [6, 9], [8, 10], [9, 10], [9, 11], [10, 11],
  ];

  const shards: [[number, number], [number, number], [number, number]][] = [
    [[0.72, 1.08], [0.92, 1.12], [0.86, 0.92]],
    [[0.94, 0.72], [1.14, 0.66], [0.98, 0.54]],
    [[0.88, 0.44], [1.16, 0.34], [0.94, 0.24]],
  ];

  const faceBudget = Math.floor(count * 0.52);
  const meshBudget = Math.floor(count * 0.38);
  let idx = 0;

  let attempts = 0;
  while (idx < faceBudget && attempts < faceBudget * 16) {
    attempts++;
    const x = -1.1 + Math.random() * 1.35;
    const y = -1.1 + Math.random() * 2.2;
    if (pointInPoly(x, y, headPoly)) {
      const grad = THREE.MathUtils.clamp((x + 1.05) / 1.3, 0, 1);
      positions[idx * 3] = x;
      positions[idx * 3 + 1] = y;
      positions[idx * 3 + 2] = (Math.random() - 0.5) * 0.06;
      flow[idx] = THREE.MathUtils.clamp((x + 1.1) / 2.3, 0, 1);
      colors[idx * 3] = THREE.MathUtils.lerp(0.1, 0.18, grad);
      colors[idx * 3 + 1] = THREE.MathUtils.lerp(0.66, 0.3, grad);
      colors[idx * 3 + 2] = THREE.MathUtils.lerp(0.76, 0.66, grad);
      idx++;
    }
  }

  while (idx < faceBudget + meshBudget) {
    const local = idx - faceBudget;
    let x = 0, y = 0;
    if (local < meshBudget * 0.35) {
      const n = meshNodes[local % meshNodes.length];
      const a = Math.random() * Math.PI * 2;
      x = n[0] + Math.cos(a) * 0.068;
      y = n[1] + Math.sin(a) * 0.068;
      positions[idx * 3] = x;
      positions[idx * 3 + 1] = y;
      positions[idx * 3 + 2] = 0.03;
      colors[idx * 3] = 0.14;
      colors[idx * 3 + 1] = 0.26;
      colors[idx * 3 + 2] = 0.58;
    } else {
      const [aIdx, bIdx] = meshEdges[local % meshEdges.length];
      const p0 = meshNodes[aIdx];
      const p1 = meshNodes[bIdx];
      const t = Math.random();
      x = THREE.MathUtils.lerp(p0[0], p1[0], t);
      y = THREE.MathUtils.lerp(p0[1], p1[1], t);
      positions[idx * 3] = x;
      positions[idx * 3 + 1] = y;
      positions[idx * 3 + 2] = 0.015;
      colors[idx * 3] = 0.18;
      colors[idx * 3 + 1] = 0.3;
      colors[idx * 3 + 2] = 0.62;
    }
    flow[idx] = THREE.MathUtils.clamp((x + 1.1) / 2.3, 0, 1);
    idx++;
  }

  while (idx < count) {
    const tri = shards[idx % shards.length];
    let r1 = Math.random();
    let r2 = Math.random();
    if (r1 + r2 > 1) {
      r1 = 1 - r1;
      r2 = 1 - r2;
    }
    const r0 = 1 - r1 - r2;
    const x = tri[0][0] * r0 + tri[1][0] * r1 + tri[2][0] * r2;
    const y = tri[0][1] * r0 + tri[1][1] * r1 + tri[2][1] * r2;
    positions[idx * 3] = x;
    positions[idx * 3 + 1] = y;
    positions[idx * 3 + 2] = 0.04;
    flow[idx] = THREE.MathUtils.clamp((x + 1.1) / 2.3, 0, 1);
    colors[idx * 3] = 0.18;
    colors[idx * 3 + 1] = 0.28;
    colors[idx * 3 + 2] = 0.6;
    idx++;
  }

  return { positions, colors, flow };
}

function loadDatumIconFromImage(
  src: string,
  count: number
): Promise<TargetSample | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";

    img.onload = () => {
      try {
        const size = 340;
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        if (!ctx) return resolve(null);

        ctx.clearRect(0, 0, size, size);
        const aspect = img.width / Math.max(img.height, 1);
        let drawW = size;
        let drawH = size;
        let offX = 0;
        let offY = 0;
        if (aspect > 1) {
          drawH = size / aspect;
          offY = (size - drawH) * 0.5;
        } else {
          drawW = size * aspect;
          offX = (size - drawW) * 0.5;
        }
        ctx.drawImage(img, offX, offY, drawW, drawH);

        const { data } = ctx.getImageData(0, 0, size, size);

        const isForeground = (x: number, y: number) => {
          const i = (y * size + x) * 4;
          const r = data[i], g = data[i + 1], b = data[i + 2], a = data[i + 3];
          if (a < 45) return false;
          const lum = 0.299 * r + 0.587 * g + 0.114 * b;
          const sat = Math.max(r, g, b) - Math.min(r, g, b);
          if (lum > 228 && sat < 24) return false;
          return true;
        };

        let minY = size, maxY = 0;
        const rowCounts = new Int32Array(size);
        for (let y = 0; y < size; y++) {
          for (let x = 0; x < size; x++) {
            if (isForeground(x, y)) {
              rowCounts[y]++;
              if (y < minY) minY = y;
              if (y > maxY) maxY = y;
            }
          }
        }
        if (maxY <= minY) return resolve(null);

        const totalH = maxY - minY;
        let iconMaxY = maxY;
        for (
          let y = minY + Math.floor(totalH * 0.58);
          y <= minY + Math.floor(totalH * 0.9);
          y++
        ) {
          if (rowCounts[y] <= 1 && rowCounts[Math.min(y + 1, size - 1)] <= 1) {
            iconMaxY = y;
            break;
          }
        }

        interface PixelPt {
          x: number;
          y: number;
          r: number;
          g: number;
          b: number;
        }

        let minX = size, maxX = 0;
        const edgePts: PixelPt[] = [];
        const fillPts: PixelPt[] = [];

        for (let y = minY; y <= iconMaxY; y++) {
          for (let x = 0; x < size; x++) {
            if (!isForeground(x, y)) continue;
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;

            const isEdge =
              x === 0 || x === size - 1 || y === minY || y === iconMaxY ||
              !isForeground(x - 1, y) || !isForeground(x + 1, y) ||
              !isForeground(x, y - 1) || !isForeground(x, y + 1);

            const i = (y * size + x) * 4;
            const pt: PixelPt = {
              x, y,
              r: data[i] / 255,
              g: data[i + 1] / 255,
              b: data[i + 2] / 255,
            };
            if (isEdge) edgePts.push(pt);
            else fillPts.push(pt);
          }
        }

        if (edgePts.length + fillPts.length < 60) return resolve(null);

        const boxW = Math.max(maxX - minX, 1);
        const boxH = Math.max(iconMaxY - minY, 1);
        const worldScale = 2.48 / Math.max(boxW, boxH);
        const cx = (minX + maxX) * 0.5;
        const cy = (minY + iconMaxY) * 0.5;

        const positions = new Float32Array(count * 3);
        const colors = new Float32Array(count * 3);
        const flow = new Float32Array(count);

        const edgeBudget = Math.min(Math.floor(count * 0.48), count);
        const fillBudget = count - edgeBudget;
        let outIdx = 0;

        for (let i = 0; i < edgeBudget && outIdx < count; i++) {
          const pool = edgePts.length > 0 ? edgePts : fillPts;
          const pt = pool[Math.floor((i / edgeBudget) * pool.length) % pool.length];
          positions[outIdx * 3] = (pt.x - cx + (Math.random() - 0.5) * 0.22) * worldScale;
          positions[outIdx * 3 + 1] = -(pt.y - cy + (Math.random() - 0.5) * 0.22) * worldScale;
          positions[outIdx * 3 + 2] = (Math.random() - 0.5) * 0.045 + 0.025;
          flow[outIdx] = THREE.MathUtils.clamp((pt.x - minX) / boxW, 0, 1);
          colors[outIdx * 3] = pt.r;
          colors[outIdx * 3 + 1] = pt.g;
          colors[outIdx * 3 + 2] = pt.b;
          outIdx++;
        }

        for (let i = 0; i < fillBudget && outIdx < count; i++) {
          const pool = fillPts.length > 0 ? fillPts : edgePts;
          const pt = pool[Math.floor((i / fillBudget) * pool.length) % pool.length];
          const nx = (pt.x - cx + (Math.random() - 0.5) * 0.35) * worldScale;
          const ny = -(pt.y - cy + (Math.random() - 0.5) * 0.35) * worldScale;
          const relief = Math.max(0, 1 - (nx * nx + ny * ny) * 0.32) * 0.06;
          positions[outIdx * 3] = nx;
          positions[outIdx * 3 + 1] = ny;
          positions[outIdx * 3 + 2] = (Math.random() - 0.5) * 0.055 + relief;
          flow[outIdx] = THREE.MathUtils.clamp((pt.x - minX) / boxW, 0, 1);
          colors[outIdx * 3] = pt.r;
          colors[outIdx * 3 + 1] = pt.g;
          colors[outIdx * 3 + 2] = pt.b;
          outIdx++;
        }

        resolve({ positions, colors, flow });
      } catch {
        resolve(null);
      }
    };

    img.onerror = () => resolve(null);
    img.src = src;
  });
}

/* --------------------------------------------------------------------------
 * CYBERPUNK 4-STAGE HUD CALLOUT (Shared by 4 Artificial Satellites + The Moon)
 * -------------------------------------------------------------------------- */
function CyberpunkCallout({
  code,
  sub,
  title,
  prompt,
  flipLeft,
  reducedMotion,
  onClick,
}: {
  code: string;
  sub: string;
  title: string;
  prompt?: string;
  flipLeft: boolean;
  reducedMotion: boolean;
  onClick: () => void;
}) {
  const [decodedTitle, setDecodedTitle] = useState<string>(title);

  useEffect(() => {
    if (reducedMotion) {
      setDecodedTitle(title);
      return;
    }

    let frame = 0;
    const totalFrames = 14;
    let intervalId: number | null = null;

    const startDelay = window.setTimeout(() => {
      intervalId = window.setInterval(() => {
        frame++;
        const resolvedChars = Math.floor((frame / totalFrames) * title.length);
        const next = title
          .split("")
          .map((ch, idx) => {
            if (ch === " ") return " ";
            if (idx < resolvedChars) return ch;
            return GLYPHS[(frame * 7 + idx * 13) % GLYPHS.length];
          })
          .join("");
        setDecodedTitle(next);

        if (frame >= totalFrames && intervalId !== null) {
          setDecodedTitle(title);
          window.clearInterval(intervalId);
        }
      }, 22);
    }, 240);

    return () => {
      window.clearTimeout(startDelay);
      if (intervalId !== null) window.clearInterval(intervalId);
    };
  }, [title, reducedMotion]);

  const diagX = flipLeft ? -36 : 36;
  const elbowX = flipLeft ? -54 : 54;
  const diagY = -36;

  return (
    <div className="relative pointer-events-none select-none">
      <span
        className="hud-ring absolute -left-2 -top-2 w-4 h-4 rounded-full border border-[var(--accent)]"
        aria-hidden="true"
      />
      <span
        className="hud-dot absolute -left-[3.5px] -top-[3.5px] w-[7px] h-[7px] rounded-full bg-[var(--accent)] shadow-[0_0_12px_var(--accent)]"
        aria-hidden="true"
      />

      <svg
        width="140"
        height="90"
        viewBox="-70 -64 140 90"
        className="absolute -left-[70px] -top-[64px] overflow-visible pointer-events-none"
        aria-hidden="true"
      >
        <polyline
          points={`0,0 ${diagX},${diagY} ${elbowX},${diagY}`}
          fill="none"
          stroke="var(--accent)"
          strokeWidth="1.4"
          strokeLinecap="square"
          className={reducedMotion ? "" : "hud-leader-path"}
        />
      </svg>

      <button
        type="button"
        onClick={onClick}
        className={`hud-chamfer pointer-events-auto absolute top-[-58px] cursor-pointer text-left border border-[var(--accent)] bg-[var(--surface-solid)]/95 backdrop-blur-md px-3.5 py-2 shadow-[0_10px_28px_-8px_rgba(2,132,199,0.28)] transition-colors hover:bg-[var(--surface-elevated)] ${
          flipLeft
            ? "right-[52px] " + (reducedMotion ? "" : "hud-box-left")
            : "left-[52px] " + (reducedMotion ? "" : "hud-box-right")
        }`}
      >
        <span
          className="absolute left-0 top-0 bottom-0 w-[3px] bg-[var(--accent)]"
          aria-hidden="true"
        />
        <div className="pl-1.5 flex items-center justify-between gap-4 whitespace-nowrap">
          <span className="font-mono-tech text-[9px] uppercase tracking-[0.2em] text-[var(--accent)]">
            {code}
          </span>
          <span className="font-mono-tech text-[8.5px] uppercase tracking-[0.16em] text-[var(--text-secondary)]">
            {sub}
          </span>
        </div>
        <div className="pl-1.5 mt-0.5 font-display text-[13px] font-semibold tracking-tight text-[var(--text-primary)] whitespace-nowrap">
          {decodedTitle}
        </div>
        {prompt && (
          <div className="pl-1.5 mt-1 font-mono-tech text-[8.5px] uppercase tracking-[0.18em] text-[var(--accent)]/90 whitespace-nowrap">
            {prompt}
          </div>
        )}
      </button>
    </div>
  );
}

type HoverTarget =
  | { kind: "sat"; index: number; flipLeft: boolean }
  | { kind: "moon"; flipLeft: boolean };

export default function OrbitalCanvas({
  activeChapter,
  progressRef,
  theme,
  reducedMotion,
  onSelectChapter,
  onOpenSeniors,
  onReturnFlightState,
}: OrbitalCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const calloutAnchorRef = useRef<HTMLDivElement | null>(null);

  // Persists across React StrictMode double-mounts so return flights never get lost
  const pendingReturnRef = useRef<"none" | "team" | "seniors" | null>(null);

  const chapterRef = useRef(activeChapter);
  const themeRef = useRef(theme);
  const reducedRef = useRef(reducedMotion);
  const onSelectRef = useRef(onSelectChapter);
  const onSeniorsRef = useRef(onOpenSeniors);
  const onFlightRef = useRef(onReturnFlightState);

  chapterRef.current = activeChapter;
  themeRef.current = theme;
  reducedRef.current = reducedMotion;
  onSelectRef.current = onSelectChapter;
  onSeniorsRef.current = onOpenSeniors;
  onFlightRef.current = onReturnFlightState;

  const [hoveredTarget, setHoveredTarget] = useState<HoverTarget | null>(null);
  const hoveredTargetRef = useRef<HoverTarget | null>(null);

  useEffect(() => {
    document.body.style.cursor = hoveredTarget !== null ? "pointer" : "";
    return () => {
      document.body.style.cursor = "";
    };
  }, [hoveredTarget]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let disposed = false;
    const isMobile = window.innerWidth < 768;
    const satParticleCount = isMobile ? 4200 : 9000;
    const earthParticleCount = isMobile ? 4200 : 8400;
    const moonParticleCount = isMobile ? 3600 : 7500;

    // Read incoming sector once and cache it in pendingReturnRef across StrictMode remounts
    if (pendingReturnRef.current === null) {
      let detected: "none" | "team" | "seniors" = "none";
      try {
        const prev = window.sessionStorage.getItem("datum-last-sector");
        if (!reducedRef.current) {
          if (prev === "team") detected = "team";
          else if (prev === "seniors") detected = "seniors";
        }
        window.sessionStorage.setItem("datum-last-sector", "home");
      } catch {
        // Ignore storage restrictions
      }
      pendingReturnRef.current = detected;
    }

    let returningFrom: "none" | "team" | "seniors" = pendingReturnRef.current;

    if (returningFrom !== "none") {
      onFlightRef.current?.(true);
    } else {
      onFlightRef.current?.(false);
    }

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      46,
      container.clientWidth / container.clientHeight,
      0.1,
      120
    );

    const EXO_X = 15.5;
    const MOON_ANCHOR = new THREE.Vector3(3.85, 2.25, -0.8);

    if (returningFrom === "team") {
      camera.position.set(EXO_X, 0.25, 9.8);
    } else if (returningFrom === "seniors") {
      camera.position.set(MOON_ANCHOR.x, MOON_ANCHOR.y + 0.1, 3.8);
    } else {
      camera.position.set(0, 0.85, 9.4);
    }

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    const dpr = Math.min(window.devicePixelRatio, 2);
    renderer.setPixelRatio(dpr);
    renderer.setSize(container.clientWidth, container.clientHeight);
    container.appendChild(renderer.domElement);

    // ---------------------------------------------------------
    // 0. DISTANT RINGED EXOPLANET STUB (x = +15.5) FOR /team RETURN FLIGHT
    // ---------------------------------------------------------
    const exoStubGroup = new THREE.Group();
    exoStubGroup.position.set(EXO_X, -0.15, 0);
    exoStubGroup.visible = returningFrom === "team";
    scene.add(exoStubGroup);

    const exoStubCount = isMobile ? 1200 : 2400;
    const exoPos = new Float32Array(exoStubCount * 3);
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    const ringEuler = new THREE.Euler(0.34, 0.1, -0.24);
    const tmpV = new THREE.Vector3();
    const exoSphereBudget = Math.floor(exoStubCount * 0.62);

    for (let i = 0; i < exoStubCount; i++) {
      if (i < exoSphereBudget) {
        const y = 1 - (i / (exoSphereBudget - 1)) * 2;
        const r = Math.sqrt(Math.max(0, 1 - y * y));
        const theta = goldenAngle * i;
        exoPos[i * 3] = Math.cos(theta) * r * 1.56;
        exoPos[i * 3 + 1] = y * 1.46;
        exoPos[i * 3 + 2] = Math.sin(theta) * r * 1.56;
      } else {
        const local = (i - exoSphereBudget) / Math.max(exoStubCount - exoSphereBudget, 1);
        const rad = THREE.MathUtils.lerp(1.9, 2.7, local);
        const a = (i * 2.399963) % (Math.PI * 2);
        tmpV.set(Math.cos(a) * rad, 0, Math.sin(a) * rad).applyEuler(ringEuler);
        exoPos[i * 3] = tmpV.x;
        exoPos[i * 3 + 1] = tmpV.y;
        exoPos[i * 3 + 2] = tmpV.z;
      }
    }
    const exoStubGeo = new THREE.BufferGeometry();
    exoStubGeo.setAttribute("position", new THREE.BufferAttribute(exoPos, 3));
    const exoStubMat = new THREE.PointsMaterial({
      size: 0.055,
      color: 0x64d9ef,
      transparent: true,
      opacity: returningFrom === "team" ? 0.78 : 0,
      depthWrite: false,
    });
    exoStubGroup.add(new THREE.Points(exoStubGeo, exoStubMat));

    const starCount = isMobile ? 280 : 520;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      starPos[i * 3] = -8 + Math.random() * 32;
      starPos[i * 3 + 1] = (Math.random() - 0.5) * 16;
      starPos[i * 3 + 2] = -6 - Math.random() * 14;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute("position", new THREE.BufferAttribute(starPos, 3));
    const starMat = new THREE.PointsMaterial({
      size: 0.04,
      color: 0x8eb2e8,
      transparent: true,
      opacity: returningFrom === "team" ? 0.34 : 0,
      depthWrite: false,
    });
    const starPoints = new THREE.Points(starGeo, starMat);
    starPoints.visible = returningFrom === "team";
    scene.add(starPoints);

    // ---------------------------------------------------------
    // 1. DUAL-THEME DOT-MATRIX EARTH DOME
    // ---------------------------------------------------------
    const earthCenterY = -4.55;
    const earthGroup = new THREE.Group();
    earthGroup.position.set(0, earthCenterY, 0);
    scene.add(earthGroup);

    const earthRadius = 4.35;
    const earthPos = new Float32Array(earthParticleCount * 3);
    const earthLandMask = new Float32Array(earthParticleCount);
    const earthSpark = new Float32Array(earthParticleCount);

    for (let i = 0; i < earthParticleCount; i++) {
      const y = 1 - (i / (earthParticleCount - 1)) * 2;
      const r = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = goldenAngle * i;
      const x = Math.cos(theta) * r;
      const z = Math.sin(theta) * r;

      const wave =
        Math.sin(x * 3.4 + z * 2.1) * Math.cos(y * 3.8 - x * 1.7) +
        0.5 * Math.sin(z * 5.2 - y * 2.4);
      earthLandMask[i] = wave > 0.08 ? 1.0 : 0.0;
      earthSpark[i] = Math.random();

      earthPos[i * 3] = x * earthRadius;
      earthPos[i * 3 + 1] = y * earthRadius;
      earthPos[i * 3 + 2] = z * earthRadius;
    }

    const earthGeo = new THREE.BufferGeometry();
    earthGeo.setAttribute("position", new THREE.BufferAttribute(earthPos, 3));
    earthGeo.setAttribute("aLand", new THREE.BufferAttribute(earthLandMask, 1));
    earthGeo.setAttribute("aSpark", new THREE.BufferAttribute(earthSpark, 1));

    const earthMat = new THREE.ShaderMaterial({
      vertexShader: EARTH_VERTEX_SHADER,
      fragmentShader: EARTH_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending,
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: dpr },
        uPointSize: { value: isMobile ? 1.45 : 1.65 },
        uLandColor: { value: new THREE.Color("#64D9EF") },
        uOceanColor: { value: new THREE.Color("#1C2E4A") },
        uRimColor: { value: new THREE.Color("#64D9EF") },
        uPrimaryColor: { value: new THREE.Color("#ECF0F6") },
        uBgColor: { value: new THREE.Color("#05070C") },
        uDarkMode: { value: 1.0 },
      },
    });
    const earthPoints = new THREE.Points(earthGeo, earthMat);
    earthGroup.add(earthPoints);

    const orbitMaterials: THREE.LineBasicMaterial[] = [];
    const createOrbitRing = (rx: number, rz: number, rotX: number, rotZ: number) => {
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i < 128; i++) {
        const a = (i / 128) * Math.PI * 2;
        pts.push(new THREE.Vector3(Math.cos(a) * rx, 0, Math.sin(a) * rz));
      }
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      const mat = new THREE.LineBasicMaterial({
        color: 0x64d9ef,
        transparent: true,
        opacity: 0.22,
      });
      orbitMaterials.push(mat);
      const loop = new THREE.LineLoop(geo, mat);
      loop.rotation.set(rotX, 0, rotZ);
      earthGroup.add(loop);
    };
    createOrbitRing(6.1, 5.5, 0.42, 0.24);
    createOrbitRing(7.2, 6.2, -0.35, -0.31);

    // ---------------------------------------------------------
    // 1B. NATURAL CRATERED MOON <-> APOLLO ASTRONAUT (Chapter 04 Seniors)
    // ---------------------------------------------------------
    const moonSample = sampleCrateredHomeMoon(moonParticleCount, 0.56);
    const moonAstroTarget = sampleMoonAstronautTarget(moonParticleCount);

    const moonGeo = new THREE.BufferGeometry();
    moonGeo.setAttribute(
      "position",
      new THREE.BufferAttribute(moonSample.positions, 3)
    );
    moonGeo.setAttribute(
      "aShade",
      new THREE.BufferAttribute(moonSample.shades, 1)
    );
    moonGeo.setAttribute(
      "aRimSpark",
      new THREE.BufferAttribute(moonSample.sparks, 1)
    );
    moonGeo.setAttribute(
      "aRandom",
      new THREE.BufferAttribute(moonSample.randoms, 1)
    );
    moonGeo.setAttribute(
      "aTarget",
      new THREE.BufferAttribute(moonAstroTarget.positions, 3)
    );
    moonGeo.setAttribute(
      "aTargetColor",
      new THREE.BufferAttribute(moonAstroTarget.colors, 3)
    );
    moonGeo.setAttribute(
      "aTargetVisor",
      new THREE.BufferAttribute(moonAstroTarget.visors, 1)
    );

    const moonMat = new THREE.ShaderMaterial({
      vertexShader: HOME_MOON_VERTEX_SHADER,
      fragmentShader: HOME_MOON_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending,
      uniforms: {
        uTime: { value: 0 },
        uMorph: { value: 0 },
        uPixelRatio: { value: dpr },
        uPointSize: { value: isMobile ? 1.25 : 1.38 },
        uDarkMode: { value: 1.0 },
        uHover: { value: 0 },
        uFocus: { value: 0 },
        uOpacity: { value: 1 },
        uAccentColor: { value: new THREE.Color("#64D9EF") },
        uBgColor: { value: new THREE.Color("#05070C") },
        uMouseLocal: { value: new THREE.Vector3(999, 999, 999) },
        uMouseActive: { value: 0 },
      },
    });

    const moonGroup = new THREE.Group();
    moonGroup.position.copy(MOON_ANCHOR);
    moonGroup.add(new THREE.Points(moonGeo, moonMat));
    scene.add(moonGroup);

    const moonRuntime = {
      phase: 0.0,
      pos: MOON_ANCHOR.clone(),
      focusTimer: 0,
      postMorphTime: 0,
      rotY: 0,
      hoverMix: 0,
      opacity: 1,
      scale: 1,
      screenX: -999,
      screenY: -999,
    };

    // ---------------------------------------------------------
    // 2. SUBTLE DOTTED WAVE HORIZON
    // ---------------------------------------------------------
    const waveCols = isMobile ? 34 : 52;
    const waveRows = isMobile ? 16 : 24;
    const waveCount = waveCols * waveRows;
    const wavePos = new Float32Array(waveCount * 3);
    const waveBase = new Float32Array(waveCount * 2);
    let wi = 0;
    for (let ix = 0; ix < waveCols; ix++) {
      for (let iz = 0; iz < waveRows; iz++) {
        const wx = (ix / (waveCols - 1) - 0.5) * 30;
        const wz = -10 + (iz / (waveRows - 1)) * 18;
        wavePos[wi * 3] = wx;
        wavePos[wi * 3 + 1] = -4.2;
        wavePos[wi * 3 + 2] = wz;
        waveBase[wi * 2] = wx;
        waveBase[wi * 2 + 1] = wz;
        wi++;
      }
    }
    const waveGeo = new THREE.BufferGeometry();
    waveGeo.setAttribute("position", new THREE.BufferAttribute(wavePos, 3));
    const waveMat = new THREE.PointsMaterial({
      size: 0.036,
      color: 0x64d9ef,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
    });
    scene.add(new THREE.Points(waveGeo, waveMat));

    // ---------------------------------------------------------
    // 3. FOUR REVOLVING & MORPHING ARTIFICIAL SATELLITES
    //    Mapped to Chapters 1, 2, 3, and 5 (Chapter 4 = LUNA / Seniors)
    // ---------------------------------------------------------
    interface SatConfig {
      chapter: number;
      anchorPos: THREE.Vector3;
      tilt: [number, number];
      target: TargetSample;
      orbitRy: number;
      orbitRxExtra: number;
      orbitTiltZ: number;
      orbitZ: number;
      speed: number;
      startPhase: number;
      direction: 1 | -1;
      pulseSpeed: number;
      pulseStrength: number;
      isImageTarget: boolean;
    }

    const satConfigs: SatConfig[] = [
      {
        chapter: 1,
        anchorPos: new THREE.Vector3(-4.1, 1.35, 1.2),
        tilt: [0.35, -0.45],
        target: sampleNeuralGraph(satParticleCount),
        orbitRy: 5.05,
        orbitRxExtra: 0.35,
        orbitTiltZ: 0.06,
        orbitZ: 0.9,
        speed: 0.036,
        startPhase: 0.16,
        direction: 1,
        pulseSpeed: 0.42,
        pulseStrength: 1.0,
        isImageTarget: false,
      },
      {
        chapter: 2,
        anchorPos: new THREE.Vector3(4.15, 1.1, 0.8),
        tilt: [-0.25, 0.52],
        target: sampleGaussianSurface(satParticleCount),
        orbitRy: 5.45,
        orbitRxExtra: 0.75,
        orbitTiltZ: -0.05,
        orbitZ: 0.4,
        speed: 0.03,
        startPhase: 0.78,
        direction: 1,
        pulseSpeed: 0.36,
        pulseStrength: 0.88,
        isImageTarget: false,
      },
      {
        chapter: 3,
        anchorPos: new THREE.Vector3(-3.1, 2.75, -3.5),
        tilt: [0.45, 0.3],
        target: sampleTensorCube(satParticleCount),
        orbitRy: 5.8,
        orbitRxExtra: 1.05,
        orbitTiltZ: -0.07,
        orbitZ: -0.4,
        speed: 0.026,
        startPhase: 0.35,
        direction: -1,
        pulseSpeed: 0.48,
        pulseStrength: 0.95,
        isImageTarget: false,
      },
      {
        chapter: 5,
        anchorPos: new THREE.Vector3(3.3, 2.55, -3.7),
        tilt: [-0.3, -0.35],
        target: sampleDatumIconProcedural(satParticleCount),
        orbitRy: 4.85,
        orbitRxExtra: 0.15,
        orbitTiltZ: 0.04,
        orbitZ: 0.15,
        speed: 0.033,
        startPhase: 0.88,
        direction: -1,
        pulseSpeed: 0.28,
        pulseStrength: 0.65,
        isImageTarget: true,
      },
    ];

    interface SatRuntime {
      group: THREE.Group;
      geometry: THREE.BufferGeometry;
      material: THREE.ShaderMaterial;
      cfg: SatConfig;
      orbitPhase: number;
      focusTimer: number;
      postMorphTime: number;
      rotY: number;
      hoverMix: number;
      currentOpacity: number;
      currentScale: number;
      pos: THREE.Vector3;
      screenX: number;
      screenY: number;
    }

    const satellites: SatRuntime[] = satConfigs.map((cfg) => {
      const { positions, accents } = sampleSatellite(
        satParticleCount,
        cfg.tilt[0],
        cfg.tilt[1]
      );
      const randoms = new Float32Array(satParticleCount);
      for (let i = 0; i < satParticleCount; i++) randoms[i] = Math.random();

      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
      geo.setAttribute("aTarget", new THREE.BufferAttribute(cfg.target.positions, 3));
      geo.setAttribute("aTargetColor", new THREE.BufferAttribute(cfg.target.colors, 3));
      geo.setAttribute("aFlow", new THREE.BufferAttribute(cfg.target.flow, 1));
      geo.setAttribute("aRandom", new THREE.BufferAttribute(randoms, 1));
      geo.setAttribute("aAccent", new THREE.BufferAttribute(accents, 1));

      const mat = new THREE.ShaderMaterial({
        vertexShader: SAT_VERTEX_SHADER,
        fragmentShader: SAT_FRAGMENT_SHADER,
        transparent: true,
        depthWrite: false,
        blending: THREE.NormalBlending,
        uniforms: {
          uTime: { value: 0 },
          uMorph: { value: 0 },
          uPixelRatio: { value: dpr },
          uPointScale: { value: isMobile ? 1.1 : 1.24 },
          uMouseLocal: { value: new THREE.Vector3(999, 999, 999) },
          uMouseActive: { value: 0 },
          uPrimaryColor: { value: new THREE.Color("#ECF0F6") },
          uAccentColor: { value: new THREE.Color("#64D9EF") },
          uBgColor: { value: new THREE.Color("#05070C") },
          uUseTargetColor: { value: 1.0 },
          uIsImageTarget: { value: cfg.isImageTarget ? 1.0 : 0.0 },
          uDarkMode: { value: 1.0 },
          uFocus: { value: 0 },
          uHover: { value: 0 },
          uOpacity: { value: 1 },
          uPulseSpeed: { value: cfg.pulseSpeed },
          uPulseStrength: { value: cfg.pulseStrength },
        },
      });

      const group = new THREE.Group();
      group.position.copy(cfg.anchorPos);
      group.add(new THREE.Points(geo, mat));
      scene.add(group);

      return {
        group,
        geometry: geo,
        material: mat,
        cfg,
        orbitPhase: cfg.startPhase,
        focusTimer: 0,
        postMorphTime: 0,
        rotY: 0,
        hoverMix: 0,
        currentOpacity: 1,
        currentScale: 1,
        pos: cfg.anchorPos.clone(),
        screenX: -999,
        screenY: -999,
      };
    });

    loadDatumIconFromImage("/datum.png", satParticleCount).then((sampled) => {
      if (disposed || !sampled) return;
      const sat4 = satellites[3];
      if (!sat4) return;
      sat4.geometry.setAttribute("aTarget", new THREE.BufferAttribute(sampled.positions, 3));
      sat4.geometry.setAttribute("aTargetColor", new THREE.BufferAttribute(sampled.colors, 3));
      sat4.geometry.setAttribute("aFlow", new THREE.BufferAttribute(sampled.flow, 1));
      sat4.geometry.attributes.aTarget.needsUpdate = true;
      sat4.geometry.attributes.aTargetColor.needsUpdate = true;
      sat4.geometry.attributes.aFlow.needsUpdate = true;
    });

    const applyThemeColors = (mode: "dark" | "light") => {
      const isDark = mode === "dark";
      const primary = new THREE.Color(isDark ? "#ECF0F6" : "#2B4A8C");
      const accent = new THREE.Color(isDark ? "#64D9EF" : "#089EB8");
      const bg = new THREE.Color(isDark ? "#05070C" : "#F4F7FB");

      exoStubMat.color.set(isDark ? "#64D9EF" : "#089EB8");
      starMat.color.set(isDark ? "#8EB2E8" : "#64748B");

      earthMat.uniforms.uLandColor.value.set(isDark ? "#64D9EF" : "#089EB8");
      earthMat.uniforms.uOceanColor.value.set(isDark ? "#1C2E4A" : "#9BB0C9");
      earthMat.uniforms.uRimColor.value.set(isDark ? "#64D9EF" : "#06B6D4");
      earthMat.uniforms.uPrimaryColor.value.copy(primary);
      earthMat.uniforms.uBgColor.value.copy(bg);
      earthMat.uniforms.uDarkMode.value = isDark ? 1.0 : 0.0;

      moonMat.uniforms.uAccentColor.value.copy(accent);
      moonMat.uniforms.uBgColor.value.copy(bg);
      moonMat.uniforms.uDarkMode.value = isDark ? 1.0 : 0.0;

      waveMat.color.set(isDark ? "#64D9EF" : "#7B96B8");
      waveMat.opacity = isDark ? 0.16 : 0.2;

      orbitMaterials.forEach((m) => {
        m.color.set(isDark ? "#64D9EF" : "#089EB8");
        m.opacity = isDark ? 0.22 : 0.24;
      });

      satellites.forEach(({ material }) => {
        material.uniforms.uPrimaryColor.value.copy(primary);
        material.uniforms.uAccentColor.value.copy(accent);
        material.uniforms.uBgColor.value.copy(bg);
        material.uniforms.uDarkMode.value = isDark ? 1.0 : 0.0;
        material.needsUpdate = true;
      });
    };

    applyThemeColors(themeRef.current);
    let lastAppliedTheme = themeRef.current;

    // ---------------------------------------------------------
    // 4. POINTER TRACKING (4 Artificial Satellites + The Moon)
    // ---------------------------------------------------------
    const pointerNDC = new THREE.Vector2(0, 0);
    const smoothPointer = new THREE.Vector2(0, 0);
    const pointerClient = { x: -999, y: -999, overInteractiveUI: false };
    const raycaster = new THREE.Raycaster();
    let pointerOnScreen = false;

    const handlePointerMove = (e: PointerEvent) => {
      pointerNDC.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointerNDC.y = -(e.clientY / window.innerHeight) * 2 + 1;
      pointerClient.x = e.clientX;
      pointerClient.y = e.clientY;
      pointerOnScreen = true;

      const target = e.target as HTMLElement | null;
      const inCallout = Boolean(target?.closest("[data-sat-callout='true']"));
      pointerClient.overInteractiveUI =
        !inCallout && Boolean(target?.closest("button, a, header, aside, nav"));
    };

    const handlePointerLeave = () => {
      pointerOnScreen = false;
      pointerClient.x = -999;
      pointerClient.y = -999;
      if (hoveredTargetRef.current !== null) {
        hoveredTargetRef.current = null;
        setHoveredTarget(null);
      }
    };

    const handleWindowClick = (e: MouseEvent) => {
      const cur = hoveredTargetRef.current;
      if (!cur) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest("button, a, header, aside, nav")) return;
      if (cur.kind === "moon") {
        // On Hero -> track & scroll smoothly into Chapter 04 Seniors (just like SAT-01..04)
        // If already on Chapter 04 -> descend onto the full 12-Astronaut lunar surface
        if (chapterRef.current === 4) {
          onSeniorsRef.current?.();
        } else {
          onSelectRef.current?.(4);
        }
      } else {
        onSelectRef.current?.(SAT_META[cur.index].chapter);
      }
    };

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("pointerleave", handlePointerLeave);
    window.addEventListener("click", handleWindowClick);

    const handleResize = () => {
      if (!container) return;
      camera.aspect = container.clientWidth / container.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);
    };
    window.addEventListener("resize", handleResize);

    // ---------------------------------------------------------
    // 5. CAMERA WAYPOINTS (0..5: Earth, SAT-01, SAT-02, SAT-03, LUNA, SAT-04)
    // ---------------------------------------------------------
    const currentCamPos = camera.position.clone();
    const currentLookAt = new THREE.Vector3(
      returningFrom === "team"
        ? EXO_X
        : returningFrom === "seniors"
          ? MOON_ANCHOR.x
          : 0,
      returningFrom === "team"
        ? -0.15
        : returningFrom === "seniors"
          ? MOON_ANCHOR.y
          : -0.35,
      returningFrom === "seniors" ? MOON_ANCHOR.z : 0
    );
    const camVel = new THREE.Vector3();
    const lookVel = new THREE.Vector3();
    const targetCamPos = new THREE.Vector3();
    const targetLookAt = new THREE.Vector3();
    const mousePlane = new THREE.Plane();
    const mouseWorld = new THREE.Vector3();
    const camDir = new THREE.Vector3();
    const orbitPos = new THREE.Vector3();
    const desiredPos = new THREE.Vector3();
    const projVec = new THREE.Vector3();

    const getWaypoints = (desktopOffset: number, extraZ: number) => [
      // 00: Earth Hero Overview
      {
        cam: new THREE.Vector3(0, 0.85, 9.4 + extraZ),
        look: new THREE.Vector3(0, -0.35, 0),
      },
      // 01: SAT-01 · Our Universe (Neural Graph)
      {
        cam: new THREE.Vector3(-4.1 - desktopOffset, 1.38, 5.55 + extraZ),
        look: new THREE.Vector3(-4.1 - desktopOffset, 1.35, 1.2),
      },
      // 02: SAT-02 · Club Metrics (Gaussian Curve)
      {
        cam: new THREE.Vector3(4.15 - desktopOffset, 1.13, 5.15 + extraZ),
        look: new THREE.Vector3(4.15 - desktopOffset, 1.1, 0.8),
      },
      // 03: SAT-03 · Events & Builds (Tensor Cube)
      {
        cam: new THREE.Vector3(-3.1 - desktopOffset, 2.78, 0.85 + extraZ),
        look: new THREE.Vector3(-3.1 - desktopOffset, 2.75, -3.5),
      },
      // 04: LUNA · Placed Seniors (Moon -> Apollo Astronaut)
      {
        cam: new THREE.Vector3(
          MOON_ANCHOR.x - desktopOffset,
          MOON_ANCHOR.y + 0.06,
          3.6 + extraZ
        ),
        look: new THREE.Vector3(
          MOON_ANCHOR.x - desktopOffset,
          MOON_ANCHOR.y,
          MOON_ANCHOR.z
        ),
      },
      // 05: SAT-04 · Community & Join (DATUM Emblem)
      {
        cam: new THREE.Vector3(3.3 - desktopOffset, 2.58, 0.72 + extraZ),
        look: new THREE.Vector3(3.3 - desktopOffset, 2.55, -3.7),
      },
    ];

    let returnElapsed = 0;
    const returnDuration = returningFrom === "seniors" ? 1.45 : 2.15;
    let flightNotifiedDone = returningFrom === "none";

    const clock = new THREE.Clock();
    let animId = 0;

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.04);
      const elapsed = clock.elapsedTime;
      const isReduced = reducedRef.current;
      const activeChap = chapterRef.current;

      if (themeRef.current !== lastAppliedTheme) {
        applyThemeColors(themeRef.current);
        lastAppliedTheme = themeRef.current;
      }

      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      const progress = THREE.MathUtils.clamp(progressRef.current, 0, 5);
      const desktopMode = w >= 1024;
      const extraZ = desktopMode ? 0 : 1.75;
      const waypoints = getWaypoints(desktopMode ? 1.48 : 0, extraZ);

      smoothPointer.x = damp(
        smoothPointer.x,
        pointerOnScreen && !isReduced ? pointerNDC.x : 0,
        4.2,
        dt
      );
      smoothPointer.y = damp(
        smoothPointer.y,
        pointerOnScreen && !isReduced ? pointerNDC.y : 0,
        4.2,
        dt
      );

      if (returningFrom !== "none") {
        returnElapsed += dt;
        const rawT = Math.min(returnElapsed / returnDuration, 1);
        const e = easeInOutSine(rawT);
        const arcLift = Math.sin(Math.PI * e);
        const destZ = 9.4 + extraZ;

        if (returningFrom === "team") {
          targetCamPos.set(
            THREE.MathUtils.lerp(EXO_X, 0, e) + smoothPointer.x * 0.14,
            THREE.MathUtils.lerp(0.25, 0.85, e) + arcLift * 1.2 + smoothPointer.y * 0.08,
            THREE.MathUtils.lerp(9.8, destZ, e) + arcLift * 7.8
          );
          const lookE = easeInOutSine(Math.min(rawT * 1.04, 1));
          targetLookAt.set(
            THREE.MathUtils.lerp(EXO_X, 0, lookE),
            THREE.MathUtils.lerp(-0.15, -0.35, lookE),
            0
          );

          exoStubGroup.rotation.y += dt * 0.08;
          const fadeOut = 1 - smootherstep(0.74, 1.0, rawT);
          exoStubMat.opacity = 0.78 * fadeOut;
          starMat.opacity = (themeRef.current === "dark" ? 0.34 : 0.2) * fadeOut;
        } else {
          targetCamPos.set(
            THREE.MathUtils.lerp(MOON_ANCHOR.x, 0, e) + smoothPointer.x * 0.14,
            THREE.MathUtils.lerp(MOON_ANCHOR.y + 0.1, 0.85, e) +
              arcLift * 0.55 +
              smoothPointer.y * 0.08,
            THREE.MathUtils.lerp(3.8, destZ, e) + arcLift * 1.6
          );
          const lookE = easeInOutSine(Math.min(rawT * 1.06, 1));
          targetLookAt.set(
            THREE.MathUtils.lerp(MOON_ANCHOR.x, 0, lookE),
            THREE.MathUtils.lerp(MOON_ANCHOR.y, -0.35, lookE),
            THREE.MathUtils.lerp(MOON_ANCHOR.z, 0, lookE)
          );
        }

        stepSpringVec3(currentCamPos, camVel, targetCamPos, 24, 9.4, dt);
        stepSpringVec3(currentLookAt, lookVel, targetLookAt, 24, 9.4, dt);

        if (!flightNotifiedDone && rawT >= 0.64) {
          flightNotifiedDone = true;
          onFlightRef.current?.(false);
        }

        if (rawT >= 1) {
          returningFrom = "none";
          pendingReturnRef.current = "none";
          exoStubGroup.visible = false;
          starPoints.visible = false;
        }
      } else {
        const idxA = Math.floor(progress);
        const idxB = Math.min(idxA + 1, waypoints.length - 1);
        const frac = smootherstep(0, 1, progress - idxA);

        targetCamPos.lerpVectors(waypoints[idxA].cam, waypoints[idxB].cam, frac);
        targetLookAt.lerpVectors(waypoints[idxA].look, waypoints[idxB].look, frac);

        targetCamPos.x += smoothPointer.x * 0.2;
        targetCamPos.y += smoothPointer.y * 0.14;

        const camLambda = isReduced ? 14 : 5.2;
        dampVec3(currentCamPos, targetCamPos, camLambda, dt);
        dampVec3(currentLookAt, targetLookAt, camLambda, dt);
      }

      camera.position.copy(currentCamPos);
      camera.lookAt(currentLookAt);

      earthMat.uniforms.uTime.value = isReduced ? 0 : elapsed;
      if (!isReduced) {
        earthPoints.rotation.y += dt * 0.052;
      }

      if (!isReduced) {
        const wAttr = waveGeo.getAttribute("position") as THREE.BufferAttribute;
        for (let i = 0; i < waveCount; i++) {
          const bx = waveBase[i * 2];
          const bz = waveBase[i * 2 + 1];
          const wy =
            -4.4 +
            Math.sin(bx * 0.28 + elapsed * 0.6) * 0.24 +
            Math.cos(bz * 0.35 - elapsed * 0.4) * 0.18;
          wAttr.setY(i, wy);
        }
        wAttr.needsUpdate = true;
      }

      const heroHalfH =
        Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5)) * (9.4 + extraZ);
      const heroHalfW = heroHalfH * camera.aspect;
      const heroWeight = 1 - smootherstep(0.06, 0.58, progress);

      camera.getWorldDirection(camDir);
      if (pointerOnScreen && !isReduced) {
        raycaster.setFromCamera(pointerNDC, camera);
      }

      // ---------------------------------------------------------
      // UPDATE NATURAL CRATERED MOON (Hero Orbit <-> Chapter 04 Apollo Astronaut)
      // ---------------------------------------------------------
      const moonDistFromFocus = Math.abs(progress - 4);
      const moonFocusWeight = 1 - smootherstep(0.15, 0.72, moonDistFromFocus);
      const isMoonActiveChapter = activeChap === 4;
      const isMoonHovered =
        returningFrom === "none" &&
        hoveredTargetRef.current?.kind === "moon" &&
        heroWeight > 0.65;

      if (isMoonActiveChapter && moonDistFromFocus < 0.45) {
        moonRuntime.focusTimer = isReduced
          ? 1
          : Math.min(1, moonRuntime.focusTimer + dt * 0.54);
      } else {
        moonRuntime.focusTimer = isReduced
          ? 0
          : Math.max(0, moonRuntime.focusTimer - dt * 1.15);
      }

      const moonMorph = smootherstep(0.24, 1.0, moonRuntime.focusTimer);

      if (!isReduced) {
        moonRuntime.phase += dt * (isMoonHovered ? 0.04 : 0.16);
      }

      const moonBaseX = desktopMode
        ? Math.min(heroHalfW * 0.7, 4.35)
        : Math.min(heroHalfW * 0.62, 2.35);
      const moonBaseY = desktopMode ? 2.18 : 2.65;

      if (heroWeight > 0.5) {
        desiredPos.set(
          moonBaseX + Math.sin(moonRuntime.phase) * 0.24,
          moonBaseY + Math.cos(moonRuntime.phase * 0.85) * 0.18,
          -0.55 + Math.cos(moonRuntime.phase) * 0.2
        );
        dampVec3(moonRuntime.pos, desiredPos, isReduced ? 16 : 6.0, dt);
      } else {
        const hoverY = isReduced ? 0 : Math.sin(elapsed * 0.8) * 0.04;
        desiredPos.set(MOON_ANCHOR.x, MOON_ANCHOR.y + hoverY, MOON_ANCHOR.z);
        dampVec3(moonRuntime.pos, desiredPos, isReduced ? 16 : 6.0, dt);
      }
      moonGroup.position.copy(moonRuntime.pos);

      moonRuntime.hoverMix = damp(
        moonRuntime.hoverMix,
        isMoonHovered ? 1 : 0,
        8.0,
        dt
      );

      const moonTargetScale =
        heroWeight > 0.5
          ? (desktopMode ? 1.0 : 0.82) * (1 + moonRuntime.hoverMix * 0.11)
          : THREE.MathUtils.lerp(1.24, 0.96, moonMorph);
      moonRuntime.scale = damp(moonRuntime.scale, moonTargetScale, 5.5, dt);
      moonGroup.scale.setScalar(moonRuntime.scale);

      const moonTargetOpacity =
        heroWeight > 0.4 ? heroWeight : moonFocusWeight;
      moonRuntime.opacity = damp(
        moonRuntime.opacity,
        moonTargetOpacity,
        6.5,
        dt
      );

      if (isReduced) {
        moonRuntime.rotY = 0;
        moonRuntime.postMorphTime = 0;
      } else if (heroWeight > 0.5) {
        moonRuntime.postMorphTime = 0;
        moonRuntime.rotY += dt * (isMoonHovered ? 0.05 : 0.12);
      } else if (isMoonActiveChapter && moonMorph >= 0.96) {
        moonRuntime.postMorphTime += dt;
        moonRuntime.rotY = Math.sin(moonRuntime.postMorphTime * 0.42) * 0.22;
      } else {
        moonRuntime.postMorphTime = 0;
        moonRuntime.rotY = damp(normalizeAngle(moonRuntime.rotY), 0, 7.0, dt);
      }
      moonGroup.rotation.y = moonRuntime.rotY;

      moonMat.uniforms.uTime.value = isReduced ? 0 : elapsed;
      moonMat.uniforms.uMorph.value = moonMorph;
      moonMat.uniforms.uFocus.value = moonFocusWeight;
      moonMat.uniforms.uHover.value = moonRuntime.hoverMix;
      moonMat.uniforms.uOpacity.value = moonRuntime.opacity;
      moonGroup.visible = moonRuntime.opacity > 0.01;

      if (pointerOnScreen && !isReduced && moonDistFromFocus < 0.65) {
        mousePlane.setFromNormalAndCoplanarPoint(camDir, moonGroup.position);
        if (raycaster.ray.intersectPlane(mousePlane, mouseWorld)) {
          moonMat.uniforms.uMouseLocal.value.copy(
            moonGroup.worldToLocal(mouseWorld.clone())
          );
          moonMat.uniforms.uMouseActive.value = 1;
        }
      } else {
        moonMat.uniforms.uMouseActive.value = 0;
      }

      let bestTarget: HoverTarget | null = null;
      let bestDist = 72;

      if (returningFrom === "none" && heroWeight > 0.65) {
        projVec.copy(moonRuntime.pos).project(camera);
        moonRuntime.screenX = (projVec.x * 0.5 + 0.5) * w;
        moonRuntime.screenY = (-projVec.y * 0.5 + 0.5) * h;

        if (pointerOnScreen && !pointerClient.overInteractiveUI) {
          const dMoon = Math.hypot(
            pointerClient.x - moonRuntime.screenX,
            pointerClient.y - moonRuntime.screenY
          );
          const moonLimit =
            hoveredTargetRef.current?.kind === "moon" ? 102 : 76;
          if (dMoon < moonLimit) {
            bestDist = dMoon;
            bestTarget = {
              kind: "moon",
              flipLeft: moonRuntime.screenX > w * 0.58,
            };
          }
        }
      } else {
        moonRuntime.screenX = -999;
        moonRuntime.screenY = -999;
      }

      // ---------------------------------------------------------
      // UPDATE 4 ARTIFICIAL SATELLITES (Chapters 1, 2, 3, 5)
      // ---------------------------------------------------------
      for (let index = 0; index < satellites.length; index++) {
        const sat = satellites[index];
        const chapterNum = sat.cfg.chapter;
        const isActive = activeChap === chapterNum;
        const isHovered =
          returningFrom === "none" &&
          hoveredTargetRef.current?.kind === "sat" &&
          hoveredTargetRef.current.index === index &&
          heroWeight > 0.65;
        const distFromFocus = Math.abs(progress - chapterNum);
        const focusWeight = 1 - smootherstep(0.15, 0.72, distFromFocus);

        const speedFactor = isHovered ? 0.16 : 1.0;
        if (!isReduced) {
          sat.orbitPhase =
            (((sat.orbitPhase +
              dt * sat.cfg.speed * sat.cfg.direction * speedFactor) %
              1) +
              1) %
            1;
        }
        const u = sat.orbitPhase;
        const maxArcAngle = 1.18;
        const angle = THREE.MathUtils.lerp(-maxArcAngle, maxArcAngle, u);

        const rx = heroHalfW + 1.1 + sat.cfg.orbitRxExtra;
        const ox = Math.sin(angle) * rx;
        const oy = Math.cos(angle) * sat.cfg.orbitRy;
        const cosT = Math.cos(sat.cfg.orbitTiltZ);
        const sinT = Math.sin(sat.cfg.orbitTiltZ);

        orbitPos.set(
          ox * cosT - oy * sinT,
          earthCenterY + (ox * sinT + oy * cosT),
          sat.cfg.orbitZ + Math.cos(angle) * 0.4
        );

        const edgeEnvelope =
          smootherstep(0.0, 0.08, u) * smootherstep(1.0, 0.92, u);

        const hoverY = isReduced
          ? 0
          : Math.sin(elapsed * 0.85 + index * 1.7) * 0.045;

        if (heroWeight > 0.5) {
          desiredPos.copy(orbitPos);
          if (edgeEnvelope < 0.02) {
            sat.pos.copy(desiredPos);
          } else {
            dampVec3(sat.pos, desiredPos, isReduced ? 16 : 8.5, dt);
          }
        } else {
          desiredPos.set(
            sat.cfg.anchorPos.x,
            sat.cfg.anchorPos.y + hoverY,
            sat.cfg.anchorPos.z
          );
          dampVec3(sat.pos, desiredPos, isReduced ? 16 : 6.0, dt);
        }

        sat.group.position.copy(sat.pos);

        if (returningFrom === "none" && heroWeight > 0.65 && edgeEnvelope > 0.25) {
          projVec.copy(sat.pos).project(camera);
          sat.screenX = (projVec.x * 0.5 + 0.5) * w;
          sat.screenY = (-projVec.y * 0.5 + 0.5) * h;

          if (pointerOnScreen && !pointerClient.overInteractiveUI) {
            const distPx = Math.hypot(
              pointerClient.x - sat.screenX,
              pointerClient.y - sat.screenY
            );
            const wasThisSat =
              hoveredTargetRef.current?.kind === "sat" &&
              hoveredTargetRef.current.index === index;
            const limit = wasThisSat ? 95 : 64;
            if (distPx < limit && distPx < bestDist + (wasThisSat ? 26 : 0)) {
              bestDist = distPx;
              bestTarget = {
                kind: "sat",
                index,
                flipLeft: sat.screenX > w * 0.64,
              };
            }
          }
        } else {
          sat.screenX = -999;
          sat.screenY = -999;
        }

        if (isActive && distFromFocus < 0.45) {
          sat.focusTimer = isReduced
            ? 1
            : Math.min(1, sat.focusTimer + dt * 0.54);
        } else {
          sat.focusTimer = isReduced
            ? 0
            : Math.max(0, sat.focusTimer - dt * 1.15);
        }

        const morphValue = smootherstep(0.24, 1.0, sat.focusTimer);
        sat.hoverMix = damp(sat.hoverMix, isHovered ? 1 : 0, 10, dt);

        const targetScale =
          heroWeight > 0.5
            ? 1.0 + sat.hoverMix * 0.12
            : THREE.MathUtils.lerp(
                1.28,
                chapterNum === 5 ? 1.08 : 0.94,
                morphValue
              );
        sat.currentScale = damp(sat.currentScale, targetScale, 5.5, dt);
        sat.group.scale.setScalar(sat.currentScale);

        const targetOpacity = heroWeight > 0.4 ? edgeEnvelope : focusWeight;
        sat.currentOpacity = damp(sat.currentOpacity, targetOpacity, 6.5, dt);

        sat.material.uniforms.uTime.value = isReduced ? 0 : elapsed;
        sat.material.uniforms.uMorph.value = morphValue;
        sat.material.uniforms.uFocus.value = focusWeight;
        sat.material.uniforms.uHover.value = sat.hoverMix;
        sat.material.uniforms.uOpacity.value = sat.currentOpacity;

        if (isReduced) {
          sat.rotY = 0;
          sat.postMorphTime = 0;
        } else if (heroWeight > 0.5) {
          sat.postMorphTime = 0;
          const heroTargetRot = angle * 0.28;
          if (edgeEnvelope < 0.02) {
            sat.rotY = heroTargetRot;
          } else {
            sat.rotY = damp(normalizeAngle(sat.rotY), heroTargetRot, 7, dt);
          }
        } else if (isActive && morphValue >= 0.96) {
          sat.postMorphTime += dt;
          const ramp = Math.min(sat.postMorphTime / 0.9, 1);
          if (chapterNum === 5) {
            sat.rotY = Math.sin(sat.postMorphTime * 0.42) * 0.22;
          } else {
            sat.rotY += dt * 0.14 * ramp;
          }
        } else {
          sat.postMorphTime = 0;
          sat.rotY = damp(normalizeAngle(sat.rotY), 0, 7.5, dt);
        }

        sat.group.rotation.y = sat.rotY;

        if (pointerOnScreen && !isReduced && distFromFocus < 0.65) {
          mousePlane.setFromNormalAndCoplanarPoint(camDir, sat.group.position);
          if (raycaster.ray.intersectPlane(mousePlane, mouseWorld)) {
            sat.material.uniforms.uMouseLocal.value.copy(
              sat.group.worldToLocal(mouseWorld.clone())
            );
            sat.material.uniforms.uMouseActive.value = 1;
          }
        } else {
          sat.material.uniforms.uMouseActive.value = 0;
        }
      }

      if (heroWeight <= 0.65 || returningFrom !== "none") {
        bestTarget = null;
      }

      const prev: HoverTarget | null = hoveredTargetRef.current;
      const next: HoverTarget | null = bestTarget;
      const changed =
        (prev === null) !== (next === null) ||
        (prev !== null &&
          next !== null &&
          (prev.kind !== next.kind ||
            (prev.kind === "sat" &&
              next.kind === "sat" &&
              prev.index !== next.index)));

      if (changed) {
        hoveredTargetRef.current = next;
        setHoveredTarget(next);
      }

      if (next && calloutAnchorRef.current) {
        const sx =
          next.kind === "moon"
            ? moonRuntime.screenX
            : satellites[next.index].screenX;
        const sy =
          next.kind === "moon"
            ? moonRuntime.screenY
            : satellites[next.index].screenY;
        calloutAnchorRef.current.style.transform = `translate3d(${sx}px, ${sy}px, 0)`;
      }

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      disposed = true;
      cancelAnimationFrame(animId);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerleave", handlePointerLeave);
      window.removeEventListener("click", handleWindowClick);
      window.removeEventListener("resize", handleResize);
      exoStubGeo.dispose();
      exoStubMat.dispose();
      starGeo.dispose();
      starMat.dispose();
      earthGeo.dispose();
      earthMat.dispose();
      moonGeo.dispose();
      moonMat.dispose();
      waveGeo.dispose();
      waveMat.dispose();
      orbitMaterials.forEach((m) => m.dispose());
      satellites.forEach((s) => {
        s.geometry.dispose();
        s.material.dispose();
      });
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [progressRef]);

  return (
    <>
      <div
        ref={containerRef}
        className="fixed inset-0 z-0 pointer-events-none"
        aria-hidden="true"
      />

      <div
        ref={calloutAnchorRef}
        data-sat-callout="true"
        className="fixed top-0 left-0 z-30 pointer-events-none"
        style={{ willChange: "transform" }}
      >
        {hoveredTarget?.kind === "moon" && (
          <CyberpunkCallout
            key="home-moon"
            code="LUNA · NATURAL SAT"
            sub="APOLLO ALUMNI"
            title="Placed Seniors"
            prompt="TRACK ORBIT →"
            flipLeft={hoveredTarget.flipLeft}
            reducedMotion={reducedMotion}
            onClick={() => onSelectChapter?.(4)}
          />
        )}

        {hoveredTarget?.kind === "sat" && (
          <CyberpunkCallout
            key={`sat-${hoveredTarget.index}`}
            code={SAT_META[hoveredTarget.index].code}
            sub={SAT_META[hoveredTarget.index].sub}
            title={SAT_META[hoveredTarget.index].name}
            flipLeft={hoveredTarget.flipLeft}
            reducedMotion={reducedMotion}
            onClick={() =>
              onSelectChapter?.(SAT_META[hoveredTarget.index].chapter)
            }
          />
        )}
      </div>
    </>
  );
}