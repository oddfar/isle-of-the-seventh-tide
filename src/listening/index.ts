import type { WebGLRenderer } from 'three'
import { createMusicView } from '../flora/musicview'
import { createPhonograph } from '../actors/phonograph'
import { createMusicRoom } from '../buildings/musicroom'
import type { Mixer } from '../audio/mixer'
import { RecordStage } from './stage'
import { ListeningRoom } from './room'

export function createListeningRoom(
  renderer: WebGLRenderer,
  mixer: Mixer,
  low: boolean,
  action: ConstructorParameters<typeof ListeningRoom>[2]
) {
  const scene = new RecordStage(renderer, createPhonograph(), createMusicRoom(), createMusicView(), low)
  return new ListeningRoom(scene, mixer, action)
}
