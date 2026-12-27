import { currentStation, taskNames } from './hart'
import type { Site } from '../world/atlas'
import { boards, chapters, has, knows, type Save } from './model'

export type Target = {
  site: Site
  label: string
  radius: number
  height: number
  main: boolean
  walk?: boolean
}
export function mainGoals(s: Save): Target[] {
  const aim = (site: Site, label: string, radius = 2.25, height = 1.2, walk = false): Target => ({
    site,
    label,
    radius,
    height,
    main: true,
    walk,
  })
  switch (s.run.stage) {
    case 'roam':
      return []
    case 'beach':
      return [aim('coconut', '敲开椰子', 2.48, 0.44)]
    case 'gift':
      return [aim('granny', '和婆婆说话', 2.67, 1.94)]
    case 'fish':
      return [aim('fish', '下水摸鱼', 2.33, 0.68)]
    case 'cook':
      return [aim('fire', '钻木烤鱼', 2.25, 0.78)]
    case 'camp':
      return [aim('brush', '在树丛过夜', 2.43, 0.93), aim('shore', '睡在岸边', 2.38, 0.69)]
    case 'rush':
      return [aim('meet', '跑到风铃坡', 3.3, 1.08, true)]
    case 'trust':
      return [aim('trust', '走向婆婆', 2.25, 1.92), aim('woman', '走向铁青脸的女人', 2.25, 1.98)]
    case 'home':
      return [aim('indoor', '听婆婆解释', 2.8, 1.91)]
    case 'decide':
      return [aim('indoor', '谈谈去留', 2.8, 1.91)]
    case 'wood':
      return [
        ...(!has(s, 'plank') ? [aim('plank', '拾取杉木板', 2.41, 0.63)] : []),
        ...(!has(s, 'timber') ? [aim('timber', '拾取短木板', 2.41, 0.61)] : []),
        ...(!has(s, 'boardWreck') ? [aim('logbook', '拆下旧船板', 2.71, 1.29)] : []),
      ]
    case 'hunted':
      return []
    case 'sail':
      // 两个海面标记都高于桥桩投影，避免从船边回头时被木桩挡掉浮木互动。
      return [aim('boat', '登上补丁船', 3.08, 0.97), aim('drift', '抱住浮木', 2.77, 1.05)]
    case 'note':
      return [aim('note', '读树上的字条', 2.42, 1.6)]
    case 'fork':
      return [aim('left', '左岔路', 2.34, 1.25, true), aim('right', '右岔路', 2.34, 1.25, true)]
  }
}
export function extraGoals(s: Save): Target[] {
  const side = (site: Site, label: string, radius = 2.24, height = 0.98): Target => ({
    site,
    label,
    radius,
    height,
    main: false,
  })
  if (['rush', 'hunted'].includes(s.run.stage)) return []
  const goals = [
    ...(s.stroll ? [side('woman', '和方佩云说话', 2.21, 1.77), side('indoor', '坐一会儿', 2.53, 1.71)] : []),
    side('overlook', '听风车说话', 2.45, 1.3),
    side('angleBay', '白沙湾垂钓', 1.9, 0.97),
    side('angleLake', '停针湖垂钓', 1.96, 0.97),
    side('angleEast', '星砂礁垂钓', 1.98, 0.97),
    ...(s.run.stage === 'sail' ? [] : [side('dock', '看一眼海面', 1.82, 0.81)]),
    side('bell', '摇响铜铃', 2.59, 2.52),
    side('desk', '查看药方', 2.21, 1.16),
    side('cape', '检查旧斗篷', 2.25, 0.91),
    side('bottle', '拾起漂流瓶', 2.17, 0.54),
    side('grave', '拂去碑上的土', 2.36, 1.29),
    side('logbook', '翻开航海日记', 2.66, 1.08),
    side('mirror', '俯身看倒影', 2.31, 0.45),
    side('fisher', '和老周说话', 2.39, 1.99),
    side('moor', '查看寻灯号', 2.58, 1.39),
    side('girl', '问问小满', 2.43, 1.57),
    side('scarf', '解开旧发带', 2.21, 1.1),
    side('lightDoor', knows(s, 'lamp') ? '登上观测台' : '调查灯塔', 2.72, 1.32),
    side('shrineBell', '叩响潮祠', 2.44, 1.16),
    side('stones', '查看七枚贝壳', 2.48, 0.67),
    side('oath', '辨认石壁上的字', 2.4, 1.13),
    ...(!has(s, 'letter') ? [side('token', '查看车票', 2.54, 0.87)] : []),
    side('hatch', '推开邮路的门', 2.46, 1.77),
  ]
  if (!knows(s, 'antler')) goals.push(side(currentStation(s), taskNames[s.memory.hart?.leg ?? 0], 2.65, 1.37))
  if (!has(s, 'lens') && !knows(s, 'lamp')) goals.push(side('lens', '捡起透镜', 2.44, 0.65))
  if (!has(s, 'charm') && !knows(s, 'fishCharm')) goals.push(side('cove', '查看沙地里的金光', 2.39, 0.65))
  return goals
}
export function objective(s: Save) {
  switch (s.run.stage) {
    case 'wood':
      return '收集两块旧木板  ' + boards(s) + ' / 2'
    case 'camp':
      return '选处落脚　树丛或岸边'
    case 'sail':
      return '选样东西出海　补丁船或浮木'
    default:
      return chapters[s.run.stage][1]
  }
}
