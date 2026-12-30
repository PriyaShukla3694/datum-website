import * as THREE from "three";

export function damp(
  current: number,
  target: number,
  lambda: number,
  dt: number
): number {
  return THREE.MathUtils.lerp(current, target, 1 - Math.exp(-lambda * dt));
}

export function dampVec3(
  current: THREE.Vector3,
  target: THREE.Vector3,
  lambda: number,
  dt: number
): void {
  const k = 1 - Math.exp(-lambda * dt);
  current.x += (target.x - current.x) * k;
  current.y += (target.y - current.y) * k;
  current.z += (target.z - current.z) * k;
}

export function smootherstep(edge0: number, edge1: number, x: number): number {
  const t = THREE.MathUtils.clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * t * (t * (t * 6 - 15) + 10);
}

/**
 * Gentle natural acceleration & deceleration (peak velocity 1.57x vs quintic's harsh 2.5x).
 */
export function easeInOutSine(t: number): number {
  const x = THREE.MathUtils.clamp(t, 0, 1);
  return -(Math.cos(Math.PI * x) - 1) * 0.5;
}

export function easeInOutQuint(t: number): number {
  const x = THREE.MathUtils.clamp(t, 0, 1);
  return x < 0.5 ? 16 * x * x * x * x * x : 1 - Math.pow(-2 * x + 2, 5) / 2;
}

/**
 * Sub-stepped 2nd-order spring physics for organic inertia and soft settling.
 */
export function stepSpring(
  value: number,
  velocity: number,
  target: number,
  stiffness: number,
  damping: number,
  dt: number
): [number, number] {
  const clamped = Math.min(dt, 0.04);
  const h = clamped * 0.5;
  let v = value;
  let vel = velocity;
  for (let i = 0; i < 2; i++) {
    const accel = (target - v) * stiffness - vel * damping;
    vel += accel * h;
    v += vel * h;
  }
  return [v, vel];
}

export function stepSpringVec3(
  pos: THREE.Vector3,
  vel: THREE.Vector3,
  target: THREE.Vector3,
  stiffness: number,
  damping: number,
  dt: number
): void {
  const clamped = Math.min(dt, 0.04);
  const h = clamped * 0.5;
  for (let i = 0; i < 2; i++) {
    const ax = (target.x - pos.x) * stiffness - vel.x * damping;
    const ay = (target.y - pos.y) * stiffness - vel.y * damping;
    const az = (target.z - pos.z) * stiffness - vel.z * damping;
    vel.x += ax * h;
    vel.y += ay * h;
    vel.z += az * h;
    pos.x += vel.x * h;
    pos.y += vel.y * h;
    pos.z += vel.z * h;
  }
}

export function quadBezierVec3(
  p0: THREE.Vector3,
  ctrl: THREE.Vector3,
  p1: THREE.Vector3,
  t: number,
  out: THREE.Vector3
): THREE.Vector3 {
  const u = 1 - t;
  const uu = u * u;
  const tt = t * t;
  const twoUT = 2 * u * t;
  out.x = uu * p0.x + twoUT * ctrl.x + tt * p1.x;
  out.y = uu * p0.y + twoUT * ctrl.y + tt * p1.y;
  out.z = uu * p0.z + twoUT * ctrl.z + tt * p1.z;
  return out;
}

export function normalizeAngle(a: number): number {
  return Math.atan2(Math.sin(a), Math.cos(a));
}