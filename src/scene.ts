import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { landscape } from './landscape.ts'
import type { Surface } from './surface.ts'
import { clamp, type Atlas, type Car } from './travel.ts'

export function toyCar() {
  const body = new T.Group()
  const wheels: T.Group[] = []
  const materials = new Map<number, T.MeshStandardMaterial>()
  function paint(color: number) {
    if (!materials.has(color)) materials.set(color, new T.MeshStandardMaterial({ color, roughness: .68 }))
    return materials.get(color)!
  }
  function block(w: number, h: number, l: number, y: number, z: number, color: number, radius: number, x = 0) {
    const mesh = new T.Mesh(new RoundedBoxGeometry(w, h, l, 3, radius), paint(color))
    mesh.position.set(x, y, z)
    body.add(mesh)
  }
  const red = 0xf33e19, ivory = 0xffedba, ink = 0x223444
  block(.535, .24, 1, .235, 0, red, .085)
  block(.45, .205, .56, .385, .078, ink, .075)
  block(.455, .065, .555, .486, .08, ivory, .042)
  block(.48, .051, .056, .155, .465, ivory, .021)
  block(.32, .063, .028, .205, -.481, ink, .01)
  for (const side of [-1, 1]) {
    block(.029, .153, .048, .393, .06, red, .012, side * .22)
    block(.097, .074, .045, .262, -.471, 0xfff9cc, .021, side * .159)
    block(.097, .062, .052, .263, .474, 0x901923, .015, side * .158)
    block(.053, .027, .027, .266, .486, 0xffad4c, .01, side * .158)
    for (const axle of [-1, 1]) {
      const wheel = new T.Group()
      wheel.position.set(side * .243, .113, axle * .325)
      for (const [r, w, color] of [[.113, .092, 0x202833], [.062, .098, ivory], [.026, .103, red]]) {
        const mesh = new T.Mesh(new T.CylinderGeometry(r, r, w, 20), paint(color))
        mesh.rotation.z = Math.PI / 2
        wheel.add(mesh)
      }
      body.add(wheel)
      wheels.push(wheel)
    }
  }
  return { body, wheels }
}

export function createScene(canvas: HTMLCanvasElement, surface: Surface & { mask: ImageBitmap }) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true })
  const scene = new T.Scene()
  const chase = new T.PerspectiveCamera(49, 1, .06, 26)
  const above = new T.OrthographicCamera(-1, 1, 1, -1, .1, 40)
  above.up.set(0, 0, -1)
  const { body, wheels } = toyCar()
  const { terrain, map, uniforms } = landscape(surface)
  const sun = new T.DirectionalLight(0xfff2dc, 2.15)
  sun.position.set(-5, 8, -4)
  scene.add(terrain, map, body, sun, new T.HemisphereLight(0xfff9ec, 0xd7e6df, 1.88))
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const normal = new T.Vector3()
  let follow = surface.start.heading, lift = 0, reverse = 0

  function resize(w: number, h: number) {
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2, Math.sqrt(2400000 / (w * h))))
    renderer.setSize(w, h, false)
    chase.aspect = w / h
    chase.updateProjectionMatrix()
  }

  function render(car: Car, atlas: Atlas | null, dt: number, snap: boolean) {
    map.visible = uniforms.atlas.value = !!atlas
    terrain.visible = body.visible = !atlas
    if (atlas) {
      const scale = atlas.fit * atlas.zoom
      above.right = atlas.width / (2 * scale)
      above.left = -above.right
      above.top = atlas.height / (2 * scale)
      above.bottom = -above.top
      above.position.set(atlas.x, 20, atlas.z)
      above.lookAt(atlas.x, 0, atlas.z)
      above.updateProjectionMatrix()
      renderer.render(scene, above)
      return
    }

    const { x, z, heading } = car
    const sin = Math.sin(heading), cos = Math.cos(heading)
    const contact = surface.sample(x, z)
    const support = (f: number, r: number) => surface.y(x + sin * f + cos * r, z - cos * f + sin * r)
    const fl = support(.325, -.243), fr = support(.325, .243)
    const bl = support(-.325, -.243), br = support(-.325, .243)
    const base = Math.max(contact.y - .065, (fl + fr + bl + br) / 4)
    const pitch = clamp(Math.atan((fl + fr - bl - br) / 1.3), -.57, .57)
    const roll = clamp(Math.atan((fr + br - fl - bl) / .972), -.48, .48)
    const ease = snap || reduced.matches ? 1 : 1 - Math.exp(-dt * 14)
    body.position.set(x, base, z)
    body.rotation.set(T.MathUtils.lerp(body.rotation.x, pitch, ease), -heading,
      T.MathUtils.lerp(body.rotation.z, roll, ease), 'YXZ')
    for (const wheel of wheels) {
      wheel.rotation.y = wheel.position.z < 0 ? -Math.atan(car.steer * .65 / 1.5) : 0
      wheel.rotation.x = -car.distance / .113
    }
    uniforms.player.value.copy(body.position)
    uniforms.nose.value.set(sin, -cos)
    normal.set(0, 1, 0).applyQuaternion(body.quaternion)
    uniforms.tangent.value.set(-normal.x / normal.y, -normal.z / normal.y)

    follow += (heading - follow) * ease
    reverse += (Math.max(0, -car.speed) - reverse) * (snap ? 1 : 1 - Math.exp(-dt * 4))
    const back = 5.4 + reverse * .65
    const dx = -Math.sin(follow) * back, dz = Math.cos(follow) * back
    // Raise the eye only when the terrain intrudes on the sightline to the roof.
    let needed = 0
    for (let i = 2; i <= 24; i++) {
      const t = i / 24
      needed = Math.max(needed, (surface.y(x + dx * t, z + dz * t) - base - .3) / t - 2.4)
    }
    lift = snap ? needed : Math.max(needed, lift * Math.exp(-dt * 4))
    const up = 2.95 + lift + reverse * .25
    chase.position.set(x + dx, base + up, z + dz)
    const tilt = Math.atan2(up - .23, back) - .095 + reverse * .06
    chase.rotation.set(-tilt, -follow, 0, 'YXZ')
    renderer.render(scene, chase)
  }
  return { resize, render }
}
