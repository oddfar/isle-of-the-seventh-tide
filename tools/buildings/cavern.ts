import * as T from 'three'
import { Chamber } from '../../src/cavern/chamber'
import { firstStep, marks } from '../../src/cavern/layout'
import { generator, sent, startDrums, type Envelope } from '../../src/cavern/letters'
import { fresh } from '../../src/story/model'
import { say, type SceneID } from '../../src/story/dialogue'
import type { Point } from '../../src/buildings/workshop'
import type { XZ } from '../../src/engine/math'

const renderer = new T.WebGLRenderer({
  canvas: document.querySelector('#post')!,
  antialias: true,
  preserveDrawingBuffer: true,
})
renderer.setSize(window.innerWidth, window.innerHeight)
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFShadowMap
const hall = new Chamber(renderer)
const shipped: Envelope[] = ['cascade', 'rib', 'hold']
type Survey = [Point, Point, number, boolean?]
type Walk = [XZ, number, number, boolean?]
type Read = [SceneID, number, XZ, boolean?, Envelope?]
const poses: Record<string, Survey | Walk | Read> = {
  洞中邮局: [[28.713, 5.698, -8.433], [32, 4.827, -22.853], 38],
  洞中邮局暗: [[28.713, 5.698, -8.433], [32, 4.827, -22.853], 38, false],
  邮局水影: [[30.121, 2.078, -1.413], [31.78, 4.437, -23.9], 41, false],
  邮局归途: [[33.463, 6.527, -37.472], [32, 4.648, -24.12], 42],
  邮局身后: [[32, -29.616], Math.PI, 0.17],
  邮局近门: [[32, -18.751], 0, 0.158],
  邮局入室: [[32, -21.356], 0, 0.128],
  邮局柜台: [marks.mailwoman, 0, 0.107],
  邮局投信: [marks.now, 0, 0.159],
  邮局地图: [[29.358, 4.182, -23.917], [27.119, 4.387, -24.561], 41],
  机房门: [[55.512, -2.337], 0, 0.189, false],
  发电后: [[55.512, -2.337], 0, 0.189],
  实景机房: ['dynamo', 1.31, marks.dynamo, false],
  实景阿沅: ['mailwoman', 1.73, marks.mailwoman],
  实景递信: ['receipt', 0.953, marks.mailwoman],
  实景抵达: ['receipt', 1.723, marks.mailwoman],
  实景潮前: ['stampBefore', 0.521, marks.before, true, 'cascade'],
  实景小花: ['stampBefore', 2.465, marks.before, true, 'cascade'],
  实景今夕: ['stampNow', 1.196, marks.now, true, 'rib'],
  实景汤面: ['stampNow', 2.183, marks.now, true, 'rib'],
  实景潮后: ['stampAfter', 0.481, marks.after, true, 'hold'],
  邮局结局: ['postWin', 1.921, marks.mailwoman],
  邮局远眺: ['postWin', 7.967, marks.mailwoman],
}
let timer = 1
function draw(pose: Survey | Walk | Read) {
  const data = fresh()
  const anchor = firstStep()
  const item = typeof pose[0] === 'string' ? (pose as Read) : undefined
  const walk = !item && typeof pose[1] === 'number' ? (pose as Walk) : undefined
  const point = item?.[2] ?? walk?.[0] ?? marks.up
  const facing = walk?.[1] ?? 0
  Object.assign(anchor, { x: point[0], z: point[1], facing, heading: facing, pitch: walk?.[2] ?? 0.154 })
  data.run.below = { anchor, drum: startDrums() }
  const power = pose[3] !== false
  if (power) data.memory.once.push(generator)
  hall.clearSurvey()
  hall.release()
  hall.sync(data, true)
  hall.update(timer, 1 / 60)
  if (item?.[4]) data.memory.once.push(sent(item[4]))
  else if (power) for (const id of shipped) data.memory.once.push(sent(id))
  hall.sync(data, false)
  const elapsed = item?.[1] ?? 2.43
  if (item)
    hall.show(
      item[0],
      say(item[0] === 'mailwoman' ? '阿沅' : '海风', '', item[0] === 'receipt' ? 'deliver' : 'talk'),
      0
    )
  else if (!walk) {
    const [eye, aim, fov] = pose as Survey
    hall.survey(eye, aim, fov)
  }
  hall.update(timer + 0.032, 1 / 60)
  hall.update(timer + 0.032 + elapsed, elapsed, item?.[0] === 'postWin' ? elapsed : 0)
  timer += elapsed + 0.3
  return [renderer.info.render.calls, renderer.info.render.triangles]
}
function render(name: string) {
  return draw(poses[name])
}
Object.assign(window, { render, draw, poses, hall, renderer })
render('洞中邮局')
