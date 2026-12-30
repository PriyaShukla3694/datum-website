"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import {
  damp,
  normalizeAngle,
  smootherstep,
  stepSpring,
  stepSpringVec3,
} from "@/lib/motion";
import { AstronautPose, PLACED_SENIORS } from "@/lib/seniorsData";

export type SeniorsView = "orbit" | "surface" | "focus";

interface SeniorsLunarCanvasProps {
  view: SeniorsView;
  scrollProgressRef: React.MutableRefObject<number>;
  selectedSenior: number | null;
  theme: "dark" | "light";
  reducedMotion: boolean;
  onSelectSenior: (index: number) => void;
  onDescendToSurface: () => void;
}

const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/_#";

/* --------------------------------------------------------------------------
 * 1. MOON SPHERE <-> ROLLING LUNAR HILLS TERRAIN SHADER (Dual-Theme)
 * -------------------------------------------------------------------------- */
const LUNAR_TERRAIN_VERTEX = `
  attribute vec3 aTarget;
  attribute float aShade;
  attribute float aRandom;

  uniform float uTime;
  uniform float uMorph;
  uniform float uPixelRatio;
  uniform float uPointSize;
  uniform float uDarkMode;
  uniform float uFocusDim;
  uniform vec3 uAccentColor;
  uniform vec3 uBgColor;

  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    float delay = aRandom * 0.22;
    float localT = smoothstep(delay, 1.0 - (0.22 - delay), clamp(uMorph, 0.0, 1.0));
    float swirl = sin(localT * 3.14159265);

    vec3 pos = mix(position, aTarget, localT);

    float a = aRandom * 6.283185 + uTime * 0.45;
    pos += vec3(
      cos(a) * sin(aRandom * 7.0 + uTime * 0.35),
      sin(a * 1.2) * 0.7,
      sin(a) * cos(aRandom * 6.0 - uTime * 0.35)
    ) * swirl * 0.35;

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPosition;

    vec3 sphereNorm = normalize(position);
    vec3 viewNorm = normalize(normalMatrix * sphereNorm);
    vec3 viewDir = normalize(-mvPosition.xyz);
    vec3 lightDir = normalize(vec3(-0.62, 0.65, 0.56));

    float facing = dot(viewNorm, viewDir);
    float sphereMask = mix(smoothstep(-0.22, 0.2, facing), 1.0, smoothstep(0.05, 0.4, localT));
    float lit = clamp(dot(viewNorm, lightDir) * 0.78 + 0.32, 0.16, 1.0);
    float fresnel = pow(1.0 - max(facing, 0.0), 2.5) * (1.0 - localT);

    float zDepth = clamp((-mvPosition.z - 2.5) / 14.5, 0.0, 1.0);
    float ridgeLight = mix(lit, 0.54 + aShade * 0.58, localT);

    if (uDarkMode > 0.5) {
      vec3 darkBasalt = vec3(0.32, 0.39, 0.49);
      vec3 regolith   = vec3(0.86, 0.91, 0.97);
      vec3 col = mix(darkBasalt, regolith, aShade) * ridgeLight;
      col = mix(col, uAccentColor, fresnel * 0.55 + swirl * 0.18);
      col *= mix(1.08, 0.36, zDepth * localT);
      vColor = col;

      float baseA = mix(mix(0.42, 0.96, lit) + fresnel * 0.4, mix(0.82, 0.28, zDepth), localT);
      vAlpha = clamp(baseA, 0.0, 1.0) * sphereMask * mix(1.0, 0.38, uFocusDim);
    } else {
      vec3 slateInk = vec3(0.28, 0.39, 0.58);
      vec3 silverBlue = vec3(0.50, 0.63, 0.80);
      vec3 col = mix(slateInk, silverBlue, aShade);
      col = mix(mix(col, uBgColor, 0.42), col, 0.35 + ridgeLight * 0.65);
      col = mix(col, uAccentColor, fresnel * 0.48 + swirl * 0.24);
      col = mix(col, uBgColor, zDepth * localT * 0.56);
      vColor = col;

      float baseA = mix(mix(0.45, 0.92, lit), mix(0.76, 0.24, zDepth), localT);
      vAlpha = clamp(baseA, 0.0, 1.0) * sphereMask * mix(1.0, 0.35, uFocusDim);
    }

    float depthScale = 10.5 / max(-mvPosition.z, 1.8);
    float sizeFactor = mix(0.88 + aShade * 0.26, 0.82 + aShade * 0.26, localT);
    gl_PointSize = clamp(uPointSize * uPixelRatio * depthScale * sizeFactor, 1.25 * uPixelRatio, 3.8 * uPixelRatio);
  }
`;

const LUNAR_TERRAIN_FRAGMENT = `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    float d = length(gl_PointCoord - vec2(0.5));
    if (d > 0.5 || vAlpha < 0.01) discard;
    float core = smoothstep(0.44, 0.14, d);
    float halo = exp(-d * d * 13.5) * 0.28;
    gl_FragColor = vec4(vColor, clamp(core + halo, 0.0, 1.0) * vAlpha);
  }
`;

/* --------------------------------------------------------------------------
 * 2. HIGH-DENSITY LUMINOUS APOLLO A7L DOT-MATRIX ASTRONAUT SHADER
 *    - 9,000 dots/astronaut, bright directional sunlight + strong rim separation
 *    - Mirrored Gold Visor reflection (dark sky band + golden horizon + sun glint)
 *    - 0.028 normal lift cleanly clears the invisible depth occluder
 * -------------------------------------------------------------------------- */
const ASTRO_DOT_VERTEX = `
  attribute vec3 aNormal;
  attribute vec3 aColor;
  attribute float aVisor;
  attribute float aRandom;

  uniform float uTime;
  uniform float uReveal;
  uniform float uOpacity;
  uniform float uHover;
  uniform float uFocus;
  uniform float uPixelRatio;
  uniform float uPointSize;
  uniform float uDarkMode;
  uniform vec3 uAccentColor;
  uniform vec3 uBgColor;
  uniform vec3 uMouseLocal;
  uniform float uMouseActive;

  varying vec3 vColor;
  varying float vAlpha;
  varying float vHot;

  void main() {
    float delay = aRandom * 0.22;
    float localR = smoothstep(delay, 1.0 - (0.22 - delay), clamp(uReveal, 0.0, 1.0));

    vec3 scatter = vec3(
      sin(aRandom * 27.0) * 0.42,
      0.5 + aRandom * 0.85,
      cos(aRandom * 21.0) * 0.42
    );

    // Push slightly outward along normal so zero front dots get clipped by the depth hull
    vec3 pos = position + aNormal * 0.028 + scatter * (1.0 - localR);

    // Whisper-gentle zero-G micro float
    pos.y += sin(uTime * 1.05 + aRandom * 10.0) * 0.0025 * localR;

    // Gentle cursor wake when inspecting a focused senior
    float cursorGlow = 0.0;
    if (uMouseActive > 0.5) {
      vec3 diff = pos - uMouseLocal;
      float dist = length(diff);
      if (dist < 0.58 && dist > 0.0001) {
        cursorGlow = pow(1.0 - dist / 0.58, 2.0);
        if (dist < 0.36) {
          float falloff = 1.0 - dist / 0.36;
          pos += normalize(diff) * pow(falloff, 2.4) * 0.065;
        }
      }
    }

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPosition;

    vec3 viewNorm = normalize(normalMatrix * aNormal);
    vec3 viewDir = normalize(-mvPosition.xyz);
    vec3 sunDir = normalize(vec3(-0.52, 0.70, 0.72));
    vec3 fillDir = normalize(vec3(0.65, 0.32, 0.55));

    float facing = dot(viewNorm, viewDir);
    float frontMask = mix(1.0, smoothstep(-0.22, 0.12, facing), localR);

    float ndl = max(dot(viewNorm, sunDir), 0.0);
    float fill = max(dot(viewNorm, fillDir), 0.0);
    float fresnel = pow(1.0 - max(facing, 0.0), 1.85);

    // 1.0 = gold visor, 0.5 = glowing cyan accent, 0.0 = suit fabric/trim
    float isGoldVisor = step(0.8, aVisor);
    float isAccentGlow = step(0.35, aVisor) * (1.0 - isGoldVisor);

    // Mirrored gold visor reflection
    vec3 reflDir = reflect(-viewDir, viewNorm);
    float horizonBand = smoothstep(-0.32, 0.38, reflDir.y);
    float sunSpec = pow(max(dot(reflDir, sunDir), 0.0), 14.0);
    vec3 goldDarkSky = vec3(0.34, 0.21, 0.05);
    vec3 goldHorizon = vec3(1.0, 0.78, 0.28);
    vec3 goldVisorCol = mix(goldHorizon, goldDarkSky, horizonBand * 0.68);
    goldVisorCol = mix(goldVisorCol, vec3(1.0, 0.98, 0.88), clamp(sunSpec * 1.25 + fresnel * 0.32, 0.0, 1.0));

    float hot = clamp(
      isGoldVisor * (0.55 + sunSpec * 0.65) +
      isAccentGlow * 0.7 +
      fresnel * 0.35 +
      uHover * 0.6 +
      cursorGlow * 0.75,
      0.0,
      1.25
    );
    vHot = hot;

    if (uDarkMode > 0.5) {
      // Bright ceramic-white Apollo suit with cool slate shadow side + crisp rim separation
      vec3 shadowTint = vec3(0.46, 0.58, 0.76);
      vec3 lightTint = vec3(1.06, 1.06, 1.08);
      vec3 litFactor = mix(shadowTint, lightTint, clamp(ndl * 0.88 + fill * 0.28, 0.0, 1.0));
      vec3 suitCol = aColor * litFactor;

      // Crisp silhouette rim separates overlapping front & back astronauts cleanly
      vec3 rimCol = mix(vec3(0.92, 0.97, 1.0), uAccentColor, 0.45 + uHover * 0.55);
      suitCol = mix(suitCol, rimCol, fresnel * (0.52 + uHover * 0.38));
      suitCol = mix(suitCol, mix(uAccentColor, vec3(1.0), 0.35), isAccentGlow * 0.85);

      vec3 finalCol = mix(suitCol, goldVisorCol, isGoldVisor);
      finalCol = mix(finalCol, mix(uAccentColor, vec3(1.0), 0.42), clamp(uHover * 0.26 + cursorGlow * 0.45, 0.0, 0.85));
      vColor = finalCol;

      float baseA = mix(0.94, 1.0, isGoldVisor + isAccentGlow * 0.4 + fresnel * 0.3);
      vAlpha = uOpacity * localR * frontMask * clamp(baseA + uHover * 0.1, 0.0, 1.0);
    } else {
      // Crisp editorial stipple ink in Light Mode
      float sat = max(aColor.r, max(aColor.g, aColor.b)) - min(aColor.r, min(aColor.g, aColor.b));
      vec3 suitDark = vec3(0.14, 0.24, 0.44);
      vec3 suitBright = vec3(0.45, 0.58, 0.78);
      vec3 monochromeSuit = mix(suitDark, suitBright, 0.16 + ndl * 0.84);
      vec3 lightSuit = mix(monochromeSuit, aColor * (0.58 + ndl * 0.42), smoothstep(0.16, 0.40, sat));
      lightSuit = mix(lightSuit, uAccentColor, fresnel * (0.42 + uHover * 0.48) + isAccentGlow * 0.78);

      vec3 lightGold = mix(vec3(0.56, 0.34, 0.04), vec3(0.95, 0.68, 0.16), 1.0 - horizonBand * 0.62);
      lightGold = mix(lightGold, vec3(1.0, 0.95, 0.78), sunSpec * 0.9);

      vec3 finalCol = mix(lightSuit, lightGold, isGoldVisor);
      finalCol = mix(finalCol, vec3(0.02, 0.56, 0.80), clamp(uHover * 0.34 + cursorGlow * 0.5, 0.0, 0.85));
      vColor = finalCol;

      vAlpha = uOpacity * localR * frontMask * clamp(0.92 + isGoldVisor * 0.08, 0.0, 1.0);
    }

    // Generous dot sizing so every astronaut reads clearly as high-res stipple art
    float depthScale = 9.2 / max(-mvPosition.z, 1.2);
    float sizeBoost = mix(0.94, 1.12, isGoldVisor) + fresnel * 0.14 + uHover * 0.16 + uFocus * 0.08 + cursorGlow * 0.2;
    gl_PointSize = clamp(uPointSize * uPixelRatio * depthScale * sizeBoost, 1.55 * uPixelRatio, 4.6 * uPixelRatio);
  }
`;

const ASTRO_DOT_FRAGMENT = `
  uniform float uDarkMode;
  varying vec3 vColor;
  varying float vAlpha;
  varying float vHot;

  void main() {
    float d = length(gl_PointCoord - vec2(0.5));
    if (d > 0.5 || vAlpha < 0.01) discard;

    if (uDarkMode > 0.5) {
      float core = smoothstep(0.48, 0.18, d);
      float halo = exp(-d * d * 12.5) * (0.32 + vHot * 0.28);
      vec3 col = mix(vColor, vec3(1.0), core * vHot * 0.24);
      gl_FragColor = vec4(col, clamp(core + halo, 0.0, 1.0) * vAlpha);
    } else {
      float core = smoothstep(0.48, 0.2, d);
      float halo = exp(-d * d * 14.5) * (0.16 + vHot * 0.14);
      gl_FragColor = vec4(vColor, clamp(core + halo, 0.0, 1.0) * vAlpha);
    }
  }
`;

/* --------------------------------------------------------------------------
 * PROCEDURAL MOON SPHERE <-> ROLLING APOLLO LUNAR HILLS BUILDER
 * -------------------------------------------------------------------------- */
function lunarHeightAt(x: number, z: number): number {
  // Gently terraced lunar ridge: elevated in back (-z) so the Back 5 stand proudly above Mid 4 & Front 3
  let y = -1.28 - z * 0.34;
  if (z < -1.4) {
    const hill = Math.min(1, (-z - 1.4) / 3.8);
    y += hill * (0.62 + Math.sin(x * 0.5 + 0.5) * 0.32 + Math.cos(x * 0.28 - 0.7) * 0.24);
  }
  y += Math.sin(x * 0.42 + 0.25) * 0.1 + Math.cos(z * 0.55 - x * 0.2) * 0.07;
  y += Math.sin(x * 1.15 - z * 0.85) * 0.025;

  const craters: [number, number, number, number][] = [
    [-3.6, 1.8, 1.4, 0.2],
    [3.2, 1.9, 1.5, 0.22],
    [5.2, -2.4, 1.9, 0.26],
    [-5.4, -2.4, 1.75, 0.24],
  ];
  for (const [cx, cz, rad, depth] of craters) {
    const d = Math.hypot(x - cx, z - cz);
    if (d < rad * 1.35) {
      const n = d / rad;
      const rim = Math.exp(-Math.pow((n - 0.98) / 0.22, 2)) * depth * 0.58;
      const bowl = n < 0.92 ? -depth * (1 - n * n) : 0;
      y += rim + bowl;
    }
  }
  return y;
}

function sampleMoonAndSurface(count: number) {
  const spherePos = new Float32Array(count * 3);
  const surfacePos = new Float32Array(count * 3);
  const shades = new Float32Array(count);
  const randoms = new Float32Array(count);

  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  const moonR = 1.72;

  const craters: THREE.Vector3[] = [];
  for (let c = 0; c < 10; c++) {
    const a = 0.6 + c * 1.39;
    const b = Math.sin(0.9 + c * 2.1) * 0.78;
    const rc = Math.sqrt(Math.max(0, 1 - b * b));
    craters.push(new THREE.Vector3(Math.cos(a) * rc, b, Math.sin(a) * rc).normalize());
  }

  const p = new THREE.Vector3();
  const cols = Math.floor(Math.sqrt(count * 1.85));
  const rows = Math.ceil(count / cols);

  for (let i = 0; i < count; i++) {
    const y = 1 - (i / (count - 1)) * 2;
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = goldenAngle * i;
    p.set(Math.cos(theta) * r, y, Math.sin(theta) * r);

    let craterDelta = 0;
    for (let c = 0; c < craters.length; c++) {
      const d = p.distanceTo(craters[c]);
      if (d < 0.36) {
        const rim = Math.exp(-Math.pow((d - 0.29) / 0.06, 2)) * 0.065;
        const bowl = d < 0.27 ? -0.055 * (1 - d / 0.27) : 0;
        craterDelta += rim + bowl;
      }
    }

    const maria =
      Math.sin(p.x * 3.8 + 0.4) * Math.cos(p.y * 3.5 - p.z * 2.6) * 0.5 + 0.5;
    const finalR = moonR * (1 + craterDelta);

    spherePos[i * 3] = p.x * finalR;
    spherePos[i * 3 + 1] = p.y * finalR;
    spherePos[i * 3 + 2] = p.z * finalR;

    const gx = i % cols;
    const gz = Math.floor(i / cols);
    const u = (gx + (Math.random() - 0.5) * 0.85) / Math.max(cols - 1, 1);
    const v = (gz + (Math.random() - 0.5) * 0.85) / Math.max(rows - 1, 1);

    const sx = THREE.MathUtils.lerp(-9.6, 9.6, u);
    const sz = THREE.MathUtils.lerp(-5.8, 3.6, v);
    const sy = lunarHeightAt(sx, sz);

    surfacePos[i * 3] = sx;
    surfacePos[i * 3 + 1] = sy;
    surfacePos[i * 3 + 2] = sz;

    shades[i] = THREE.MathUtils.clamp(
      0.34 + maria * 0.46 + craterDelta * 3.0 + (sy + 1.2) * 0.26,
      0.08,
      1.0
    );
    randoms[i] = Math.random();
  }

  return { spherePos, surfacePos, shades, randoms };
}

/* --------------------------------------------------------------------------
 * APOLLO A7L CHUNKY EVA RIG + 12 CELEBRATORY GROUP-PHOTO POSES
 * -------------------------------------------------------------------------- */
interface EvaRig {
  pelvis: [number, number, number];
  chest: [number, number, number];
  torsoTiltX: number;
  torsoTwistY: number;
  head: [number, number, number];
  headPitch: number;
  headYaw: number;
  lShoulder: [number, number, number];
  lElbow: [number, number, number];
  lWrist: [number, number, number];
  rShoulder: [number, number, number];
  rElbow: [number, number, number];
  rWrist: [number, number, number];
  lHip: [number, number, number];
  lKnee: [number, number, number];
  lAnkle: [number, number, number];
  rHip: [number, number, number];
  rKnee: [number, number, number];
  rAnkle: [number, number, number];
  lBootYaw?: number;
  rBootYaw?: number;
  calloutY: number;
  focusY: number;
  prop?: "flag_left" | "tablet" | "boulder_right" | "seat_rock";
}

function getEvaRig(pose: AstronautPose): EvaRig {
  const stand: EvaRig = {
    pelvis: [0, 0.85, 0],
    chest: [0, 1.26, 0.02],
    torsoTiltX: 0.04,
    torsoTwistY: 0,
    head: [0, 1.6, 0.04],
    headPitch: 0,
    headYaw: 0,
    lShoulder: [-0.28, 1.34, 0.01],
    lElbow: [-0.42, 1.04, 0.08],
    lWrist: [-0.38, 0.78, 0.14],
    rShoulder: [0.28, 1.34, 0.01],
    rElbow: [0.42, 1.04, 0.08],
    rWrist: [0.38, 0.78, 0.14],
    lHip: [-0.14, 0.8, 0.0],
    lKnee: [-0.19, 0.44, 0.07],
    lAnkle: [-0.22, 0.11, 0.04],
    rHip: [0.14, 0.8, 0.0],
    rKnee: [0.19, 0.44, 0.07],
    rAnkle: [0.22, 0.11, 0.04],
    lBootYaw: 0.16,
    rBootYaw: -0.16,
    calloutY: 1.72,
    focusY: 1.02,
  };

  switch (pose) {
    case "flag_plant":
      // Plants the lunar flag on the far-left flank so it never covers any astronaut
      return {
        ...stand,
        torsoTwistY: 0.12,
        headYaw: -0.06,
        lElbow: [-0.44, 1.24, 0.16],
        lWrist: [-0.52, 1.4, 0.22],
        rElbow: [0.44, 1.1, 0.1],
        rWrist: [0.36, 0.86, 0.16],
        lKnee: [-0.22, 0.44, 0.12],
        lAnkle: [-0.26, 0.11, 0.1],
        rKnee: [0.2, 0.44, -0.02],
        rAnkle: [0.24, 0.11, -0.06],
        prop: "flag_left",
      };
    case "kneel_hero":
      return {
        ...stand,
        pelvis: [-0.02, 0.48, -0.06],
        chest: [0.0, 0.88, 0.02],
        torsoTiltX: 0.12,
        head: [0.01, 1.22, 0.08],
        headPitch: -0.08,
        lShoulder: [-0.27, 0.96, 0.02],
        lElbow: [-0.4, 0.72, 0.16],
        lWrist: [-0.32, 0.5, 0.28],
        rShoulder: [0.27, 0.96, 0.02],
        rElbow: [0.38, 0.74, 0.24],
        rWrist: [0.2, 0.6, 0.38],
        lHip: [-0.14, 0.44, -0.06],
        lKnee: [-0.21, 0.12, 0.14],
        lAnkle: [-0.23, 0.1, -0.22],
        rHip: [0.14, 0.47, -0.02],
        rKnee: [0.22, 0.51, 0.36],
        rAnkle: [0.21, 0.11, 0.38],
        calloutY: 1.38,
        focusY: 0.76,
      };
    case "salute":
      return {
        ...stand,
        lElbow: [-0.4, 1.04, 0.05],
        lWrist: [-0.34, 0.78, 0.08],
        rElbow: [0.5, 1.4, 0.1],
        rWrist: [0.24, 1.63, 0.19],
        lAnkle: [-0.18, 0.11, 0.02],
        rAnkle: [0.18, 0.11, 0.02],
      };
    case "arms_crossed":
      return {
        ...stand,
        torsoTiltX: 0.06,
        torsoTwistY: -0.1,
        headYaw: 0.08,
        lElbow: [-0.38, 1.08, 0.18],
        lWrist: [0.14, 1.14, 0.28],
        rElbow: [0.38, 1.06, 0.2],
        rWrist: [-0.14, 1.12, 0.3],
        lAnkle: [-0.24, 0.11, 0.06],
        rAnkle: [0.24, 0.11, 0.0],
      };
    case "low_g_hop":
      return {
        ...stand,
        pelvis: [0, 1.06, 0],
        chest: [0, 1.48, 0.02],
        torsoTiltX: -0.04,
        head: [0, 1.82, 0.05],
        headPitch: -0.06,
        lShoulder: [-0.28, 1.56, 0.02],
        lElbow: [-0.52, 1.72, 0.1],
        lWrist: [-0.6, 2.02, 0.16],
        rShoulder: [0.28, 1.56, 0.02],
        rElbow: [0.52, 1.7, 0.12],
        rWrist: [0.58, 2.0, 0.18],
        lHip: [-0.15, 1.02, 0.0],
        lKnee: [-0.25, 0.72, 0.22],
        lAnkle: [-0.22, 0.38, 0.02],
        rHip: [0.15, 1.02, 0.0],
        rKnee: [0.24, 0.68, 0.16],
        rAnkle: [0.26, 0.34, 0.08],
        calloutY: 1.98,
        focusY: 1.24,
      };
    case "point_earth":
      return {
        ...stand,
        headPitch: -0.14,
        headYaw: 0.08,
        lElbow: [-0.48, 1.56, 0.14],
        lWrist: [-0.54, 1.92, 0.22],
        rElbow: [0.48, 1.56, 0.14],
        rWrist: [0.54, 1.92, 0.22],
        calloutY: 1.86,
      };
    case "tablet_scan":
      return {
        ...stand,
        pelvis: [0.02, 0.5, -0.05],
        chest: [0.0, 0.9, 0.02],
        torsoTiltX: 0.14,
        head: [0.0, 1.24, 0.09],
        headPitch: 0.18,
        lShoulder: [-0.27, 0.98, 0.02],
        lElbow: [-0.36, 0.76, 0.22],
        lWrist: [-0.16, 0.84, 0.42],
        rShoulder: [0.27, 0.98, 0.02],
        rElbow: [0.36, 0.76, 0.22],
        rWrist: [0.16, 0.84, 0.42],
        lHip: [-0.14, 0.48, -0.02],
        lKnee: [-0.22, 0.52, 0.36],
        lAnkle: [-0.21, 0.11, 0.38],
        rHip: [0.14, 0.45, -0.05],
        rKnee: [0.21, 0.12, 0.12],
        rAnkle: [0.23, 0.1, -0.22],
        calloutY: 1.38,
        focusY: 0.76,
        prop: "tablet",
      };
    case "boulder_lean":
      // Leans against lunar rock on his outer-right side while waving with left arm
      return {
        ...stand,
        pelvis: [0.04, 0.85, 0],
        chest: [0.08, 1.25, 0.02],
        head: [0.09, 1.59, 0.04],
        headYaw: -0.1,
        rShoulder: [0.35, 1.32, 0],
        rElbow: [0.58, 1.06, 0.06],
        rWrist: [0.6, 0.94, 0.2],
        lShoulder: [-0.2, 1.33, 0],
        lElbow: [-0.46, 1.54, 0.1],
        lWrist: [-0.54, 1.88, 0.18],
        rHip: [0.16, 0.8, 0],
        rKnee: [0.2, 0.44, 0.04],
        rAnkle: [0.2, 0.11, 0.02],
        lHip: [-0.1, 0.8, 0],
        lKnee: [-0.14, 0.44, 0.14],
        lAnkle: [-0.06, 0.11, 0.18],
        prop: "boulder_right",
      };
    case "fist_raise":
      return {
        ...stand,
        torsoTwistY: -0.08,
        lElbow: [-0.46, 1.44, 0.12],
        lWrist: [-0.44, 1.78, 0.18],
        rElbow: [0.48, 1.6, 0.1],
        rWrist: [0.52, 1.98, 0.16],
        lAnkle: [-0.25, 0.11, 0.06],
        rAnkle: [0.25, 0.11, -0.02],
        calloutY: 1.86,
      };
    case "seated_rim":
      return {
        ...stand,
        pelvis: [0, 0.52, -0.06],
        chest: [0, 0.92, 0.0],
        torsoTiltX: 0.08,
        head: [0, 1.26, 0.05],
        headPitch: -0.04,
        lShoulder: [-0.27, 1.0, 0.0],
        lElbow: [-0.38, 0.76, 0.18],
        lWrist: [-0.22, 0.6, 0.38],
        rShoulder: [0.27, 1.0, 0.0],
        rElbow: [0.38, 0.76, 0.18],
        rWrist: [0.22, 0.6, 0.38],
        lHip: [-0.14, 0.5, 0.0],
        lKnee: [-0.24, 0.54, 0.4],
        lAnkle: [-0.26, 0.11, 0.46],
        rHip: [0.14, 0.5, 0.0],
        rKnee: [0.24, 0.52, 0.4],
        rAnkle: [0.22, 0.11, 0.48],
        calloutY: 1.42,
        focusY: 0.78,
        prop: "seat_rock",
      };
    case "power_stance":
      return {
        ...stand,
        lElbow: [-0.46, 1.24, 0.14],
        lWrist: [-0.42, 1.56, 0.24],
        rElbow: [0.46, 1.24, 0.14],
        rWrist: [0.42, 1.56, 0.24],
        lKnee: [-0.24, 0.44, 0.06],
        lAnkle: [-0.28, 0.11, 0.06],
        rKnee: [0.24, 0.44, 0.06],
        rAnkle: [0.28, 0.11, 0.06],
      };
    case "side_wave":
    default:
      return {
        ...stand,
        torsoTwistY: 0.08,
        lElbow: [-0.42, 1.08, 0.08],
        lWrist: [-0.34, 0.84, 0.14],
        rElbow: [0.5, 1.44, 0.1],
        rWrist: [0.62, 1.82, 0.18],
        calloutY: 1.78,
      };
  }
}

/* --------------------------------------------------------------------------
 * SHARED GEOMETRY KIT FOR HIGH-DENSITY SURFACE SAMPLING + OCCLUDER
 * -------------------------------------------------------------------------- */
interface SharedEvaGeos {
  helmetShell: THREE.BufferGeometry;
  helmetCowl: THREE.BufferGeometry;
  visorDome: THREE.BufferGeometry;
  neckRing: THREE.BufferGeometry;
  torsoHUT: THREE.BufferGeometry;
  pelvisBrief: THREE.BufferGeometry;
  portDisc: THREE.BufferGeometry;
  plssMain: THREE.BufferGeometry;
  plssTop: THREE.BufferGeometry;
  plssTank: THREE.BufferGeometry;
  antennaRod: THREE.BufferGeometry;
  jointSphere: THREE.BufferGeometry;
  stripeRing: THREE.BufferGeometry;
  glovePalm: THREE.BufferGeometry;
  bootUpper: THREE.BufferGeometry;
  bootSole: THREE.BufferGeometry;
  unitCyl: THREE.BufferGeometry;
  moonRock: THREE.BufferGeometry;
  flagPole: THREE.BufferGeometry;
  flagBar: THREE.BufferGeometry;
  flagCloth: THREE.BufferGeometry;
  tabletBody: THREE.BufferGeometry;
  tabletScreen: THREE.BufferGeometry;
}

function createSharedEvaGeos(): SharedEvaGeos {
  const hutPts = [
    new THREE.Vector2(0.165, -0.24),
    new THREE.Vector2(0.205, -0.14),
    new THREE.Vector2(0.245, -0.01),
    new THREE.Vector2(0.265, 0.12),
    new THREE.Vector2(0.235, 0.21),
    new THREE.Vector2(0.15, 0.245),
    new THREE.Vector2(0.0, 0.25),
  ];
  const torsoHUT = new THREE.LatheGeometry(hutPts, 18);
  torsoHUT.scale(1.08, 1.0, 0.86);

  const moonRock = new THREE.DodecahedronGeometry(0.34, 1);
  const rp = moonRock.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < rp.count; i++) {
    const x = rp.getX(i);
    const y = rp.getY(i);
    const z = rp.getZ(i);
    const n = 1 + 0.14 * Math.sin(x * 9 + y * 7) * Math.cos(z * 8);
    rp.setXYZ(i, x * n, y * n * 0.85, z * n);
  }
  moonRock.computeVertexNormals();

  const flagCloth = new THREE.PlaneGeometry(0.7, 0.42, 10, 6);
  const fp = flagCloth.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < fp.count; i++) {
    const x = fp.getX(i);
    const u = (x + 0.35) / 0.7;
    fp.setZ(i, Math.sin(u * Math.PI * 2.1) * 0.032 * u);
  }
  flagCloth.computeVertexNormals();

  return {
    helmetShell: new THREE.SphereGeometry(0.202, 20, 16),
    helmetCowl: new THREE.SphereGeometry(
      0.21,
      18,
      12,
      -Math.PI * 0.18,
      Math.PI * 1.36,
      0.06,
      Math.PI * 0.6
    ),
    visorDome: new THREE.SphereGeometry(
      0.21,
      20,
      14,
      Math.PI * 0.12,
      Math.PI * 0.76,
      Math.PI * 0.22,
      Math.PI * 0.5
    ),
    neckRing: new THREE.TorusGeometry(0.155, 0.026, 8, 18),
    torsoHUT,
    pelvisBrief: new THREE.CylinderGeometry(0.192, 0.168, 0.2, 16),
    portDisc: new THREE.CylinderGeometry(0.032, 0.032, 0.034, 10),
    plssMain: new THREE.BoxGeometry(0.38, 0.54, 0.22),
    plssTop: new THREE.BoxGeometry(0.32, 0.11, 0.18),
    plssTank: new THREE.CylinderGeometry(0.052, 0.052, 0.4, 10),
    antennaRod: new THREE.CylinderGeometry(0.006, 0.008, 0.44, 6),
    jointSphere: new THREE.SphereGeometry(1, 12, 10),
    stripeRing: new THREE.TorusGeometry(1, 0.19, 6, 14),
    glovePalm: new THREE.SphereGeometry(0.07, 10, 8),
    bootUpper: new THREE.CapsuleGeometry(0.084, 0.12, 6, 10),
    bootSole: new THREE.BoxGeometry(0.168, 0.062, 0.28),
    unitCyl: new THREE.CylinderGeometry(1, 1, 1, 12),
    moonRock,
    flagPole: new THREE.CylinderGeometry(0.013, 0.015, 2.08, 8),
    flagBar: new THREE.CylinderGeometry(0.009, 0.009, 0.74, 6),
    flagCloth,
    tabletBody: new THREE.BoxGeometry(0.3, 0.21, 0.024),
    tabletScreen: new THREE.PlaneGeometry(0.25, 0.17),
  };
}

interface MeshPartSpec {
  geo: THREE.BufferGeometry;
  matrix: THREE.Matrix4;
  color: [number, number, number];
  visor: number;
  weight: number;
  occlude: boolean;
}

interface SampledAstronaut {
  rig: EvaRig;
  pointsGeo: THREE.BufferGeometry;
  occluderGeo: THREE.BufferGeometry;
}

function buildAndSampleApolloAstronaut(
  pose: AstronautPose,
  geos: SharedEvaGeos,
  pointBudget: number
): SampledAstronaut {
  const rig = getEvaRig(pose);
  const parts: MeshPartSpec[] = [];

  const suitWhite: [number, number, number] = [0.96, 0.98, 1.0];
  const suitPack: [number, number, number] = [0.84, 0.89, 0.96];
  const gloveSlate: [number, number, number] = [0.56, 0.66, 0.8];
  const bootBlueGrey: [number, number, number] = [0.6, 0.72, 0.88];
  const apolloRed: [number, number, number] = [0.94, 0.32, 0.34];
  const apolloBlue: [number, number, number] = [0.24, 0.64, 0.98];
  const rockSlate: [number, number, number] = [0.5, 0.58, 0.7];
  const metalSilver: [number, number, number] = [0.76, 0.84, 0.94];

  const makeMat = (
    pos: [number, number, number],
    rot?: [number, number, number],
    scale?: [number, number, number],
    parent?: THREE.Matrix4
  ) => {
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    if (rot) q.setFromEuler(new THREE.Euler(rot[0], rot[1], rot[2]));
    m.compose(
      new THREE.Vector3(pos[0], pos[1], pos[2]),
      q,
      new THREE.Vector3(scale?.[0] ?? 1, scale?.[1] ?? 1, scale?.[2] ?? 1)
    );
    if (parent) m.premultiply(parent);
    return m;
  };

  const pushPart = (
    geo: THREE.BufferGeometry,
    matrix: THREE.Matrix4,
    color: [number, number, number],
    visor = 0,
    weight = 1.0,
    occlude = true
  ) => {
    parts.push({ geo, matrix, color, visor, weight, occlude });
  };

  // ---------------------------------------------------------
  // 1. TORSO + CHEST UMBILICAL PORTS + BULKY PLSS BACKPACK
  // ---------------------------------------------------------
  const torsoMat = makeMat(
    [
      (rig.pelvis[0] + rig.chest[0]) * 0.5,
      (rig.pelvis[1] + rig.chest[1]) * 0.5 + 0.04,
      (rig.pelvis[2] + rig.chest[2]) * 0.5,
    ],
    [rig.torsoTiltX, rig.torsoTwistY, 0]
  );

  pushPart(geos.torsoHUT, makeMat([0, 0.05, 0], undefined, undefined, torsoMat), suitWhite, 0, 1.25);
  pushPart(geos.pelvisBrief, makeMat([0, -0.25, 0], undefined, [1.06, 1.0, 0.88], torsoMat), suitWhite, 0, 1.05);
  pushPart(geos.neckRing, makeMat([0, 0.295, 0.015], [Math.PI / 2, 0, 0], undefined, torsoMat), metalSilver, 0, 1.1, false);

  const chestPorts: [[number, number, number], [number, number, number]][] = [
    [[-0.088, 0.1, 0.228], apolloBlue],
    [[0.088, 0.1, 0.228], apolloBlue],
    [[-0.098, -0.015, 0.224], apolloRed],
    [[0.098, -0.015, 0.224], apolloRed],
  ];
  for (const [pPos, pCol] of chestPorts) {
    pushPart(
      geos.portDisc,
      makeMat(pPos, [Math.PI / 2, 0, 0], undefined, torsoMat),
      pCol,
      0,
      2.8,
      false
    );
  }

  pushPart(geos.plssMain, makeMat([0, 0.08, -0.25], undefined, undefined, torsoMat), suitPack, 0, 0.9);
  pushPart(geos.plssTop, makeMat([0, 0.38, -0.23], undefined, undefined, torsoMat), suitWhite, 0, 0.85);
  pushPart(geos.plssTank, makeMat([-0.2, 0.05, -0.25], undefined, undefined, torsoMat), metalSilver, 0, 0.65, false);
  pushPart(geos.plssTank, makeMat([0.2, 0.05, -0.25], undefined, undefined, torsoMat), metalSilver, 0, 0.65, false);
  pushPart(geos.antennaRod, makeMat([0.14, 0.58, -0.24], [0, 0, -0.05], undefined, torsoMat), metalSilver, 0.5, 1.4, false);

  // ---------------------------------------------------------
  // 2. LARGE APOLLO HELMET + REFLECTIVE CURVED GOLD VISOR
  // ---------------------------------------------------------
  const headMat = makeMat(rig.head, [rig.headPitch, rig.headYaw, 0]);
  pushPart(geos.helmetShell, makeMat([0, 0, 0], undefined, [1.0, 1.04, 1.0], headMat), suitWhite, 0, 1.5);
  pushPart(geos.helmetCowl, makeMat([0, 0, 0], [0, Math.PI, 0], undefined, headMat), suitPack, 0, 0.85, false);
  pushPart(geos.visorDome, makeMat([0, 0, 0], undefined, undefined, headMat), [0.98, 0.78, 0.28], 1.0, 3.2, false);

  // ---------------------------------------------------------
  // 3. CHUNKY PADDED ARMS + RED CUFF STRIPES + EVA GLOVES
  // ---------------------------------------------------------
  const upAxis = new THREE.Vector3(0, 1, 0);
  const addLimb = (
    pA: [number, number, number],
    pB: [number, number, number],
    radius: number,
    stripeColor?: [number, number, number],
    stripeAt = 0.5
  ) => {
    const a = new THREE.Vector3(...pA);
    const b = new THREE.Vector3(...pB);
    const dir = b.clone().sub(a);
    const len = Math.max(dir.length(), 0.01);
    const mid = a.clone().add(b).multiplyScalar(0.5);
    const quat = new THREE.Quaternion().setFromUnitVectors(upAxis, dir.clone().normalize());

    const segMat = new THREE.Matrix4().compose(
      mid,
      quat,
      new THREE.Vector3(radius, len, radius)
    );
    pushPart(geos.unitCyl, segMat, suitWhite, 0, 1.12);

    if (stripeColor) {
      const sPos = new THREE.Vector3().lerpVectors(a, b, stripeAt);
      const sQuat = quat.clone().multiply(
        new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0))
      );
      const sMat = new THREE.Matrix4().compose(
        sPos,
        sQuat,
        new THREE.Vector3(radius * 1.05, radius * 1.05, radius * 1.05)
      );
      pushPart(geos.stripeRing, sMat, stripeColor, 0, 2.3, false);
    }

    return { quat };
  };

  const addJoint = (p: [number, number, number], radius: number, col = suitWhite) => {
    pushPart(geos.jointSphere, makeMat(p, undefined, [radius, radius, radius]), col, 0, 0.95);
  };

  addJoint(rig.lShoulder, 0.106);
  addLimb(rig.lShoulder, rig.lElbow, 0.088, apolloRed, 0.34);
  addJoint(rig.lElbow, 0.088);
  const lForearm = addLimb(rig.lElbow, rig.lWrist, 0.08, apolloRed, 0.85);

  addJoint(rig.rShoulder, 0.106);
  addLimb(rig.rShoulder, rig.rElbow, 0.088, apolloRed, 0.34);
  addJoint(rig.rElbow, 0.088);
  const rForearm = addLimb(rig.rElbow, rig.rWrist, 0.08, apolloRed, 0.85);

  const addGlove = (wrist: [number, number, number], quat: THREE.Quaternion) => {
    const pos = new THREE.Vector3(...wrist).add(
      new THREE.Vector3(0, 0.056, 0).applyQuaternion(quat)
    );
    const m = new THREE.Matrix4().compose(pos, quat, new THREE.Vector3(1.0, 1.26, 0.84));
    pushPart(geos.glovePalm, m, gloveSlate, 0, 1.5);
  };
  addGlove(rig.lWrist, lForearm.quat);
  addGlove(rig.rWrist, rForearm.quat);

  // ---------------------------------------------------------
  // 4. THICK QUILTED LEGS + APOLLO RED KNEE STRIPES + LUNAR BOOTS
  // ---------------------------------------------------------
  addJoint(rig.lHip, 0.114);
  addLimb(rig.lHip, rig.lKnee, 0.106, apolloRed, 0.85);
  addJoint(rig.lKnee, 0.104);
  addLimb(rig.lKnee, rig.lAnkle, 0.096, gloveSlate, 0.62);

  addJoint(rig.rHip, 0.114);
  addLimb(rig.rHip, rig.rKnee, 0.106, apolloRed, 0.85);
  addJoint(rig.rKnee, 0.104);
  addLimb(rig.rKnee, rig.rAnkle, 0.096, gloveSlate, 0.62);

  const addBoot = (ankle: [number, number, number], yaw = 0) => {
    const bootParent = makeMat(
      [ankle[0], Math.max(ankle[1] - 0.065, 0.03), ankle[2] + 0.035],
      [0, yaw, 0]
    );
    pushPart(
      geos.bootUpper,
      makeMat([0, 0.05, 0.03], [Math.PI / 2, 0, 0], undefined, bootParent),
      suitWhite,
      0,
      1.2
    );
    pushPart(
      geos.bootSole,
      makeMat([0, 0.0, 0.03], undefined, undefined, bootParent),
      bootBlueGrey,
      0,
      1.3
    );
  };
  addBoot(rig.lAnkle, rig.lBootYaw ?? 0.14);
  addBoot(rig.rAnkle, rig.rBootYaw ?? -0.14);

  // ---------------------------------------------------------
  // 5. POSE-SPECIFIC PROPS (Left Flag, Tablet, Right Boulder, Seat Rock)
  // ---------------------------------------------------------
  if (rig.prop === "flag_left") {
    const fParent = makeMat([-0.55, 0.0, 0.22]);
    pushPart(geos.flagPole, makeMat([0, 1.04, 0], undefined, undefined, fParent), metalSilver, 0, 1.3, false);
    pushPart(geos.flagBar, makeMat([0.37, 2.05, 0], [0, 0, Math.PI / 2], undefined, fParent), metalSilver, 0, 1.3, false);
    pushPart(geos.flagCloth, makeMat([0.36, 1.82, 0], undefined, undefined, fParent), [0.42, 0.9, 1.0], 0.5, 1.7, false);
  } else if (rig.prop === "tablet") {
    const tParent = makeMat([0, 0.86, 0.46], [-0.58, 0, 0]);
    pushPart(geos.tabletBody, tParent, gloveSlate, 0, 1.15, false);
    pushPart(geos.tabletScreen, makeMat([0, 0, 0.015], undefined, undefined, tParent), [0.42, 0.92, 1.0], 0.5, 2.1, false);
  } else if (rig.prop === "boulder_right") {
    pushPart(geos.moonRock, makeMat([0.7, 0.5, 0.08], undefined, [1.1, 1.55, 1.05]), rockSlate, 0, 0.65);
  } else if (rig.prop === "seat_rock") {
    pushPart(geos.moonRock, makeMat([0.0, 0.24, -0.06], undefined, [1.38, 0.95, 1.15]), rockSlate, 0, 0.6);
  }

  /* ---------------------------------------------------------
   * AREA-WEIGHTED TRIANGLE SURFACE SAMPLING + MERGED OCCLUDER
   * --------------------------------------------------------- */
  interface TriBucket {
    part: MeshPartSpec;
    triCount: number;
    cdf: Float32Array;
    totalWeightedArea: number;
    normalMatrix: THREE.Matrix3;
  }

  const buckets: TriBucket[] = [];
  let grandTotalArea = 0;
  let totalOccluderVerts = 0;

  const vA = new THREE.Vector3();
  const vB = new THREE.Vector3();
  const vC = new THREE.Vector3();
  const e1 = new THREE.Vector3();
  const e2 = new THREE.Vector3();
  const cross = new THREE.Vector3();

  for (let pIdx = 0; pIdx < parts.length; pIdx++) {
    const part = parts[pIdx];
    const posAttr = part.geo.getAttribute("position") as THREE.BufferAttribute;
    const indexAttr = part.geo.getIndex();
    const triCount = indexAttr ? indexAttr.count / 3 : posAttr.count / 3;
    const cdf = new Float32Array(triCount);
    let accum = 0;

    for (let t = 0; t < triCount; t++) {
      const i0 = indexAttr ? indexAttr.getX(t * 3) : t * 3;
      const i1 = indexAttr ? indexAttr.getX(t * 3 + 1) : t * 3 + 1;
      const i2 = indexAttr ? indexAttr.getX(t * 3 + 2) : t * 3 + 2;

      vA.fromBufferAttribute(posAttr, i0).applyMatrix4(part.matrix);
      vB.fromBufferAttribute(posAttr, i1).applyMatrix4(part.matrix);
      vC.fromBufferAttribute(posAttr, i2).applyMatrix4(part.matrix);

      e1.subVectors(vB, vA);
      e2.subVectors(vC, vA);
      const area = cross.crossVectors(e1, e2).length() * 0.5;
      accum += area;
      cdf[t] = accum;
    }

    const weighted = accum * part.weight;
    grandTotalArea += weighted;
    if (part.occlude) {
      totalOccluderVerts += triCount * 3;
    }

    buckets.push({
      part,
      triCount,
      cdf,
      totalWeightedArea: weighted,
      normalMatrix: new THREE.Matrix3().getNormalMatrix(part.matrix),
    });
  }

  // 1) Merged position-only depth occluder + raycast hit geometry
  const occluderPositions = new Float32Array(totalOccluderVerts * 3);
  let occCursor = 0;
  for (let bIdx = 0; bIdx < buckets.length; bIdx++) {
    const b = buckets[bIdx];
    if (!b.part.occlude) continue;
    const posAttr = b.part.geo.getAttribute("position") as THREE.BufferAttribute;
    const indexAttr = b.part.geo.getIndex();
    for (let t = 0; t < b.triCount; t++) {
      for (let k = 0; k < 3; k++) {
        const vi = indexAttr ? indexAttr.getX(t * 3 + k) : t * 3 + k;
        vA.fromBufferAttribute(posAttr, vi).applyMatrix4(b.part.matrix);
        occluderPositions[occCursor * 3] = vA.x;
        occluderPositions[occCursor * 3 + 1] = vA.y;
        occluderPositions[occCursor * 3 + 2] = vA.z;
        occCursor++;
      }
    }
  }
  const occluderGeo = new THREE.BufferGeometry();
  occluderGeo.setAttribute(
    "position",
    new THREE.BufferAttribute(occluderPositions, 3)
  );
  occluderGeo.computeBoundingSphere();

  // 2) Sample `pointBudget` surface dots with exact interpolated normals
  const outPos = new Float32Array(pointBudget * 3);
  const outNorm = new Float32Array(pointBudget * 3);
  const outCol = new Float32Array(pointBudget * 3);
  const outVisor = new Float32Array(pointBudget);
  const outRand = new Float32Array(pointBudget);

  const nA = new THREE.Vector3();
  const nB = new THREE.Vector3();
  const nC = new THREE.Vector3();
  const sampleP = new THREE.Vector3();
  const sampleN = new THREE.Vector3();

  let ptIdx = 0;

  for (let bIdx = 0; bIdx < buckets.length; bIdx++) {
    const b = buckets[bIdx];
    const isLast = bIdx === buckets.length - 1;
    const quota = isLast
      ? pointBudget - ptIdx
      : Math.min(
          pointBudget - ptIdx,
          Math.max(
            1,
            Math.round(
              (b.totalWeightedArea / Math.max(grandTotalArea, 0.0001)) *
                pointBudget
            )
          )
        );

    const posAttr = b.part.geo.getAttribute("position") as THREE.BufferAttribute;
    const normAttr = b.part.geo.getAttribute("normal") as THREE.BufferAttribute;
    const indexAttr = b.part.geo.getIndex();
    const maxCdf = b.cdf[b.triCount - 1] || 1;

    for (let s = 0; s < quota && ptIdx < pointBudget; s++) {
      const r = Math.random() * maxCdf;
      let lo = 0;
      let hi = b.triCount - 1;
      while (lo < hi) {
        const mid = (lo + hi) >>> 1;
        if (b.cdf[mid] < r) lo = mid + 1;
        else hi = mid;
      }

      const i0 = indexAttr ? indexAttr.getX(lo * 3) : lo * 3;
      const i1 = indexAttr ? indexAttr.getX(lo * 3 + 1) : lo * 3 + 1;
      const i2 = indexAttr ? indexAttr.getX(lo * 3 + 2) : lo * 3 + 2;

      let u = Math.random();
      let v = Math.random();
      if (u + v > 1) {
        u = 1 - u;
        v = 1 - v;
      }
      const w0 = 1 - u - v;

      vA.fromBufferAttribute(posAttr, i0);
      vB.fromBufferAttribute(posAttr, i1);
      vC.fromBufferAttribute(posAttr, i2);
      sampleP
        .set(
          vA.x * w0 + vB.x * u + vC.x * v,
          vA.y * w0 + vB.y * u + vC.y * v,
          vA.z * w0 + vB.z * u + vC.z * v
        )
        .applyMatrix4(b.part.matrix);

      nA.fromBufferAttribute(normAttr, i0);
      nB.fromBufferAttribute(normAttr, i1);
      nC.fromBufferAttribute(normAttr, i2);
      sampleN
        .set(
          nA.x * w0 + nB.x * u + nC.x * v,
          nA.y * w0 + nB.y * u + nC.y * v,
          nA.z * w0 + nB.z * u + nC.z * v
        )
        .applyMatrix3(b.normalMatrix)
        .normalize();

      outPos[ptIdx * 3] = sampleP.x;
      outPos[ptIdx * 3 + 1] = sampleP.y;
      outPos[ptIdx * 3 + 2] = sampleP.z;

      outNorm[ptIdx * 3] = sampleN.x;
      outNorm[ptIdx * 3 + 1] = sampleN.y;
      outNorm[ptIdx * 3 + 2] = sampleN.z;

      const weave = 0.94 + Math.random() * 0.08;
      outCol[ptIdx * 3] = b.part.color[0] * weave;
      outCol[ptIdx * 3 + 1] = b.part.color[1] * weave;
      outCol[ptIdx * 3 + 2] = b.part.color[2] * weave;

      outVisor[ptIdx] = b.part.visor;
      outRand[ptIdx] = Math.random();
      ptIdx++;
    }
  }

  const pointsGeo = new THREE.BufferGeometry();
  pointsGeo.setAttribute("position", new THREE.BufferAttribute(outPos, 3));
  pointsGeo.setAttribute("aNormal", new THREE.BufferAttribute(outNorm, 3));
  pointsGeo.setAttribute("aColor", new THREE.BufferAttribute(outCol, 3));
  pointsGeo.setAttribute("aVisor", new THREE.BufferAttribute(outVisor, 1));
  pointsGeo.setAttribute("aRandom", new THREE.BufferAttribute(outRand, 1));
  pointsGeo.computeBoundingSphere();

  return { rig, pointsGeo, occluderGeo };
}

/* --------------------------------------------------------------------------
 * CYBERPUNK 4-STAGE ASTRONAUT HUD CALLOUT
 * -------------------------------------------------------------------------- */
function AstronautCyberpunkCallout({
  seniorIndex,
  flipLeft,
  reducedMotion,
  onClick,
}: {
  seniorIndex: number;
  flipLeft: boolean;
  reducedMotion: boolean;
  onClick: () => void;
}) {
  const senior = PLACED_SENIORS[seniorIndex];
  const [decodedName, setDecodedName] = useState<string>(senior.name);

  useEffect(() => {
    if (reducedMotion) {
      setDecodedName(senior.name);
      return;
    }

    const target = senior.name;
    let frame = 0;
    const totalFrames = 13;
    let intervalId: number | null = null;

    const startDelay = window.setTimeout(() => {
      intervalId = window.setInterval(() => {
        frame++;
        const resolved = Math.floor((frame / totalFrames) * target.length);
        const next = target
          .split("")
          .map((ch, idx) => {
            if (ch === " ") return " ";
            if (idx < resolved) return ch;
            return GLYPHS[(frame * 7 + idx * 13) % GLYPHS.length];
          })
          .join("");
        setDecodedName(next);

        if (frame >= totalFrames && intervalId !== null) {
          setDecodedName(target);
          window.clearInterval(intervalId);
        }
      }, 22);
    }, 180);

    return () => {
      window.clearTimeout(startDelay);
      if (intervalId !== null) window.clearInterval(intervalId);
    };
  }, [senior.name, reducedMotion]);

  const diagX = flipLeft ? -34 : 34;
  const elbowX = flipLeft ? -52 : 52;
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
        className={`hud-chamfer pointer-events-auto absolute top-[-62px] cursor-pointer text-left border border-[var(--accent)] bg-[var(--surface-solid)]/95 backdrop-blur-md px-3.5 py-2 shadow-[0_10px_28px_-8px_rgba(2,132,199,0.28)] transition-colors hover:bg-[var(--surface-elevated)] ${
          flipLeft
            ? "right-[50px] " + (reducedMotion ? "" : "hud-box-left")
            : "left-[50px] " + (reducedMotion ? "" : "hud-box-right")
        }`}
      >
        <span
          className="absolute left-0 top-0 bottom-0 w-[3px] bg-[var(--accent)]"
          aria-hidden="true"
        />
        <div className="pl-1.5 flex items-center justify-between gap-4 whitespace-nowrap">
          <span className="font-mono-tech text-[9px] uppercase tracking-[0.2em] text-[var(--accent)]">
            {senior.callsign}
          </span>
          <span className="font-mono-tech text-[8.5px] uppercase tracking-[0.16em] text-[var(--text-secondary)]">
            {senior.company.toUpperCase()}
          </span>
        </div>
        <div className="pl-1.5 mt-0.5 font-display text-[13.5px] font-semibold tracking-tight text-[var(--text-primary)] whitespace-nowrap">
          {decodedName}
        </div>
        <div className="pl-1.5 mt-1 font-mono-tech text-[8.5px] uppercase tracking-[0.18em] text-[var(--accent)]/90 whitespace-nowrap">
          CLICK TO VIEW →
        </div>
      </button>
    </div>
  );
}

export default function SeniorsLunarCanvas({
  view,
  scrollProgressRef,
  selectedSenior,
  theme,
  reducedMotion,
  onSelectSenior,
  onDescendToSurface,
}: SeniorsLunarCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const calloutAnchorRef = useRef<HTMLDivElement | null>(null);

  const viewRef = useRef(view);
  const selectedRef = useRef(selectedSenior);
  const themeRef = useRef(theme);
  const reducedRef = useRef(reducedMotion);
  const callbacksRef = useRef({ onSelectSenior, onDescendToSurface });

  viewRef.current = view;
  selectedRef.current = selectedSenior;
  themeRef.current = theme;
  reducedRef.current = reducedMotion;
  callbacksRef.current = { onSelectSenior, onDescendToSurface };

  const [hoveredAstro, setHoveredAstro] = useState<{
    index: number;
    flipLeft: boolean;
  } | null>(null);
  const hoveredAstroRef = useRef<number | null>(null);

  useEffect(() => {
    document.body.style.cursor = hoveredAstro !== null ? "pointer" : "";
    return () => {
      document.body.style.cursor = "";
    };
  }, [hoveredAstro]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    try {
      window.sessionStorage.setItem("datum-last-sector", "seniors");
    } catch {
      // Ignore storage errors
    }

    const isMobile = window.innerWidth < 768;
    const terrainCount = isMobile ? 7500 : 18000;
    const astroDotBudget = isMobile ? 3800 : 9000;
    const earthriseCount = isMobile ? 1200 : 2400;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      44,
      container.clientWidth / container.clientHeight,
      0.1,
      140
    );
    camera.position.set(0, 0.25, 9.2);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(dpr);
    renderer.setSize(container.clientWidth, container.clientHeight);
    container.appendChild(renderer.domElement);

    /* ---------------------------------------------------------
     * 1. DISTANT BLUE EARTHRISE IN THE UPPER LUNAR SKY
     * --------------------------------------------------------- */
    const earthriseGroup = new THREE.Group();
    earthriseGroup.position.set(-4.3, 3.35, -10.8);
    scene.add(earthriseGroup);

    const erPos = new Float32Array(earthriseCount * 3);
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < earthriseCount; i++) {
      const y = 1 - (i / (earthriseCount - 1)) * 2;
      const r = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = goldenAngle * i;
      erPos[i * 3] = Math.cos(theta) * r * 1.18;
      erPos[i * 3 + 1] = y * 1.18;
      erPos[i * 3 + 2] = Math.sin(theta) * r * 1.18;
    }
    const erGeo = new THREE.BufferGeometry();
    erGeo.setAttribute("position", new THREE.BufferAttribute(erPos, 3));
    const erMat = new THREE.PointsMaterial({
      size: 0.045,
      color: 0x64d9ef,
      transparent: true,
      opacity: 0.56,
      depthWrite: false,
    });
    earthriseGroup.add(new THREE.Points(erGeo, erMat));

    /* ---------------------------------------------------------
     * 2. STARFIELD BACKDROP
     * --------------------------------------------------------- */
    const starCount = isMobile ? 260 : 540;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      starPos[i * 3] = (Math.random() - 0.5) * 38;
      starPos[i * 3 + 1] = -2 + Math.random() * 18;
      starPos[i * 3 + 2] = -9 - Math.random() * 18;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute("position", new THREE.BufferAttribute(starPos, 3));
    const starMat = new THREE.PointsMaterial({
      size: 0.04,
      color: 0x94b5e8,
      transparent: true,
      opacity: 0.3,
      depthWrite: false,
    });
    scene.add(new THREE.Points(starGeo, starMat));

    /* ---------------------------------------------------------
     * 3. MOON SPHERE <-> ROLLING LUNAR HILLS LANDSCAPE
     * --------------------------------------------------------- */
    const lunar = sampleMoonAndSurface(terrainCount);
    const terrainGeo = new THREE.BufferGeometry();
    terrainGeo.setAttribute("position", new THREE.BufferAttribute(lunar.spherePos, 3));
    terrainGeo.setAttribute("aTarget", new THREE.BufferAttribute(lunar.surfacePos, 3));
    terrainGeo.setAttribute("aShade", new THREE.BufferAttribute(lunar.shades, 1));
    terrainGeo.setAttribute("aRandom", new THREE.BufferAttribute(lunar.randoms, 1));

    const terrainMat = new THREE.ShaderMaterial({
      vertexShader: LUNAR_TERRAIN_VERTEX,
      fragmentShader: LUNAR_TERRAIN_FRAGMENT,
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending,
      uniforms: {
        uTime: { value: 0 },
        uMorph: { value: 0 },
        uPixelRatio: { value: dpr },
        uPointSize: { value: isMobile ? 1.35 : 1.55 },
        uDarkMode: { value: 1.0 },
        uFocusDim: { value: 0 },
        uAccentColor: { value: new THREE.Color("#64D9EF") },
        uBgColor: { value: new THREE.Color("#05070C") },
      },
    });
    const terrainGroup = new THREE.Group();
    terrainGroup.add(new THREE.Points(terrainGeo, terrainMat));
    scene.add(terrainGroup);

    /* ---------------------------------------------------------
     * 4. TWELVE ULTRA-DENSE DOT-MATRIX APOLLO ASTRONAUTS (108k dots)
     * --------------------------------------------------------- */
    const sharedGeos = createSharedEvaGeos();
    const allHitMeshes: THREE.Object3D[] = [];

    interface AstroRuntime {
      group: THREE.Group;
      rig: EvaRig;
      pointsGeo: THREE.BufferGeometry;
      pointsMat: THREE.ShaderMaterial;
      occluderGeo: THREE.BufferGeometry;
      occluderMat: THREE.MeshBasicMaterial;
      occluderMesh: THREE.Mesh;
      basePos: THREE.Vector3;
      baseYaw: number;
      reveal: number;
      opacity: number;
      hoverMix: number;
      focusMix: number;
      scale: number;
      rotY: number;
      screenX: number;
      screenY: number;
    }

    const astronauts: AstroRuntime[] = PLACED_SENIORS.map((senior, idx) => {
      const sampled = buildAndSampleApolloAstronaut(
        senior.pose,
        sharedGeos,
        astroDotBudget
      );

      const pointsMat = new THREE.ShaderMaterial({
        vertexShader: ASTRO_DOT_VERTEX,
        fragmentShader: ASTRO_DOT_FRAGMENT,
        transparent: true,
        depthTest: true,
        depthWrite: false,
        blending: THREE.NormalBlending,
        uniforms: {
          uTime: { value: 0 },
          uReveal: { value: 0 },
          uOpacity: { value: 0 },
          uHover: { value: 0 },
          uFocus: { value: 0 },
          uPixelRatio: { value: dpr },
          uPointSize: { value: isMobile ? 1.55 : 1.95 },
          uDarkMode: { value: 1.0 },
          uAccentColor: { value: new THREE.Color("#64D9EF") },
          uBgColor: { value: new THREE.Color("#05070C") },
          uMouseLocal: { value: new THREE.Vector3(999, 999, 999) },
          uMouseActive: { value: 0 },
        },
      });

      // Invisible depth-only hull blocks backside dots & occluded back-row suits cleanly
      const occluderMat = new THREE.MeshBasicMaterial({
        colorWrite: false,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: 4,
        polygonOffsetUnits: 4,
      });

      const occluderMesh = new THREE.Mesh(sampled.occluderGeo, occluderMat);
      occluderMesh.renderOrder = 1;
      occluderMesh.userData.seniorIndex = idx;

      const pointsObj = new THREE.Points(sampled.pointsGeo, pointsMat);
      pointsObj.renderOrder = 2;

      const [sx, , sz] = senior.stagePos;
      const groundY = lunarHeightAt(sx, sz) + 0.01;
      const basePos = new THREE.Vector3(sx, groundY, sz);

      const group = new THREE.Group();
      group.position.copy(basePos);
      group.rotation.y = senior.stageYaw;
      group.visible = false;
      group.add(occluderMesh);
      group.add(pointsObj);
      scene.add(group);

      allHitMeshes.push(occluderMesh);

      return {
        group,
        rig: sampled.rig,
        pointsGeo: sampled.pointsGeo,
        pointsMat,
        occluderGeo: sampled.occluderGeo,
        occluderMat,
        occluderMesh,
        basePos,
        baseYaw: senior.stageYaw,
        reveal: 0,
        opacity: 0,
        hoverMix: 0,
        focusMix: 0,
        scale: 1,
        rotY: senior.stageYaw,
        screenX: -999,
        screenY: -999,
      };
    });

    Object.values(sharedGeos).forEach((g) => g.dispose());

    /* ---------------------------------------------------------
     * THEME SYNC
     * --------------------------------------------------------- */
    const applyTheme = (mode: "dark" | "light") => {
      const isDark = mode === "dark";
      const accent = new THREE.Color(isDark ? "#64D9EF" : "#089EB8");
      const bg = new THREE.Color(isDark ? "#05070C" : "#F4F7FB");

      erMat.color.set(isDark ? "#64D9EF" : "#089EB8");
      erMat.opacity = isDark ? 0.56 : 0.34;
      starMat.color.set(isDark ? "#94B5E8" : "#64748B");
      starMat.opacity = isDark ? 0.3 : 0.16;

      terrainMat.uniforms.uAccentColor.value.copy(accent);
      terrainMat.uniforms.uBgColor.value.copy(bg);
      terrainMat.uniforms.uDarkMode.value = isDark ? 1.0 : 0.0;

      for (let i = 0; i < astronauts.length; i++) {
        const u = astronauts[i].pointsMat.uniforms;
        u.uAccentColor.value.copy(accent);
        u.uBgColor.value.copy(bg);
        u.uDarkMode.value = isDark ? 1.0 : 0.0;
      }
    };

    applyTheme(themeRef.current);
    let lastTheme = themeRef.current;

    /* ---------------------------------------------------------
     * POINTER INTERACTION (Exact Merged Hull Raycast + Proximity Fallback)
     * --------------------------------------------------------- */
    const pointerNDC = new THREE.Vector2(0, 0);
    const smoothPointer = new THREE.Vector2(0, 0);
    const pointerClient = { x: -999, y: -999, overUI: false };
    const raycaster = new THREE.Raycaster();
    let pointerOnScreen = false;

    const onPointerMove = (e: PointerEvent) => {
      pointerNDC.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointerNDC.y = -(e.clientY / window.innerHeight) * 2 + 1;
      pointerClient.x = e.clientX;
      pointerClient.y = e.clientY;
      pointerOnScreen = true;

      const target = e.target as HTMLElement | null;
      const inCallout = Boolean(target?.closest("[data-astro-callout='true']"));
      pointerClient.overUI =
        !inCallout &&
        Boolean(target?.closest("button, a, header, nav, [data-senior-panel='true']"));
    };

    const onPointerLeave = () => {
      pointerOnScreen = false;
      pointerClient.x = -999;
      pointerClient.y = -999;
      if (hoveredAstroRef.current !== null) {
        hoveredAstroRef.current = null;
        setHoveredAstro(null);
      }
    };

    const onWindowClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest("button, a, header, nav, [data-senior-panel='true']")) {
        return;
      }

      if (viewRef.current === "surface" && hoveredAstroRef.current !== null) {
        callbacksRef.current.onSelectSenior(hoveredAstroRef.current);
      } else if (viewRef.current === "orbit") {
        const dCenter = Math.hypot(
          e.clientX - window.innerWidth * 0.5,
          e.clientY - window.innerHeight * 0.5
        );
        if (dCenter < 190) {
          callbacksRef.current.onDescendToSurface();
        }
      }
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerleave", onPointerLeave);
    window.addEventListener("click", onWindowClick);

    const onResize = () => {
      if (!container) return;
      camera.aspect = container.clientWidth / container.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);
    };
    window.addEventListener("resize", onResize);

    /* ---------------------------------------------------------
     * PHYSICS RENDER LOOP
     * --------------------------------------------------------- */
    const clock = new THREE.Clock();
    const camPos = new THREE.Vector3(0, 0.25, 9.2);
    const camVel = new THREE.Vector3();
    const camLook = new THREE.Vector3(0, 0, 0);
    const camLookVel = new THREE.Vector3();
    const targetCamPos = new THREE.Vector3();
    const targetCamLook = new THREE.Vector3();
    const projVec = new THREE.Vector3();
    const mousePlane = new THREE.Plane();
    const mouseWorld = new THREE.Vector3();
    const camDir = new THREE.Vector3();

    let terrainMorph = 0;
    let terrainMorphVel = 0;
    let moonSpinY = 0;
    let focusDim = 0;
    let animId = 0;

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.04);
      const elapsed = clock.elapsedTime;
      const isReduced = reducedRef.current;
      const curView = viewRef.current;
      const selIdx = selectedRef.current;

      if (themeRef.current !== lastTheme) {
        applyTheme(themeRef.current);
        lastTheme = themeRef.current;
      }

      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      const isDesktop = w >= 1024;

      smoothPointer.x = damp(
        smoothPointer.x,
        pointerOnScreen && !isReduced ? pointerNDC.x : 0,
        3.5,
        dt
      );
      smoothPointer.y = damp(
        smoothPointer.y,
        pointerOnScreen && !isReduced ? pointerNDC.y : 0,
        3.5,
        dt
      );

      const desiredMorph =
        curView === "focus"
          ? 1.0
          : THREE.MathUtils.clamp(scrollProgressRef.current, 0, 1);

      if (isReduced) {
        terrainMorph = desiredMorph;
        terrainMorphVel = 0;
      } else {
        [terrainMorph, terrainMorphVel] = stepSpring(
          terrainMorph,
          terrainMorphVel,
          desiredMorph,
          10.5,
          6.4,
          dt
        );
        terrainMorph = THREE.MathUtils.clamp(terrainMorph, 0, 1);
      }

      focusDim = damp(focusDim, curView === "focus" ? 1 : 0, 4.5, dt);

      if (!isReduced && terrainMorph < 0.06) {
        moonSpinY += dt * 0.08;
      } else {
        moonSpinY = damp(normalizeAngle(moonSpinY), 0, 5.2, dt);
      }
      terrainGroup.rotation.y = moonSpinY;

      terrainMat.uniforms.uTime.value = isReduced ? 0 : elapsed;
      terrainMat.uniforms.uMorph.value = terrainMorph;
      terrainMat.uniforms.uFocusDim.value = focusDim;

      if (!isReduced) {
        earthriseGroup.rotation.y += dt * 0.035;
      }

      /* ---------------------------------------------------------
       * CAMERA TARGETS: Full-Screen Hero Group Zoom + Single Senior Focus
       * --------------------------------------------------------- */
      // Dynamically fit all 12 astronauts (~8.4 units wide) right up to ~90% of viewport width
      const tanHalfFov = Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5));
      const fitWidthZ = 4.45 / Math.max(tanHalfFov * camera.aspect, 0.36);
      const surfaceZ = isDesktop
        ? THREE.MathUtils.clamp(fitWidthZ, 5.85, 8.6)
        : THREE.MathUtils.clamp(fitWidthZ * 1.08, 9.2, 13.5);

      if (curView === "focus" && selIdx !== null) {
        const focused = astronauts[selIdx];
        const ax = focused.basePos.x;
        const ay = focused.basePos.y + focused.rig.focusY;
        const az = focused.basePos.z;

        if (isDesktop) {
          targetCamPos.set(
            ax + 0.96 + smoothPointer.x * 0.14,
            ay + 0.1 + smoothPointer.y * 0.08,
            az + 2.85
          );
          targetCamLook.set(ax + 0.76, ay - 0.04, az);
        } else {
          targetCamPos.set(ax, ay + 0.28, az + 3.85);
          targetCamLook.set(ax, ay - 0.42, az);
        }
      } else {
        const m = smootherstep(0.0, 1.0, terrainMorph);
        const orbitZ = isDesktop ? 8.2 : 10.2;
        targetCamPos.set(
          smoothPointer.x * THREE.MathUtils.lerp(0.22, 0.28, m),
          THREE.MathUtils.lerp(0.18, 0.34, m) + smoothPointer.y * 0.14,
          THREE.MathUtils.lerp(orbitZ, surfaceZ, m)
        );
        targetCamLook.set(0, THREE.MathUtils.lerp(0.0, -0.06, m), -0.15 * m);
      }

      if (isReduced) {
        camPos.copy(targetCamPos);
        camLook.copy(targetCamLook);
      } else {
        const stiff = curView === "focus" ? 11.5 : 10.5;
        const dampK = curView === "focus" ? 6.6 : 6.2;
        stepSpringVec3(camPos, camVel, targetCamPos, stiff, dampK, dt);
        stepSpringVec3(camLook, camLookVel, targetCamLook, stiff, dampK, dt);
      }

      camera.position.copy(camPos);
      camera.lookAt(camLook);

      /* ---------------------------------------------------------
       * UPDATE ALL 12 DOT-MATRIX ASTRONAUTS + EXACT HULL RAYCAST
       * --------------------------------------------------------- */
      camera.getWorldDirection(camDir);

      let rayHitIdx: number | null = null;
      if (pointerOnScreen && !isReduced) {
        raycaster.setFromCamera(pointerNDC, camera);
      }
      if (
        curView === "surface" &&
        terrainMorph > 0.65 &&
        pointerOnScreen &&
        !pointerClient.overUI
      ) {
        const hits = raycaster.intersectObjects(allHitMeshes, false);
        if (hits.length > 0) {
          const hitVal = hits[0].object.userData.seniorIndex;
          if (typeof hitVal === "number") {
            rayHitIdx = hitVal;
          }
        }
      }

      let bestIdx: number | null = rayHitIdx;
      let bestDist = 56;

      for (let idx = 0; idx < astronauts.length; idx++) {
        const a = astronauts[idx];
        const isSelected = curView === "focus" && selIdx === idx;
        const isOtherInFocus = curView === "focus" && selIdx !== idx;
        const isHovered =
          curView === "surface" &&
          terrainMorph > 0.68 &&
          hoveredAstroRef.current === idx;

        const stagger = (idx % 6) * 0.04;
        const revealTarget = smootherstep(
          0.36 + stagger,
          0.86 + stagger * 0.4,
          terrainMorph
        );
        a.reveal = damp(a.reveal, revealTarget, 5.5, dt);

        const targetOpacity = isOtherInFocus ? 0.0 : a.reveal;
        a.opacity = damp(
          a.opacity,
          targetOpacity,
          isOtherInFocus ? 6.8 : 4.8,
          dt
        );

        a.hoverMix = damp(a.hoverMix, isHovered ? 1 : 0, 8.5, dt);
        a.focusMix = damp(a.focusMix, isSelected ? 1 : 0, 5.5, dt);

        const targetScale = 1.06 + a.hoverMix * 0.055 + a.focusMix * 0.08;
        a.scale = damp(a.scale, targetScale, 6.5, dt);
        a.group.scale.setScalar(a.scale);

        const hopBob =
          !isReduced && PLACED_SENIORS[idx].pose === "low_g_hop"
            ? Math.sin(elapsed * 1.45) * 0.055 * a.reveal
            : 0;
        a.group.position.set(a.basePos.x, a.basePos.y + hopBob, a.basePos.z);

        if (isReduced) {
          a.rotY = isSelected ? 0.14 : a.baseYaw;
        } else if (isSelected) {
          const desiredYaw = 0.14 + Math.sin(elapsed * 0.42) * 0.16;
          a.rotY = damp(normalizeAngle(a.rotY), desiredYaw, 4.5, dt);
        } else {
          const idle = a.baseYaw + Math.sin(elapsed * 0.5 + idx * 0.85) * 0.035;
          a.rotY = damp(normalizeAngle(a.rotY), idle, 4.5, dt);
        }
        a.group.rotation.y = a.rotY;

        const visibleNow = a.opacity > 0.015;
        a.group.visible = visibleNow;

        a.occluderMat.depthWrite = a.opacity > 0.92 && a.reveal > 0.92;

        const u = a.pointsMat.uniforms;
        u.uTime.value = isReduced ? 0 : elapsed;
        u.uReveal.value = a.reveal;
        u.uOpacity.value = a.opacity;
        u.uHover.value = a.hoverMix;
        u.uFocus.value = a.focusMix;

        if (pointerOnScreen && !isReduced && isSelected) {
          mousePlane.setFromNormalAndCoplanarPoint(camDir, a.group.position);
          if (raycaster.ray.intersectPlane(mousePlane, mouseWorld)) {
            u.uMouseLocal.value.copy(a.group.worldToLocal(mouseWorld.clone()));
            u.uMouseActive.value = 1;
          }
        } else {
          u.uMouseActive.value = 0;
        }

        if (curView === "surface" && terrainMorph > 0.65 && a.opacity > 0.5) {
          projVec
            .set(a.basePos.x, a.basePos.y + a.rig.calloutY * 1.06, a.basePos.z)
            .project(camera);
          a.screenX = (projVec.x * 0.5 + 0.5) * w;
          a.screenY = (-projVec.y * 0.5 + 0.5) * h;

          if (rayHitIdx === null && pointerOnScreen && !pointerClient.overUI) {
            const midProj = projVec
              .set(a.basePos.x, a.basePos.y + a.rig.focusY * 1.06, a.basePos.z)
              .project(camera);
            const mx = (midProj.x * 0.5 + 0.5) * w;
            const my = (-midProj.y * 0.5 + 0.5) * h;
            const distPx = Math.hypot(pointerClient.x - mx, pointerClient.y - my);
            const limit = hoveredAstroRef.current === idx ? 72 : 48;
            if (
              distPx < limit &&
              distPx < bestDist + (hoveredAstroRef.current === idx ? 18 : 0)
            ) {
              bestDist = distPx;
              bestIdx = idx;
            }
          }
        } else {
          a.screenX = -999;
          a.screenY = -999;
        }
      }

      if (curView !== "surface" || terrainMorph <= 0.65) {
        bestIdx = null;
      }

      if (bestIdx !== hoveredAstroRef.current) {
        hoveredAstroRef.current = bestIdx;
        if (bestIdx !== null) {
          const sx = astronauts[bestIdx].screenX;
          setHoveredAstro({ index: bestIdx, flipLeft: sx > w * 0.62 });
        } else {
          setHoveredAstro(null);
        }
      }

      if (bestIdx !== null && calloutAnchorRef.current) {
        const s = astronauts[bestIdx];
        calloutAnchorRef.current.style.transform = `translate3d(${s.screenX}px, ${s.screenY}px, 0)`;
      }

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerleave", onPointerLeave);
      window.removeEventListener("click", onWindowClick);
      window.removeEventListener("resize", onResize);

      erGeo.dispose();
      erMat.dispose();
      starGeo.dispose();
      starMat.dispose();
      terrainGeo.dispose();
      terrainMat.dispose();
      astronauts.forEach((a) => {
        a.pointsGeo.dispose();
        a.pointsMat.dispose();
        a.occluderGeo.dispose();
        a.occluderMat.dispose();
      });
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [scrollProgressRef]);

  return (
    <>
      <div
        ref={containerRef}
        className="fixed inset-0 z-0 pointer-events-none"
        aria-hidden="true"
      />

      {/* Live 60fps Cyberpunk Pointer for Hovered Astronaut */}
      <div
        ref={calloutAnchorRef}
        data-astro-callout="true"
        className="fixed top-0 left-0 z-30 pointer-events-none"
        style={{ willChange: "transform" }}
      >
        {hoveredAstro !== null && view === "surface" && (
          <AstronautCyberpunkCallout
            key={hoveredAstro.index}
            seniorIndex={hoveredAstro.index}
            flipLeft={hoveredAstro.flipLeft}
            reducedMotion={reducedMotion}
            onClick={() => onSelectSenior(hoveredAstro.index)}
          />
        )}
      </div>
    </>
  );
}