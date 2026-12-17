import { createScene } from './scene.ts'
import { loadSurface } from './surface.ts'
import { mapGestures, stick } from './input.ts'
import { drive, fit, moveMap, stop, tick, type Atlas, type Car, type Point } from './travel.ts'

const el = (id: string) => document.getElementById(id)!
const canvas = document.querySelector('canvas')!
const btn = (id: string) => document.querySelector<HTMLButtonElement>(`#${id}`)!
const romanian = navigator.language.startsWith('ro')

function play(world: Awaited<ReturnType<typeof loadSurface>>) {
  const scene = createScene(canvas, world)
  const car: Car = { ...world.start, speed: 0, steer: 0, distance: 0 }
  const throttle = stick(el('throttle'), true)
  const steer = stick(el('steer'), false)
  const held = new Set<string>()
  const labels = [
    ['Apuseni', -13.89, -5.55, 0], ['Făgăraș', -2.15, 3.26, 0],
    ['Carpații Orientali', 2.99, -10.55, 0], ['Delta Dunării', 27.12, 6.9, 8],
    ['Dunărea', 2.52, 20.41, 0], ['Marea Neagră', 29.91, 15.38, 10],
    ['Mureș', -12.52, .11, 13], ['Olt', -4.24, 9.6, 13], ['Prut', 19.79, -4.39, 13],
  ] as const
  const captions = labels.map(([name]) => {
    const span = document.createElement('span')
    span.textContent = name
    el('labels').append(span)
    return span
  })
  let map: Atlas | null = null
  let dirty = true, snap = true, last = 0, accumulator = 0, settling = 0
  const redraw = () => { dirty = true }
  const cancelGestures = mapGestures(canvas, world.depth, () => map, redraw, jump)
  const fitted = () => fit(innerWidth, innerHeight, world.depth)
  function interrupt() {
    stop(car)
    held.clear()
    throttle.reset()
    steer.reset()
    cancelGestures()
    last = accumulator = 0
    redraw()
  }
  function resize() {
    interrupt()
    if (map) map = fitted()
    scene.resize(innerWidth, innerHeight)
  }
  function toggle() {
    interrupt()
    map = map ? null : fitted()
    document.body.classList.toggle('atlas', !!map)
    el('toggle').setAttribute('aria-label', map ? (romanian ? 'Înapoi' : 'Back') : (romanian ? 'Hartă' : 'Map'))
    el('cross').hidden = true
    snap = true
  }
  function jump(p: Point) {
    if (!map || world.distance(p.x, p.z) < -4) return
    car.x = p.x
    car.z = p.z
    toggle()
  }
  function zoom(factor: number) {
    if (!map) return
    moveMap(map, map, map.width / 2, map.height / 2, map.zoom * factor, world.depth)
    redraw()
  }
  function drawMap(m: Atlas) {
    const scale = m.fit * m.zoom
    function place(node: HTMLElement, x: number, z: number) {
      node.style.left = `${(x - m.x) * scale + m.width / 2}px`
      node.style.top = `${(z - m.z) * scale + m.height / 2}px`
    }
    place(el('marker'), car.x, car.z)
    el('marker').style.transform = `rotate(${car.heading}rad)`
    captions.forEach((node, i) => {
      const [, x, z, min] = labels[i]
      const px = (x - m.x) * scale + m.width / 2
      const py = (z - m.z) * scale + m.height / 2
      node.hidden = scale < min || Math.hypot(x - car.x, z - car.z) * scale < 65 ||
        px < 40 || px > m.width - 40 || py < 18 || py > m.height - 38 ||
        (px > m.width - 120 && py > m.height - 195) ||
        ((px < 120 || px > m.width - 120) && py < 80)
      place(node, x, z)
    })
    const km = [200, 100, 50, 20, 10, 5, 2, 1].find(k => k * 1000 * scale / world.metresPerCar < 120) ?? 1
    el('scale').style.width = `${km * 1000 * scale / world.metresPerCar}px`
    el('scale').textContent = `${km} km`
    btn('minus').disabled = m.zoom === 1
    btn('plus').disabled = m.zoom === 12
  }
  el('toggle').onclick = toggle
  el('plus').onclick = () => zoom(1.5)
  el('minus').onclick = () => zoom(1 / 1.5)
  el('fit').onclick = () => { map = fitted(); redraw() }
  if (romanian) {
    document.documentElement.lang = 'ro'
    for (const [id, name] of Object.entries({ throttle: 'Înainte și înapoi', steer: 'Direcție',
      toggle: 'Hartă', fit: 'Toată România', plus: 'Mărește', minus: 'Micșorează', marker: 'Mașinuța ta' })) {
      el(id).setAttribute('aria-label', name)
    }
  }

  const directions: Record<string, [number, number]> = {
    ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0],
    KeyW: [0, -1], KeyS: [0, 1], KeyA: [-1, 0], KeyD: [1, 0],
  }
  function keyboard() {
    const down = (a: string, b: string) => Number(held.has(a) || held.has(b))
    throttle.keyboard(down('ArrowUp', 'KeyW') - down('ArrowDown', 'KeyS'))
    steer.keyboard(down('ArrowRight', 'KeyD') - down('ArrowLeft', 'KeyA'))
  }
  window.onkeydown = e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return
    const key = e.code
    if (key === 'KeyM' || (map && key === 'Escape')) {
      if (!e.repeat) toggle()
    } else if (import.meta.env.DEV && key === 'KeyI' && !e.repeat) {
      el('inspect').hidden = !el('inspect').hidden
      redraw()
    } else if (directions[key]) {
      e.preventDefault()
      if (map) {
        const [dx, dz] = directions[key]
        if (map.zoom === 1) zoom(1.5)
        moveMap(map, map, map.width / 2 - dx * 24, map.height / 2 - dz * 24, map.zoom, world.depth)
        el('cross').hidden = false
        if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
        redraw()
      } else if (!e.repeat) {
        held.add(key)
        keyboard()
      }
    } else if (map) {
      if (key === 'Equal' || key === 'NumpadAdd') zoom(1.5)
      if (key === 'Minus' || key === 'NumpadSubtract') zoom(1 / 1.5)
      if (key === 'Home') { map = fitted(); redraw() }
      if (key === 'Enter' && !(e.target instanceof HTMLButtonElement || e.target instanceof HTMLAnchorElement)) {
        jump(map)
      }
    }
  }
  window.onkeyup = e => { if (held.delete(e.code)) keyboard() }
  window.onresize = resize
  window.onblur = interrupt
  document.onvisibilitychange = interrupt
  window.addEventListener('pagehide', interrupt)
  screen.orientation?.addEventListener('change', interrupt)

  function frame(time: number) {
    const dt = last ? Math.min((time - last) / 1000, .25) : 0
    last = time
    if (!map && !document.hidden) {
      if (car.speed || throttle.read() || car.steer !== steer.read()) settling = 1.5
      accumulator += dt
      while (accumulator >= tick) {
        drive(car, throttle.read(), steer.read(), world.distance)
        accumulator -= tick
      }
      dirty ||= settling > 0
      settling -= dt
    }
    if (dirty) {
      if (map) drawMap(map)
      el('compass').style.transform = `rotate(${map ? 0 : -car.heading}rad)`
      if (!el('inspect').hidden) {
        const s = world.sample(car.x, car.z)
        el('inspect').textContent = `x ${car.x.toFixed(2)}  z ${car.z.toFixed(2)}\n${s.surface}  ${s.y.toFixed(2)} CL\n${car.speed.toFixed(2)} CL/s`
      }
      scene.render(car, map, dt, snap)
      dirty = snap = false
    }
    requestAnimationFrame(frame)
  }
  resize()
  frame(0)
  el('hud').hidden = false
  el('status').hidden = true
}

loadSurface().then(play).catch(error => {
  console.error(error)
  el('status').textContent = romanian ? 'Harta nu s-a încărcat. Verifică WebGL 2 și reîncarcă pagina.' :
    'Could not open the terrain. Check WebGL 2 support and reload.'
})
