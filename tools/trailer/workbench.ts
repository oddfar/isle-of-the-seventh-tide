import * as T from 'three'
import { createActor } from '../../src/actors'
import type { Island } from '../../src/world/island'
import { mix, smooth } from '../../src/engine/math'

/** 仅摄制构建动态导入这个展台。与游戏共用人物造型、关节、动作和渲染器。 */
export function createWorkbench(w: Island) {
  const renderer = w.renderer
  const scene = new T.Scene()
  const actor = createActor('hero')
  const camera = new T.PerspectiveCamera(36, 9 / 16, 0.04, 24)
  const cold = new T.Color('#10283b')
  scene.background = cold
  const sun = new T.DirectionalLight('#fff0d6', 2.24)
  sun.position.set(-5.4, 6.6, -4.8)
  const back = new T.DirectionalLight('#a9edff', 2.11)
  back.position.set(1, 3.8, 5.4)
  scene.add(new T.HemisphereLight('#fffaf5', '#aeb9ce', 1.72), sun, back, actor.root)
  const fill = new T.MeshBasicMaterial({
    color: '#14384d',
    polygonOffset: true,
    polygonOffsetFactor: 2,
    polygonOffsetUnits: 3,
  })
  const wire = new T.MeshBasicMaterial({
    color: '#78e5e1',
    wireframe: true,
    opacity: 0.38,
    transparent: true,
    depthWrite: false,
  })
  const rings = new T.Group()
  for (const [a, b, color] of [
    [0, 0.78, '#183b4e'],
    [0.772, 0.779, '#a5e1ce'],
    [0.724, 0.728, '#51868c'],
    [0.48, 0.484, '#38667b'],
    [0.818, 0.822, '#376175'],
  ] as const) {
    const r = new T.Mesh(new T.RingGeometry(a, b, 144), new T.MeshBasicMaterial({ color, side: T.DoubleSide }))
    r.position.y = a === 0 ? -0.007 : -0.005
    r.rotation.x = -Math.PI * 0.5
    rings.add(r)
  }
  for (let i = 0; i < 48; i++) {
    const a = (2 * Math.PI * i) / 48
    const dial = new T.Mesh(
      new T.PlaneGeometry(0.004, i % 4 ? 0.031 : 0.06),
      new T.MeshBasicMaterial({ color: i % 4 ? '#51818c' : '#d6b579', side: T.DoubleSide })
    )
    dial.position.set(0.691 * Math.sin(a), -0.004, 0.691 * Math.cos(a))
    dial.rotation.set(-Math.PI * 0.5, -a, 0, 'YXZ')
    rings.add(dial)
  }
  scene.add(rings)
  const points = [
    '头部',
    '腰椎',
    '骨盆',
    '左髋',
    '左膝',
    '左踝',
    '右髋',
    '右膝',
    '右踝',
    '左肩',
    '左肘',
    '左腕',
    '右肩',
    '右肘',
    '右腕',
  ]
  const bones = points.map((name) => actor.root.getObjectByName(name)!)
  const v = new T.Vector3()
  const size = new T.Vector2()
  function model(t: number, dt: number) {
    const reveal = smooth(0.82, 3.3, t)
    const closer = smooth(3.2, 5.68, t)
    const distance = mix(4.41, 3.93, smooth(0, 3.4, t)) - 1.89 * closer
    const angle = mix(-1.35, 0.392, smooth(0, 4.91, t))
    camera.position.set(distance * Math.sin(angle), 1.37 + 0.074 * Math.cos(t * 1.17), -distance * Math.cos(angle))
    camera.lookAt(0, 0.866 + 0.427 * closer, 0)
    const speed = mix(2.85, 5.57, smooth(0.3, 1.27, t)) * (1 - smooth(2.46, 3.36, t))
    actor.update({
      time: 1.75 + t,
      dt,
      speed,
      turn: 0,
      night: 0.01,
      airborne: false,
      vy: 0,
      action: t >= 3.37 ? 'portraitHeart' : undefined,
      actionTime: Math.max(t - 3.37, 0),
      expression: 'smile',
      lookYaw: -0.183 * closer,
    })
    camera.updateMatrixWorld()
    scene.updateMatrixWorld()
    const pos = bones.map((b) => {
      b.getWorldPosition(v).project(camera)
      return [v.x * 0.5 + 0.5, 0.5 - v.y * 0.5]
    })
    renderer.render(scene, camera)
    if (reveal < 1) {
      const prev = renderer.autoClear
      renderer.getSize(size)
      try {
        renderer.setScissor(0, 0, Math.ceil(size.x * (1 - reveal)), size.y)
        renderer.setScissorTest(true)
        rings.visible = false
        scene.overrideMaterial = fill
        renderer.render(scene, camera)
        scene.overrideMaterial = wire
        scene.background = null
        renderer.autoClear = false
        renderer.render(scene, camera)
      } finally {
        renderer.setScissorTest(false)
        renderer.setScissor(0, 0, size.x, size.y)
        scene.background = cold
        scene.overrideMaterial = null
        renderer.autoClear = prev
        rings.visible = true
      }
    }
    return { reveal, pos }
  }

  const floor = w.scene.getObjectByName('海岸与林间小径') as T.Mesh
  const lines = new T.Mesh(
    floor.geometry,
    new T.MeshBasicMaterial({
      color: '#78ccca',
      wireframe: true,
      opacity: 0.43,
      transparent: true,
      depthWrite: false,
    })
  )
  /** 用同一机位分别绘制岸线、建筑和植物。保留真实水面和能见度。 */
  function layers(t: number) {
    const hidden = new Map<T.Object3D, boolean>()
    const hide = (node: T.Object3D) => {
      if (!hidden.has(node)) hidden.set(node, node.visible)
      node.visible = false
    }
    const material = floor.material
    const cut = smooth(0.19, 1.12, t)
    try {
      if (t < 1.6) {
        for (const entry of w.built.values()) hide(entry.root)
        hide(w.air.root)
      }
      if (t < 2.79) {
        hide(w.flora.root)
        hide(w.wildlife.root)
        hide(w.hart.root)
      }
      if (t < 3.68) {
        hide(w.props.root)
        hide(w.cast.root)
        hide(w.birds.root)
        hide(w.hero.root)
        hide(w.shadow.mesh)
      }
      renderer.render(w.scene, w.camera)
      if (cut < 1) {
        renderer.getSize(size)
        renderer.setScissor(0, Math.floor(size.y * cut), size.x, Math.ceil(size.y * (1 - cut)))
        renderer.setScissorTest(true)
        floor.material = fill
        w.scene.add(lines)
        renderer.render(w.scene, w.camera)
      }
    } finally {
      renderer.setScissorTest(false)
      renderer.getSize(size)
      renderer.setScissor(0, 0, size.x, size.y)
      floor.material = material
      for (const [node, vis] of hidden) node.visible = vis
      lines.removeFromParent()
    }
  }
  return { model, layers }
}
