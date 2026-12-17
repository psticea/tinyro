import { clamp, locate, moveMap, type Atlas, type Point } from './travel.ts'

export function stick(element: HTMLElement, vertical: boolean) {
  const pad = element.querySelector('b')!
  let owner: number | null = null, value = 0
  function set(n: number) {
    value = n
    const range = (element[vertical ? 'clientHeight' : 'clientWidth'] - pad.offsetWidth) / 2 - 4
    pad.style.transform = vertical ? `translateY(${-n * range}px)` : `translateX(${n * range}px)`
    element.setAttribute('aria-valuenow', String(Math.round(n * 100)))
  }
  function move(e: PointerEvent) {
    if (owner !== e.pointerId) return
    const rect = element.getBoundingClientRect()
    const delta = vertical ? rect.top + rect.height / 2 - e.clientY : e.clientX - rect.left - rect.width / 2
    const n = clamp(delta / ((vertical ? rect.height : rect.width) / 2 - pad.offsetWidth / 2 - 6), -1, 1)
    const amount = Math.max(0, (Math.abs(n) - .12) / .88)
    set(Math.sign(n) * amount ** 1.35)
  }
  function reset() {
    owner = null
    set(0)
  }
  element.onpointerdown = e => {
    if (owner !== null || e.button !== 0) return
    element.setPointerCapture(e.pointerId)
    owner = e.pointerId
    move(e)
  }
  element.onpointermove = move
  element.onpointerup = element.onpointercancel = element.onlostpointercapture = e => {
    if (e.pointerId === owner) reset()
  }
  return { reset, read: () => value, keyboard(n: number) { if (owner === null) set(n) } }
}

type Finger = { x: number; y: number }

export function mapGestures(canvas: HTMLCanvasElement, depth: number, current: () => Atlas | null,
  redraw: () => void, jump: (p: Point) => void) {
  const fingers = new Map<number, Finger>()
  let start: Finger, anchor: Point, zoom = 1, gap = 0, dragged = false
  function gesture() {
    const [a, b = a] = fingers.values()
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, gap: Math.hypot(a.x - b.x, a.y - b.y) }
  }
  function begin(map: Atlas) {
    const g = gesture()
    start = g
    anchor = locate(map, g.x, g.y)
    zoom = map.zoom
    gap = g.gap
  }
  canvas.onpointerdown = e => {
    const map = current()
    if (!map || e.button !== 0 || fingers.size >= 2) return
    canvas.setPointerCapture(e.pointerId)
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY })
    dragged = fingers.size > 1
    begin(map)
  }
  canvas.onpointermove = e => {
    const map = current()
    if (!map || !fingers.has(e.pointerId)) return
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY })
    const g = gesture()
    dragged ||= Math.hypot(g.x - start.x, g.y - start.y) > 6
    if (!dragged) return
    moveMap(map, anchor, g.x, g.y, gap ? zoom * g.gap / gap : zoom, depth)
    redraw()
  }
  canvas.onpointerup = canvas.onpointercancel = canvas.onlostpointercapture = e => {
    const map = current()
    if (!map || !fingers.delete(e.pointerId)) return
    if (fingers.size) begin(map)
    else if (e.type === 'pointerup' && !dragged && Math.hypot(e.clientX - start.x, e.clientY - start.y) <= 6) {
      jump(locate(map, e.clientX, e.clientY))
    }
  }
  canvas.onwheel = e => {
    const map = current()
    if (!map || fingers.size) return
    e.preventDefault()
    moveMap(map, locate(map, e.clientX, e.clientY), e.clientX, e.clientY,
      map.zoom * Math.exp(-clamp(e.deltaY, -200, 200) * .003), depth)
    redraw()
  }
  return () => fingers.clear()
}
