import { Workshop, pi } from './workshop'
import { PrintAtlas } from './printing'
import { desk, details, cup } from './musicroom/desk'
import { grain, collection, portrait, ticket } from './musicroom/prints'
import { air, cabin, curtains } from './musicroom/window'

/** 静物局部原点为留声机底座中央。灯光和远海统一由潮声室的场景控制。 */
export function createMusicRoom() {
  const b = new Workshop('潮声室·临海木窗', 703208)
  const page = new PrintAtlas('桌面木纹与旧版画', 1792, 1280)
  const drive = { amount: 0 }
  desk(b)
  cabin(b)
  grain(page)
  collection(b, page)
  portrait(b, page, [-1.48, 0.1146, -0.089], 0.99)
  ticket(b, page)
  portrait(b, page, [-3.585, 1.055, -0.478], pi / 2, true)
  portrait(b, page, [3.585, 1.255, -0.459], -pi / 2, true)
  details(b)
  curtains(b)
  air(b, cup, drive)
  page.mount(b)
  const room = b.finish()
  const update = (time: number, dt: number, night: number, energy: number) => {
    const target = Math.min(1, Math.max(0, energy))
    drive.amount += (target - drive.amount) * (dt > 0 ? 1 - Math.exp(-dt * 5) : 1)
    room.update?.(time, night)
  }
  return { root: room.root, update }
}
