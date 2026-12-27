import * as T from 'three'
import { cottage } from '../../src/buildings/cottage'
import { boat, pier } from '../../src/buildings/marine'
import { lighthouse } from '../../src/buildings/lighthouse'
import { shrine } from '../../src/buildings/shrine'
import { stall } from '../../src/buildings/stall'
import { wreck } from '../../src/buildings/wreck'
import { windmill } from '../../src/buildings/windmill'
import { shed } from '../../src/buildings/shed'
import type { Building, Point } from '../../src/buildings/workshop'

const renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
renderer.setSize(window.innerWidth, window.innerHeight)
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFShadowMap
document.body.appendChild(renderer.domElement)
const scene = new T.Scene()
const sun = new T.DirectionalLight(0xfff1d2, 2.2)
const sky = new T.HemisphereLight(0xfffaff, 0xb6cbff, 1.7)
sun.position.set(-12, 17.6, 8.4)
sun.castShadow = true
sun.shadow.mapSize.set(2048, 2048)
sun.shadow.normalBias = 0.016
sun.shadow.bias = -0.00015
Object.assign(sun.shadow.camera, { left: -13, right: 13, bottom: -13, top: 13, far: 56 })
sun.shadow.camera.updateProjectionMatrix()
scene.add(sky, sun)
const camera = new T.PerspectiveCamera(42, innerWidth / innerHeight, 0.035, 230)
const floor = new T.Mesh(new T.PlaneGeometry(185, 185), new T.MeshLambertMaterial({ color: 0xbacf6c }))
floor.rotation.x = -Math.PI / 2
floor.receiveShadow = true
scene.add(floor)
type Pose = [string, Point, Point, number, number?, number?]
const poses: Record<string, Pose> = {
  栈桥: ['pier', [2.474, 3.269, 7.044], [-5, -0.07, 0], 38, 0, -0.76],
  栈桥侧: ['pier', [-7.518, 1.331, 8.688], [-5, -0.071, 0], 39, 0, -0.76],
  桥上: ['pier', [1.672, 1.841, 0], [-4.629, 0.027, 0], 52, 0, -0.76],
  小船: ['boat', [3.927, 1.796, -3.428], [0, 0.259, 0], 33, 0, -0.002],
  船侧: ['boat', [4.858, 0.522, -0.481], [0, 0.261, 0], 33, 0, -0.002],
  船尾: ['boat', [-2.114, 3.105, 3.146], [0, 0.189, 0], 43, 0, -0.002],
  小港: ['harbor', [5.813, 2.339, 8.867], [-4.992, -0.133, 0], 29, 0, -0.76],
  小港夜: ['harbor', [5.813, 2.339, 8.867], [-4.992, -0.133, 0], 29, 1, -0.76],
  首景测试: ['cottage', [16.12, 0.62, 18.59], [0, 2.627, 0], 31],
  灯塔: ['lighthouse', [6.8, 2.71, 23.89], [0, 7.873, 0], 41],
  灯塔夜: ['lighthouse', [-11.4, 3.975, 27.1], [0, 8.31, 0], 42, 1],
  塔门: ['lighthouse', [2.4, 1.77, 7.25], [0, 1.492, 0], 44],
  灯芯: ['lighthouse', [3.7, 14.37, 6.46], [0, 13.126, 0], 47, 1],
  远塔: ['lighthouse', [14.2, 1.74, 56.9], [0, 8.31, 0], 48],
  潮祠: ['shrine', [3.43, 2.1, 6.96], [0, 1.81, 0], 32],
  潮祠夜: ['shrine', [-2.41, 1.604, 6.27], [0, 1.837, 0], 38, 1],
  祭台: ['shrine', [0.61, 1.623, 3.438], [0, 1.367, 0], 41],
  祠顶: ['shrine', [4.9, 5.54, -3.917], [0, 2.107, 0], 39],
  鱼摊: ['stall', [3.486, 1.955, 6.671], [0, 1.43, 0], 34],
  鱼摊夜: ['stall', [-3.165, 1.65, 6.65], [0, 1.384, 0], 34, 1],
  摊前: ['stall', [0.608, 1.701, 3.583], [0, 1.414, 0.992], 55],
  摊后: ['stall', [-3.879, 3.764, -4.985], [0, 1.637, 0], 39],
  折桅: ['wreck', [10.513, 4.538, -6.144], [0, 2.857, 0], 38],
  船首: ['wreck', [2.876, 2.355, -10.792], [0, 2.416, -0.721], 48],
  日记近景: ['wreck', [0.539, 1.786, -0.222], [-0.791, 0.704, 0.43], 39],
  日记远景: ['wreck', [3.046, 1.614, 0.431], [-0.796, 0.793, 0.274], 48],
  取走船板: ['wreck', [1.046, 1.613, 0.19], [-0.785, 0.743, 0.375], 46],
  取走杨梅: ['stall', [0.611, 1.699, 3.582], [0, 1.414, 0.992], 55],
  修灯之后: ['lighthouse', [-11.4, 3.975, 27.1], [0, 8.31, 0], 42, 1],
  破口: ['wreck', [4.261, 1.592, -0.627], [0, 1.021, 0], 49],
  折桅背侧: ['wreck', [-11.838, 5.436, 7.762], [0, 2.799, 0], 34],
  破船俯视: ['wreck', [8.026, 12.62, 3.814], [0, 1.114, 0], 42],
  磨坊: ['windmill', [8.294, 2.894, 17.337], [0, 5.331, 0], 38],
  风车翼: ['windmill', [-4.25, 6.218, 11.263], [0, 6.392, 0], 48],
  磨坊门: ['windmill', [2.361, 1.581, 7.596], [0, 1.624, 1.873], 40],
  磨坊夕: ['windmill', [-9.876, 2.044, 15.621], [0, 5.384, 0], 39, 1],
  磨坊背: ['windmill', [6.68, 6.742, -13.21], [0, 5.48, 0], 48],
  柴棚: ['shed', [2.378, 1.616, 4.886], [0, 1.197, 0], 34],
  斧头: ['shed', [1.712, 1.398, 2.152], [0.621, 0.773, 0.52], 50],
  柴棚侧: ['shed', [-4.25, 2.72, 1.39], [0, 1.196, 0], 41],
  柴棚后: ['shed', [2.611, 3.114, -3.265], [0, 1.146, 0], 43],
  正面: ['cottage', [6.8, 2.66, 14.15], [0, 2.714, 0], 32],
  侧景: ['cottage', [10.47, 5.86, 10.1], [0, 2.714, 0], 34],
  反侧: ['cottage', [-10.47, 5.86, 10.1], [0, 2.714, 0], 34],
  门前: ['cottage', [1.32, 1.74, 9.16], [0.34, 1.61, 2.82], 49],
  黄昏: ['cottage', [6.8, 2.66, 14.15], [0, 2.714, 0], 32, 1],
  远景: ['cottage', [4.1, 0.43, 26.58], [0, 2.714, 0], 48],
  背景: ['cottage', [6.17, 7.98, -14.23], [0, 2.714, 0], 34],
  屋内: ['cottage', [0, 1.612, 2.633], [0, 1.321, -1.11], 65],
  屋内夜: ['cottage', [0, 1.612, 2.633], [0, 1.321, -1.11], 65, 1],
  床边: ['cottage', [-0.62, 1.548, 0.346], [-2.7, 0.992, -1.433], 53],
  处方: ['cottage', [1.774, 2.003, 0.61], [2.431, 0.955, 0.413], 36],
  针线盒: ['cottage', [-2.326, 1.337, 1.078], [-3.187, 0.927, 0.778], 42],
  记年: ['cottage', [-2.248, 1.527, -1.237], [-3.711, 1.51, -1.544], 42],
  缝线: ['cottage', [-1.76, 2.14, -0.983], [-2.167, 0.799, -1.571], 43],
  塔门修复: ['lighthouse', [-1.52, 1.738, 5.878], [-0.284, 1.441, 1.93], 49, 1],
  塔门标识: ['lighthouse', [-1.752, 1.737, 4.114], [-1.42, 1.444, 1.97], 41],
  药桌: ['cottage', [0.765, 1.554, 0.519], [2.523, 1.35, 0.356], 55],
  屋顶: ['cottage', [-6.289, 12.02, 10.467], [0, 3.018, 0], 39],
}
function model(kind: string): Building {
  if (kind === 'boat') return boat()
  if (kind === 'pier') return pier()
  if (kind === 'harbor') {
    const p = pier(),
      s = boat()
    s.root.position.set(-11.1, -0.76, 0)
    p.root.add(s.root)
    const update = p.update
    p.update = (t, n) => {
      update?.(t, n)
      s.update?.(t, n)
    }
    return p
  }
  if (kind === 'lighthouse') return lighthouse()
  if (kind === 'shrine') return shrine()
  if (kind === 'stall') return stall()
  if (kind === 'wreck') return wreck()
  if (kind === 'windmill') return windmill()
  if (kind === 'shed') return shed()
  if (kind === 'cottage') return cottage()
  throw new Error(kind)
}
const cache = new Map<string, Building>()
function render(name: string) {
  const [kind, eye, aim, fov, n = 0, y = 0] = poses[name]
  for (const v of cache.values()) v.root.visible = false
  let asset = cache.get(kind)
  if (!asset) {
    asset = model(kind)
    scene.add(asset.root)
    cache.set(kind, asset)
  }
  asset.root.visible = true
  camera.position.set(...eye)
  camera.lookAt(...aim)
  camera.fov = fov
  camera.updateProjectionMatrix()
  floor.position.y = y
  floor.material.color.setHex(y < 0 ? 0x36b8c5 : 0xb1cd58)
  scene.background = new T.Color(n ? 0x1c3455 : 0x72c9fc)
  scene.fog = new T.FogExp2(scene.background, n ? 0.015 : 0.008)
  sky.color.setHex(n ? 0x94a9ec : 0xfffaff)
  sky.groundColor.setHex(n ? 0x636493 : 0xb6cbff)
  sky.intensity = n ? 0.754 : 1.7
  sun.color.setHex(n ? 0x8ac6ff : 0xfff1d2)
  sun.intensity = n ? 1.038 : 2.2
  asset.root.userData.repaired = name === '修灯之后' || name === '塔门修复'
  asset.root.userData.boardTaken = name === '取走船板'
  asset.root.userData.berriesTaken = name === '取走杨梅'
  asset.update?.(1.43, n)
  renderer.render(scene, camera)
  return [renderer.info.render.calls, renderer.info.render.triangles]
}
Object.assign(window, { render, poses })
render(location.hash.slice(1) ? decodeURIComponent(location.hash.slice(1)) : '正面')
