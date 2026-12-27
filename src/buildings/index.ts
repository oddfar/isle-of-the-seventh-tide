import type { Building } from './workshop'
import { cottage } from './cottage'
import { boat, pier } from './marine'
import { lighthouse } from './lighthouse'
import { shrine } from './shrine'
import { stall } from './stall'
import { wreck } from './wreck'
import { windmill } from './windmill'
import { shed } from './shed'

export type { Building, Block } from './workshop'
const catalog = { cottage, pier, boat, lighthouse, shrine, stall, wreck, windmill, shed }
export type BuildingKind = keyof typeof catalog

export function createBuilding(kind: BuildingKind): Building {
  return catalog[kind]()
}
