import * as T from 'three'

/** 只在视点或视线有明显变化时重排实例，向四周多留一圈，镜头微动时不会闪烁。 */
export class PlantView {
  private on = false
  private readonly frustum = new T.Frustum()
  private readonly viewProjection = new T.Matrix4()
  private readonly cameraPos = new T.Vector3()
  private readonly cameraRot = new T.Quaternion()
  private readonly sphere = new T.Sphere()
  private readonly pos = new T.Vector3()
  private readonly rot = new T.Quaternion()
  private horizontal = 0
  private vertical = 0

  refresh(camera?: T.Camera) {
    if (!camera) {
      const was = this.on
      this.on = false
      return was
    }
    camera.updateWorldMatrix(true, false)
    this.pos.setFromMatrixPosition(camera.matrixWorld)
    this.rot.setFromRotationMatrix(camera.matrixWorld)
    const p = camera.projectionMatrix.elements
    // 半米平移、约五度旋转或视角变化时再更新，快速摇镜或回溯会在当帧生效。
    if (
      this.on &&
      this.pos.distanceToSquared(this.cameraPos) < 0.25 &&
      Math.abs(this.rot.dot(this.cameraRot)) > 0.999 &&
      Math.abs(p[0] - this.horizontal) < Math.abs(this.horizontal) * 0.024 &&
      Math.abs(p[5] - this.vertical) < Math.abs(this.vertical) * 0.024
    )
      return false
    this.on = true
    this.horizontal = p[0]
    this.vertical = p[5]
    this.cameraRot.copy(this.rot)
    this.cameraPos.copy(this.pos)
    this.viewProjection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    this.frustum.setFromProjectionMatrix(this.viewProjection, camera.coordinateSystem)
    return true
  }

  visible(x: number, y: number, z: number, radius: number) {
    if (!this.on) return true
    const s = this.sphere
    s.center.set(x, y, z)
    // 余量包含上面的平移、旋转、焦距变化以及枝叶摆动，按距镜头距离自动增大。
    s.radius = radius + 0.76 + 0.134 * s.center.distanceTo(this.cameraPos)
    return this.frustum.intersectsSphere(s)
  }
}

/** 等级 0 用于地表小草，1 用于树冠与灌木，2 用于风铃。风铃允许玩家凑近端详。 */
export function clearSight(
  material: T.Material,
  focus: T.IUniform<T.Vector3>,
  level: 0 | 1 | 2,
  program: string,
  bell?: T.IUniform<T.Vector3>
) {
  const prior = material.onBeforeCompile
  const isBell = level === 2
  material.alphaToCoverage = true
  material.onBeforeCompile = (shader, renderer) => {
    prior.call(material, shader, renderer)
    Object.assign(shader.uniforms, {
      plantFocus: focus,
      // 上下文可能在第一次编译的过程中被系统收回。恢复后由渲染器重新检查。
      plantMSAA: { value: renderer.getContextAttributes()?.antialias ?? false },
      plantLevel: { value: level },
    })
    if (bell) shader.uniforms.bellAnchor = bell
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nuniform vec3 plantFocus;\nuniform bool plantMSAA;\nuniform float plantLevel;\n' +
          (isBell
            ? 'const float vCluster = -1.; uniform vec3 bellAnchor;'
            : 'varying float vCluster; const vec3 bellAnchor = vec3(0.);')
      )
      // 用实际透视射线求它到角色躯干的最近距离，近处树叶在裙边收窄、在发带高度让开。
      // 只处理镜头和角色之间的枝叶；角色身后的树林保持完整。
      .replace(
        '#include <clipping_planes_fragment>',
        `
        #include <clipping_planes_fragment>
        float foliageAlpha = 1.;
        bool plantTall = plantLevel > .5;
        bool isBell = plantLevel > 1.5;
        vec3 base = (viewMatrix * vec4(plantFocus, 1.)).xyz;
        if (isBell || (vCluster >= 0. && vCluster < .999) || vViewPosition.z < -base.z + 2.74) {
          vec3 ray = -normalize(vViewPosition);
          vec3 up = viewMatrix[1].xyz;
          vec3 lower = base + up * (plantTall ? .27 : .97);
          vec3 axis = up * (plantTall ? 1.22 : .54);
          vec3 start = cross(ray, lower);
          vec3 extent = cross(ray, axis);
          float fraction = clamp(-dot(start,extent) / max(.0001,dot(extent,extent)), 0., 1.);
          vec3 gap = start + fraction * extent;
          float d2 = dot(gap,gap);
          float front = dot(lower + fraction * axis + vViewPosition, ray);
          float r = plantTall ? mix(.19,.31,smoothstep(.15,.55,fraction)) : mix(.28,.65,fraction);
          float radius = 1. - smoothstep(r*r, (r+.09)*(r+.09), d2);
          float keep = 1. - radius * smoothstep(-.068,.022,front);
          keep *= plantTall ? smoothstep(.84,1.13,vViewPosition.z) : smoothstep(.39,.73,vViewPosition.z);
          if (vCluster >= 0. && plantTall) keep = min(keep, vCluster);
          if (isBell) {
            // 布条、铜舌和绳结同起同落，绝不在空中单独留下半截。
            vec3 eye = cameraPosition - plantFocus - vec3(0.,1.31,0.);
            vec3 q = bellAnchor - plantFocus - vec3(0.,1.31,0.);
            float u = clamp(dot(q,eye) / max(.05, dot(eye,eye)),0.,1.);
            keep = smoothstep(.67,.84,length(q-eye*u));
          }
          if (keep < .999) {
            if (keep < .17) discard;
            if (plantMSAA) {
              foliageAlpha = keep;
            } else {
              float pattern = fract(52.982 * fract(dot(gl_FragCoord.xy, vec2(.06711056,.00583715))));
              if (pattern >= keep) discard;
            }
          }
        }
      `
      )
      .replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.a *= foliageAlpha;')
  }
  material.customProgramCacheKey = () => program
}
