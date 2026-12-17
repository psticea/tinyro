/*
 * Drive toward a pass or follow a river: each turn reveals a different route.
 * Frame one: a ridge above the hood, a vertical throttle and a horizontal wheel.
 * Progress is the changing view and position on the map; there is no finish.
 * Practise orientation by matching terrain to the map. Familiar players can
 * predict which valley opens onto a plain before the ridge leaves view.
 * W/S power, A/D steer (or arrows/sticks); M swaps views; select a point to jump.
 */
export type Point = { x: number; z: number }
export type Car = Point & { heading: number; speed: number; steer: number; distance: number }
export type Border = (x: number, z: number) => number

export const tick = 1 / 60
export const outerLimit = 4.75
export const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n))

export function stop(car: Car) {
  car.speed = car.steer = 0
}

export function drive(car: Car, throttle: number, steer: number, border: Border) {
  const braking = car.speed * throttle < 0
  const target = braking ? 0 : throttle * (throttle > 0 ? 2 : 1)
  const delta = (braking ? 7 : throttle ? 3.5 : 4.5) * tick
  car.speed += clamp(target - car.speed, -delta, delta)
  car.steer += clamp(steer - car.steer, -tick * 7, tick * 7)
  const travel = car.speed * tick
  if (!travel) return
  const yaw = travel * car.steer / 1.5
  const angle = car.heading + yaw / 2
  let dx = Math.sin(angle) * travel
  let dz = -Math.cos(angle) * travel
  const d = border(car.x, car.z)
  if (d < -4) {
    // Keep the tangential and homeward components intact in the soft margin.
    const nx = border(car.x + .05, car.z) - border(car.x - .05, car.z)
    const nz = border(car.x, car.z + .05) - border(car.x, car.z - .05)
    const dot = Math.min(0, nx * dx + nz * dz)
    const resist = clamp((-d - 4) / (outerLimit - 4), 0, 1)
    const correction = resist * dot / Math.max(1e-8, nx * nx + nz * nz)
    dx -= nx * correction
    dz -= nz * correction
  }
  if (border(car.x + dx, car.z + dz) >= -outerLimit) {
    car.x += dx
    car.z += dz
    car.distance += Math.sign(travel) * Math.hypot(dx, dz)
  }
  car.heading += yaw
}

export type Atlas = Point & { zoom: number; width: number; height: number; fit: number }

export function fit(width: number, height: number, depth: number): Atlas {
  return { x: 0, z: 0, zoom: 1, width, height,
    fit: Math.min(width / 71, height / (depth + 11)) }
}

export function locate(map: Atlas, px: number, py: number): Point {
  const scale = map.fit * map.zoom
  return { x: map.x + (px - map.width / 2) / scale,
    z: map.z + (py - map.height / 2) / scale }
}

export function moveMap(map: Atlas, anchor: Point, px: number, py: number, zoom: number, depth: number) {
  map.zoom = clamp(zoom, 1, 12)
  const at = locate(map, px, py)
  const range = Math.min(1, map.zoom - 1)
  map.x = clamp(map.x + anchor.x - at.x, -34 * range, 34 * range)
  map.z = clamp(map.z + anchor.z - at.z, -(depth / 2 + 4) * range, (depth / 2 + 4) * range)
}
