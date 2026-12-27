/**
 * 只读剧情复验。运行 node --import tsx tools/story-check.ts [--明细] [--同行收集]。
 * 仅在内存中推进剧情与回溯，不启动网页，不写入原稿、断点或浏览器存储。
 */
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { canAngle } from '../src/angling/book'
import { connected, dialGoal, rings, turn } from '../src/cavern/letters'
import { act, end, show, type Action, type Scene, type SceneID } from '../src/story/dialogue'
import { endings, fateIds, originalTree, type Ending } from '../src/story/endings'
import { apply, dialogueFor, reach, resumeAction } from '../src/story/journey'
import {
  fresh,
  freedomReady,
  has,
  knows,
  rewind,
  truthReady,
  type Clue,
  type Save,
  type Stage,
} from '../src/story/model'
import { decodeSave, encodeSave } from '../src/story/portable'
import { captureEnd, lookupEnd } from '../src/story/replay'
import { defaults, readSave } from '../src/story/storage'
import { enterStroll, leaveStroll, lightAt } from '../src/story/stroll'
import { extraGoals, mainGoals } from '../src/story/targets'
import { archive, conversation, help, notes, settlement, title } from '../src/ui/views'
import { locations, type Site } from '../src/world/atlas'

const detail = process.argv.includes('--明细')
// 原故事的节点编号用于核对分支，保留独立于运行时代码的测试基准。
const originalIds = [
  '1',
  '11',
  '12',
  '121',
  '122',
  '1221',
  '1222',
  '12211',
  '12212',
  '122111',
  '122112',
  '122113',
  '1221121',
  '1221122',
  '12211221',
  '12211222',
]
const fixtures = new URL('../tests/存档/', import.meta.url)
const reached = new Set<Ending>()
let scenes = 0
let commits = 0
let context = '原稿'

/** 编号只描述原稿中一条边。剧情仍从玩家看到的地点和选项进入。 */
const branches: Record<string, Stage> = {
  '1': 'gift',
  '12': 'camp',
  '122': 'trust',
  '1221': 'home',
  '12211': 'hunted',
  '122112': 'sail',
  '1221122': 'fork',
}

function originalLeaves() {
  const ids = [...originalIds]
  const visited = new Set<string>()
  const leaves: string[] = []
  function visit(id: string) {
    assert.ok(!visited.has(id), '编号重复或成环 ' + id)
    visited.add(id)
    const children = originalTree[id as keyof typeof originalTree]
    if (!children) {
      leaves.push(id)
      return
    }
    children.forEach((child, i) => {
      assert.equal(child, id + (i + 1), '子节点编号和选项序号不一致')
      visit(child)
    })
  }
  visit('1')
  assert.deepEqual(ids.sort(), [...visited].sort(), '请核对原稿节点编号和 originalTree')
  assert.deepEqual(Object.keys(branches).sort(), Object.keys(originalTree).sort(), '原稿岔路有变更')
  const numeric = fateIds.filter((k) => /^\d+$/.test(k))
  assert.deepEqual(leaves.slice().sort(), numeric.slice().sort(), '原稿终点和游戏数字结局不符')
  assert.equal(visited.size, 16)
  assert.equal(numeric.filter((k) => endings[k].type === 'death').length, 8)
  assert.equal(endings['12211221'].type, 'free')
  console.log(
    '原稿通过　' + visited.size + ' 个节点，' + Object.keys(branches).length + ' 处岔路，' + leaves.length + ' 个终点'
  )
  return numeric
}

function inspect(s: Save, id: SceneID) {
  const scene = dialogueFor(id, s)
  assert.ok(scene.lines.length, id + ' 没有台词')
  assert.ok(scene.options.length <= 4, id + ' 超出数字键可选范围')
  const labels = scene.options.map((o) => o.title.trim())
  assert.equal(new Set(labels).size, labels.length, id + ' 有同名选项')
  assert.ok(labels.every(Boolean), id + ' 有空选项')
  scene.lines.forEach((line, i) => {
    assert.ok(line.text.trim() && line.who && line.text !== '浪声很近。', id + ' 命中空句或兜底对白')
    const html = conversation(scene, i)
    assert.doesNotMatch(html, /undefined|NaN|\[object Object\]/, id + ' 有未填充字段')
    assert.ok(html.includes(line.who) && html.includes(line.text), id + ' 第 ' + (i + 1) + ' 句缺少姓名或台词')
    const choices = html.match(/data-cmd="choice-\d+"/g) ?? []
    assert.equal(choices.length, i === scene.lines.length - 1 ? labels.length : 0, id + ' 选项展示时机或数量不对')
    choices.forEach((command, n) => {
      assert.equal(command, 'data-cmd="choice-' + n + '"', id + ' 选项序号不连续')
      assert.ok(html.includes(labels[n]), id + ' 未显示「' + labels[n] + '」')
    })
  })
  return scene
}

function pick(id: SceneID, scene: Scene, text?: string) {
  const matches = scene.options.filter((o) => text && o.title.includes(text))
  assert.equal(
    matches.length,
    1,
    id + ' 需要唯一匹配「' + (text ?? '缺少预期选项') + '」，现有 ' + scene.options.map((o) => o.title).join(' / ')
  )
  return matches[0].action
}

function submit(s: Save, action: Action) {
  const result = apply(s, action)
  const saved = readSave(JSON.stringify(s))
  assert.ok(saved, '动作后无法读回存档 ' + JSON.stringify(action))
  assert.equal(saved.run.stage, s.run.stage)
  assert.equal(saved.result, s.result)
  assert.deepEqual(saved.run.bag, s.run.bag)
  assert.deepEqual(saved.memory.clues, s.memory.clues)
  commits++
  return result
}

/** 摸鱼和铃声只模拟挑战成功的回调。邮局转轮用游戏实际的联动规则解开。 */
function run(s: Save, action: Action, ...choices: string[]) {
  for (let i = 0; i < 32; i++) {
    const response = submit(s, action)
    if (response.challenge === 'fishing') {
      action = show('catch')
      continue
    }
    if (response.challenge === 'bells') {
      action = show('codeWin')
      continue
    }
    if (response.challenge === 'dials') {
      const drum = s.run.below?.drum
      assert.ok(drum, '不在邮路却触发转轮')
      dialGoal.forEach((goal, n) => {
        for (let j = 0; j < rings.length && drum[n] !== goal; j++) turn(drum, n)
      })
      assert.ok(connected(drum), '退潮闸未接通')
      action = act('power')
      continue
    }
    const id = response.scene
    if (!id) {
      assert.deepEqual(choices, [], '尚未出现的选项')
      return
    }
    const scene = inspect(s, id)
    scenes++
    if (!scene.options.length) {
      action = scene.next
      continue
    }
    action = pick(id, scene, choices.shift())
  }
  assert.fail('单次互动超过 32 步，请检查是否出现循环')
}

function goals(s: Save) {
  // 与地面界面一致。收集木板时，沉船的主线和支线共用一个地点。
  const main = mainGoals(s)
  return main.concat(extraGoals(s).filter((q) => !main.some((p) => p.site === q.site)))
}
function go(s: Save, site: Site, ...choices: string[]) {
  assert.ok(
    goals(s).some((t) => t.site === site),
    s.run.stage + ' 缺少可调查地点 ' + site
  )
  run(s, reach(s, site), ...choices)
}

/** 只从前一个节点的实际选择抵达下一处，避免凭空赋值章节或塞入关键道具。 */
const enterNode: Record<string, (s: Save) => void> = {
  '1': (s) => go(s, 'coconut'),
  '11': (s) => go(s, 'granny', '吃掉'),
  '12': (s) => {
    go(s, 'granny', '自己去捉')
    go(s, 'fish', '摸鱼')
    go(s, 'fire')
  },
  '121': (s) => go(s, 'brush', '睡下'),
  '122': (s) => {
    go(s, 'shore', '岸边过夜')
    go(s, 'meet')
  },
  '1221': (s) => go(s, 'trust', '握住'),
  '1222': (s) => go(s, 'woman', '跟着她'),
  // 原文此处的选项顺序与后续相反，按实际后果校正。
  '12211': (s) => {
    go(s, 'indoor', '准备木筏')
    go(s, 'timber')
    go(s, 'plank')
  },
  '12212': (s) => go(s, 'indoor', '就留'),
  '122111': (s) => run(s, show('backpack'), '蜡烛'),
  '122112': (s) => run(s, show('backpack'), '点火'),
  '122113': (s) => run(s, show('backpack'), '小刀'),
  '1221121': (s) => go(s, 'boat', '登上'),
  '1221122': (s) => {
    go(s, 'drift', '浮木')
    go(s, 'note')
  },
  '12211221': (s) => go(s, 'left'),
  '12211222': (s) => go(s, 'right'),
}
function follow(s: Save, id: string) {
  for (let n = 1; n <= id.length; n++) {
    const node = id.slice(0, n)
    context = '路线 ' + id + '，节点 ' + node
    assert.ok(enterNode[node], '缺少节点动作 ' + node)
    enterNode[node](s)
    if (branches[node]) assert.equal(s.run.stage, branches[node], '未抵达预期章节')
  }
}

function finishAndRewind(s: Save, id: Ending, stage: Stage) {
  context = '结局与回溯 ' + id
  assert.equal(s.result, id)
  const prior = s.history.at(-1)
  assert.ok(prior, '缺少可用回溯点')
  assert.equal(prior.stage, stage)
  const { tides, clues, deaths } = s.memory
  const known = [...clues]
  assert.equal(deaths[id], 1)
  assert.ok(archive(s, id).includes(endings[id].title), '档案未显示新结局')
  rewind(s)
  assert.equal(s.result, null)
  assert.equal(s.memory.tides, tides + 1)
  assert.equal(s.memory.deaths[id], 1)
  assert.deepEqual(s.memory.clues, known)
  assert.deepEqual(s.run.bag, prior.bag)
  assert.equal(s.run.stage, stage)
  assert.ok(readSave(JSON.stringify(s)), '回溯后无法读取')
  reached.add(id)
  if (detail) console.log('　' + id + '　' + endings[id].title + '　回到 ' + stage)
}

function ordinaryRoutes() {
  for (const id of originalLeaves()) {
    const s = fresh()
    follow(s, id)
    finishAndRewind(s, id, id === '12212' ? 'decide' : branches[id.slice(0, -1)])
    if (id === '11') assert.match(dialogueFor('granny', s).lines[0].text, /上回/, '遇到婆婆时没有上一轮的记忆')
  }
  const s = fresh()
  follow(s, '12')
  context = '夜奔中被追上'
  go(s, 'shore', '岸边过夜')
  assert.equal(s.run.stage, 'rush')
  // 这里只模拟追逐控制器报告被追上的一刻，不模拟鬼魂的距离和行走路线。
  run(s, end('tide'))
  finishAndRewind(s, 'tide', 'camp')
}

function hiddenRoutes() {
  context = '七声、铜鱼与木屋'
  const s = fresh()
  go(s, 'bell')
  go(s, 'stones')
  go(s, 'shrineBell', '敲铃')
  assert.ok(knows(s, 'seven'))
  assert.match(dialogueFor('shrineBell', s).lines.at(-1)!.text, /灯塔/, '未点灯时，潮祠没有提示灯塔')
  for (const site of [
    'fisher',
    'lens',
    'lightDoor',
    'fisher',
    'desk',
    'cape',
    'mirror',
    'girl',
    'cove',
    'girl',
  ] as const)
    go(s, site)
  follow(s, '122')
  context = '相认与守岛'
  go(s, 'woman', '小满')
  assert.ok(knows(s, 'reunion'))
  assert.doesNotMatch(dialogueFor('woman', s).lines[1].text, /衣领里有半条鱼/, '交出铜鱼后不应仍佩戴它')
  go(s, 'girl')
  go(s, 'trust', '握住')
  go(s, 'indoor', '旧斗篷', '接过钥匙')
  finishAndRewind(s, 'keeper', 'decide')
  assert.ok(freedomReady(s), '回溯后遗失了同行所需的线索')
  assert.deepEqual(dialogueFor('indoor', s).options[0].action, show('key'), '再次交谈不应重复初次认出她的台词')
  context = '替潮'
  go(s, 'mirror', '让给她')
  finishAndRewind(s, 'exchange', 'decide')
  context = '沉船取板与同行'
  go(s, 'indoor', '准备木筏')
  go(s, 'logbook', '先翻日记')
  assert.ok(knows(s, 'diary'))
  go(s, 'logbook', '取走')
  go(s, 'plank')
  run(s, show('backpack'), '打火机')
  go(s, 'drift', '跳下去')
  go(s, 'note')
  go(s, 'left', '牵住她')
  finishAndRewind(s, 'dawn', 'fork')

  context = '四盏引航灯'
  const sea = fresh()
  go(sea, 'lens')
  go(sea, 'lightDoor')
  lightSea(sea)
  finishAndRewind(sea, 'ferryman', 'beach')
  assert.ok(sea.run.sailing, '引航结局回溯后应仍在海上')

  context = '三封退信'
  const post = fresh()
  sendReply(post)
  finishAndRewind(post, 'letter', 'beach')
  assert.ok(post.run.below && knows(post, 'messages', 'received'), '邮局回溯后位置或签收记录丢失')
}

function lightSea(sea: Save) {
  go(sea, 'fisher')
  go(sea, 'moor', '解开')
  assert.ok(sea.run.sailing)
  const lamps: SceneID[] = sea.stroll
    ? ['seaEast', 'seaNorth', 'seaWest', 'seaSouth']
    : ['seaNorth', 'seaEast', 'seaSouth', 'seaWest']
  for (const light of lamps) run(sea, show(light), '点亮')
  assert.ok(knows(sea, 'sailors'))
  run(sea, show('seaGate'), '接过')
}

function sendReply(post: Save) {
  go(post, 'hatch', '沿石阶')
  // 分支复验先请阿沅说明投递顺序。单档路线已知解法，直接去机房。
  if (!post.stroll) run(post, show('mailwoman'))
  run(post, show('dynamo'), '转柄')
  assert.ok(knows(post, 'power'))
  for (const letter of ['hold', 'cascade', 'rib'] as const) run(post, show(letter))
  run(post, show('before'), '干花')
  run(post, show('now'), '鲸油')
  run(post, show('after'), '红线')
  run(post, show('mailwoman'), '写回信', '盖上邮戳')
}

function load(name: string) {
  context = '断点 ' + name
  const s = readSave(readFileSync(new URL(encodeURIComponent(name), fixtures), 'utf8'))
  assert.ok(s, '存档格式无效')
  return s
}

function trackButtons(s: Save) {
  return Array.from(notes(s).matchAll(/\bdata-cmd=["']track-([^"']+)["']/g), (m) => m[1])
}

function reviewFixtures() {
  context = '断点清单'
  const files = readdirSync(fixtures, { withFileTypes: true })
    .filter((f) => f.isFile() && f.name.endsWith('.json'))
    .map((f) => f.name)
    .sort()
  assert.ok(files.length >= 41, '本次交付的 41 份断点不完整')
  const count = { settled: 0, links: 0, markers: 0, dialogues: 0, choices: 0, fishing: 0, automatic: 0 }
  const unique = new Set<Site>()
  if (detail) console.log('断点文件　位置　手记追踪按钮　地表目标')
  for (const file of files) {
    const s = load(file)
    if (s.result) {
      count.settled++
      assert.ok(s.memory.deaths[s.result], '当前结局在档案里没有记录')
      assert.ok(archive(s, s.result).includes(endings[s.result].title))
      if (detail) console.log('　' + file, s.rail ? '归乡站' : '结局', '—', '—')
      continue
    }
    const targets = goals(s)
    const buttons = trackButtons(s)
    const { stage, sailing, below, flight } = s.run
    if (stage === 'rush' || stage === 'hunted' || sailing || below) {
      assert.equal(buttons.length, 0, '当前状态不应提供地面支线追踪按钮')
    }
    for (const site of buttons) {
      assert.ok(
        targets.some((t) => t.site === site),
        '手记指向了当前不可调查的地点 ' + site
      )
      count.links++
    }
    const mode = sailing ? '航海' : below ? '邮路' : flight ? '纸鸢' : undefined
    if (detail) console.log('　' + file, mode ?? stage, buttons.length, mode ? '—' : targets.length)
    // 海、空、地下有各自的交互控制器。手记若给出地面链接仍核对地点，但不伪造地面交互。
    if (mode) continue
    for (const { site, radius, label } of targets) {
      context = '断点 ' + file + '，地点 ' + site
      assert.ok(locations[site]?.every(Number.isFinite) && radius > 0 && label.trim(), '地点坐标、半径或提示无效')
      unique.add(site)
      count.markers++
      if (canAngle(site)) {
        count.fishing++
        continue
      }
      const action = reach(s, site)
      if (action.kind === 'end') {
        assert.ok(stage === 'fork' && (site === 'left' || site === 'right'), '意外的直接结局')
        count.automatic++
        continue
      }
      assert.equal(action.kind, 'scene', '地面地点没有对应场景')
      const scene = inspect(s, action.id)
      count.dialogues++
      count.choices += scene.options.length
    }
  }
  assert.ok(count.links > 0 && count.dialogues > 0, '未找到任何手记链接或地面对白')
  assert.equal(count.markers, count.dialogues + count.fishing + count.automatic)
  console.log(
    '断点通过　' +
      files.length +
      ' 份，' +
      (files.length - count.settled) +
      ' 份可继续探索，' +
      count.settled +
      ' 份结局或番外'
  )
  console.log('手记通过　' + count.links + ' 个追踪按钮均能关联当前可用的目标')
  console.log(
    '地表通过　' +
      count.markers +
      ' 个目标，涉及 ' +
      unique.size +
      ' 处地点。对话 ' +
      count.dialogues +
      ' 段，选项 ' +
      count.choices +
      ' 个，钓具目标 ' +
      count.fishing +
      ' 次，直接结局 ' +
      count.automatic +
      ' 次'
  )
}

/** 对两个实机断点枚举记忆集合。部分状态只能在此合成，和正常游玩到达的路线分开报告。 */
function combinations(keys: Clue[]) {
  return Array.from({ length: 2 ** keys.length }, (_, mask) => keys.filter((_, n) => mask & (1 << n)))
}
function reviewGates() {
  const room = load('问斗篷-木屋内.json')
  assert.equal(room.run.stage, 'decide')
  const evidence = combinations(['coat', 'glass', 'bitter', 'diary', 'name', 'scar'])
  for (const clues of evidence) {
    context = '木屋线索 ' + (clues.join('、') || '无')
    const s = { ...room, memory: { ...room.memory, clues } }
    const known = clues.includes('scar')
    const found =
      clues.includes('coat') &&
      clues.includes('glass') &&
      (clues.includes('bitter') || clues.includes('diary') || clues.includes('name'))
    assert.equal(truthReady(s), known || found)
    const actions = inspect(s, 'indoor').options.map((o) => o.action)
    const asks = actions.filter((a) => a.kind === 'scene' && (a.id === 'key' || a.id === 'truth'))
    assert.deepEqual(asks, known ? [show('key')] : found ? [show('truth')] : [])
    assert.ok(
      actions.some((a) => a.kind === 'stage' && a.stage === 'wood'),
      '木筏分支被覆盖'
    )
    assert.ok(
      actions.some((a) => a.kind === 'end' && a.id === '12212'),
      '留岛分支被覆盖'
    )
  }
  const fork = load('岔路-未选.json')
  assert.equal(fork.run.stage, 'fork')
  const together = combinations(['scar', 'lamp', 'pair', 'seven'])
  for (const clues of together) {
    context = '岔路线索 ' + (clues.join('、') || '无')
    const s = { ...fork, memory: { ...fork.memory, clues } }
    assert.deepEqual(reach(s, 'left'), clues.length === 4 ? show('dawn') : end('12211221'))
    assert.deepEqual(reach(s, 'right'), end('12211222'))
    if (clues.length === 4) {
      const dawn = inspect(s, 'dawn')
      assert.deepEqual(pick('dawn', dawn, '一个人'), end('12211221'))
      assert.deepEqual(pick('dawn', dawn, '牵住'), end('dawn'))
    }
  }
  console.log('线索组合通过　木屋 ' + evidence.length + ' 组，岔路 ' + together.length + ' 组')
}

/** 单独检查容易被存档顺序掩盖的边界。这些观察不混入主路径的对话计数。 */
function reviewTransitions() {
  context = '首次登岛'
  const first = fresh()
  const menus = [title(null, defaults()), help(), notes(first), archive(first)]
  const visible = menus.map((html) => html.replace(/<[^>]*>/g, '')).join('\n')
  assert.doesNotMatch(visible, /她是六十年后的我|那道疤……你是我|我把药放进了鱼肚子|左侧血痕一路朝外/)
  assert.doesNotMatch(archive(first), /data-cmd="fate-/)
  inspect(first, 'intro')

  const wreck = load('造筏-未拆.json')
  const pages = apply(wreck, pick('logbook', inspect(wreck, 'logbook'), '先翻日记'))
  assert.ok(pages.scene && !knows(wreck, 'diary'), '未读正文就直接收入了日记线索')
  const book = inspect(wreck, pages.scene)
  assert.equal(book.lines.length, 4)
  assert.match(book.lines[2].text, /就让她一直活在今天吧/)
  apply(wreck, book.next)
  assert.ok(knows(wreck, 'diary'))

  const room = load('问斗篷-木屋内.json')
  assert.ok(trackButtons(room).includes('cape'))
  apply(room, inspect(room, 'cape').next)
  assert.ok(knows(room, 'coat') && trackButtons(room).includes('mirror'))

  const letter = load('邮局全程二-送达-after.json')
  assert.equal(apply(letter, inspect(letter, 'mailwoman').next).scene, 'receipt')
  apply(letter, pick('receipt', inspect(letter, 'receipt'), '先把信带回岛上'))
  apply(letter, act('ascend'))
  assert.equal(letter.run.stage, 'gift')
  assert.match(inspect(letter, 'granny').lines.at(-1)!.text, /那封信/, '许汐忘记了刚读过的投药来信')

  const old = load('随潮普通-25-原作通关.json')
  rewind(old)
  assert.equal(old.run.stage, 'fork')
  assert.deepEqual([old.run.anchor.facing, old.run.anchor.heading, old.run.anchor.pitch], [0, 0, 0.15])
  const walk = load('随潮普通-25-原作通关.json')
  assert.ok(enterStroll(walk))
  for (const s of [old, walk]) {
    for (const id of ['cape', 'mirror', 'desk', 'cove', 'girl'] as const) apply(s, inspect(s, id).next)
  }
  assert.match(notes(old), /回溯到「两双手」/)
  assert.match(notes(old), /回溯到「留在这里吗」/)
  assert.ok(trackButtons(walk).includes('indoor') && trackButtons(walk).includes('woman'))

  const held = load('随潮普通-15-追逐.json')
  // 只调整起始潮数。第七次用刀失败，第八次登补丁船失败，再回溯才有安全的说话时机。
  held.memory.tides = 7
  assert.equal(resumeAction(held).kind, 'idle', '追逐中不应打断玩家')
  apply(held, pick('backpack', inspect(held, 'backpack'), '小刀'))
  assert.equal(held.result, '122113')
  rewind(held)
  assert.equal(resumeAction(held).kind, 'idle')
  const fire = apply(held, pick('backpack', inspect(held, 'backpack'), '点火'))
  assert.equal(fire.scene, 'scorched')
  apply(held, inspect(held, fire.scene).next)
  assert.equal(held.run.stage, 'sail')
  apply(held, pick('boat', inspect(held, 'boat'), '登上'))
  assert.equal(held.result, '1221121')
  rewind(held)
  assert.equal(held.memory.tides, 9)
  assert.deepEqual(resumeAction(held), show('seventh'))
  assert.match(inspect(held, 'seventh').lines[0].text, /第七次潮汐里/)
  console.log('专项通过　首访菜单、日记、旧斗篷、来信、岔路回溯、散步追踪、延迟潮声')
}

/** 两条路线都把支线留到夜奔以后，验证初次登岛无需先取树下的铜铃、读石阵或问老周。 */
function collectAtNight(s: Save) {
  context = '夜奔后的会面'
  assert.equal(s.run.stage, 'trust')
  assert.ok(has(s, 'chime'), '岸边醒来后没有拿到铜铃')
  for (const point of ['cove', 'lens', 'girl', 'mirror', 'lightDoor'] as const) go(s, point)
  go(s, 'woman', '小满')
  go(s, 'girl')
  go(s, 'shrineBell', '敲铃')
  go(s, 'trust', '握住')
  go(s, 'desk')
  go(s, 'cape')
  assert.ok(truthReady(s) && knows(s, 'lamp', 'pair', 'seven'))
}

/** 每个变更点先按本机格式保存，再通过备份格式迁移。下一步只使用重新读出的对象。 */
let restores = 0
function reload(s: Save, label: string) {
  context = label
  const raw = JSON.stringify(s)
  const local = readSave(raw)
  assert.ok(local, '本机格式无法读入')
  const moved = decodeSave(encodeSave(local))
  assert.ok(moved, '备份格式无法读入')
  assert.equal(JSON.stringify(moved), raw, '序列化前后的内容不一致')
  restores++
  if (detail) console.log('　' + label + '　潮数 ' + moved.memory.tides + '　' + moved.run.stage)
  return moved
}

function landed(s: Save, id: Ending, button: string) {
  context = '落幕 ' + id
  assert.equal(s.result, id)
  assert.equal(s.memory.deaths[id], 1)
  // 这里只验证回看所需的记录和环境字段。逻辑演算没有移动玩家，不能用锚点判断实机镜头。
  captureEnd(s, s.run.anchor, lightAt(s), s.stroll?.climate ?? 'clear')
  const saved = reload(s, endings[id].title)
  assert.ok(settlement(saved).includes('data-cmd="' + button + '"'), '结局页缺少操作 ' + button)
  return saved
}

function firstTide() {
  const prior = scenes
  const s = fresh()
  follow(s, '122')
  collectAtNight(s)
  go(s, 'indoor', '旧斗篷', '另一条路')
  assert.ok(freedomReady(s))
  go(s, 'timber')
  go(s, 'plank')
  run(s, show('backpack'), '点火')
  go(s, 'drift', '浮木')
  go(s, 'note')
  go(s, 'left', '牵住')
  const saved = landed(s, 'dawn', 'afterstation')
  assert.equal(saved.memory.tides, 1)
  assert.deepEqual(saved.memory.deaths, { dawn: 1 })
  console.log('首潮同行通过　' + (scenes - prior) + ' 段对话，未死亡，未回溯')
}

function collectAll() {
  const prior = scenes
  let s = fresh()
  let turns = 0
  function back(id: Ending, to: Stage) {
    s = landed(s, id, endings[id].type === 'death' ? 'rewind' : 'history')
    const clues = s.memory.clues.slice()
    const bag = s.history.at(-1)?.bag
    rewind(s)
    turns++
    s = reload(s, '第 ' + turns + ' 次回溯')
    assert.equal(s.memory.tides, turns + 1)
    assert.equal(s.result, null)
    assert.equal(s.run.stage, to)
    assert.deepEqual(s.run.bag, bag)
    assert.deepEqual(s.memory.clues, clues)
    const pending = resumeAction(s)
    if (pending.kind !== 'idle') run(s, pending)
  }

  // 前四次分别回到烤鱼、睡处、睡处和两双手。刻意先跟女人走，再回溯交铜鱼。
  go(s, 'coconut')
  go(s, 'granny', '吃掉')
  back('11', 'gift')
  enterNode['12'](s)
  go(s, 'brush', '树丛')
  back('121', 'camp')
  go(s, 'shore', '岸边')
  assert.equal(s.run.stage, 'rush')
  run(s, end('tide'))
  back('tide', 'camp')
  enterNode['122'](s)
  go(s, 'woman', '跟着')
  back('1222', 'trust')
  collectAtNight(s)
  go(s, 'indoor', '就留')
  back('12212', 'decide')
  go(s, 'indoor', '旧斗篷', '接过钥匙')
  back('keeper', 'decide')
  assert.ok(freedomReady(s) && s.memory.once.includes('seventh'))

  enterNode['12211'](s)
  run(s, show('backpack'), '蜡烛')
  back('122111', 'hunted')
  run(s, show('backpack'), '小刀')
  back('122113', 'hunted')
  run(s, show('backpack'), '点火')
  go(s, 'boat', '登上')
  back('1221121', 'sail')
  enterNode['1221122'](s)
  go(s, 'right')
  back('12211222', 'fork')
  go(s, 'left', '一个人')
  back('12211221', 'fork')
  go(s, 'left', '牵住')
  s = landed(s, 'dawn', 'stroll')
  assert.equal(turns, 11)
  const history = JSON.stringify(s.history)
  const origin = JSON.stringify(s.run)

  function walk(label: string) {
    s = reload(s, label)
    assert.equal(s.stroll?.ending, 'dawn')
    assert.equal(s.run.stage, 'roam')
    assert.equal(s.result, null)
    assert.equal(s.memory.tides, 12)
    assert.equal(JSON.stringify(s.history), history, '散步增加了主线回溯点')
  }
  function keepWalking(id: 'exchange' | 'ferryman') {
    s = landed(s, id, 'walk-again')
    // 对应游戏的「继续散步」，保留当前地图和物品，只关闭结算。
    s.result = null
    walk(endings[id].title + '后继续散步')
  }
  assert.ok(enterStroll(s))
  walk('进入潮后散步')
  go(s, 'mirror', '让给她')
  keepWalking('exchange')
  lightSea(s)
  keepWalking('ferryman')
  assert.ok(s.run.sailing)
  run(s, show('seaGate'), '把名单')
  run(s, show('seaPort'), '收帆')
  assert.ok(!s.run.sailing && knows(s, 'homeward'))
  sendReply(s)
  s = landed(s, 'letter', 'end-walk')
  assert.ok(s.run.below && knows(s, 'received'))
  assert.ok(leaveStroll(s))
  s = reload(s, '返回同行原结局')
  assert.equal(s.result, 'dawn')
  assert.ok(!s.stroll && knows(s, 'received', 'homeward'))
  assert.equal(s.memory.tides, 12)
  assert.equal(JSON.stringify(s.run), origin)
  assert.equal(JSON.stringify(s.history), history)
  assert.deepEqual(Object.keys(s.memory.deaths).sort(), [...fateIds].sort())
  for (const id of fateIds) {
    assert.equal(s.memory.deaths[id], 1, id + ' 结局次数错误')
    assert.ok(s.memory.reels?.[id] && lookupEnd(s, id), id + ' 缺少回看记录')
  }
  console.log(
    '单档全收集通过　' +
      (scenes - prior) +
      ' 段对话，回溯 ' +
      turns +
      ' 次，第 ' +
      s.memory.tides +
      ' 潮集齐 ' +
      fateIds.length +
      ' 个结局'
  )
}

try {
  if (!process.argv.includes('--同行收集')) {
    ordinaryRoutes()
    hiddenRoutes()
    assert.deepEqual([...reached].sort(), [...fateIds].sort(), '请为未覆盖的新结局补齐路线')
    console.log('路线通过　' + reached.size + ' 个结局，' + scenes + ' 段对话，' + commits + ' 次动作提交后读档')
    reviewFixtures()
    reviewGates()
    reviewTransitions()
  }
  firstTide()
  collectAll()
  assert.equal(restores, 31, '连续路线遗漏了应重读的落幕、回溯或散步交接')
  console.log('续玩通过　' + restores + ' 处结局、回溯或散步交接均通过本机与备份格式重读')
} catch (error) {
  console.error('剧情复验失败　' + context)
  console.error(error instanceof Error ? error.message : String(error))
  process.exitCode = 1
}
