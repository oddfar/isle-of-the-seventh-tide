import * as T from 'three'
import { createHart } from '../../flora/hart'
import { Workshop, type Point, add } from '../workshop'
import { smooth } from '../rail/shared'
import { clamp } from './shared'
import { earth } from './field'

const chest = 0xffefcb,
  throat = 0x5c4234,
  brow = 0x924e2c,
  black = 0x261d1e
const plumage = [0x9b6240, 0x966242, 0x7d4730, 0xa96d3a, 0x77412e, 0x643727]

function wing(s: number) {
  const b = new Workshop('麻雀·翅', 921)
  const shoulder: Point = [0.021, 0.001, 0]
  const elbow: Point = [-0.017, 0.018, 0.056 * s]
  const edge: Point = [0.018, 0.012, 0.066 * s]
  const front: Point = [0.024, 0.008, 0.031 * s]
  const back: Point = [-0.015, -0.017, 0.022 * s]
  b.tri(shoulder, front, back, brow)
  b.tri(front, elbow, back, throat)
  b.tri(front, edge, elbow, 0xb87d49)
  b.tri(elbow, back, [-0.066, -0.012, s * 0.052], 0x71381f)
  b.tri(elbow, [-0.066, -0.012, s * 0.052], [-0.016, 0.005, s * 0.114], 0x744229)
  b.tri(elbow, [-0.016, 0.005, s * 0.114], edge, 0xb37445)
  b.tri([0.023, 0, 0.026 * s], [0.004, -0.027, 0.049 * s], [-0.051, -0.017, 0.041 * s], 0xaa7448)
  b.tri([0.023, 0.008, 0.032 * s], [0.004, -0.021, 0.052 * s], [-0.006, 0.016, 0.063 * s], 0x7f462c)
  for (let i = 0; i < 8; i++) {
    const u = i / 7
    const base = add(back, [0.02 * u, 0.027 * u, s * 0.035 * u])
    const tip: Point = [-0.069 + 0.052 * u * u, 0.006 - 0.021 * (1 - u), s * (0.057 + 0.058 * u)]
    const l = add(tip, [0.005, -0.001, -s * 0.008]),
      r = add(tip, [0.007, 0.003, s * 0.008])
    b.tri(base, l, tip, b.pick(plumage), 1.131, 0.93, 0.641)
    b.tri(base, tip, r, b.pick(plumage), 1.177, 0.671, 1.08)
    b.tri(base, add(base, [0.012, 0.003, 0.008 * s]), r, i % 3 ? brow : chest, 0.91, 1.2, 0.793)
    if (i > 1) {
      const streak = add(base, [0.006, 0.003, s * 0.006])
      b.tri(
        streak,
        add(streak, [0.009, 0.002, 0.006 * s]),
        add(tip, [0.014, 0.003, -s * 0.004]),
        i % 2 ? chest : 0x49332a
      )
    }
  }
  for (let i = 0; i < 5; i++) {
    const u = i / 5
    b.tri(
      [0.023 - 0.022 * u, 0.014 - 0.013 * u, s * 0.04],
      [0.006 - 0.034 * u, 0.007 - 0.024 * u, s * 0.046],
      [0.019 - 0.032 * u, 0.011 - 0.024 * u, s * 0.061],
      i % 2 ? 0xf9e4b7 : 0x6a4631
    )
  }
  const part = b.finish().root
  part.position.set(-0.007, 0.008, 0.026 * s)
  return part
}

function face() {
  const b = new Workshop('麻雀·栗色头顶', 8285)
  const eyes = new Workshop('麻雀·眼睛', 7614)
  b.lathe(
    [0, 0, 0],
    [
      [-0.034, 0.017],
      [-0.021, 0.033],
      [-0.002, 0.038],
      [0.016, 0.036],
      [0.027, 0.028],
      [0.036, 0.016],
      [0.038, 0.008],
    ],
    [throat, 0xe9cfaa, 0xf6e2bd, 0x8e4828, brow, 0xb66e3b],
    12,
    0,
    true,
    0.927
  )
  for (const s of [-1, 1]) {
    const p = (x: number, y: number, z: number): Point => [x, y, s * z]
    b.tri(p(-0.021, 0.013, 0.029), p(0.031, 0.01, 0.025), p(0.004, 0.012, 0.036), 0xead5a9)
    b.tri(p(0.033, -0.002, 0.021), p(0.039, 0.004, 0.01), p(0.023, 0.009, 0.03), 0x75472b)
    b.rod(p(-0.008, -0.009, 0.029), p(-0.008, -0.009, 0.035), 0.008, throat, 9)
    b.rod(p(-0.008, -0.009, 0.035), p(-0.008, -0.009, 0.036), 0.006, black, 9)
    eyes.rod(p(0.018, 0, 0.026), p(0.018, 0, 0.034), 0.009, 0xeac88f, 10, 0.008)
    eyes.rod(p(0.018, 0, 0.029), p(0.018, 0, 0.035), 0.007, black, 10, 0.006)
    eyes.lit(() => eyes.rod(p(0.02, 0.002, 0.035), p(0.02, 0.002, 0.037), 0.002, 0xfffcde, 6))
    b.tri(p(0.028, -0.015, 0.009), p(0.032, 0.014, 0.01), p(0.062, -0.007, 0.0002), 0x43332a)
    b.tri(p(0.029, -0.021, 0.007), p(0.059, -0.008, 0.0003), p(0.032, -0.008, 0.011), 0xc47a38)
  }
  b.tri([0.062, -0.007, 0], [0.032, 0.014, 0.01], [0.032, 0.014, -0.01], 0x725335)
  b.tri([0.062, -0.007, 0], [0.029, -0.021, 0.007], [0.029, -0.021, -0.007], 0xa97039)
  const head = b.finish().root
  head.position.set(0.039, 0.039, 0)
  const iris = eyes.finish().root
  iris.position.y = 0.004
  head.add(iris)
  return { head, iris }
}

function body() {
  const b = new Workshop('麻雀·胸羽', 88441)
  b.lathe(
    [0, 0, 0],
    [
      [-0.043, 0.021],
      [-0.031, 0.043],
      [-0.013, 0.061],
      [0.009, 0.067],
      [0.026, 0.052],
      [0.036, 0.032],
      [0.038, 0.017],
    ],
    [0xcb9976, 0xf2d9b3, chest, 0xd4a274, brow, 0x814021],
    12,
    0,
    true,
    0.697
  )
  b.tri([0.064, 0.014, 0], [0.047, 0.021, -0.016], [0.053, -0.016, 0.002], throat)
  b.tri([0.064, 0.014, 0], [0.053, -0.016, 0.002], [0.047, 0.021, 0.016], throat)
  for (const s of [-1, 1]) {
    // 折翼压在腹羽上方，浅色横纹沿覆羽边缘走过两次。
    const rim: Point[] = [
      [0.021, 0.012, 0.041],
      [0.011, 0.023, 0.042],
      [-0.017, 0.026, 0.041],
      [-0.042, 0.022, 0.035],
      [-0.079, 0.012, 0.021],
      [-0.052, -0.007, 0.03],
      [-0.034, -0.017, 0.037],
      [-0.005, -0.019, 0.043],
      [0.016, -0.009, 0.043],
    ]
    const center: Point = [-0.019, 0.004, s * 0.052]
    for (let i = 0; i < rim.length; i++) {
      const [x, y, z] = rim[i],
        [u, v, w] = rim[(i + 1) % rim.length]
      b.tri([x, y, s * z], [u, v, s * w], center, i % 3 === 0 ? 0xab6d3e : 0x864723, 0.751, 0.841, 1.146)
    }
    for (let i = 0; i < 6; i++) {
      const t = i * 0.003
      b.tri(
        [0.004 - i * 0.008, 0.009 + t * 0.611, s * 0.049],
        [-0.003 - i * 0.008, 0.001 + t * 0.377, s * 0.053],
        [-0.018 - i * 0.009, 0.005 + t * 0.215, s * 0.047],
        i % 2 ? 0x704734 : 0xf9d9a1
      )
    }
  }
  const tail = new Workshop('麻雀·短尾', 679)
  for (let i = 0; i < 5; i++) {
    const z = (i - 2) * 0.009
    const feather: Point = [-0.077 + 0.006 * Math.abs(i - 2), 0.019 + 0.004 * Math.cos(i), z * 1.234]
    tail.quad(
      [0.011, 0.005, z - 0.005],
      [0.011, 0.007, z + 0.005],
      add(feather, [0, 0, 0.005]),
      add(feather, [0, 0, -0.006]),
      i % 2 ? black : throat
    )
    tail.tri(feather, add(feather, [0, 0.001, 0.005]), [0, 0.01, z], 0xc48e5a)
  }
  const tailbone = tail.finish().root
  tailbone.position.set(-0.047, 0.001, 0)
  const body = b.finish().root
  const { head, iris } = face(),
    left = wing(-1),
    right = wing(1)
  body.add(head, tailbone, left, right)
  return { body, head, iris, tailbone, left, right }
}

function feet() {
  const b = new Workshop('麻雀·足爪', 738)
  for (const s of [-1, 1]) {
    const z = s * 0.019
    b.rod([0, 0.045, z], [-0.012, 0.025, z], 0.005, 0x965132, 5, 0.004)
    b.rod([-0.012, 0.025, z], [0.008, 0.004, z], 0.004, 0xb97448, 5, 0.003)
    for (const t of [-1, 0, 1]) {
      b.rod([0.008, 0.004, z], [0.021 + 0.006 * (1 - Math.abs(t)), 0.001, z + 0.008 * t], 0.003, 0xb77343, 4, 0.001)
    }
    b.rod([0.008, 0.004, z], [-0.003, 0.001, z], 0.002, 0x8b562c, 4, 0.001)
  }
  return b.finish().root
}

function sparrow() {
  const root = new T.Group()
  root.name = '麦径·麻雀'
  const { body: chest, head, iris, tailbone, left, right } = body()
  const legs = feet()
  const shadow = new Workshop('麻雀·谷粒', 878)
  shadow.contact([0, 0.032, 0], 0.101, 0.061, 0.538)
  const ground = shadow.finish().root
  const bird = new T.Group()
  bird.name = '麦径·雀身'
  bird.add(chest, legs)
  bird.traverse((part) => {
    if (part instanceof T.Mesh && part.material instanceof T.MeshLambertMaterial) part.material.color.setScalar(1.45)
  })
  root.add(ground, bird)
  const fixed = new Workshop('麻雀·麦芒', 312)
  for (let i = 0; i < 11; i++) {
    const a = 2.411 * i
    const p: Point = [2.033 + 0.042 * Math.sin(a), 0.035, 19.238 + 0.026 * Math.cos(a)]
    fixed.rod(p, add(p, [0.011 * Math.cos(a), 0.001, 0.008 * Math.sin(a)]), 0.003, 0xf7c66c, 4, 0.001)
  }
  for (let i = 0; i < 53; i++) {
    const z = fixed.rand(18.688, 19.962)
    const x = fixed.rand(1.319, 2.533)
    if (Math.abs(x - 1.89) < 0.307 && Math.abs(z - 19.366) < 0.26) continue
    const r = fixed.rand(0.003, 0.019)
    fixed.tri(
      [x - r, 0.031, z],
      [x, 0.033, z + r * 0.56],
      [x + r, 0.031, z - 0.004],
      fixed.pick([0xbd8451, 0xd99054, 0xfac978, 0xffdd9b])
    )
  }
  root.add(fixed.finish().root)
  const first = (t: number) => clamp((t - 0.302) / 0.271)
  const second = (t: number) => clamp((t - 0.916) / 0.243)
  const ballistic = (a: number) => 4 * a * (1 - a)
  const pulse = (t: number, center: number, width: number) => Math.exp(-((t - center) ** 2) / (width * width))
  function update(t: number, departure: number) {
    const a = first(t),
      q = second(t)
    const leap = 0.087 * ballistic(a) + 0.073 * ballistic(q)
    const hit = pulse(t, 0.257, 0.081) + pulse(t, 0.614, 0.069) + pulse(t, 0.862, 0.077) + pulse(t, 1.196, 0.079)
    const peck = t > 1.3 ? pulse((t - 1.3) % 3.758, 0.761, 0.172) : 0
    const phase = t * 6.842
    const flight = clamp(departure / 0.692)
    const x = 1.542 + 0.214 * a + 0.206 * q + 0.423 * flight + flight * flight
    const z = 19.456 - 0.076 * a - 0.079 * q + 0.626 * flight * flight
    const floor = 0.019 + 0.011 * smooth(0.031, 0.833, q)
    const y = floor + leap + flight * 0.671 + 1.339 * flight * flight
    const air = ballistic(a) + ballistic(q)
    const fan = clamp(air * 0.373 + flight * 9)
    const upstroke = (0.421 + 0.66 * Math.cos(phase * 8)) * fan
    bird.position.set(x, y, z)
    bird.rotation.y = 0.439 + 0.081 * q + 0.082 * Math.cos(t * 2.18) - 0.783 * flight
    chest.position.y = 0.082 - 0.009 * hit - 0.019 * peck + 0.0016 * Math.sin(phase)
    chest.rotation.z = 0.061 * Math.cos(0.771 * phase) + 0.129 * air - 0.79 * peck + 0.51 * flight
    const glance = smooth(0.634, 0.761, t) - smooth(1.46, 1.68, t)
    head.rotation.set(
      0.148 * Math.sin(phase * 0.562),
      0.161 + 0.312 * Math.cos(t * 2.981) + 0.443 * glance,
      -0.083 * hit - 0.464 * peck + 0.061 * Math.cos(phase)
    )
    iris.scale.y = 1 - 0.961 * pulse(t % 3.591, 1.366, 0.05)
    tailbone.rotation.z = 0.146 * Math.sin(phase + 0.62) + 0.104 * hit + 0.231 * air
    const spread = 1.063 - 0.952 * fan
    left.rotation.set(upstroke, spread, -0.314 * air, 'YXZ')
    right.rotation.set(-upstroke, -spread, -0.314 * air, 'YXZ')
    const unfold = smooth(0.018, 0.291, fan)
    left.visible = right.visible = unfold > 0.016
    left.scale.setScalar(unfold)
    right.scale.setScalar(unfold)
    legs.scale.y = 1 - 0.181 * hit - 0.423 * peck
    legs.position.y = 0.021 * air + 0.023 * flight
    legs.rotation.z = -0.49 * air - 0.839 * flight
    ground.position.set(x, floor - 0.029, z)
    ground.visible = flight < 0.47
    ground.scale.set(1 + 0.291 * air, 1, 1 + 0.286 * air)
  }
  return { root, update }
}

/** 只在麦径最后一句出现。鹿仍用岛上拾月的骨骼、角饰和逆向足部约束。 */
export function visitors(low: boolean) {
  const root = new T.Group()
  root.name = '候车站·麦田来客'
  let stag: ReturnType<typeof createHart> | undefined
  let bird: ReturnType<typeof sparrow> | undefined
  let previous = '',
    start = -1,
    last = -1,
    flight = -1
  const look = (t: number, dt: number, night: number) => {
    stag?.update({
      time: 13 + t,
      dt,
      speed: 0,
      night,
      mode: t > 0.127 && t < 1.118 ? 'gaze' : 'graze',
      ground: earth,
    })
  }
  function update(wheat: string, time: number, dt: number, night: number) {
    if (wheat !== previous || time < last) {
      if (wheat === 'bird' && !bird) {
        bird = sparrow()
        root.add(bird.root)
      }
      if (wheat === 'deer') {
        if (!stag) {
          stag = createHart(low)
          stag.root.position.set(-2.914, earth(-2.914, 24.841), 24.841)
          stag.root.rotation.y = 0.126
          root.add(stag.root)
        }
        // 鹿从低头吃草开始，手动走完预备姿态，避免出现直立一帧。
        for (let i = -16; i < 0; i++) look(i * 0.094, 0.094, night)
      }
      if (previous === 'bird' && !wheat && time >= last) flight = time
      else {
        start = time
        flight = -1
      }
      previous = wheat
    }
    const t = time - start
    if (stag) {
      stag.root.visible = wheat === 'deer' && t < 2.439
      if (stag.root.visible) look(t, dt, night)
    }
    if (bird) {
      bird.root.visible = wheat === 'bird' || (flight >= 0 && time - flight < 0.692 && time >= flight)
      if (bird.root.visible) bird.update(t, flight < 0 ? 0 : time - flight)
    }
    last = time
  }
  return { root, update }
}
