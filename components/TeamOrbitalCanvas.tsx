"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import {
  damp,
  easeInOutSine,
  normalizeAngle,
  smootherstep,
  stepSpring,
  stepSpringVec3,
} from "@/lib/motion";
import { LEADERSHIP, TEAMS } from "@/lib/teamData";

export type TeamStage =
  | "entering"
  | "planetary"
  | "tree"
  | "collapsing_to_team"
  | "team_focus"
  | "returning_to_tree";

interface TeamOrbitalCanvasProps {
  stage: TeamStage;
  selectedTeam: number | null;
  selectedLeader: number | null;
  theme: "dark" | "light";
  reducedMotion: boolean;
  onEntryComplete: () => void;
  onEnterTree: () => void;
  onCollapseToPlanet: () => void;
  onSelectTeam: (index: number) => void;
  onSelectLeader: (index: number) => void;
  onShowcaseCycleChange?: (mode: "graphic" | "moon") => void;
}

const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/_#";

/* --------------------------------------------------------------------------
 * SHARED DUAL-THEME ORGANIC MORPH SHADER
 * -------------------------------------------------------------------------- */
const MORPH_VERTEX_SHADER = `
  attribute vec3 aTarget;
  attribute vec3 aBaseColor;
  attribute vec3 aTargetColor;
  attribute float aRandom;
  attribute float aFlow;

  uniform float uTime;
  uniform float uMorph;
  uniform float uPixelRatio;
  uniform float uPointScale;
  uniform vec3 uMouseLocal;
  uniform float uMouseActive;
  uniform vec3 uAccentColor;
  uniform vec3 uBgColor;
  uniform float uDarkMode;
  uniform float uHover;
  uniform float uHold;
  uniform float uOpacity;
  uniform float uPulseSpeed;
  uniform float uPulseStrength;

  varying vec3 vColor;
  varying float vAlpha;
  varying float vHot;

  void main() {
    float delay = aRandom * 0.24;
    float localT = smoothstep(delay, 1.0 - (0.24 - delay), clamp(uMorph, 0.0, 1.0));
    float swirl = sin(localT * 3.14159265);

    vec3 pos = mix(position, aTarget, localT);

    // Weightless zero-G curl drift during transformation
    float angle = aRandom * 6.283185 + uTime * 0.52;
    vec3 drift = vec3(
      cos(angle) * sin(aRandom * 8.0 + uTime * 0.42),
      sin(angle * 1.1),
      sin(angle) * cos(aRandom * 7.0 - uTime * 0.42)
    ) * swirl * 0.28;
    pos += drift;

    // Subtle calm magnetic inhale while holding
    pos *= (1.0 - uHold * 0.055);

    // Whisper-gentle living float
    pos.y += sin(uTime * 0.68 + aRandom * 14.0) * 0.006;

    // Subtle traveling data pulse along aFlow
    float wavePhase = fract(aFlow - uTime * uPulseSpeed);
    float pulse = pow(smoothstep(0.24, 0.0, abs(wavePhase - 0.5)), 2.4) * uPulseStrength;

    // Gentle dialed-down cursor ripple
    vec3 diff = pos - uMouseLocal;
    float dist = length(diff);
    float cursorGlow = 0.0;
    if (uMouseActive > 0.5 && dist < 0.74 && dist > 0.0001) {
      cursorGlow = pow(1.0 - dist / 0.74, 2.0);
      if (dist < 0.46) {
        float falloff = 1.0 - dist / 0.46;
        pos += normalize(diff) * pow(falloff, 2.5) * 0.1;
      }
    }

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPosition;

    float zDepth = clamp((-mvPosition.z - 3.2) / 8.5, 0.0, 1.0);
    float hotBoost = clamp(pulse * 0.75 + cursorGlow * 0.62 + swirl * 0.3 + uHover * 0.45 + uHold * 0.58, 0.0, 1.15);
    vHot = hotBoost;

    float depthScale = 12.2 / max(-mvPosition.z, 2.0);
    float sizeBoost = mix(0.88, 1.04, localT) + hotBoost * 0.22;
    gl_PointSize = clamp(
      uPointScale * uPixelRatio * depthScale * sizeBoost,
      1.3 * uPixelRatio,
      4.0 * uPixelRatio
    );

    vec3 rawCol = mix(aBaseColor, aTargetColor, localT);

    if (uDarkMode > 0.5) {
      float depthBright = mix(1.12, 0.58, zDepth);
      vec3 baseCol = rawCol * depthBright;
      vec3 energyCol = mix(uAccentColor, vec3(1.0), 0.52);
      vColor = mix(baseCol, energyCol, clamp(pulse * 0.65 + cursorGlow * 0.46 + uHover * 0.28 + uHold * 0.34, 0.0, 0.9));
      vColor = mix(vColor, uAccentColor, swirl * 0.2);
      vAlpha = uOpacity * clamp(mix(0.95, 0.52, zDepth) + hotBoost * 0.16, 0.0, 1.0);
    } else {
      float srcLum = dot(rawCol, vec3(0.299, 0.587, 0.114));
      float cyanBias = clamp((rawCol.g + rawCol.b) * 0.5 - rawCol.r, 0.0, 1.0);
      vec3 brandIndigo = vec3(0.18, 0.30, 0.58);
      vec3 brandCobalt = vec3(0.05, 0.52, 0.82);
      vec3 brandTeal   = vec3(0.04, 0.67, 0.76);

      vec3 lightCol = mix(brandIndigo, brandCobalt, smoothstep(0.42, 0.88, srcLum));
      lightCol = mix(lightCol, brandTeal, smoothstep(0.14, 0.42, cyanBias));
      lightCol = mix(lightCol, mix(lightCol, uBgColor, 0.42), zDepth * 0.75);

      vec3 energyCol = vec3(0.02, 0.68, 0.84);
      vColor = mix(lightCol, energyCol, clamp(pulse * 0.65 + cursorGlow * 0.56 + uHover * 0.46 + uHold * 0.42, 0.0, 0.9));
      vAlpha = uOpacity * clamp(mix(0.88, 0.46, zDepth) + hotBoost * 0.14, 0.0, 1.0);
    }
  }
`;

const MORPH_FRAGMENT_SHADER = `
  uniform float uDarkMode;
  varying vec3 vColor;
  varying float vAlpha;
  varying float vHot;

  void main() {
    float d = length(gl_PointCoord - vec2(0.5));
    if (d > 0.5 || vAlpha < 0.01) discard;

    if (uDarkMode > 0.5) {
      float core = smoothstep(0.32, 0.1, d);
      float halo = exp(-d * d * 13.5) * (0.35 + vHot * 0.3);
      vec3 col = mix(vColor, vec3(1.0), core * vHot * 0.36);
      gl_FragColor = vec4(col, clamp(core + halo, 0.0, 1.0) * vAlpha);
    } else {
      float core = smoothstep(0.42, 0.16, d);
      float halo = exp(-d * d * 15.0) * (0.18 + vHot * 0.16);
      vec3 col = mix(vColor, vec3(0.02, 0.64, 0.84), core * vHot * 0.3);
      gl_FragColor = vec4(col, clamp(core + halo, 0.0, 1.0) * vAlpha);
    }
  }
`;

interface ParticleBundle {
  positions: Float32Array;
  colors: Float32Array;
  flow: Float32Array;
}

/* --------------------------------------------------------------------------
 * 1. MAIN RINGED EXOPLANET
 * -------------------------------------------------------------------------- */
function sampleRingedPlanet(count: number): ParticleBundle {
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const flow = new Float32Array(count);

  const sphereBudget = Math.floor(count * 0.62);
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  const planetR = 1.62;
  const ringEuler = new THREE.Euler(0.34, 0.1, -0.24);
  const v = new THREE.Vector3();

  for (let i = 0; i < count; i++) {
    if (i < sphereBudget) {
      const y = 1 - (i / (sphereBudget - 1)) * 2;
      const r = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = goldenAngle * i;
      const x = Math.cos(theta) * r;
      const z = Math.sin(theta) * r;

      const band = Math.sin(y * 12.0 + Math.sin(theta * 2.0) * 0.6) * 0.5 + 0.5;
      positions[i * 3] = x * planetR;
      positions[i * 3 + 1] = y * planetR * 0.94;
      positions[i * 3 + 2] = z * planetR;

      flow[i] = (y + 1) * 0.5;
      colors[i * 3] = THREE.MathUtils.lerp(0.38, 0.84, band);
      colors[i * 3 + 1] = THREE.MathUtils.lerp(0.58, 0.92, band);
      colors[i * 3 + 2] = THREE.MathUtils.lerp(0.92, 1.0, band);
    } else {
      const local = (i - sphereBudget) / Math.max(count - sphereBudget, 1);
      const isOuterBand = local > 0.42;
      const rad = isOuterBand
        ? THREE.MathUtils.lerp(2.34, 2.86, (local - 0.42) / 0.58)
        : THREE.MathUtils.lerp(1.94, 2.22, local / 0.42);
      const a = (i * 2.399963) % (Math.PI * 2);
      v.set(
        Math.cos(a) * rad,
        (Math.random() - 0.5) * 0.035,
        Math.sin(a) * rad
      ).applyEuler(ringEuler);

      positions[i * 3] = v.x;
      positions[i * 3 + 1] = v.y;
      positions[i * 3 + 2] = v.z;

      flow[i] = (a / (Math.PI * 2)) % 1;
      colors[i * 3] = isOuterBand ? 0.42 : 0.72;
      colors[i * 3 + 1] = isOuterBand ? 0.86 : 0.9;
      colors[i * 3 + 2] = 0.98;
    }
  }

  return { positions, colors, flow };
}

/* --------------------------------------------------------------------------
 * 2. LARGE VIEWPORT-COMMANDING HIERARCHY TREE
 * -------------------------------------------------------------------------- */
const LEADER_TREE_POS: [number, number, number][] = [
  [-2.55, 1.62, 0.0],
  [0.0, 1.98, 0.18],
  [2.55, 1.62, 0.0],
];

const TEAM_TREE_POS: [number, number, number][] = [
  [-4.5, -1.48, 0.0],
  [-2.25, -1.48, 0.0],
  [0.0, -1.48, 0.0],
  [2.25, -1.48, 0.0],
  [4.5, -1.48, 0.0],
];

function sampleHierarchyTree(count: number): ParticleBundle {
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const flow = new Float32Array(count);

  const leaderBudget = Math.floor(count * 0.36);
  const branchBudget = Math.floor(count * 0.42);
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));

  const segments: [THREE.Vector3, THREE.Vector3, number, number][] = [
    [new THREE.Vector3(-2.55, 1.62, 0), new THREE.Vector3(0, 1.98, 0.18), 0.06, 0.2],
    [new THREE.Vector3(2.55, 1.62, 0), new THREE.Vector3(0, 1.98, 0.18), 0.06, 0.2],
    [new THREE.Vector3(-2.55, 1.62, 0), new THREE.Vector3(-2.55, 0.86, 0), 0.2, 0.36],
    [new THREE.Vector3(2.55, 1.62, 0), new THREE.Vector3(2.55, 0.86, 0), 0.2, 0.36],
    [new THREE.Vector3(-2.55, 0.86, 0), new THREE.Vector3(2.55, 0.86, 0), 0.34, 0.44],
    [new THREE.Vector3(0, 1.98, 0.18), new THREE.Vector3(0, 0.22, 0), 0.16, 0.56],
    [new THREE.Vector3(-4.5, 0.22, 0), new THREE.Vector3(4.5, 0.22, 0), 0.56, 0.72],
    ...TEAM_TREE_POS.map(
      ([tx]): [THREE.Vector3, THREE.Vector3, number, number] => [
        new THREE.Vector3(tx, 0.22, 0),
        new THREE.Vector3(tx, -0.58, 0),
        0.72,
        0.92,
      ]
    ),
  ];

  for (let i = 0; i < count; i++) {
    if (i < leaderBudget) {
      const leadIdx = i % 3;
      const localIdx = Math.floor(i / 3);
      const ptsPerLead = Math.max(1, Math.floor(leaderBudget / 3));
      const [lx, ly, lz] = LEADER_TREE_POS[leadIdx];
      const isPresident = leadIdx === 1;

      if (localIdx < ptsPerLead * 0.75) {
        const y = 1 - (localIdx / Math.max(ptsPerLead * 0.75 - 1, 1)) * 2;
        const rad = Math.sqrt(Math.max(0, 1 - y * y));
        const theta = goldenAngle * localIdx;
        const r = isPresident ? 0.44 : 0.34;
        positions[i * 3] = lx + Math.cos(theta) * rad * r;
        positions[i * 3 + 1] = ly + y * r;
        positions[i * 3 + 2] = lz + Math.sin(theta) * rad * r;
        colors[i * 3] = isPresident ? 0.42 : 0.82;
        colors[i * 3 + 1] = isPresident ? 0.9 : 0.88;
        colors[i * 3 + 2] = 1.0;
      } else {
        const ringT =
          (localIdx - ptsPerLead * 0.75) / Math.max(ptsPerLead * 0.25, 1);
        const a = ringT * Math.PI * 2;
        const r = isPresident ? 0.66 : 0.5;
        positions[i * 3] = lx + Math.cos(a) * r;
        positions[i * 3 + 1] = ly + Math.sin(a) * r * 0.32;
        positions[i * 3 + 2] = lz + Math.sin(a) * r;
        colors[i * 3] = 0.4;
        colors[i * 3 + 1] = 0.86;
        colors[i * 3 + 2] = 0.96;
      }
      flow[i] = isPresident ? 0.04 : 0.14;
    } else if (i < leaderBudget + branchBudget) {
      const local = i - leaderBudget;
      const segIdx = local % segments.length;
      const step = Math.floor(local / segments.length);
      const totalSteps = Math.max(1, Math.floor(branchBudget / segments.length));
      const t = (step + 0.5) / totalSteps;
      const [p0, p1, f0, f1] = segments[segIdx];

      positions[i * 3] = THREE.MathUtils.lerp(p0.x, p1.x, t);
      positions[i * 3 + 1] = THREE.MathUtils.lerp(p0.y, p1.y, t);
      positions[i * 3 + 2] = THREE.MathUtils.lerp(p0.z, p1.z, t);
      flow[i] = THREE.MathUtils.lerp(f0, f1, t);

      colors[i * 3] = 0.46;
      colors[i * 3 + 1] = 0.68;
      colors[i * 3 + 2] = 0.92;
    } else {
      const local = i - (leaderBudget + branchBudget);
      const teamIdx = local % 5;
      const step = Math.floor(local / 5);
      const totalSteps = Math.max(
        1,
        Math.floor((count - leaderBudget - branchBudget) / 5)
      );
      const t = step / totalSteps;
      const [tx, ty] = TEAM_TREE_POS[teamIdx];
      const a = t * Math.PI * 2;
      const r = 0.78;

      positions[i * 3] = tx + Math.cos(a) * r;
      positions[i * 3 + 1] = ty - 0.84 + Math.sin(a) * 0.1;
      positions[i * 3 + 2] = Math.sin(a) * r * 0.55;
      flow[i] = 0.94;

      colors[i * 3] = 0.4;
      colors[i * 3 + 1] = 0.85;
      colors[i * 3 + 2] = 0.96;
    }
  }

  return { positions, colors, flow };
}

/* --------------------------------------------------------------------------
 * 3. NATURAL CRATERED MOON SAMPLER
 * -------------------------------------------------------------------------- */
function sampleNaturalMoon(
  count: number,
  radius: number,
  seed: number
): ParticleBundle {
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const flow = new Float32Array(count);
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));

  const craters: THREE.Vector3[] = [];
  for (let c = 0; c < 6; c++) {
    const a = seed * 2.1 + c * 1.47;
    const b = Math.sin(seed + c * 2.3) * 0.75;
    const rc = Math.sqrt(Math.max(0, 1 - b * b));
    craters.push(
      new THREE.Vector3(Math.cos(a) * rc, b, Math.sin(a) * rc).normalize()
    );
  }

  const p = new THREE.Vector3();
  for (let i = 0; i < count; i++) {
    const y = 1 - (i / (count - 1)) * 2;
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = goldenAngle * i;
    p.set(Math.cos(theta) * r, y, Math.sin(theta) * r);

    let craterFactor = 0;
    for (let c = 0; c < craters.length; c++) {
      const d = p.distanceTo(craters[c]);
      if (d < 0.42) {
        const rim = Math.exp(-Math.pow((d - 0.34) / 0.07, 2)) * 0.055;
        const bowl = d < 0.32 ? -0.055 * (1 - d / 0.32) : 0;
        craterFactor += rim + bowl;
      }
    }

    const maria =
      Math.sin(p.x * 4.2 + seed) * Math.cos(p.y * 3.8 - p.z * 2.9) * 0.5 + 0.5;
    const finalR = radius * (1 + craterFactor);

    positions[i * 3] = p.x * finalR;
    positions[i * 3 + 1] = p.y * finalR;
    positions[i * 3 + 2] = p.z * finalR;

    flow[i] = (y + 1) * 0.5;
    const shade = THREE.MathUtils.clamp(
      0.48 + maria * 0.42 + craterFactor * 3.0,
      0.35,
      1.0
    );
    colors[i * 3] = shade * 0.82;
    colors[i * 3 + 1] = shade * 0.92;
    colors[i * 3 + 2] = shade;
  }

  return { positions, colors, flow };
}

/* --------------------------------------------------------------------------
 * 4. FIVE BESPOKE TEAM-FUNCTION 3D GRAPHICS
 * -------------------------------------------------------------------------- */
function samplePolylineSegments(
  count: number,
  segments: [THREE.Vector3, THREE.Vector3, boolean][],
  thickness = 0.045
): ParticleBundle {
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const flow = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    const segIdx = i % segments.length;
    const step = Math.floor(i / segments.length);
    const stepsPerSeg = Math.max(1, Math.floor(count / segments.length));
    const t = (step + 0.5) / stepsPerSeg;
    const [p0, p1, isAccent] = segments[segIdx];

    const a = (i * 2.39996) % (Math.PI * 2);
    const rad = Math.sqrt(Math.random()) * thickness;

    positions[i * 3] = THREE.MathUtils.lerp(p0.x, p1.x, t) + Math.cos(a) * rad;
    positions[i * 3 + 1] = THREE.MathUtils.lerp(p0.y, p1.y, t) + Math.sin(a) * rad;
    positions[i * 3 + 2] =
      THREE.MathUtils.lerp(p0.z, p1.z, t) +
      (Math.random() - 0.5) * thickness * 1.4;

    flow[i] = (segIdx / segments.length + t * 0.4) % 1;
    colors[i * 3] = isAccent ? 0.38 : 0.84;
    colors[i * 3 + 1] = isAccent ? 0.86 : 0.92;
    colors[i * 3 + 2] = isAccent ? 0.98 : 1.0;
  }

  return { positions, colors, flow };
}

function sampleTechGraphic(count: number): ParticleBundle {
  const segs: [THREE.Vector3, THREE.Vector3, boolean][] = [
    [new THREE.Vector3(-0.34, 0.44, 0.08), new THREE.Vector3(-0.78, 0.0, 0.08), true],
    [new THREE.Vector3(-0.78, 0.0, 0.08), new THREE.Vector3(-0.34, -0.44, 0.08), true],
    [new THREE.Vector3(0.14, 0.54, 0.08), new THREE.Vector3(-0.14, -0.54, 0.08), false],
    [new THREE.Vector3(0.34, 0.44, 0.08), new THREE.Vector3(0.78, 0.0, 0.08), true],
    [new THREE.Vector3(0.78, 0.0, 0.08), new THREE.Vector3(0.34, -0.44, 0.08), true],
    ...Array.from({ length: 6 }, (_, k): [THREE.Vector3, THREE.Vector3, boolean] => {
      const a0 = (k / 6) * Math.PI * 2 + Math.PI / 6;
      const a1 = ((k + 1) / 6) * Math.PI * 2 + Math.PI / 6;
      const r = 0.96;
      return [
        new THREE.Vector3(Math.cos(a0) * r, Math.sin(a0) * r, -0.14),
        new THREE.Vector3(Math.cos(a1) * r, Math.sin(a1) * r, -0.14),
        k % 2 === 0,
      ];
    }),
  ];
  return samplePolylineSegments(count, segs, 0.055);
}

function sampleEventsGraphic(count: number): ParticleBundle {
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const flow = new Float32Array(count);

  const stageBudget = Math.floor(count * 0.46);
  const beamBudget = Math.floor(count * 0.36);

  const beams: [THREE.Vector3, THREE.Vector3][] = [
    [new THREE.Vector3(-0.76, 0.72, 0.1), new THREE.Vector3(0, -0.36, 0)],
    [new THREE.Vector3(0.76, 0.72, 0.1), new THREE.Vector3(0, -0.36, 0)],
    [new THREE.Vector3(0.0, 0.84, -0.25), new THREE.Vector3(0, -0.36, 0)],
    [new THREE.Vector3(-0.76, 0.72, 0.1), new THREE.Vector3(0.76, 0.72, 0.1)],
  ];

  for (let i = 0; i < count; i++) {
    if (i < stageBudget) {
      const tier = i % 3;
      const rad = 0.46 + tier * 0.24;
      const y = -0.36 - tier * 0.16;
      const a = (i / stageBudget) * Math.PI * 2 * 17;
      positions[i * 3] = Math.cos(a) * rad;
      positions[i * 3 + 1] = y + (Math.random() - 0.5) * 0.03;
      positions[i * 3 + 2] = Math.sin(a) * rad * 0.72;
      flow[i] = tier / 3;
      colors[i * 3] = tier === 0 ? 0.38 : 0.78;
      colors[i * 3 + 1] = 0.88;
      colors[i * 3 + 2] = 0.98;
    } else if (i < stageBudget + beamBudget) {
      const local = i - stageBudget;
      const b = beams[local % beams.length];
      const t = Math.random();
      const spread = 0.04 + t * 0.04;
      positions[i * 3] = THREE.MathUtils.lerp(b[0].x, b[1].x, t) + (Math.random() - 0.5) * spread;
      positions[i * 3 + 1] = THREE.MathUtils.lerp(b[0].y, b[1].y, t) + (Math.random() - 0.5) * spread;
      positions[i * 3 + 2] = THREE.MathUtils.lerp(b[0].z, b[1].z, t) + (Math.random() - 0.5) * spread;
      flow[i] = t;
      colors[i * 3] = 0.38;
      colors[i * 3 + 1] = 0.86;
      colors[i * 3 + 2] = 0.98;
    } else {
      const local = i - (stageBudget + beamBudget);
      const t = (local / Math.max(count - stageBudget - beamBudget, 1)) * Math.PI * 2;
      const r = 0.24;
      const vertical = local % 2 === 0;
      positions[i * 3] = Math.cos(t) * r * (vertical ? 0.7 : 1.15);
      positions[i * 3 + 1] = 0.16 + Math.sin(t) * r * (vertical ? 1.25 : 0.35);
      positions[i * 3 + 2] = Math.sin(t) * r * 0.4;
      flow[i] = 0.15;
      colors[i * 3] = 0.92;
      colors[i * 3 + 1] = 0.96;
      colors[i * 3 + 2] = 1.0;
    }
  }

  return { positions, colors, flow };
}

function sampleMediaGraphic(count: number): ParticleBundle {
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const flow = new Float32Array(count);

  const bodyBudget = Math.floor(count * 0.44);
  const reelBudget = Math.floor(count * 0.34);

  for (let i = 0; i < count; i++) {
    if (i < bodyBudget) {
      const u = Math.random();
      const v = Math.random();
      const w = Math.random();
      const onEdge = i % 3 !== 0;
      let x = -0.68 + u * 0.96;
      let y = -0.44 + v * 0.62;
      let z = (w - 0.5) * 0.44;
      if (onEdge) {
        const edge = i % 4;
        if (edge === 0) y = v > 0.5 ? 0.18 : -0.44;
        if (edge === 1) x = u > 0.5 ? 0.28 : -0.68;
        if (edge === 2) z = w > 0.5 ? 0.22 : -0.22;
      }
      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = z;
      flow[i] = (x + 0.7) / 1.6;
      colors[i * 3] = onEdge ? 0.84 : 0.46;
      colors[i * 3 + 1] = onEdge ? 0.92 : 0.68;
      colors[i * 3 + 2] = 0.98;
    } else if (i < bodyBudget + reelBudget) {
      const local = i - bodyBudget;
      const isRightReel = local % 2 === 0;
      const rcx = isRightReel ? 0.04 : -0.44;
      const rcy = 0.48;
      const a = Math.random() * Math.PI * 2;
      const isSpoke = local % 5 === 0;
      const rad = isSpoke ? Math.random() * 0.26 : 0.25 + (Math.random() - 0.5) * 0.03;
      const useA = isSpoke ? Math.floor(Math.random() * 4) * (Math.PI / 2) : a;
      positions[i * 3] = rcx + Math.cos(useA) * rad;
      positions[i * 3 + 1] = rcy + Math.sin(useA) * rad;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 0.14;
      flow[i] = (a / (Math.PI * 2)) % 1;
      colors[i * 3] = 0.38;
      colors[i * 3 + 1] = 0.88;
      colors[i * 3 + 2] = 0.98;
    } else {
      const t = Math.random();
      const a = Math.random() * Math.PI * 2;
      const rad = THREE.MathUtils.lerp(0.16, 0.36, t);
      positions[i * 3] = 0.28 + t * 0.56;
      positions[i * 3 + 1] = -0.13 + Math.cos(a) * rad;
      positions[i * 3 + 2] = Math.sin(a) * rad;
      flow[i] = 0.7 + t * 0.3;
      colors[i * 3] = 0.42;
      colors[i * 3 + 1] = 0.86;
      colors[i * 3 + 2] = 1.0;
    }
  }

  return { positions, colors, flow };
}

function sampleDesignGraphic(count: number): ParticleBundle {
  const segs: [THREE.Vector3, THREE.Vector3, boolean][] = [
    [new THREE.Vector3(0.0, 0.78, 0.06), new THREE.Vector3(-0.46, 0.02, 0.06), true],
    [new THREE.Vector3(0.0, 0.78, 0.06), new THREE.Vector3(0.46, 0.02, 0.06), true],
    [new THREE.Vector3(-0.46, 0.02, 0.06), new THREE.Vector3(-0.28, -0.52, 0.06), false],
    [new THREE.Vector3(0.46, 0.02, 0.06), new THREE.Vector3(0.28, -0.52, 0.06), false],
    [new THREE.Vector3(-0.34, -0.52, 0.06), new THREE.Vector3(0.34, -0.52, 0.06), false],
    [new THREE.Vector3(-0.34, -0.72, 0.06), new THREE.Vector3(0.34, -0.72, 0.06), true],
    [new THREE.Vector3(-0.34, -0.52, 0.06), new THREE.Vector3(-0.34, -0.72, 0.06), false],
    [new THREE.Vector3(0.34, -0.52, 0.06), new THREE.Vector3(0.34, -0.72, 0.06), false],
    [new THREE.Vector3(0.0, 0.78, 0.08), new THREE.Vector3(0.0, 0.12, 0.08), true],
    [new THREE.Vector3(-0.88, 0.78, -0.08), new THREE.Vector3(0.88, 0.78, -0.08), true],
  ];

  const baseLen = Math.floor(count * 0.72);
  const base = samplePolylineSegments(baseLen, segs, 0.04);
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const flow = new Float32Array(count);

  positions.set(base.positions);
  colors.set(base.colors);
  flow.set(base.flow);

  for (let i = baseLen; i < count; i++) {
    const local = i - baseLen;
    const mode = local % 4;
    if (mode === 0 || mode === 1) {
      const t = local / Math.max(count - baseLen, 1);
      const x = THREE.MathUtils.lerp(-0.92, 0.92, t);
      const y = 0.78 - Math.pow(x / 0.92, 2) * 0.98;
      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = -0.14;
      flow[i] = t;
      colors[i * 3] = 0.42;
      colors[i * 3 + 1] = 0.85;
      colors[i * 3 + 2] = 0.98;
    } else if (mode === 2) {
      const a = Math.random() * Math.PI * 2;
      positions[i * 3] = Math.cos(a) * 0.13;
      positions[i * 3 + 1] = 0.05 + Math.sin(a) * 0.13;
      positions[i * 3 + 2] = 0.08;
      flow[i] = 0.5;
      colors[i * 3] = 0.94;
      colors[i * 3 + 1] = 0.97;
      colors[i * 3 + 2] = 1.0;
    } else {
      const side = local % 8 < 4 ? -0.88 : 0.88;
      const a = Math.random() * Math.PI * 2;
      const r = Math.sqrt(Math.random()) * 0.09;
      positions[i * 3] = side + Math.cos(a) * r;
      positions[i * 3 + 1] = 0.78 + Math.sin(a) * r;
      positions[i * 3 + 2] = -0.06;
      flow[i] = side < 0 ? 0.05 : 0.95;
      colors[i * 3] = 0.38;
      colors[i * 3 + 1] = 0.9;
      colors[i * 3 + 2] = 1.0;
    }
  }

  return { positions, colors, flow };
}

function samplePRGraphic(count: number): ParticleBundle {
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const flow = new Float32Array(count);

  const coneBudget = Math.floor(count * 0.52);
  const handleBudget = Math.floor(count * 0.12);

  for (let i = 0; i < count; i++) {
    if (i < coneBudget) {
      const t = Math.random();
      const a = Math.random() * Math.PI * 2;
      const rad = THREE.MathUtils.lerp(0.11, 0.46, Math.pow(t, 1.15));
      positions[i * 3] = -0.78 + t * 0.92;
      positions[i * 3 + 1] = 0.08 + Math.cos(a) * rad;
      positions[i * 3 + 2] = Math.sin(a) * rad;
      flow[i] = t * 0.45;
      colors[i * 3] = t > 0.85 ? 0.38 : 0.84;
      colors[i * 3 + 1] = t > 0.85 ? 0.88 : 0.92;
      colors[i * 3 + 2] = 1.0;
    } else if (i < coneBudget + handleBudget) {
      const t = Math.random();
      const a = Math.random() * Math.PI * 2;
      const r = Math.sqrt(Math.random()) * 0.065;
      positions[i * 3] = -0.52 - t * 0.14 + Math.cos(a) * r;
      positions[i * 3 + 1] = -0.14 - t * 0.48;
      positions[i * 3 + 2] = Math.sin(a) * r;
      flow[i] = 0.1;
      colors[i * 3] = 0.55;
      colors[i * 3 + 1] = 0.72;
      colors[i * 3 + 2] = 0.94;
    } else {
      const local = i - (coneBudget + handleBudget);
      const arc = local % 3;
      const rad = 0.34 + arc * 0.25;
      const elev = (Math.random() - 0.5) * 1.45;
      const az = (Math.random() - 0.5) * 0.85;
      positions[i * 3] = 0.12 + Math.cos(elev) * Math.cos(az) * rad;
      positions[i * 3 + 1] = 0.08 + Math.sin(elev) * rad;
      positions[i * 3 + 2] = Math.cos(elev) * Math.sin(az) * rad;
      flow[i] = 0.5 + arc * 0.17;
      colors[i * 3] = 0.38;
      colors[i * 3 + 1] = 0.88;
      colors[i * 3 + 2] = 0.98;
    }
  }

  return { positions, colors, flow };
}

/* --------------------------------------------------------------------------
 * CYBERPUNK 4-STAGE MOON HUD CALLOUT
 * -------------------------------------------------------------------------- */
function MoonCyberpunkCallout({
  teamIndex,
  flipLeft,
  reducedMotion,
  onClick,
}: {
  teamIndex: number;
  flipLeft: boolean;
  reducedMotion: boolean;
  onClick: () => void;
}) {
  const team = TEAMS[teamIndex];
  const [decodedTitle, setDecodedTitle] = useState<string>(team.name);

  useEffect(() => {
    if (reducedMotion) {
      setDecodedTitle(team.name);
      return;
    }

    const target = team.name;
    let frame = 0;
    const totalFrames = 14;
    let intervalId: number | null = null;

    const startDelay = window.setTimeout(() => {
      intervalId = window.setInterval(() => {
        frame++;
        const resolvedChars = Math.floor((frame / totalFrames) * target.length);
        const next = target
          .split("")
          .map((ch, idx) => {
            if (ch === " ") return " ";
            if (idx < resolvedChars) return ch;
            return GLYPHS[(frame * 7 + idx * 13) % GLYPHS.length];
          })
          .join("");
        setDecodedTitle(next);

        if (frame >= totalFrames && intervalId !== null) {
          setDecodedTitle(target);
          window.clearInterval(intervalId);
        }
      }, 22);
    }, 220);

    return () => {
      window.clearTimeout(startDelay);
      if (intervalId !== null) window.clearInterval(intervalId);
    };
  }, [team.name, reducedMotion]);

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
            {team.moonName}
          </span>
          <span className="font-mono-tech text-[8.5px] uppercase tracking-[0.16em] text-[var(--text-secondary)]">
            {team.graphicName}
          </span>
        </div>
        <div className="pl-1.5 mt-0.5 font-display text-[13px] font-semibold tracking-tight text-[var(--text-primary)] whitespace-nowrap">
          {decodedTitle}
        </div>
      </button>
    </div>
  );
}

export default function TeamOrbitalCanvas({
  stage,
  selectedTeam,
  selectedLeader,
  theme,
  reducedMotion,
  onEntryComplete,
  onEnterTree,
  onCollapseToPlanet,
  onSelectTeam,
  onSelectLeader,
  onShowcaseCycleChange,
}: TeamOrbitalCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const calloutAnchorRef = useRef<HTMLDivElement | null>(null);
  const holdRingRef = useRef<HTMLDivElement | null>(null);
  const holdCircleRef = useRef<SVGCircleElement | null>(null);
  const holdLabelRef = useRef<HTMLSpanElement | null>(null);
  const leaderTagRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const teamTagRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const stageRef = useRef(stage);
  const selectedTeamRef = useRef(selectedTeam);
  const themeRef = useRef(theme);
  const reducedRef = useRef(reducedMotion);
  const callbacksRef = useRef({
    onEntryComplete,
    onEnterTree,
    onCollapseToPlanet,
    onSelectTeam,
    onSelectLeader,
    onShowcaseCycleChange,
  });

  stageRef.current = stage;
  selectedTeamRef.current = selectedTeam;
  themeRef.current = theme;
  reducedRef.current = reducedMotion;
  callbacksRef.current = {
    onEntryComplete,
    onEnterTree,
    onCollapseToPlanet,
    onSelectTeam,
    onSelectLeader,
    onShowcaseCycleChange,
  };

  const [hoveredMoon, setHoveredMoon] = useState<{
    index: number;
    flipLeft: boolean;
  } | null>(null);
  const hoveredMoonRef = useRef<number | null>(null);
  const [interactiveCursor, setInteractiveCursor] = useState(false);

  useEffect(() => {
    document.body.style.cursor =
      hoveredMoon !== null || interactiveCursor ? "pointer" : "";
    return () => {
      document.body.style.cursor = "";
    };
  }, [hoveredMoon, interactiveCursor]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    try {
      window.sessionStorage.setItem("datum-last-sector", "team");
    } catch {
      // Ignore storage errors
    }

    const isMobile = window.innerWidth < 768;
    const planetCount = isMobile ? 5400 : 11000;
    const moonCount = isMobile ? 1800 : 3400;
    const earthStubCount = isMobile ? 1400 : 2800;

    const EARTH_X = -15.5;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      44,
      container.clientWidth / container.clientHeight,
      0.1,
      140
    );
    camera.position.set(EARTH_X, 0.85, 9.4);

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
     * 1. HOME EARTH STUB ON LEFT (x = -15.5) FOR FLUID GLIDE
     * --------------------------------------------------------- */
    const earthStubGroup = new THREE.Group();
    earthStubGroup.position.set(EARTH_X, -4.55, 0);
    scene.add(earthStubGroup);

    const earthPos = new Float32Array(earthStubCount * 3);
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < earthStubCount; i++) {
      const y = 1 - (i / (earthStubCount - 1)) * 2;
      const r = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = goldenAngle * i;
      earthPos[i * 3] = Math.cos(theta) * r * 4.35;
      earthPos[i * 3 + 1] = y * 4.35;
      earthPos[i * 3 + 2] = Math.sin(theta) * r * 4.35;
    }
    const earthStubGeo = new THREE.BufferGeometry();
    earthStubGeo.setAttribute("position", new THREE.BufferAttribute(earthPos, 3));
    const earthStubMat = new THREE.PointsMaterial({
      size: 0.055,
      color: 0x64d9ef,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
    });
    earthStubGroup.add(new THREE.Points(earthStubGeo, earthStubMat));

    /* ---------------------------------------------------------
     * 2. DEEP-SPACE STARFIELD BRIDGE
     * --------------------------------------------------------- */
    const starCount = isMobile ? 320 : 640;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      starPos[i * 3] = -24 + Math.random() * 44;
      starPos[i * 3 + 1] = (Math.random() - 0.5) * 20;
      starPos[i * 3 + 2] = -14 + Math.random() * 22;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute("position", new THREE.BufferAttribute(starPos, 3));
    const starMat = new THREE.PointsMaterial({
      size: 0.04,
      color: 0x8eb2e8,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    });
    scene.add(new THREE.Points(starGeo, starMat));

    /* ---------------------------------------------------------
     * 3. MAIN RINGED PLANET <-> BIG LEADERSHIP HIERARCHY TREE
     * --------------------------------------------------------- */
    const planetBase = sampleRingedPlanet(planetCount);
    const treeTarget = sampleHierarchyTree(planetCount);
    const planetRand = new Float32Array(planetCount);
    for (let i = 0; i < planetCount; i++) planetRand[i] = Math.random();

    const planetGeo = new THREE.BufferGeometry();
    planetGeo.setAttribute("position", new THREE.BufferAttribute(planetBase.positions, 3));
    planetGeo.setAttribute("aTarget", new THREE.BufferAttribute(treeTarget.positions, 3));
    planetGeo.setAttribute("aBaseColor", new THREE.BufferAttribute(planetBase.colors, 3));
    planetGeo.setAttribute("aTargetColor", new THREE.BufferAttribute(treeTarget.colors, 3));
    planetGeo.setAttribute("aRandom", new THREE.BufferAttribute(planetRand, 1));
    planetGeo.setAttribute("aFlow", new THREE.BufferAttribute(treeTarget.flow, 1));

    const planetMat = new THREE.ShaderMaterial({
      vertexShader: MORPH_VERTEX_SHADER,
      fragmentShader: MORPH_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending,
      uniforms: {
        uTime: { value: 0 },
        uMorph: { value: 0 },
        uPixelRatio: { value: dpr },
        uPointScale: { value: isMobile ? 1.15 : 1.28 },
        uMouseLocal: { value: new THREE.Vector3(999, 999, 999) },
        uMouseActive: { value: 0 },
        uAccentColor: { value: new THREE.Color("#64D9EF") },
        uBgColor: { value: new THREE.Color("#05070C") },
        uDarkMode: { value: 1.0 },
        uHover: { value: 0 },
        uHold: { value: 0 },
        uOpacity: { value: 1 },
        uPulseSpeed: { value: 0.28 },
        uPulseStrength: { value: 0.6 },
      },
    });

    const planetGroup = new THREE.Group();
    planetGroup.position.set(0, -0.1, 0);
    planetGroup.add(new THREE.Points(planetGeo, planetMat));
    scene.add(planetGroup);

    /* ---------------------------------------------------------
     * 4. FIVE NATURAL CRATERED MOONS <-> FIVE TEAM GRAPHICS
     * --------------------------------------------------------- */
    interface MoonLane {
      rx: number;
      rz: number;
      rotX: number;
      rotY: number;
      rotZ: number;
      startAngle: number;
      speed: number;
      moonRadius: number;
      stiffness: number;
      damping: number;
      target: ParticleBundle;
    }

    const moonLanes: MoonLane[] = [
      {
        rx: 3.3,
        rz: 2.9,
        rotX: 0.3,
        rotY: 0.12,
        rotZ: -0.2,
        startAngle: 0.45,
        speed: 0.115,
        moonRadius: 0.32,
        stiffness: 11.5,
        damping: 6.4,
        target: sampleTechGraphic(moonCount),
      },
      {
        rx: 3.6,
        rz: 3.16,
        rotX: -0.26,
        rotY: -0.18,
        rotZ: 0.25,
        startAngle: 1.72,
        speed: -0.098,
        moonRadius: 0.29,
        stiffness: 10.4,
        damping: 6.0,
        target: sampleEventsGraphic(moonCount),
      },
      {
        rx: 3.88,
        rz: 3.38,
        rotX: 0.38,
        rotY: 0.22,
        rotZ: 0.16,
        startAngle: 2.95,
        speed: 0.086,
        moonRadius: 0.31,
        stiffness: 9.8,
        damping: 5.8,
        target: sampleMediaGraphic(moonCount),
      },
      {
        rx: 3.48,
        rz: 3.04,
        rotX: -0.34,
        rotY: 0.28,
        rotZ: -0.28,
        startAngle: 4.18,
        speed: -0.108,
        moonRadius: 0.3,
        stiffness: 10.8,
        damping: 6.2,
        target: sampleDesignGraphic(moonCount),
      },
      {
        rx: 4.08,
        rz: 3.55,
        rotX: 0.22,
        rotY: -0.24,
        rotZ: 0.32,
        startAngle: 5.38,
        speed: 0.082,
        moonRadius: 0.28,
        stiffness: 9.4,
        damping: 5.6,
        target: samplePRGraphic(moonCount),
      },
    ];

    const orbitLinesGroup = new THREE.Group();
    orbitLinesGroup.position.set(0, -0.1, 0);
    scene.add(orbitLinesGroup);
    const orbitMaterials: THREE.LineBasicMaterial[] = [];
    const orbitGeometries: THREE.BufferGeometry[] = [];
    const orbitEulers: THREE.Euler[] = [];

    moonLanes.forEach((lane) => {
      const euler = new THREE.Euler(lane.rotX, lane.rotY, lane.rotZ);
      orbitEulers.push(euler);
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i < 140; i++) {
        const a = (i / 140) * Math.PI * 2;
        pts.push(
          new THREE.Vector3(Math.cos(a) * lane.rx, 0, Math.sin(a) * lane.rz).applyEuler(
            euler
          )
        );
      }
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      const mat = new THREE.LineBasicMaterial({
        color: 0x64d9ef,
        transparent: true,
        opacity: 0.16,
      });
      orbitGeometries.push(geo);
      orbitMaterials.push(mat);
      orbitLinesGroup.add(new THREE.LineLoop(geo, mat));
    });

    interface MoonRuntime {
      group: THREE.Group;
      geometry: THREE.BufferGeometry;
      material: THREE.ShaderMaterial;
      lane: MoonLane;
      euler: THREE.Euler;
      orbitAngle: number;
      pos: THREE.Vector3;
      vel: THREE.Vector3;
      rotY: number;
      morph: number;
      morphVel: number;
      scale: number;
      scaleVel: number;
      opacity: number;
      hoverMix: number;
      screenX: number;
      screenY: number;
    }

    const moons: MoonRuntime[] = moonLanes.map((lane, idx) => {
      const moonBase = sampleNaturalMoon(moonCount, lane.moonRadius, idx + 1.5);
      const rand = new Float32Array(moonCount);
      for (let i = 0; i < moonCount; i++) rand[i] = Math.random();

      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.BufferAttribute(moonBase.positions, 3));
      geo.setAttribute("aTarget", new THREE.BufferAttribute(lane.target.positions, 3));
      geo.setAttribute("aBaseColor", new THREE.BufferAttribute(moonBase.colors, 3));
      geo.setAttribute("aTargetColor", new THREE.BufferAttribute(lane.target.colors, 3));
      geo.setAttribute("aRandom", new THREE.BufferAttribute(rand, 1));
      geo.setAttribute("aFlow", new THREE.BufferAttribute(lane.target.flow, 1));

      const mat = new THREE.ShaderMaterial({
        vertexShader: MORPH_VERTEX_SHADER,
        fragmentShader: MORPH_FRAGMENT_SHADER,
        transparent: true,
        depthWrite: false,
        blending: THREE.NormalBlending,
        uniforms: {
          uTime: { value: 0 },
          uMorph: { value: 0 },
          uPixelRatio: { value: dpr },
          uPointScale: { value: isMobile ? 1.15 : 1.28 },
          uMouseLocal: { value: new THREE.Vector3(999, 999, 999) },
          uMouseActive: { value: 0 },
          uAccentColor: { value: new THREE.Color("#64D9EF") },
          uBgColor: { value: new THREE.Color("#05070C") },
          uDarkMode: { value: 1.0 },
          uHover: { value: 0 },
          uHold: { value: 0 },
          uOpacity: { value: 1 },
          uPulseSpeed: { value: 0.35 },
          uPulseStrength: { value: 0.72 },
        },
      });

      const initOrbit = new THREE.Vector3(
        Math.cos(lane.startAngle) * lane.rx,
        0,
        Math.sin(lane.startAngle) * lane.rz
      )
        .applyEuler(orbitEulers[idx])
        .add(planetGroup.position);

      const group = new THREE.Group();
      group.position.copy(initOrbit);
      group.add(new THREE.Points(geo, mat));
      scene.add(group);

      return {
        group,
        geometry: geo,
        material: mat,
        lane,
        euler: orbitEulers[idx],
        orbitAngle: lane.startAngle,
        pos: initOrbit.clone(),
        vel: new THREE.Vector3(),
        rotY: 0,
        morph: 0,
        morphVel: 0,
        scale: 1,
        scaleVel: 0,
        opacity: 1,
        hoverMix: 0,
        screenX: -999,
        screenY: -999,
      };
    });

    /* ---------------------------------------------------------
     * THEME SYNC
     * --------------------------------------------------------- */
    const applyTheme = (mode: "dark" | "light") => {
      const isDark = mode === "dark";
      const accent = new THREE.Color(isDark ? "#64D9EF" : "#089EB8");
      const bg = new THREE.Color(isDark ? "#05070C" : "#F4F7FB");

      earthStubMat.color.set(isDark ? "#64D9EF" : "#089EB8");
      starMat.color.set(isDark ? "#8EB2E8" : "#64748B");
      starMat.opacity = isDark ? 0.28 : 0.16;

      orbitMaterials.forEach((m) => m.color.set(isDark ? "#64D9EF" : "#089EB8"));

      planetMat.uniforms.uAccentColor.value.copy(accent);
      planetMat.uniforms.uBgColor.value.copy(bg);
      planetMat.uniforms.uDarkMode.value = isDark ? 1.0 : 0.0;

      moons.forEach(({ material }) => {
        material.uniforms.uAccentColor.value.copy(accent);
        material.uniforms.uBgColor.value.copy(bg);
        material.uniforms.uDarkMode.value = isDark ? 1.0 : 0.0;
      });
    };

    applyTheme(themeRef.current);
    let lastTheme = themeRef.current;

    /* ---------------------------------------------------------
     * BIDIRECTIONAL HOLD GESTURE & CLICKS
     * --------------------------------------------------------- */
    const pointerNDC = new THREE.Vector2(0, 0);
    const smoothPointer = new THREE.Vector2(0, 0);
    const pointerClient = { x: -999, y: -999, overUI: false };
    const raycaster = new THREE.Raycaster();
    let pointerOnScreen = false;

    const planetScreen = { x: 0, y: 0, radiusPx: 155 };
    let holdMode: "none" | "to_tree" | "to_planet" = "none";
    let holdDelayElapsed = 0;
    let holdRaw = 0;
    let holdSmooth = 0;
    let holdTriggered = false;
    const holdAnchor = { x: 0, y: 0 };
    const downPos = { x: 0, y: 0 };
    let hoveredTreeGraphicIdx: number | null = null;
    let cursorHighlight = false;

    const onPointerMove = (e: PointerEvent) => {
      pointerNDC.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointerNDC.y = -(e.clientY / window.innerHeight) * 2 + 1;
      pointerClient.x = e.clientX;
      pointerClient.y = e.clientY;
      pointerOnScreen = true;

      const target = e.target as HTMLElement | null;
      const inCallout = Boolean(target?.closest("[data-moon-callout='true']"));
      pointerClient.overUI =
        !inCallout &&
        Boolean(
          target?.closest(
            "button, a, header, nav, [data-team-panel='true'], [data-leader-card='true']"
          )
        );
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      const target = e.target as HTMLElement | null;
      if (
        target?.closest(
          "button, a, header, nav, [data-team-panel='true'], [data-leader-card='true']"
        )
      ) {
        return;
      }

      downPos.x = e.clientX;
      downPos.y = e.clientY;
      holdDelayElapsed = 0;
      holdTriggered = false;

      if (stageRef.current === "planetary") {
        if (hoveredMoonRef.current !== null) return;
        const dist = Math.hypot(
          e.clientX - planetScreen.x,
          e.clientY - planetScreen.y
        );
        if (dist <= planetScreen.radiusPx * 1.25) {
          holdMode = "to_tree";
          holdAnchor.x = planetScreen.x;
          holdAnchor.y = planetScreen.y;
        }
      } else if (stageRef.current === "tree") {
        holdMode = "to_planet";
        holdAnchor.x = e.clientX;
        holdAnchor.y = e.clientY;
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      const wasHoldTriggered = holdTriggered;
      const moved = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
      const wasQuickTap = !wasHoldTriggered && holdRaw < 0.22 && moved < 12;

      holdMode = "none";
      holdDelayElapsed = 0;

      if (
        wasQuickTap &&
        stageRef.current === "tree" &&
        hoveredTreeGraphicIdx !== null
      ) {
        const target = e.target as HTMLElement | null;
        if (
          !target?.closest("button, a, header, nav, [data-leader-card='true']")
        ) {
          callbacksRef.current.onSelectTeam(hoveredTreeGraphicIdx);
        }
      }
    };

    const onPointerLeave = () => {
      pointerOnScreen = false;
      holdMode = "none";
      holdDelayElapsed = 0;
      pointerClient.x = -999;
      pointerClient.y = -999;
      if (hoveredMoonRef.current !== null) {
        hoveredMoonRef.current = null;
        setHoveredMoon(null);
      }
      if (cursorHighlight) {
        cursorHighlight = false;
        setInteractiveCursor(false);
      }
    };

    const onWindowClick = (e: MouseEvent) => {
      if (stageRef.current !== "planetary") return;
      const idx = hoveredMoonRef.current;
      if (idx === null) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest("button, a, header, nav")) return;
      callbacksRef.current.onSelectTeam(idx);
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);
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
     * ORGANIC SPRING CHOREOGRAPHY + LIVE ORBITAL CHASE CAMERA
     * --------------------------------------------------------- */
    const clock = new THREE.Clock();
    const camPos = new THREE.Vector3(EARTH_X, 0.85, 9.4);
    const camVel = new THREE.Vector3();
    const camLook = new THREE.Vector3(EARTH_X, -0.35, 0);
    const camLookVel = new THREE.Vector3();
    const targetCamPos = new THREE.Vector3();
    const targetCamLook = new THREE.Vector3();

    const worldUp = new THREE.Vector3(0, 1, 0);
    const orbitPt = new THREE.Vector3();
    const desiredPos = new THREE.Vector3();
    const projVec = new THREE.Vector3();
    const mousePlane = new THREE.Plane();
    const mouseWorld = new THREE.Vector3();
    const camDir = new THREE.Vector3();
    const chaseRadial = new THREE.Vector3();
    const chaseRight = new THREE.Vector3();
    const tmpCamOffset = new THREE.Vector3();

    let entryElapsed = 0;
    const entryDuration = 2.15;
    let entryDoneSent = false;

    let planetMorph = 0;
    let planetMorphVel = 0;
    let planetScale = 1;
    let planetScaleVel = 0;
    let planetRotY = 0;
    let treeDockReady = 0;
    let focusCycleTime = 0;
    let lastCycleMode: "graphic" | "moon" = "graphic";
    let lastSelectedTeam: number | null = null;
    let animId = 0;

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.04);
      const elapsed = clock.elapsedTime;
      const isReduced = reducedRef.current;
      const curStage = stageRef.current;
      const selTeam = selectedTeamRef.current;

      if (themeRef.current !== lastTheme) {
        applyTheme(themeRef.current);
        lastTheme = themeRef.current;
      }

      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      const isDesktop = w >= 1024;
      const restZ = isDesktop ? 9.8 : 12.6;

      smoothPointer.x = damp(
        smoothPointer.x,
        pointerOnScreen && !isReduced ? pointerNDC.x : 0,
        3.2,
        dt
      );
      smoothPointer.y = damp(
        smoothPointer.y,
        pointerOnScreen && !isReduced ? pointerNDC.y : 0,
        3.2,
        dt
      );

      // Reset breathing cycle cleanly when switching to a different team in chase mode
      if (selTeam !== lastSelectedTeam) {
        lastSelectedTeam = selTeam;
        focusCycleTime = 0;
        lastCycleMode = "graphic";
        if (selTeam !== null) {
          callbacksRef.current.onShowcaseCycleChange?.("graphic");
        }
      }

      // Compute responsive tree scale so the Hierarchy Tree fills ~85% of viewport cleanly
      const treeCamZ = isDesktop ? 8.9 : 13.6;
      const treeHalfH =
        Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5)) * treeCamZ;
      const treeHalfW = treeHalfH * camera.aspect;
      const treeFit = THREE.MathUtils.clamp((treeHalfW * 0.88) / 5.45, 0.54, 1.06);

      /* =========================================================
       * A. ADVANCE PLANET & ALL 5 MOONS FIRST (So chase camera tracks live orbit)
       * ========================================================= */
      const wantTree = curStage === "tree";
      const morphTarget = wantTree ? 1 : 0;

      if (isReduced) {
        planetMorph = morphTarget;
        planetMorphVel = 0;
        planetScale = wantTree ? treeFit : 1;
        planetScaleVel = 0;
      } else {
        const stiff = curStage === "collapsing_to_team" ? 13.5 : 8.5;
        const dampK = curStage === "collapsing_to_team" ? 7.2 : 5.6;
        [planetMorph, planetMorphVel] = stepSpring(
          planetMorph,
          planetMorphVel,
          morphTarget,
          stiff,
          dampK,
          dt
        );
        planetMorph = THREE.MathUtils.clamp(planetMorph, 0, 1);

        [planetScale, planetScaleVel] = stepSpring(
          planetScale,
          planetScaleVel,
          wantTree ? treeFit : 1,
          9.0,
          5.8,
          dt
        );
      }

      planetGroup.scale.setScalar(planetScale);

      treeDockReady = damp(
        treeDockReady,
        wantTree && planetMorph > 0.28 ? 1 : 0,
        wantTree ? 2.6 : 4.2,
        dt
      );

      // Keep the ringed planet ALIVE and visible during team_focus (softly dimmed for foreground clarity)
      const isFocus = curStage === "team_focus" && selTeam !== null;
      const targetPlanetOpacity = isFocus
        ? themeRef.current === "dark"
          ? 0.58
          : 0.46
        : 1.0;

      planetMat.uniforms.uOpacity.value = damp(
        planetMat.uniforms.uOpacity.value,
        targetPlanetOpacity,
        3.8,
        dt
      );
      planetMat.uniforms.uMorph.value = planetMorph;
      planetMat.uniforms.uTime.value = isReduced ? 0 : elapsed;
      planetMat.uniforms.uHold.value = holdSmooth;

      if (!isReduced && planetMorph < 0.05) {
        planetRotY += dt * (0.055 + holdSmooth * 0.14);
      } else {
        planetRotY = damp(normalizeAngle(planetRotY), 0, 4.8, dt);
      }
      planetGroup.rotation.y = planetRotY;

      // Keep orbit lines gently visible in team_focus so the orbital system reads clearly
      const ringOpacityTarget =
        (1 - smootherstep(0, 0.55, planetMorph)) *
        (isFocus
          ? themeRef.current === "dark"
            ? 0.13
            : 0.16
          : themeRef.current === "dark"
            ? 0.16
            : 0.22);
      orbitMaterials.forEach((m) => {
        m.opacity = damp(m.opacity, ringOpacityTarget, 4.2, dt);
      });

      // Calm breathing cycle between Team Graphic & Natural Moon while orbiting
      let focusMorphCycle = 1.0;
      if (isFocus) {
        focusCycleTime += dt;
        const period = 9.4;
        const p = focusCycleTime % period;
        if (isReduced) {
          focusMorphCycle = 1.0;
        } else if (p < 5.0) {
          focusMorphCycle = 1.0;
        } else if (p < 6.4) {
          focusMorphCycle = 1.0 - smootherstep(5.0, 6.4, p);
        } else if (p < 8.0) {
          focusMorphCycle = 0.0;
        } else {
          focusMorphCycle = smootherstep(8.0, 9.4, p);
        }

        const modeNow: "graphic" | "moon" =
          focusMorphCycle >= 0.5 ? "graphic" : "moon";
        if (modeNow !== lastCycleMode) {
          lastCycleMode = modeNow;
          callbacksRef.current.onShowcaseCycleChange?.(modeNow);
        }
      } else {
        focusCycleTime = 0;
        lastCycleMode = "graphic";
      }

      // Advance all 5 moons (the selected moon stays ON ITS LIVE ORBIT!)
      moons.forEach((m, idx) => {
        const isSelected = isFocus && selTeam === idx;
        const isHoveredOrbit =
          curStage === "planetary" && hoveredMoonRef.current === idx;

        if (!isReduced) {
          // Gentle deliberate orbital cruise during chase-cam so the planet drifts gracefully behind it
          const speedMult = isHoveredOrbit ? 0.18 : isFocus ? 0.62 : 1.0;
          m.orbitAngle += dt * m.lane.speed * speedMult;
        }

        orbitPt
          .set(
            Math.cos(m.orbitAngle) * m.lane.rx,
            0,
            Math.sin(m.orbitAngle) * m.lane.rz
          )
          .applyEuler(m.euler)
          .add(planetGroup.position);

        const [tx, ty, tz] = TEAM_TREE_POS[idx];
        const treeSlotX = tx * treeFit + planetGroup.position.x;
        const treeSlotY = ty * treeFit + planetGroup.position.y;
        const treeSlotZ = tz * treeFit + planetGroup.position.z;

        const distToTreeSlot = Math.hypot(
          m.pos.x - treeSlotX,
          m.pos.y - treeSlotY,
          m.pos.z - treeSlotZ
        );

        let targetScale = 1.0 + (isHoveredOrbit ? 0.14 : 0);
        let targetMorph = 0.0;
        let targetOpacity = 1.0;

        if (isFocus) {
          // Stay right on the live orbital path!
          desiredPos.copy(orbitPt);
          if (isSelected) {
            targetScale = THREE.MathUtils.lerp(
              isDesktop ? 2.15 : 1.55,
              isDesktop ? 1.18 : 0.88,
              focusMorphCycle
            );
            targetMorph = focusMorphCycle;
            targetOpacity = 1.0;
          } else {
            // Other 4 teams stay alive & orbiting in the background
            targetScale = 0.94;
            targetMorph = 0.0;
            targetOpacity = themeRef.current === "dark" ? 0.56 : 0.5;
          }
        } else if (wantTree && treeDockReady > 0.12 + idx * 0.04) {
          desiredPos.set(treeSlotX, treeSlotY, treeSlotZ);
          const isHoveredInTree = hoveredTreeGraphicIdx === idx;
          targetScale =
            (isDesktop ? 0.9 : 0.64) * treeFit * (isHoveredInTree ? 1.08 : 1.0);
          targetMorph = distToTreeSlot < 1.35 ? 1.0 : 0.0;
          targetOpacity = 1.0;
        } else {
          desiredPos.copy(orbitPt);
        }

        if (isReduced) {
          m.pos.copy(desiredPos);
          m.vel.set(0, 0, 0);
          m.scale = targetScale;
          m.morph = targetMorph;
        } else {
          const onOrbit =
            curStage === "planetary" || curStage === "entering" || isFocus;
          const posStiff = onOrbit ? 22 : m.lane.stiffness;
          const posDamp = onOrbit ? 9.0 : m.lane.damping;
          stepSpringVec3(m.pos, m.vel, desiredPos, posStiff, posDamp, dt);

          [m.scale, m.scaleVel] = stepSpring(
            m.scale,
            m.scaleVel,
            targetScale,
            10.0,
            6.0,
            dt
          );
          [m.morph, m.morphVel] = stepSpring(
            m.morph,
            m.morphVel,
            targetMorph,
            7.8,
            5.4,
            dt
          );
          m.morph = THREE.MathUtils.clamp(m.morph, 0, 1);
        }

        m.group.position.copy(m.pos);
        m.group.scale.setScalar(Math.max(0.05, m.scale));
        m.opacity = damp(m.opacity, targetOpacity, 4.2, dt);

        const isHoveredAny =
          isHoveredOrbit || (curStage === "tree" && hoveredTreeGraphicIdx === idx);
        m.hoverMix = damp(m.hoverMix, isHoveredAny ? 1 : 0, 7.5, dt);

        m.material.uniforms.uTime.value = isReduced ? 0 : elapsed;
        m.material.uniforms.uMorph.value = m.morph;
        m.material.uniforms.uOpacity.value = m.opacity;
        m.material.uniforms.uHover.value = m.hoverMix;
        m.material.uniforms.uHold.value = wantTree ? holdSmooth : 0;
      });

      /* =========================================================
       * B. CAMERA CONTROLLER (Entry Glide / Planetary / Tree / Live Orbital Chase)
       * ========================================================= */
      if (curStage === "entering") {
        if (isReduced) {
          camPos.set(0, 0.25, restZ);
          camLook.set(0, -0.1, 0);
          earthStubGroup.visible = false;
          if (!entryDoneSent) {
            entryDoneSent = true;
            callbacksRef.current.onEntryComplete();
          }
        } else {
          entryElapsed += dt;
          const rawT = Math.min(entryElapsed / entryDuration, 1);
          const e = easeInOutSine(rawT);
          const arcLift = Math.sin(Math.PI * e);

          targetCamPos.set(
            THREE.MathUtils.lerp(EARTH_X, 0, e) + smoothPointer.x * 0.14,
            THREE.MathUtils.lerp(0.85, 0.25, e) +
              arcLift * 1.2 +
              smoothPointer.y * 0.08,
            THREE.MathUtils.lerp(9.4, restZ, e) + arcLift * 7.8
          );
          const lookE = easeInOutSine(Math.min(rawT * 1.04, 1));
          targetCamLook.set(
            THREE.MathUtils.lerp(EARTH_X, 0, lookE),
            THREE.MathUtils.lerp(-0.35, -0.1, lookE),
            0
          );

          stepSpringVec3(camPos, camVel, targetCamPos, 24, 9.4, dt);
          stepSpringVec3(camLook, camLookVel, targetCamLook, 24, 9.4, dt);

          earthStubGroup.rotation.y += dt * 0.045;
          earthStubMat.opacity = 0.78 * (1 - smootherstep(0.55, 0.96, rawT));

          if (rawT >= 0.92 && !entryDoneSent) {
            entryDoneSent = true;
            callbacksRef.current.onEntryComplete();
          }
        }
      } else {
        if (earthStubGroup.visible) {
          earthStubMat.opacity = damp(earthStubMat.opacity, 0, 5, dt);
          if (earthStubMat.opacity < 0.01) earthStubGroup.visible = false;
        }

        if (curStage === "tree") {
          targetCamPos.set(
            smoothPointer.x * 0.22,
            0.05 + smoothPointer.y * 0.14,
            treeCamZ
          );
          targetCamLook.set(0, -0.02, 0);
        } else if (isFocus && selTeam !== null) {
          // LIVE ORBITAL CHASE CAMERA:
          // Rides outward alongside the selected moon so the moon/graphic stays framed on the
          // LEFT portion of the screen while the ringed planet & other 4 moons glide past behind it.
          const m = moons[selTeam];
          chaseRadial.copy(m.pos).sub(planetGroup.position).normalize();
          chaseRight.crossVectors(worldUp, chaseRadial);
          if (chaseRight.lengthSq() < 0.0001) chaseRight.set(1, 0, 0);
          else chaseRight.normalize();

          if (isDesktop) {
            targetCamPos
              .copy(m.pos)
              .addScaledVector(chaseRadial, 4.35)
              .addScaledVector(chaseRight, 3.15 + smoothPointer.x * 0.22)
              .addScaledVector(worldUp, 0.46 + smoothPointer.y * 0.16);

            targetCamLook
              .copy(m.pos)
              .addScaledVector(chaseRight, 1.38)
              .addScaledVector(chaseRadial, -1.15)
              .addScaledVector(worldUp, -0.04);
          } else {
            targetCamPos
              .copy(m.pos)
              .addScaledVector(chaseRadial, 5.4)
              .addScaledVector(chaseRight, 0.75)
              .addScaledVector(worldUp, 0.62);

            targetCamLook
              .copy(m.pos)
              .addScaledVector(chaseRadial, -0.85)
              .addScaledVector(worldUp, -0.95);
          }
        } else {
          targetCamPos.set(
            smoothPointer.x * 0.22,
            0.22 + smoothPointer.y * 0.12,
            restZ
          );
          targetCamLook.set(0, -0.1, 0);
        }

        if (isReduced) {
          camPos.copy(targetCamPos);
          camLook.copy(targetCamLook);
        } else {
          const camStiff = isFocus ? 10.0 : 11.5;
          const camDamp = isFocus ? 6.0 : 6.4;
          stepSpringVec3(camPos, camVel, targetCamPos, camStiff, camDamp, dt);
          stepSpringVec3(camLook, camLookVel, targetCamLook, camStiff, camDamp, dt);

          // Prevent camera from cutting through the planet sphere when swinging to a far-side moon
          tmpCamOffset.copy(camPos).sub(planetGroup.position);
          const minClearance = 3.6;
          if (tmpCamOffset.length() < minClearance) {
            tmpCamOffset.normalize().multiplyScalar(minClearance);
            camPos.copy(planetGroup.position).add(tmpCamOffset);
          }
        }
      }

      camera.position.copy(camPos);
      camera.lookAt(camLook);

      /* =========================================================
       * C. MOON ORIENTATION (Selected Graphic Faces Chase Camera) & RAYCAST
       * ========================================================= */
      camera.getWorldDirection(camDir);
      if (pointerOnScreen && !isReduced) {
        raycaster.setFromCamera(pointerNDC, camera);
      }

      let bestMoonIdx: number | null = null;
      let bestMoonDist = 60;
      let bestTreeHoverIdx: number | null = null;
      let bestTreeHoverDist = 78;

      moons.forEach((m, idx) => {
        const isSelected = isFocus && selTeam === idx;

        if (isReduced) {
          m.rotY = isSelected
            ? Math.atan2(camPos.x - m.pos.x, camPos.z - m.pos.z)
            : 0;
        } else if (isSelected) {
          // Always orient the orbiting team graphic cleanly toward the moving chase camera
          const faceCamYaw = Math.atan2(camPos.x - m.pos.x, camPos.z - m.pos.z);
          if (m.morph > 0.2) {
            const desiredYaw = faceCamYaw + Math.sin(elapsed * 0.42) * 0.14;
            const yawDiff = normalizeAngle(desiredYaw - m.rotY);
            m.rotY = normalizeAngle(m.rotY + yawDiff * (1 - Math.exp(-5.0 * dt)));
          } else {
            m.rotY = normalizeAngle(m.rotY + dt * 0.18);
          }
        } else if (wantTree) {
          const sway = Math.sin(elapsed * 0.45 + idx * 1.15) * 0.14 * m.morph;
          const diff = normalizeAngle(sway - m.rotY);
          m.rotY = normalizeAngle(m.rotY + diff * (1 - Math.exp(-4.2 * dt)));
        } else {
          m.rotY = normalizeAngle(m.rotY + dt * 0.16);
        }
        m.group.rotation.y = m.rotY;

        // Cursor ripple on the active orbiting team graphic
        if (pointerOnScreen && !isReduced && isSelected) {
          mousePlane.setFromNormalAndCoplanarPoint(camDir, m.group.position);
          if (raycaster.ray.intersectPlane(mousePlane, mouseWorld)) {
            m.material.uniforms.uMouseLocal.value.copy(
              m.group.worldToLocal(mouseWorld.clone())
            );
            m.material.uniforms.uMouseActive.value = 1;
          }
        } else {
          m.material.uniforms.uMouseActive.value = 0;
        }

        projVec.copy(m.pos).project(camera);
        m.screenX = (projVec.x * 0.5 + 0.5) * w;
        m.screenY = (-projVec.y * 0.5 + 0.5) * h;

        if (pointerOnScreen && !pointerClient.overUI) {
          const distPx = Math.hypot(
            pointerClient.x - m.screenX,
            pointerClient.y - m.screenY
          );
          if (curStage === "planetary") {
            const limit = hoveredMoonRef.current === idx ? 88 : 56;
            if (
              distPx < limit &&
              distPx < bestMoonDist + (hoveredMoonRef.current === idx ? 28 : 0)
            ) {
              bestMoonDist = distPx;
              bestMoonIdx = idx;
            }
          } else if (curStage === "tree" && m.morph > 0.45) {
            if (distPx < bestTreeHoverDist) {
              bestTreeHoverDist = distPx;
              bestTreeHoverIdx = idx;
            }
          }
        }
      });

      /* =========================================================
       * D. BIDIRECTIONAL HOLD CHARGE & PLANET HOVER
       * ========================================================= */
      projVec.copy(planetGroup.position).project(camera);
      planetScreen.x = (projVec.x * 0.5 + 0.5) * w;
      planetScreen.y = (-projVec.y * 0.5 + 0.5) * h;
      planetScreen.radiusPx = isDesktop ? 160 : 118;

      let hoveringPlanetNow = false;
      if (curStage === "planetary" && pointerOnScreen && !pointerClient.overUI) {
        const dP = Math.hypot(
          pointerClient.x - planetScreen.x,
          pointerClient.y - planetScreen.y
        );
        hoveringPlanetNow =
          dP <= planetScreen.radiusPx && hoveredMoonRef.current === null;
      }

      planetMat.uniforms.uHover.value = damp(
        planetMat.uniforms.uHover.value,
        hoveringPlanetNow ? 0.32 : 0,
        5.5,
        dt
      );

      if (holdMode !== "none" && !holdTriggered) {
        holdDelayElapsed += dt;
        if (holdDelayElapsed > 0.11) {
          holdRaw = Math.min(1, holdRaw + dt / 0.72);
          if (holdRaw >= 1) {
            holdTriggered = true;
            const action = holdMode;
            holdMode = "none";
            if (action === "to_tree") {
              callbacksRef.current.onEnterTree();
            } else if (action === "to_planet") {
              callbacksRef.current.onCollapseToPlanet();
            }
          }
        }
      } else {
        holdRaw = Math.max(0, holdRaw - dt * 2.2);
      }
      holdSmooth = damp(holdSmooth, holdRaw, 10, dt);

      if (holdRingRef.current && holdCircleRef.current && holdLabelRef.current) {
        const showRing = holdSmooth > 0.02;
        const ax = holdMode === "to_tree" ? planetScreen.x : holdAnchor.x;
        const ay = holdMode === "to_tree" ? planetScreen.y : holdAnchor.y;
        holdRingRef.current.style.opacity = showRing ? "1" : "0";
        holdRingRef.current.style.transform = `translate3d(${ax}px, ${ay}px, 0) scale(${1.04 - holdSmooth * 0.08})`;
        const circ = 2 * Math.PI * 52;
        holdCircleRef.current.style.strokeDashoffset = `${circ * (1 - holdSmooth)}`;
        if (holdMode === "to_tree") holdLabelRef.current.textContent = "Tree";
        else if (holdMode === "to_planet")
          holdLabelRef.current.textContent = "Orbit";
      }

      hoveredTreeGraphicIdx = curStage === "tree" ? bestTreeHoverIdx : null;

      const wantPointerCursor =
        hoveringPlanetNow || hoveredTreeGraphicIdx !== null;
      if (wantPointerCursor !== cursorHighlight) {
        cursorHighlight = wantPointerCursor;
        setInteractiveCursor(wantPointerCursor);
      }

      /* =========================================================
       * E. PROJECTED 2D LABELS (Hover Callout & Tree Labels)
       * ========================================================= */
      if (curStage !== "planetary") {
        bestMoonIdx = null;
      }
      if (bestMoonIdx !== hoveredMoonRef.current) {
        hoveredMoonRef.current = bestMoonIdx;
        if (bestMoonIdx !== null) {
          const sx = moons[bestMoonIdx].screenX;
          setHoveredMoon({ index: bestMoonIdx, flipLeft: sx > w * 0.64 });
        } else {
          setHoveredMoon(null);
        }
      }
      if (bestMoonIdx !== null && calloutAnchorRef.current) {
        const s = moons[bestMoonIdx];
        calloutAnchorRef.current.style.transform = `translate3d(${s.screenX}px, ${s.screenY}px, 0)`;
      }

      const leaderLabelOp = wantTree ? smootherstep(0.55, 0.9, planetMorph) : 0;

      LEADER_TREE_POS.forEach(([lx, ly, lz], idx) => {
        const el = leaderTagRefs.current[idx];
        if (!el) return;
        if (leaderLabelOp > 0.02) {
          projVec
            .set(
              lx * planetScale,
              (ly + (idx === 1 ? 0.72 : 0.56)) * planetScale,
              lz * planetScale
            )
            .add(planetGroup.position)
            .project(camera);
          const sx = (projVec.x * 0.5 + 0.5) * w;
          const sy = (-projVec.y * 0.5 + 0.5) * h;
          const rise = (1 - leaderLabelOp) * 10;
          el.style.transform = `translate3d(${sx}px, ${sy + rise}px, 0) translate(-50%, -100%)`;
          el.style.opacity = leaderLabelOp.toFixed(3);
          el.style.pointerEvents = "auto";
        } else {
          el.style.opacity = "0";
          el.style.pointerEvents = "none";
        }
      });

      TEAM_TREE_POS.forEach(([tx, ty, tz], idx) => {
        const el = teamTagRefs.current[idx];
        if (!el) return;
        const labelOp = wantTree ? smootherstep(0.45, 0.88, moons[idx].morph) : 0;
        if (labelOp > 0.02) {
          projVec
            .set(
              tx * planetScale,
              (ty - 1.02) * planetScale,
              tz * planetScale
            )
            .add(planetGroup.position)
            .project(camera);
          const sx = (projVec.x * 0.5 + 0.5) * w;
          const sy = (-projVec.y * 0.5 + 0.5) * h;
          const drop = (1 - labelOp) * 10;
          el.style.transform = `translate3d(${sx}px, ${sy + drop}px, 0) translate(-50%, 0%)`;
          el.style.opacity = labelOp.toFixed(3);
          el.style.pointerEvents = "auto";
        } else {
          el.style.opacity = "0";
          el.style.pointerEvents = "none";
        }
      });

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
      window.removeEventListener("pointerleave", onPointerLeave);
      window.removeEventListener("click", onWindowClick);
      window.removeEventListener("resize", onResize);

      earthStubGeo.dispose();
      earthStubMat.dispose();
      starGeo.dispose();
      starMat.dispose();
      planetGeo.dispose();
      planetMat.dispose();
      orbitGeometries.forEach((g) => g.dispose());
      orbitMaterials.forEach((m) => m.dispose());
      moons.forEach((m) => {
        m.geometry.dispose();
        m.material.dispose();
      });
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const ringCirc = 2 * Math.PI * 52;

  return (
    <>
      <div
        ref={containerRef}
        className="fixed inset-0 z-0 pointer-events-none"
        aria-hidden="true"
      />

      {/* Bidirectional Calm Hold Ring */}
      <div
        ref={holdRingRef}
        className="fixed top-0 left-0 z-30 pointer-events-none -ml-[64px] -mt-[64px] w-[128px] h-[128px] flex items-center justify-center transition-opacity duration-200"
        style={{ opacity: 0, willChange: "transform, opacity" }}
        aria-hidden="true"
      >
        <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90">
          <circle
            cx="60"
            cy="60"
            r="52"
            fill="none"
            stroke="var(--border-strong)"
            strokeWidth="1.2"
            strokeDasharray="3 5"
          />
          <circle
            ref={holdCircleRef}
            cx="60"
            cy="60"
            r="52"
            fill="none"
            stroke="var(--accent)"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeDasharray={ringCirc}
            strokeDashoffset={ringCirc}
          />
        </svg>
        <span
          ref={holdLabelRef}
          className="absolute font-mono-tech text-[9px] uppercase tracking-[0.18em] text-[var(--accent)] bg-[var(--surface-solid)]/85 px-2 py-0.5 rounded"
        >
          Tree
        </span>
      </div>

      {/* Cyberpunk Hover Callout on Orbiting Natural Moons */}
      <div
        ref={calloutAnchorRef}
        data-moon-callout="true"
        className="fixed top-0 left-0 z-30 pointer-events-none"
        style={{ willChange: "transform" }}
      >
        {hoveredMoon !== null && stage === "planetary" && (
          <MoonCyberpunkCallout
            key={hoveredMoon.index}
            teamIndex={hoveredMoon.index}
            flipLeft={hoveredMoon.flipLeft}
            reducedMotion={reducedMotion}
            onClick={() => onSelectTeam(hoveredMoon.index)}
          />
        )}
      </div>

      {/* Projected Interactive HUD Labels in Hierarchy Tree Mode */}
      <div className="fixed inset-0 z-20 pointer-events-none">
        {LEADERSHIP.map((leader, idx) => {
          const active = selectedLeader === idx;
          return (
            <button
              key={leader.id}
              ref={(el) => {
                leaderTagRefs.current[idx] = el;
              }}
              type="button"
              onClick={() => onSelectLeader(idx)}
              className={`fixed top-0 left-0 text-center px-3.5 py-1.5 rounded-md border backdrop-blur-md cursor-pointer transition-colors whitespace-nowrap ${
                active
                  ? "border-[var(--accent)] bg-[var(--surface-solid)] text-[var(--text-primary)]"
                  : "border-[var(--border-hairline)] bg-[var(--surface)] text-[var(--text-primary)] hover:border-[var(--accent)]"
              }`}
              style={{ opacity: 0, willChange: "transform, opacity" }}
            >
              <div className="font-mono-tech text-[9px] uppercase tracking-[0.18em] text-[var(--accent)]">
                {leader.title}
              </div>
              <div className="font-display text-[13.5px] font-semibold tracking-tight mt-0.5">
                {leader.name}
              </div>
            </button>
          );
        })}

        {TEAMS.map((team, idx) => (
          <button
            key={team.id}
            ref={(el) => {
              teamTagRefs.current[idx] = el;
            }}
            type="button"
            onClick={() => onSelectTeam(idx)}
            className="hud-chamfer fixed top-0 left-0 group px-3.5 py-1.5 border border-[var(--border-strong)] bg-[var(--surface-solid)]/90 backdrop-blur-md hover:border-[var(--accent)] cursor-pointer text-center transition-colors whitespace-nowrap"
            style={{ opacity: 0, willChange: "transform, opacity" }}
          >
            <div className="font-mono-tech text-[8.5px] uppercase tracking-[0.16em] text-[var(--accent)]">
              {team.graphicName}
            </div>
            <div className="font-display text-[13px] font-semibold tracking-tight text-[var(--text-primary)] group-hover:text-[var(--accent)] transition-colors">
              {team.shortName}
            </div>
          </button>
        ))}
      </div>
    </>
  );
}