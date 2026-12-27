import * as T from 'three'
import { createActor } from '../actors'
import type { Island } from './island'
import { smooth } from '../engine/math'

/** 另一个时间里的脸在单独的三维场景中绘制。只有查看倒影时才分配这两张纹理。 */
export class TidalMirror {
  private static views = new WeakMap<Island, TidalMirror>()
  /** 湖边交谈和结局共用同一对离屏纹理，重看时也不重复分配。 */
  static forScene(w: Island) {
    let mirror = this.views.get(w)
    if (!mirror) {
      mirror = new TidalMirror(w)
      this.views.set(w, mirror)
    }
    return mirror
  }
  private scene = new T.Scene()
  private eye = new T.PerspectiveCamera(39, 1, 0.04, 4)
  private young = createActor('hero')
  private old = createActor('granny')
  private a = new T.WebGLRenderTarget(680, 680, { samples: 2 })
  private b = new T.WebGLRenderTarget(680, 680, { samples: 2 })
  private last = -10
  constructor(private w: Island) {
    const key = new T.DirectionalLight('#fff0cb', 2.08)
    key.position.set(-1.6, 2.4, -1.7)
    this.scene.add(key, new T.HemisphereLight('#e5f7ff', '#b3ccf6', 2.16), this.young.root, this.old.root)
    const u = w.sky.water.uniforms
    u.firstFace.value = this.a.texture
    u.laterFace.value = this.b.texture
    this.a.texture.name = '湖里的许汐'
    this.b.texture.name = '湖中另一个人'
  }
  render(time: number, dt: number, t: number, line: number, onlyOld: boolean, capeGiven = false) {
    const { renderer, sky } = this.w
    const u = sky.water.uniforms
    const f = onlyOld ? 1 : line === 0 ? 0 : line === 1 ? smooth(0.14, 1.38, t) : 1
    u.memory.value.set(1, f, line === 1 ? smooth(0.08, 0.47, t) * (1 - smooth(0.68, 1.83, t)) : 0)
    u.pixelSize.value.set(renderer.domElement.width, renderer.domElement.height)
    if (time - this.last < 1 / 34) return
    this.last = time
    const prev = renderer.getRenderTarget(),
      clear = renderer.getClearColor(new T.Color()),
      alpha = renderer.getClearAlpha()
    const oldShadow = renderer.shadowMap.enabled
    renderer.shadowMap.enabled = false
    renderer.setClearColor(0, 0)
    const pose = { dt: Math.max(0.02, dt), time, speed: 0, turn: 0, vy: 0, airborne: false, night: 0 }
    const draw = (elder: boolean) => {
      this.young.root.visible = !elder
      this.old.root.visible = elder
      const h = elder ? 1.26 : 1.415
      const who = elder ? this.old : this.young
      who.update({
        ...pose,
        action: elder ? 'reveal' : undefined,
        homeCape: !elder && capeGiven ? 1 : 0,
        expression: elder ? 'sad' : 'surprise',
      })
      who.root.rotation.y = Math.sin(time * 0.59) * 0.085
      this.eye.position.set(0, h + 0.062, -1.07)
      this.eye.lookAt(0, h, 0)
      renderer.setRenderTarget(elder ? this.b : this.a)
      renderer.render(this.scene, this.eye)
    }
    try {
      if (f < 1) draw(false)
      if (f > 0.001 || line === 0) draw(true)
    } finally {
      renderer.setRenderTarget(prev)
      renderer.setClearColor(clear, alpha)
      renderer.shadowMap.enabled = oldShadow
    }
  }
}
