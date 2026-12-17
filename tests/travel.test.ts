import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Vector3 } from 'three'
import { toyCar } from '../src/scene.ts'
import { drive, fit, locate, moveMap, tick, type Car } from '../src/travel.ts'

const car = (): Car => ({ x: 0, z: 0, speed: 0, heading: 0, steer: 0, distance: 0 })
const land = () => 1

test('actual car bounds are one unit long and full lock traces a 1.5 unit arc', () => {
  const size = new Box3().setFromObject(toyCar().body, true).getSize(new Vector3())
  assert.ok(Math.abs(size.z - 1) <= .001)
  const c = car()
  c.speed = 2
  c.steer = 1
  for (let i = 0; i < 120; i++) {
    drive(c, 1, 1, land)
    assert.ok(Math.abs(Math.hypot(c.x - 1.5, c.z) - 1.5) < .001)
  }
})

test('cruise, coast, brake through zero and reverse with opposite yaw', () => {
  const c = car()
  drive(c, 0, 1, land)
  assert.equal(c.heading, 0)
  c.steer = 0
  c.speed = 2
  for (let i = 0; i < 10 / tick; i++) drive(c, 1, 0, land)
  assert.ok(Math.abs(c.z + 20) < .01)
  while (c.speed > 0) drive(c, 0, 0, land)
  assert.ok(-c.z <= 20.5)
  c.speed = 2
  while (c.speed > 0) drive(c, -1, 0, land)
  assert.equal(c.speed, 0)
  drive(c, -1, 1, land)
  assert.ok(c.heading < 0)
  c.steer = 0
  c.speed = -1
  const start = c.z
  for (let i = 0; i < 10 / tick; i++) drive(c, -1, 0, land)
  assert.ok(Math.abs(c.z - start - 10) < .01)
})

test('200 bearings can leave the border, reach the soft stop and return', () => {
  const border = (x: number, z: number) => 2 - Math.hypot(x, z)
  for (let i = 0; i < 200; i++) {
    const c = car()
    c.heading = i * Math.PI / 100
    for (let t = 0; t < 600; t++) drive(c, 1, 0, border)
    assert.ok(border(c.x, c.z) < -4 && border(c.x, c.z) >= -4.75)
    for (let t = 0; t < 420; t++) drive(c, -1, 0, border)
    assert.ok(border(c.x, c.z) > 0)
  }
})

test('map zoom stays under the pointer and refitting restores north-up bounds', () => {
  for (const [w, h] of [[360, 780], [1280, 800], [844, 390]]) {
    const m = fit(w, h, 42)
    const anchor = locate(m, w * .55, h * .4)
    assert.ok(anchor.x > 0 && anchor.z < 0)
    moveMap(m, anchor, w * .55, h * .4, 4, 42)
    const p = locate(m, w * .55, h * .4)
    assert.ok(Math.hypot(p.x - anchor.x, p.z - anchor.z) < 1e-6)
    moveMap(m, anchor, 0, 0, .1, 42)
    assert.deepEqual(locate(m, w / 2, h / 2), { x: 0, z: 0 })
    const edge = locate(m, 0, 0)
    assert.ok(edge.x < -34 && edge.z < -25)
  }
})
