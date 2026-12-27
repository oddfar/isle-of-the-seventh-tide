import * as T from 'three'
import { createStationTrain } from './afterstation/train'
import { field, ground } from './afterstation/field'
import { hall } from './afterstation/hall'
import { halt } from './afterstation/platform'
import { mementos } from './afterstation/mementos'
import { seatDetails, teaReceipt } from './afterstation/sundries'
import { trackZ } from './rail/shared'
import { visitors } from './afterstation/visitors'
import { type Station, clamp, places } from './afterstation/shared'

/**
 * 番外自由走动用的归乡站。原结局过场仍单独加载。
 * 轨心 z=-3，列车沿 +X 出发。角色与列车留在原点，站台在发车后向 -X 平移。
 * 门、窗、行程直接取自根节点 userData。停靠期间的碰撞以世界坐标给出。
 */
export function createAfterStation(low: boolean): Station {
  const root = new T.Group()
  root.name = '归乡站·末班车'
  const stop = new T.Group()
  stop.name = '归乡站·沿途地景'
  const train = createStationTrain(low)
  const platform = halt(),
    meadow = field(low),
    building = hall(low)
  const memories = mementos()
  const receipt = teaReceipt()
  const passenger = new T.Group()
  passenger.name = '七号车的乘客'
  passenger.position.z = trackZ
  const baggage = seatDetails(passenger)
  const fieldLife = visitors(low)
  stop.add(platform.root, meadow.root, building.root, memories.root, receipt.root, fieldLife.root)
  root.add(stop, train.root, passenger)
  const data = root.userData
  data.distance = 0
  data.windowOpen = 0
  data.doorOpen = 1
  let previous = 0
  function update(time: number, dt: number, night: number) {
    const meters = Number.isFinite(data.distance) ? Math.min(1080, Math.max(0, data.distance)) : 0
    const speed = Math.min(
      20,
      Math.max(0, Number.isFinite(data.speed) ? data.speed : dt > 0 ? (meters - previous) / dt : 0)
    )
    const door = Number.isFinite(data.doorOpen) ? clamp(data.doorOpen) : 1
    const pane = Number.isFinite(data.windowOpen) ? clamp(data.windowOpen) : 0
    previous = meters
    stop.position.x = -meters
    // 车尾外拍机位会朝后旋转，先让最远端的钢轨完全隐入雾中再卸下月台。
    stop.visible = meters < 709
    building.root.visible = meadow.root.visible = meters < 559
    memories.root.visible = meters < 86
    receipt.root.visible = memories.root.visible && !!data.tea
    fieldLife.update(data.wheat ?? '', time, dt, night)
    if (stop.visible) {
      platform.update(time, night)
      if (memories.root.visible) memories.update(data, time, dt, night)
      if (receipt.root.visible) receipt.update?.(time, night)
      if (building.root.visible) {
        meadow.update(time, night, meters)
        building.update(time, night)
      }
    }
    baggage(data, time, night)
    train.root.userData.whistle = !!data.whistle
    train.update(time, night, meters, speed, door, pane)
  }
  update(0, 0, 0)
  return {
    root,
    locations: places,
    spawn: { x: 0, z: 6, facing: 0 },
    ground,
    blocks: [...train.blocks, ...platform.blocks, ...meadow.blocks, ...building.blocks, ...memories.blocks],
    update,
  }
}
