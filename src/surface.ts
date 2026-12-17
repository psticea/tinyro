import { clamp, type Point } from './travel.ts'

export type World = {
  cols: number; rows: number; density: number; depth: number; metresPerCar: number
  start: Point & { heading: number }
}

export const surfaces = ['meadow', 'sea', 'river', 'lake', 'wetland', 'forest'] as const

export function decode(world: World, pixels: Uint8ClampedArray) {
  const { cols, rows, density } = world
  const count = cols * rows
  if (pixels.length !== count * 4) throw new Error('Wrong terrain dimensions')
  const height = new Float32Array(count)
  const border = new Float32Array(count)
  const kind = new Uint8Array(count)
  for (let i = 0; i < count; i++) {
    const k = i * 4
    height[i] = (pixels[k] * 16 + (pixels[k + 1] >> 4)) / 1600
    kind[i] = pixels[k + 1] & 15
    border[i] = (pixels[k + 2] - 128) / 20
    if (kind[i] >= surfaces.length) throw new Error('Unknown surface')
  }

  // The rendered grid is split from southwest to northeast in each cell.
  function interpolate(data: Float32Array, x: number, z: number) {
    const u = clamp(x * density + (cols - 1) / 2, 0, cols - 1)
    const v = clamp(z * density + (rows - 1) / 2, 0, rows - 1)
    const col = Math.min(Math.floor(u), cols - 2)
    const row = Math.min(Math.floor(v), rows - 2)
    const i = row * cols + col
    const a = u - col, b = v - row
    return a + b <= 1
      ? data[i] * (1 - a - b) + data[i + 1] * a + data[i + cols] * b
      : data[i + cols + 1] * (a + b - 1) + data[i + 1] * (1 - b) + data[i + cols] * (1 - a)
  }

  function sample(x: number, z: number) {
    const col = clamp(Math.round(x * density + (cols - 1) / 2), 0, cols - 1)
    const row = clamp(Math.round(z * density + (rows - 1) / 2), 0, rows - 1)
    const k = kind[row * cols + col]
    return { surface: surfaces[k], water: k >= 1 && k <= 3,
      y: interpolate(height, x, z), border: interpolate(border, x, z) }
  }
  return { ...world, height, kind, border, sample,
    y: (x: number, z: number) => interpolate(height, x, z),
    distance: (x: number, z: number) => interpolate(border, x, z) }
}

export type Surface = ReturnType<typeof decode>

export async function loadSurface() {
  const [response, image, water] = await Promise.all([fetch('./world.json'), fetch('./terrain.png'), fetch('./water.png')])
  if (!response.ok || !image.ok || !water.ok) throw new Error('Terrain files unavailable')
  const world: World = await response.json()
  const [bitmap, mask] = await Promise.all([image, water].map(async file =>
    createImageBitmap(await file.blob(), { colorSpaceConversion: 'none' })))
  if ([bitmap, mask].some(b => b.width !== world.cols || b.height !== world.rows) ||
      world.density <= 0 || !Number.isFinite(world.depth)) throw new Error('Invalid world manifest')
  const canvas = document.createElement('canvas')
  canvas.width = world.cols
  canvas.height = world.rows
  const ctx = canvas.getContext('2d')!
  ctx.drawImage(bitmap, 0, 0)
  bitmap.close()
  return { ...decode(world, ctx.getImageData(0, 0, world.cols, world.rows).data), mask }
}
