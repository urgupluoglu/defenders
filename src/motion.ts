import type { Unit } from "./types";
// Contact is fixed by the simulation. Only the anticipation and recovery vary.
export function recovery(id: number) {
  return id === 14 ? 24 : id === 13 || id === 2 ? 22 : 18;
}
export function attackFrame(id: number, t: number) {
  const contact = 12;
  const wind = Math.min(1, Math.max(0, t / 8));
  if (t <= 8) return contact * (id === 14 ? wind ** 2.25 : wind);
  return contact + 11 * Math.min(1, (t - 8) / (recovery(id) - 8));
}
export function walkFrame(x: number, id: number) {
  const stride = id === 14 ? 1.12 : id === 13 ? 0.93 : id === 8 ? 0.57 : 0.76;
  const distance = (5 - x) / stride;
  return (distance - Math.floor(distance)) * 23;
}
export function trajectory(u: Unit, t: number) {
  const q = Math.min(1, Math.max(0, t / 8));
  const dx = (u.aim?.x ?? u.target) - u.x,
    dz = (u.aim?.lane ?? u.targetLane) - u.lane;
  const length = Math.hypot(dx, dz),
    arc = Math.min(1.08, 0.24 * length);
  return {
    x: u.x + dx * q,
    z: u.lane - 2.5 + dz * q,
    y: 0.66 + 0.13 * (1 - q) + Math.sin(q * Math.PI) * arc,
    yaw: -Math.atan2(dz, dx),
    pitch: Math.atan2(arc * Math.PI * Math.cos(Math.PI * q) - 0.13, length),
  };
}
