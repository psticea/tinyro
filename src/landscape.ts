import * as T from 'three'
import type { Surface } from './surface.ts'
import { clamp } from './travel.ts'

// A small repeat of gouache flecks, clustered treetops and broken water strokes.
function grain() {
  let seed = 2159
  const random = () => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 256
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!
  const rgba = new Uint8Array(256 * 256 * 4)
  for (let layer = 0; layer < 3; layer++) {
    ctx.fillStyle = '#808080'
    ctx.fillRect(0, 0, 256, 256)
    for (let i = 0; i < [5400, 750, 135][layer]; i++) {
      const u = random() * 256, v = random() * 256
      const radius = (random() + .6) * [1, 4.2, 6][layer]
      const light = random() > .5
      for (const x of [u, u < 128 ? u + 256 : u - 256]) {
        for (const y of [v, v < 128 ? v + 256 : v - 256]) {
          const dab = (a: number, b: number, w: number, h: number, color: string) => {
            ctx.fillStyle = color
            ctx.beginPath()
            ctx.ellipse(a, b, w, h, layer === 0 ? -.55 : 0, 0, 2 * Math.PI)
            ctx.fill()
          }
          if (layer === 1) {
            dab(x, y, radius, radius * 1.12, '#202020')
            dab(x - 1, y - 1.5, radius * .95, radius, light ? '#bababa' : '#898989')
            dab(x - 2, y - 2, radius * .6, radius * .57, light ? '#ebebeb' : '#cccccc')
          } else {
            dab(x, y, radius, layer === 2 ? .85 : radius * .55, light ? '#fafafa' : '#343434')
          }
        }
      }
    }
    const data = ctx.getImageData(0, 0, 256, 256).data
    for (let i = 0; i < data.length; i += 4) rgba[i + layer] = data[i]
  }
  const texture = new T.DataTexture(rgba, 256, 256)
  texture.wrapS = texture.wrapT = T.RepeatWrapping
  texture.magFilter = T.LinearFilter
  texture.minFilter = T.LinearMipmapLinearFilter
  texture.generateMipmaps = texture.needsUpdate = true
  return texture
}

function paint(s: Surface) {
  const { cols, rows, density, height: h, kind, border } = s
  const data = new Uint8Array(cols * rows * 4)
  for (let i = 0; i < h.length; i++) {
    const k = kind[i]
    const dx = ((h[i + 1] ?? h[i]) - (h[i - 1] ?? h[i])) * density / 2
    const dz = ((h[i + cols] ?? h[i]) - (h[i - cols] ?? h[i])) * density / 2
    const shade = (.68 * dx + .53 * dz + .68) / Math.hypot(dx, dz, 1)
    const high = clamp((h[i] - 1.05) * 1.75, 0, 1)
    const snow = clamp((h[i] - 1.61 + .08 * shade) * 4, 0, 1)
    const forest = k === 5 ? 1 - high : 0
    const low = clamp(1 - h[i] * 2.3, 0, 1)
    const d = Math.min(1, Math.max(0, -border[i] / 1.6))
    const edge = d * d * (3 - 2 * d)
    const light = (shade - .68) * (1 - .8 * edge)
    const tint = (base: number, stone: number, sun: number, outside: number) => {
      const rock = base + (stone - base) * high
      const inside = rock + (245 - rock) * snow
      return clamp(inside + (outside - inside) * edge + light * sun, 0, 255)
    }
    const p = i * 4
    data[p] = tint(157 + low * 42 - forest * 89, 169, 93, 244)
    data[p + 1] = tint(193 + low * 12 - forest * 54, 164, 81, 232)
    data[p + 2] = tint(102 + low * 4 - forest * 10, 146, 47, 196)
    if (k === 4) {
      data[p] *= .65
      data[p + 2] += 26
    }
    data[p + 3] = 128 - Math.round(forest * (1 - edge) * 125)
    if (k === 1) data[p + 3] = 255
  }
  const texture = new T.DataTexture(data, cols, rows)
  texture.magFilter = T.LinearFilter
  texture.minFilter = T.LinearMipmapLinearFilter
  texture.generateMipmaps = texture.needsUpdate = true
  return texture
}

export function landscape(s: Surface & { mask: ImageBitmap }) {
  const { cols, rows, density } = s
  const height = new T.DataTexture(s.height, cols, rows, T.RedFormat, T.FloatType)
  const edge = new T.DataTexture(Uint8Array.from(s.border, d => Math.round(128 + d * 20)),
    cols, rows, T.RedFormat)
  height.needsUpdate = edge.needsUpdate = true
  edge.magFilter = edge.minFilter = T.LinearFilter
  const hydro = new T.Texture(s.mask)
  hydro.flipY = false
  hydro.needsUpdate = true
  const uniforms = {
    relief: { value: height }, dye: { value: paint(s) }, detail: { value: grain() },
    hydro: { value: hydro }, tangent: { value: new T.Vector2() },
    border: { value: edge }, atlas: { value: false },
    span: { value: new T.Vector2(cols / density, rows / density) },
    player: { value: new T.Vector3() }, nose: { value: new T.Vector2() },
  }
  const material = new T.ShaderMaterial({
    uniforms,
    vertexShader: `
      uniform sampler2D relief;
      uniform vec2 span, tangent;
      uniform vec3 player;
      uniform bool atlas;
      varying vec3 pos;
      void main() {
        pos = (modelMatrix * vec4(position, 1.)).xyz;
        if (!atlas) {
          pos.y = texture2D(relief, pos.xz / span + .5).r;
          // Compress sub-wheel bumps into the car's contact plane, not the skyline.
          vec2 delta = pos.xz - player.xz;
          float support = 1. - smoothstep(.43,.88,length(delta));
          pos.y = mix(pos.y,player.y + dot(delta,tangent),support);
        }
        gl_Position = projectionMatrix * viewMatrix * vec4(pos, 1.);
      }`,
    fragmentShader: `
      varying vec3 pos;
      uniform sampler2D dye, border, detail, hydro;
      uniform vec2 span, nose;
      uniform vec3 player;
      uniform bool atlas;
      void main() {
        vec2 uv = pos.xz / span + .5;
        vec4 tap = texture2D(dye, uv);
        vec3 fleck = texture2D(detail, pos.xz / 2.4).rgb - .5;
        float wash = texture2D(detail, pos.xz / 13.).g - .5;
        float trees = 1. - smoothstep(.04,.49,tap.a);
        float coverage = texture2D(hydro,uv).r;
        float water = smoothstep(.16,.53,coverage);
        float sea = smoothstep(.54,.94,tap.a);
        vec3 blue = mix(vec3(.115,.656,.797),vec3(.103,.545,.754),sea);
        vec3 col = tap.rgb;
        col += (fleck.r * .082 + wash * .05 + trees * fleck.g * .22) * (1.-water);
        col = mix(col, blue + fleck.b * .21 + wash * .049, water);
        col += vec3(.09,.135,.11) * (1.-smoothstep(.0,.47,abs(coverage-.45)));
        float d = (texture2D(border,uv).r * 255. - 128.) / 20.;
        float line = max(.028, fwidth(d) * .72);
        float fade = (1.-water*.8);
        col = mix(col, vec3(.22,.32,.23), fade*.74*(1.-smoothstep(line, line*2., abs(d))));
        col = mix(col, vec3(1.,.97,.77), fade*(1.-smoothstep(0.,line,abs(d))));
        if (atlas) {
          col = mix(col, vec3(.963,.93,.814), smoothstep(1.8,6.,-d)*(1.-water*.35));
          vec2 rim = abs(pos.xz) - span*.5;
          col = mix(col, vec3(.963,.93,.814),smoothstep(-5.,0.,max(rim.x,rim.y)));
        } else {
          vec2 rim = abs(pos.xz) - span*.5;
          col = mix(col,vec3(.86,.939,.945),smoothstep(-1.8,5.,max(rim.x,rim.y)));
          vec2 q = pos.xz - player.xz - vec2(.045,.028);
          vec2 local = vec2(dot(q,nose), dot(q,vec2(nose.y,-nose.x)));
          float shadow = 1.-smoothstep(.35,1.,length(local / vec2(.68,.415)));
          col *= 1.-.41*shadow;
          float fog = smoothstep(4.,24.,distance(cameraPosition,pos));
          col = mix(col,vec3(.86,.939,.945),fog);
        }
        gl_FragColor = vec4(col,1.);
      }`,
  })
  // Only submit nearby tiles; the flat map uses a single quad and the same paint.
  const terrain = new T.Group()
  const tile = new T.PlaneGeometry(4, 4, density * 4, density * 4).rotateX(-Math.PI / 2)
  tile.boundingSphere = new T.Sphere(new T.Vector3(0, 1, 0), 3.3)
  for (let x = -58; x <= 58; x += 4) {
    for (let z = -50; z <= 50; z += 4) {
      const mesh = new T.Mesh(tile, material)
      mesh.position.set(x, 0, z)
      terrain.add(mesh)
    }
  }
  const map = new T.Mesh(new T.PlaneGeometry(500, 500).rotateX(-Math.PI / 2), material)
  return { terrain, map, uniforms }
}
