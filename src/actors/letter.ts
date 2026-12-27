import {
  BackSide,
  CanvasTexture,
  Group,
  Mesh,
  MeshLambertMaterial,
  PlaneGeometry,
  SRGBColorSpace,
  Vector3,
} from 'three'
import type { armSolver } from './arms'
import { sealedEnvelope } from './mail'
import type { Rig } from './motion'
import type { Performance } from './scenes'
import { Sculpt, joint, mix, smooth } from './shape'

let paper: MeshLambertMaterial | undefined
const reverse = new MeshLambertMaterial({ color: 0xf9dfaa, side: BackSide })

/** 信笺上的墨迹只表现笔画节奏，真正的信文由剧情界面显示。 */
function stationery() {
  if (paper) return paper
  if (typeof document === 'undefined') return new MeshLambertMaterial({ color: 0xffe6ba })
  const canvas = document.createElement('canvas')
  canvas.width = 640
  canvas.height = 960
  const ink = canvas.getContext('2d')
  if (!ink) return new MeshLambertMaterial({ color: 0xffe6ba })
  let seed = 34167
  function rand() {
    seed = (seed * 1664525 + 1013904223) >>> 0
    return seed / 4294967296
  }
  const age = ink.createRadialGradient(320, 421, 14, 319, 420, 651)
  age.addColorStop(0, '#fff3d3')
  age.addColorStop(0.76, '#ffeabd')
  age.addColorStop(1, '#e6bb76')
  ink.fillStyle = age
  ink.fillRect(0, 0, 640, 960)
  // 旧棉纸的细纹、盐斑与一道干涸的水渍。
  ink.fillStyle = 'rgba(117,74,40,.12)'
  for (let i = 0; i < 4700; i++) ink.fillRect(rand() * 640, rand() * 960, rand() * 3.2, rand() * 1.7)
  for (const [x, y, r] of [
    [48, 201, 57],
    [598, 797, 201],
    [401, 488, 39],
    [562, 51, 87],
  ]) {
    const stain = ink.createRadialGradient(x, y, 0, x, y, r)
    stain.addColorStop(0, 'rgba(133,86,47,.076)')
    stain.addColorStop(0.84, 'rgba(146,76,21,.11)')
    stain.addColorStop(0.91, 'rgba(172,121,58,.21)')
    stain.addColorStop(1, 'rgba(175,122,67,0)')
    ink.fillStyle = stain
    ink.fillRect(0, 0, 640, 960)
  }
  ink.strokeStyle = 'rgba(83,119,108,.47)'
  ink.lineWidth = 2.4
  ink.strokeRect(29, 36, 582, 887)
  ink.strokeStyle = 'rgba(133,94,58,.23)'
  ink.lineWidth = 1.6
  ink.strokeRect(33, 40, 574, 879)
  ink.strokeStyle = 'rgba(112,60,30,.14)'
  for (let i = 0; i < 18; i++) {
    const y = 95 + i * 44
    ink.beginPath()
    ink.moveTo(59, y)
    ink.lineTo(581, y)
    ink.stroke()
  }
  for (const y of [320, 640]) {
    const shadow = ink.createLinearGradient(0, y - 18, 0, y + 13)
    shadow.addColorStop(0, 'rgba(99,47,19,0)')
    shadow.addColorStop(0.49, 'rgba(133,85,42,.14)')
    shadow.addColorStop(0.51, 'rgba(255,255,255,.52)')
    shadow.addColorStop(1, 'rgba(255,255,255,0)')
    ink.fillStyle = shadow
    ink.fillRect(0, y - 18, 640, 31)
  }
  ink.lineCap = 'round'
  for (let i = 0; i < 18; i++) {
    const y = 87 + i * 44
    const end = i === 0 ? 194 : i === 17 ? 543 : rand() < 0.16 ? 231 + rand() * 224 : 566
    const begin = i === 17 ? 403 : i === 1 ? 116 : 62
    for (let x = begin; x < end; x += 24 + rand() * 11) {
      if (rand() < 0.067) continue
      ink.strokeStyle = 'rgba(77,57,51,' + (0.14 + 0.18 * rand()) + ')'
      const len = 2 + Math.floor(rand() * 3)
      for (let j = 0; j < len; j++) {
        ink.beginPath()
        ink.lineWidth = 0.91 + rand() * 1.17
        const base = x + rand() * 5
        ink.moveTo(base + rand() * 17, y - rand() * 21)
        ink.quadraticCurveTo(base + rand() * 17, y - rand() * 21, base + rand() * 21, y - rand() * 16)
        ink.lineTo(base + rand() * 21, y - rand() * 21)
        ink.stroke()
      }
    }
  }
  const map = new CanvasTexture(canvas)
  map.colorSpace = SRGBColorSpace
  map.anisotropy = 4
  paper = new MeshLambertMaterial({ map })
  return paper
}

function foldedPaper(puppet: Group) {
  const root = joint(puppet, '展开的三折信')
  const cover = sealedEnvelope(root)
  cover.scale.set(0.984, 0.947, 0.51)
  const seam = new Sculpt()
  for (const s of [-1, 1]) seam.box(0xf4daa1, 0, s * 5.217, 0.183, 10.4, 0.109, 0.382, 0.031, 20)
  seam.finish(root, '折缝与纸边')
  const front = stationery()
  const section = (i: number) => {
    const anchor = joint(
      root,
      i === 0 ? '信笺中页' : i === 1 ? '信笺上页' : '信笺下页',
      0,
      i * 5.29,
      i > 0 ? 0.51 : i < 0 ? 0.43 : 0.34
    )
    const geometry = new PlaneGeometry(20.82, 10.56, 16, 6)
    const pos = geometry.getAttribute('position'),
      uv = geometry.getAttribute('uv')
    for (let k = 0; k < pos.count; k++) {
      const x = pos.getX(k),
        y = pos.getY(k) + i * 5.28
      const curl = (y / 10.56) ** 2
      pos.setY(k, y)
      pos.setZ(k, 0.046 * (1 - (x / 10.41) ** 2) + curl * (0.062 + 0.035 * Math.cos(x * 0.41)))
      uv.setY(k, (uv.getY(k) + 1 + i) / 3)
    }
    geometry.computeVertexNormals()
    const page = new Mesh(geometry, front)
    page.name = '墨痕和潮渍'
    page.castShadow = false
    anchor.add(page)
    if (i !== 0) {
      const back = new Mesh(geometry, reverse)
      back.name = '泛黄纸背'
      back.castShadow = true
      anchor.add(back)
    }
    return anchor
  }
  section(0)
  return { root, top: section(1), bottom: section(-1) }
}

const at = (t: number, a: number, b: number) => smooth((t - a) / (b - a))

/** 松开上折、翻起纸边，纸张下端受到重力牵引，打开之后纸梢才慢慢停稳。 */
export function readLetter(rig: Rig, solver: ReturnType<typeof armSolver>) {
  const { root, top, bottom } = foldedPaper(rig.puppet)
  const p = new Vector3(),
    palm = new Vector3(),
    tips = new Vector3()
  return {
    root,
    update(state: Performance) {
      root.visible = true
      const { torso, head, arms } = rig
      const t = state.t
      const lift = at(t, 0, 0.54)
      const flip = at(t, 0.16, 0.693)
      const settle = at(t, 0.49, 1.076)
      const read = at(t, 0.68, 1.29)
      const wave = read * Math.sin(t * 2.35)
      const ripple = read * Math.sin(t * 3.93)
      const inertia = Math.sin(Math.max(0, t - 1.08) * 17) * Math.exp(-Math.max(0, t - 1.08) * 5.31)
      torso.rotation.set(
        -0.101 - 0.039 * lift + 0.021 * read + 0.009 * wave,
        -0.061 + 0.083 * flip,
        -0.028 * flip,
        'YXZ'
      )
      head.rotation.set(
        -0.39 - 0.173 * lift + 0.081 * read - 0.031 * wave,
        -0.044 + 0.061 * Math.cos(t * 2.97),
        0.051 + 0.047 * ripple,
        'YXZ'
      )
      root.position.set(
        0.66 * wave,
        103.63 + 11.64 * lift + 1.63 * Math.sin(flip * Math.PI) + 0.73 * wave,
        -28.63 - 5.31 * lift + 0.84 * ripple
      )
      root.rotation.set(
        -0.44 + 0.077 * read + 0.036 * ripple,
        0.052 * Math.cos(t * 1.38),
        -0.21 + 0.151 * lift + 0.031 * wave,
        'YXZ'
      )
      top.rotation.x = mix(Math.PI - 0.086, 0.074, flip) + 0.027 * ripple
      bottom.rotation.x = mix(-Math.PI + 0.034, -0.061, settle) - 0.218 * inertia - 0.037 * wave
      solver.prepare()
      for (const arm of arms) {
        const s = arm.s
        const page = s > 0 ? top : bottom
        const opened = s > 0 ? flip : settle
        const draw = Math.sin(opened * Math.PI)
        // 拇指从折边外侧挑开纸页，四指沿纸背轻轻错开，腕骨无须随纸张翻面。
        const y = page.position.y + s * 2.83 * Math.cos(page.rotation.x)
        const z = mix(-0.51, -0.03, opened)
        p.set(s * (10.76 + 1.64 * draw), y, z)
          .applyQuaternion(root.quaternion)
          .add(root.position)
        palm.set(-s * 0.076, 0.07 * s * draw, 1).applyQuaternion(root.quaternion)
        tips.set(-s, 0.083 * s, 0.12 - 0.11 * draw).applyQuaternion(root.quaternion)
        solver.place(arm, p.toArray(), tips.toArray(), palm.toArray(), [s * 0.92, -0.97, 0.31], 0.18)
        arm.close(0.19, 0.21, 'pinch')
      }
      state.expression = 'calm'
      state.shut = 0.71 * at(t, 0.31, 0.376) * (1 - at(t, 0.38, 0.464))
    },
  }
}
