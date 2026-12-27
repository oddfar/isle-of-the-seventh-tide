import * as T from 'three'
import { clamp, mix, smooth } from '../../engine/math'

/** 天际亮度随方向改变。山口、远海、轨道末端共用同一片晚霞，远处轮廓逐渐消融。 */
export const airGLSL = /* glsl */ `
uniform vec3 rideHorizon;
uniform vec3 rideMiddle;
uniform vec3 rideDisk;
uniform float rideTwilight;
uniform float rideDark;
vec3 railAir(vec3 viewDirection) {
  vec3 air=mix(rideHorizon,rideMiddle,smoothstep(.0,.306,viewDirection.y));
  float d=distance(viewDirection,rideDisk);
  air+=vec3(.39,.17,.025)*exp(-d*1.5)*rideTwilight;
  air+=mix(vec3(1.,.96,.69),vec3(.78,.93,1.),rideDark)*exp(-d*4.8)*.29*(1.-rideDark);
  air+=vec3(.27,.53,.78)*exp(-d*10.4)*rideDark;
  return air;
}`

const fog = /* glsl */ `
#if defined(USE_FOG) && defined(FOG_EXP2)
  float reach=length(railVector);
  vec3 haze=fogColor;
  if(reach>88.){
    vec3 aerial=railAir(railVector/reach);
    float ridge=smoothstep(88.,391.,reach);
    haze=mix(haze,aerial,ridge);
  }
  float depth=reach*fogDensity;
  float veil=1.-exp(-depth*depth);
  gl_FragColor.rgb=mix(gl_FragColor.rgb,haze,veil);
#else
  #include <fog_fragment>
#endif
`

const sun = new T.Vector3(0.73, 0.18, 0.54).normalize()
const moon = new T.Vector3(0.23, 0.303, 0.96).normalize()

export class RideAir {
  readonly uniforms = {
    rideHorizon: { value: new T.Vector3() },
    rideMiddle: { value: new T.Vector3() },
    rideDisk: { value: new T.Vector3() },
    rideTwilight: { value: 0 },
    rideDark: { value: 0 },
  }
  private first = -1
  update(night: number, distance: number) {
    // 行程在进站前和停车后仍可能继续播放，颜色只从里程与当前夜色计算。
    const phase =
      night <= 0
        ? mix(0.398, 0.51, smooth(0, 177, distance))
        : night >= 1
          ? 0.956
          : 0.51 + 0.427 * (0.5 - Math.sin(Math.asin(clamp(1 - 2 * night, -1, 1)) / 3))
    if (Math.abs(this.first - phase) < 0.00004) return
    this.first = phase
    const twilight = smooth(0.04, 0.5, phase) * (1 - smooth(0.5, 0.8, phase))
    const dark = smooth(0.49, 0.95, phase)
    const u = this.uniforms
    u.rideTwilight.value = twilight
    u.rideDark.value = dark
    u.rideDisk.value.copy(sun).lerp(moon, night).normalize()
    const c = (v: number, s: number, n: number) => mix(mix(v, s, twilight), n, dark)
    u.rideHorizon.value.set(c(0.74, 1, 0.116), c(0.884, 0.762, 0.181), c(0.996, 0.544, 0.314))
    u.rideMiddle.value.set(c(0.29, 0.791, 0.04), c(0.666, 0.506, 0.074), c(0.975, 0.578, 0.166))
  }
  apply(mat: T.Material) {
    const compile = mat.onBeforeCompile
    const key = mat.customProgramCacheKey() + '-归途霞光-1'
    mat.customProgramCacheKey = () => key
    mat.onBeforeCompile = (shader, renderer) => {
      compile.call(mat, shader, renderer)
      Object.assign(shader.uniforms, this.uniforms)
      // 多重采样时选用三角形内的插值点，极细的远枝和护栏不会在轮廓外推中留下黑点。
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <color_pars_vertex>',
          T.ShaderChunk.color_pars_vertex.replace('varying vec4 vColor', 'centroid varying vec4 vColor')
        )
        .replace('#include <fog_pars_vertex>', '#include <fog_pars_vertex>\ncentroid varying vec3 railVector;')
        .replace('#include <fog_vertex>', '#include <fog_vertex>\nrailVector=mvPosition.xyz * mat3(viewMatrix);')
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <color_pars_fragment>',
          T.ShaderChunk.color_pars_fragment.replace('varying vec4 vColor', 'centroid varying vec4 vColor')
        )
        .replace(
          '#include <fog_pars_fragment>',
          '#include <fog_pars_fragment>\ncentroid varying vec3 railVector;\n' + airGLSL
        )
        .replace('#include <fog_fragment>', fog)
    }
  }
}
