import { RideWorld, type RideInput } from './railscape/world'
import { buildLand } from './railscape/terrain'
import { buildWater } from './railscape/water'
import { buildTrack } from './railscape/track'
import { buildBanks } from './railscape/banks'
import { buildGulls } from './railscape/gulls'
import { buildVerge } from './railscape/verge'
import { buildPort } from './railscape/port'
import { buildVillage } from './railscape/village'
import { buildGrowth } from './railscape/growth'

export type TrainRideInput = RideInput

/** 车窗右方是 +Z。出站前里程为零，后续直接用累计行程，跳过镜头不会丢失地景位置。 */
export function createTrainRide(low = false) {
  const world = new RideWorld(low)
  buildLand(world)
  buildWater(world)
  buildTrack(world)
  buildBanks(world)
  buildVerge(world)
  buildGrowth(world)
  buildVillage(world)
  buildPort(world)
  buildGulls(world)
  world.finish()
  return { root: world.root, update: (input: RideInput) => world.update(input) }
}
