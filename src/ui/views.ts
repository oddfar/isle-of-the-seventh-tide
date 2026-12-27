import { lookupEnd } from '../story/replay'
import { collectedFish, fishingPlaces, rivers, waterFor } from '../angling/book'
import { currentStation, hints } from '../story/hart'
import { hasTrain } from '../rail/trip'
import { foldedPages } from '../skyway/wishes'
import { wingCount } from '../skyway/gliding'
import { touchGuide, touchDevice } from './touch'
import { afterStory, art } from './drawings'
import {
  chapters,
  clueIds,
  clues,
  deadCount,
  equipment,
  has,
  knows,
  flag,
  type Clue,
  type Save,
} from '../story/model'
import { endings, fateIds, type Ending } from '../story/endings'
import type { Options } from '../story/storage'
import { objective } from '../story/targets'
import type { Scene } from '../story/dialogue'
import { control, duration, icon, key, ornament, tide, tool, type Glyph } from './glyph'
import { district, type Site } from '../world/atlas'

export type Pane =
  | 'listening'
  | 'angling'
  | 'rail'
  | 'saves'
  | 'clock'
  | 'camera'
  | 'album'
  | 'dials'
  | 'film'
  | 'title'
  | 'play'
  | 'talk'
  | 'pause'
  | 'settings'
  | 'help'
  | 'notes'
  | 'bag'
  | 'map'
  | 'archive'
  | 'history'
  | 'end'
  | 'ask'
  | 'fishing'
  | 'bells'
  | 'transition'
export const tools = (muted: boolean, full = true) =>
  `<div class="top-tools">${full ? tool('map', 'map', '岛屿地图', 'M') + tool('notes', 'journal', '潮汐手记', 'J') + tool('camera', 'camera', '取景器', 'C') : '<button class="listen-entry" data-cmd="listen" title="潮声室 · O">' + icon('disc') + '潮声室</button>'}${tool('sound', muted ? 'mute' : 'sound', muted ? '开启声音' : '静音', 'V')}${full ? tool('pause', 'pause', '暂停', 'Esc') : tool('full', 'full', '切换全屏')}</div>`
export const brand = `<h1 class="brand"><span class="ink-title">孤魂岛</span><span class="subtitle"><i></i>第七次潮汐<i></i></span></h1>`
const choice = (cmd: string, text: string, primary = false, mark?: Glyph, small?: string) =>
  control(
    cmd,
    (mark ? icon(mark) : '') + '<span>' + text + '</span>',
    small ? key(small) : '',
    primary ? 'option primary' : 'option'
  )
const menu = (cmd: string, text: string, glyph: Glyph, small = '') =>
  control(cmd, icon(glyph) + '<span>' + text + '</span>', small ? key(small) : '', 'menu-link')
export const placeName = (s: Save) =>
  s.run.flight
    ? s.run.flight.deck
      ? '归鸟观测台'
      : district(s.run.flight.x, s.run.flight.z) + '上空'
    : s.run.below
      ? '听潮窟'
      : s.run.sailing
        ? '寻灯号'
        : district(s.run.anchor.x, s.run.anchor.z)
export function title(saved: Save | null, o: Options) {
  return `<section class="title-screen screen">
    <div class="title-shadow"></div>
    ${tools(o.muted, false)}
    <div class="title-body">
      ${brand}
      <div class="start-menu">
        ${control(saved ? 'continue' : 'new', icon('star') + '<span>' + (saved ? '继续旅程' : '踏上海岛') + '</span>', icon('arrow'), 'embark')}
        ${saved ? `<p class="save-hint">${saved.rail ? '归乡站' : saved.result ? '命运已定' : placeName(saved)}　·　第${tide(saved.memory.tides)}次潮汐</p>` : ''}
        <div class="title-links">
          ${saved ? menu('restart', '重新登岛', 'resume') : ''}
          ${menu('settings', '设置', 'settings')}${menu('help', '操作', 'hint')}
          ${saved ? menu('archive', '档案', 'journal') : ''}
        </div>
      </div>
    </div>
    <div class="title-foot"><span>${icon('bell')} 含突然惊吓，可在设置中减弱</span><button class="backup-link" data-cmd="saves">${icon('save')} 本机存档 ${icon('arrow')}</button></div>
  </section>`
}
export function pause(s: Save, ok: boolean) {
  return `<section class="pause-screen screen"><div class="pause-body">
    <p class="overline">${icon('wave')} 第${tide(s.memory.tides)}次潮汐</p>
    <h2>潮声暂歇</h2>
    <p class="pause-place">${placeName(s)}　·　${chapters[s.run.stage][0]}</p>
    <nav>
      ${menu('resume', '继续探索', 'play', 'Esc')}
      ${menu('map', s.run.below ? '洞中邮路' : s.run.sailing ? '近海航图' : '海岛地图', 'map', 'M')}
      ${menu('notes', '潮汐手记', 'journal', 'J')}
      ${menu('album', '旅途相册', 'camera', 'L')}
      ${s.stroll ? menu('clock', '潮汐钟', 'sun', 'N') : menu('history', '选择回溯', 'resume')}
      ${menu('archive', '命运档案', 'shell')}
      ${menu('settings', '游戏设置', 'settings')}
      ${menu('help', '操作说明', 'hint')}
      ${menu('unstick', s.run.below ? '返回地面' : s.run.sailing ? '返回栈桥' : s.run.flight ? '返回起飞前的位置' : '回到安全处', 'pin')}
      ${menu('title', '返回标题', 'leave')}
    </nav>
    <button data-cmd="saves" class="save-note">${icon('save')}${ok ? '本机已保存　·　备份与恢复' : '未写入本机　·　导出进度'}${icon('arrow')}</button>
  </div></section>`
}
const pages: { id: Pane; title: string; icon: Glyph }[] = [
  { id: 'map', title: '海岛地图', icon: 'map' },
  { id: 'notes', title: '潮汐手记', icon: 'journal' },
  { id: 'bag', title: '随身物品', icon: 'bag' },
  { id: 'album', title: '旅途相册', icon: 'camera' },
  { id: 'archive', title: '命运档案', icon: 'shell' },
  { id: 'history', title: '选择回溯', icon: 'resume' },
]
export function folio(tab: Pane, body: string, only = false) {
  const name =
    tab === 'saves'
      ? '本机存档'
      : tab === 'help'
        ? '操作说明'
        : tab === 'settings'
          ? '游戏设置'
          : pages.find((i) => i.id === tab)?.title
  return `<section class="screen folio ${tab}">
    <header>
      <h2>${icon(tab === 'saves' ? 'save' : tab === 'settings' ? 'settings' : tab === 'help' ? 'hint' : pages.find((i) => i.id === tab)?.icon || 'shell')}${name}</h2>
      ${only ? '' : `<nav>${pages.map((p) => control(p.id, p.title, '', p.id === tab ? 'tab active' : 'tab')).join('')}</nav>`}
      <div class="close-box">${control('back', icon('close'), key('Esc'), 'close')}</div>
    </header>
    <div class="folio-body">${body}</div>
  </section>`
}

const acts = [
  ['移动', 'W A S D'],
  ['调整镜头', '鼠标移动 / 右键拖动'],
  ['备用转向', '方向键'],
  ['奔跑', '按住 Shift'],
  ['跳跃', '空格'],
  ['互动 · 确认', 'F / 回车'],
  ['选择答案', '数字 1 至 4'],
  ['摇响铜铃', 'Q'],
  ['镜头朝向人物前方', 'R'],
  ['回头看 · 保持前进', '按住 E'],
  ['显示引路足迹', 'T'],
  ['镜头距离', '鼠标滚轮'],
  ['暂停 · 返回', 'Esc'],
  ['岛屿地图', 'M'],
  ['打开手记', 'J'],
  ['随身物品', 'B'],
  ['旅途相册', 'L'],
  ['实景摄影', 'C'],
  ['隐藏界面', 'H'],
  ['静音', 'V'],
]
export const help = () =>
  folio(
    'help',
    touchDevice()
      ? touchGuide
      : `<article class="guide">
  <h3>在海风里醒来</h3>
  <p>沿小路探索。金色指引会带你靠近当前目标，白色闪光处还有值得调查的物件。走到跟前按 F。夜里留意身后的动静，拿到铜铃后可以按 Q 逼退孤魂。</p>
  <div class="key-list">${acts.map(([a, b]) => `<div><span>${a}</span><b>${b}</b></div>`).join('')}</div>
  <p>按 T 点亮足迹，按住 W 沿路前进，手动转向便能离开路线。单击场景捕获鼠标。浏览器未允许时，按住右键拖动也能转向。触屏可用左侧摇杆移动，划动右半屏转向。</p>
  <p>走进停针湖或近海的深水会自动游泳。Shift 加速，T 面向下水处，F 或 R 随时回岸。追逐时请走陆地。水中存档会记住上一次安全落脚的位置。</p>
  <p>白沙湾、停针湖和星砂礁有三副钓具。轻按 F 近投，或按住 F 蓄力远投。看到浮漂下沉时按 F 起竿，收线时松紧交替，B 开启轻松模式。J 看鱼谱，C 拍照，Esc 离开。</p>
  <p>在风铃坡东边找一头白角鹿。走完「第零位乘客」后，按 B 可以招呼拾月同行，或让它回湖边。</p>
  <p>修好灯塔后去找鱼市的老周，在东岸栈桥解缆。按 W 扬帆，Shift 加速，A、D 掌舵，S 倒船，空格刹停。M 选目的地，T 开关引航，R 可随时返港。</p>
  <p>修好灯塔后再去塔门登台。靠近望远镜按 F 可以观察并标记地标，T 切换，R 收起。在跳板上按空格起飞，A、D 转弯，W 加速，S 减速，Shift 俯冲，空格收展翼，Q 借风抬升，T 沿纸燕引航，R 返回起点。</p>
  <p>青萝径的红邮筒旁有一扇石门，通往候潮邮局。按 M 查看地下地图和退信，数字 1、2、3 可以转动机关，按 R 可回地面。</p>
  <p>用 C 打开实景相机，拖动或按方向键取景，F 拍照，G 定格，X 让许汐转身，Z 切换姿势。也可用数字 3 至 8 直接选动作。L 打开相册，可在「我的留影」下载照片。照片仅保存在当前浏览器。</p>
  <p>走过双岔林、抵达故乡后，可以从结局页进入「归乡站」。在站内按 M 导览，T 引路，J 看车票。在窗边坐下后按 F 发车，Q 开窗，T 切换视角，1 至 5 直选机位，0 返回自动取景。C 拍照，L 打开相册。R 在发车前起身，行驶中可直接到站。</p>
  <p>通关后可选择「潮后散步」。按 N 拨动潮汐钟，切换晴空、阵雨、海雾或任意时刻，开启昼夜流转后，岛上的一天约六分钟。</p>
  <p>标题页选「本机存档」，暂停时选「备份与恢复」。换浏览器或切换离线单页前请先导出进度。</p>
  <p>回溯会还原当时的随身物品，已读线索和结局会留在手记里。存档保存在当前浏览器和网址下。</p>
  <p>标题页选「档案」，结局页选「命运档案」。选已记录的结局可以重看演出。P 或空格暂停，H 显隐控制栏，Esc 退出。重看不会增加死亡次数或改变进度。</p>
  </article>`,
    true
  )

export function settings(o: Options) {
  const bar = (field: 'master' | 'fx' | 'music' | 'sensitivity', name: string) =>
    `<label class="bar"><span>${name}</span><input aria-label="${name}" type="range" min="${field === 'sensitivity' ? 35 : 0}" max="${field === 'sensitivity' ? 240 : 100}" value="${Math.round(o[field] * 100)}" data-set="${field}"><output>${Math.round(o[field] * 100)}%</output></label>`
  const toggle = (
    field: 'inverted' | 'captions' | 'reduce' | 'guide' | 'scare' | 'muted',
    name: string,
    neg = false
  ) => {
    const on = neg ? !o[field] : o[field]
    return `<button role="switch" aria-checked="${on}" data-cmd="toggle-${field}" class="switch"><span>${name}</span><i></i></button>`
  }
  return folio(
    'settings',
    `<div class="settings-grid">
    <article><h3>声音</h3>
      ${toggle('muted', '静音')}${bar('master', '总音量')}${bar('music', '音乐')}${bar('fx', '环境与音效')}
      ${toggle('captions', '环境音提示')}
      <h3>镜头</h3>
      ${bar('sensitivity', '转向灵敏度')}${toggle('inverted', '上下反转')}
    </article>
    <article><h3>探索</h3>
      ${toggle('guide', '目标指引')}${toggle('reduce', '减少镜头晃动')}${toggle('scare', '减弱突然惊吓', true)}
      <p>减弱惊吓会关闭突脸与强音效，保留剧情和追逐。</p>
      <h3>画面</h3>
      <div class="qualities">${(
        [
          ['auto', '自动'],
          ['high', '精致'],
          ['low', '流畅'],
        ] as const
      )
        .map(([v, n]) => control('quality-' + v, n, '', o.quality === v ? 'active' : ''))
        .join('')}</div>
      <p>画质切换将在下次载入海岛时生效。</p>
      ${menu('saves', '备份与恢复', 'save')}
      ${menu('full', '切换全屏', 'full')}${menu('defaults', '恢复默认设置', 'resume')}
    </article>
  </div>`,
    true
  )
}

export function mapView(s: Save) {
  return folio(
    'map',
    `<div class="chart-page">
    <div class="atlas"><canvas id="isle-map" aria-label="海岛地图，点击标记切换追踪"></canvas></div>
    <div class="map-key">
      <span class="overline">${icon('compass')} 你在这里</span><h3>${placeName(s)}</h3>
      <div class="map-legend"><span>${icon('diamond')} 主线</span><span>●  可调查</span><span>${icon('pin')} 追踪</span></div>
      ${s.run.flight ? '<div class="wind-chart-key"><b>风图　' + wingCount(s.memory.once) + ' / 7</b><span>虚线连接七只纸燕，青色圆圈里有上升气流。</span></div>' : ''}
      <h4>眼前的事</h4>
      <p>${objective(s)}</p><div id="map-targets"></div>
      <div class="tracking" id="tracking"></div>
      <p class="tip">点地图上的标记可以追踪。回到岛上按 T 点亮引路足迹。</p>
    </div></div>`
  )
}
export interface Errand {
  title: string
  lead: string
  site?: Site
  done?: boolean
}
export function errands(s: Save): Errand[] {
  const seen = (id: Clue) => knows(s, id)
  const out: Errand[] = []
  const stage = s.run.stage
  const late = ['wood', 'hunted', 'sail', 'note', 'fork'].includes(stage)
  const afterTrust = stage === 'home' || stage === 'decide' || late
  const shipLead = s.stroll
    ? '把潮汐钟调到子夜，去西岸旧栈桥看看水里排队的人。'
    : late
      ? '回溯到「两双手」，在风铃坡选人之前去西岸旧栈桥。'
      : '入夜之后，去西岸的旧栈桥看看水里排队的人。'
  out.push(
    seen('passage')
      ? { title: '夜里的末班船', lead: '票根收好了。等想清楚的时候再去。', done: true }
      : { title: '夜里的末班船', lead: shipLead, site: late ? undefined : 'dock' }
  )
  out.push(
    seen('antler')
      ? { title: '第零位乘客', lead: '拾月认得你了。可在背包里招呼它同行。', done: true }
      : { title: '第零位乘客', lead: hints[s.memory.hart?.leg ?? 0], site: currentStation(s) }
  )
  const nextWater = fishingPlaces.find((id) => rivers[waterFor[id]].pair.some((k) => !s.memory.angling?.[k]))
  out.push(
    nextWater
      ? {
          title: '逐浪垂钓',
          lead: rivers[waterFor[nextWater]].name + '有一副钓具。轻点近投，蓄力远投。',
          site: nextWater,
        }
      : { title: '逐浪垂钓', lead: '六种鱼都游回去了。看看鱼谱封底。', done: true }
  )
  if (seen('diary')) out.push({ title: '失踪者日记', lead: '知道了那条船的下落。', done: true })
  else if (seen('bottle'))
    out.push({ title: '失踪者日记', lead: '从折桅湾的沉船右侧进舱，找日记。', site: 'logbook' })
  else out.push({ title: '未寄出的信', lead: '南边白沙滩上有只绿玻璃瓶。', site: 'bottle' })
  if (seen('received')) out.push({ title: '失信招领', lead: '你签收了自己的来信，还可以找阿沅回信。', done: true })
  else if (s.run.below) out.push({ title: '失信招领', lead: '按 M 查看三封信和候潮邮路。' })
  else out.push({ title: '失信招领', lead: '青萝径北侧的红邮筒旁，藏着一条通往地下的邮路。', site: 'hatch' })
  if (seen('patch')) out.push({ title: '灯塔的眼睛', lead: '老周终于放下了修船的锤子。', done: true })
  else if (seen('lamp')) out.push({ title: '灯塔的眼睛', lead: '回到鱼市，把消息带给老周。', site: 'fisher' })
  else if (has(s, 'lens')) out.push({ title: '灯塔的眼睛', lead: '把透镜送回西北边的归鸟岬。', site: 'lightDoor' })
  else if (flag(s, 'metFisher')) out.push({ title: '灯塔的眼睛', lead: '去东岸星砂礁寻找透镜。', site: 'lens' })
  else out.push({ title: '鱼市旧事', lead: '老周在东边的摊子前等人。', site: 'fisher' })
  if (seen('lamp'))
    out.push({
      title: '七纸归风',
      lead: seen('wing')
        ? '在空旷处跳起后再按一次空格就能展翼。'
        : s.run.flight
          ? '靠近七只纸燕，接住从前的自己写下的愿望。'
          : '回归鸟岬，再推一次灯塔的门。',
      done: seen('wing'),
      site: seen('wing') || s.run.flight ? undefined : 'lightDoor',
    })
  if (seen('patch')) {
    const done = seen('homeward') || !!s.memory.deaths.ferryman
    out.push({
      title: '寻灯号',
      done,
      lead: done
        ? '三十七位乘客都等到了归航的灯。'
        : s.run.sailing
          ? '靠近海灯按 F 倾听。按 M 查看航线。'
          : '去鱼市东边的栈桥解缆，寻找四盏引航灯。',
      site: done || s.run.sailing ? undefined : 'moor',
    })
  }
  if (seen('pair')) out.push({ title: '半条铜鱼', lead: '缺失的那一半回来了。', done: true })
  else if (seen('reunion') || (has(s, 'charm') && !seen('fishCharm')))
    out.push({ title: '半条铜鱼', lead: '去湖岸找小满。', site: 'girl' })
  else if (seen('fishCharm'))
    out.push({
      title: '半条铜鱼',
      lead: s.stroll
        ? '去风铃坡，把铜鱼拿给方佩云看。'
        : afterTrust
          ? '回溯到「两双手」，把铜鱼拿给风铃坡的女人看。'
          : '在夜奔后的风铃坡，把铜鱼拿给女人看。',
      site: stage === 'trust' || s.stroll ? 'woman' : undefined,
    })
  else if (flag(s, 'metGirl')) out.push({ title: '半条铜鱼', lead: '在东南月螺汀找小满丢失的铜鱼。', site: 'cove' })
  else out.push({ title: '湖边的小孩', lead: '有人在停针湖东岸等妈妈。', site: 'girl' })
  if (seen('scar')) out.push({ title: '纱巾下面', lead: '终于知道了她是谁。', done: true })
  else if (!seen('coat')) out.push({ title: '旧斗篷', lead: '看看药舍床上叠着的衣服。', site: 'cape' })
  else if (!seen('glass')) out.push({ title: '旧斗篷', lead: '到停针湖西岸看看你的倒影。', site: 'mirror' })
  else if (!seen('name') && !seen('diary') && !seen('bitter'))
    out.push({ title: '旧斗篷', lead: '木屋的药方上记着什么？', site: 'desk' })
  else
    out.push({
      title: '旧斗篷',
      lead: late ? '回溯到「留在这里吗」，带着记住的线索再问婆婆。' : '回木屋后，当面问问婆婆。',
      site: stage === 'decide' || stage === 'home' || s.stroll ? 'indoor' : undefined,
    })
  if (seen('seven')) out.push({ title: '潮神的回声', lead: '七声归为一潮。', done: true })
  else if (!has(s, 'chime')) out.push({ title: '潮神的回声', lead: '从风铃坡取得铜铃。', site: 'bell' })
  else if (!seen('shells')) out.push({ title: '潮神的回声', lead: '读懂潮音石阵里贝壳的排列。', site: 'stones' })
  else out.push({ title: '潮神的回声', lead: '到潮神社敲响铜铃。', site: 'shrineBell' })
  return out
}
export function notes(s: Save) {
  const found = s.memory.clues
  const todo = errands(s)
  const danger = s.run.stage === 'rush' || s.run.stage === 'hunted'
  return folio(
    'notes',
    `<div class="split notes-split">
    <article>
      <div class="overline">${icon('diamond')} 当前旅程</div>
      <h3>${s.run.below ? '候潮邮局' : s.run.sailing ? '寻灯号' : chapters[s.run.stage][0]}</h3><p>${s.run.below ? '寻回退信，还给它们各自的年月。' : s.run.sailing ? '点亮引航灯，去天门崖。' : objective(s)}</p>
      ${control('album', icon('journal') + '许汐的画页　' + art.filter((p) => p.earned(s)).length + ' / ' + art.length, icon('arrow'), 'menu-link book-link')}
      ${control('fish-book', icon('wave') + '潮间鱼谱　' + collectedFish(s.memory.angling).length + ' / 6', icon('arrow'), 'menu-link book-link')}
      <h4>沿途见闻　${todo.filter((t) => t.done).length} / ${todo.length}</h4>
      ${danger ? '<p class="tip">身后的脚步还在。脱险后可以追踪沿途见闻。</p>' : ''}
      ${todo.map((t) => `<button class="errand ${t.done ? 'done' : ''}" ${((s.run.sailing && t.title === '寻灯号') || (s.run.below && t.title === '失信招领')) && !t.done ? 'data-cmd="map"' : t.site && !danger && !s.run.sailing && !s.run.below ? 'data-cmd="track-' + t.site + '"' : 'disabled'}>${icon(t.done ? 'check' : t.site ? 'pin' : 'wave')}<span><b>${t.title}</b><small>${t.lead}</small></span></button>`).join('')}
    </article>
    <article>
      <div class="overline">${icon('shell')} 留在潮中的记忆　${found.length} / ${clueIds.length}</div>
      ${foldedPages(s.memory.once)}
      ${
        found.length
          ? [...found]
              .reverse()
              .map((k) => `<div class="entry"><h4>${clues[k][0]}</h4><p>${clues[k][1]}</p></div>`)
              .join('')
          : '<div class="empty">海风还没有吹开第一页。<br>留意沿途的白色闪光。</div>'
      }
    </article>
  </div>`
  )
}
export function bag(s: Save) {
  return folio(
    'bag',
    `<article><div class="overline">${icon('bag')} 本轮随身物 · ${s.run.bag.length}</div>
    ${s.run.bag.length ? `<div class="inventory">${s.run.bag.map((item) => `<div class="entry"><h4>${icon(item === 'chime' ? 'bell' : item === 'compass' ? 'compass' : item === 'match' ? 'flame' : 'star')}${equipment[item][0]}</h4><p>${equipment[item][1]}</p></div>`).join('')}</div>` : '<div class="empty">行囊空空，肚子也是。</div>'}
    ${knows(s, 'antler') ? '<div class="hart-friend"><h4>白角岛鹿　·　拾月</h4><p>它会陪你走过林间与沙滩。进屋、追逐和离开陆地时先在外面等你。</p>' + control('companion', icon('bell') + (s.memory.hart?.follow ? '让拾月回湖边' : '招呼拾月同行'), '', 'option') + '</div>' : ''}
    <p class="tip">回溯会把行囊还原到当时的状态。</p></article>`
  )
}
export function archive(s: Save, active?: Ending, only = false) {
  const known = fateIds.filter((k) => s.memory.deaths[k])
  const id = active && s.memory.deaths[active] ? active : s.result || known.at(-1)
  const f = id ? endings[id] : undefined
  return folio(
    'archive',
    `<div class="split archive-split">
    <article>
      <div class="overline">已见 ${known.length} / ${fateIds.length}　·　死亡 ${deadCount(s.memory)} 次</div>
      <div class="archive-index">${fateIds
        .map((k, i) => {
          const reached = !!s.memory.deaths[k]
          const name = reached ? endings[k].title : '尚未遇见'
          const number = String(i + 1).padStart(2, '0')
          return `<button aria-label="${number} ${name}" aria-pressed="${id === k}" class="archive-line ${id === k ? 'active' : ''}" ${reached ? 'data-cmd="fate-' + k + '"' : 'disabled'}><em>${number}</em><span>${name}</span>${icon(reached ? (endings[k].type === 'death' ? 'skull' : 'shell') : 'lock')}</button>`
        })
        .join('')}</div>
    </article>
    <article class="fate-right">${
      f && id
        ? `<div class="overline">${icon(f.type === 'death' ? 'skull' : 'shell')} ${f.type === 'death' ? '死亡记录' : f.type === 'free' ? '普通结局' : '隐藏结局'}　·　经历 ${s.memory.deaths[id]} 次</div>
      <h3>${f.title}</h3>
      ${lookupEnd(s, id) ? (only ? control('replay-' + id, icon('play') + '重看演出', '', 'option replay-end') : '<p class="reel-note">从标题页或结局页打开档案，可以重看这段演出。</p>') : ''}
      <p>${f.cause}</p>${f.scene.map((line) => '<p>' + line + '</p>').join('')}<p class="gold">${f.hint}</p>`
        : '<div class="empty">尚未抵达任何结局。</div>'
    }
    </article>
  </div>`,
    only
  )
}
export function history(s: Save) {
  return folio(
    'history',
    `<article class="history-list"><p>回到一次抉择之前。沿途记忆和已见结局会保留。</p>
    ${
      s.history.length
        ? s.history
            .map(
              (run, i) =>
                `<button data-cmd="rewind-${i}" class="history-line">${icon('resume')}<span>${run.below ? '回信落在明天' : run.sailing ? '天门崖下' : chapters[run.stage][0]}</span><small>${run.below ? '候潮邮局' : run.sailing ? '寻灯号' : district(run.anchor.x, run.anchor.z)}</small>${icon('arrow')}</button>`
            )
            .reverse()
            .join('')
        : '<div class="empty">还没有可回溯的时刻。</div>'
    }
    ${menu('restart', '回到最初的海滩', 'wave')}
  </article>`,
    !!s.result
  )
}

export function conversation(scene: Scene, index: number) {
  const line = scene.lines[index],
    last = index === scene.lines.length - 1,
    choices = last && scene.options.length > 0
  return `<section class="talk-screen screen ${choices ? 'deciding' : ''}" data-cmd="next">
    <div class="letterbox"></div>
    ${choices ? `<nav class="answers">${scene.options.map((o, i) => control('choice-' + i, key(String(i + 1)) + '<span>' + o.title + '</span>', icon('diamond'), 'answer')).join('')}</nav>` : ''}
    <article class="speech">
      <div class="speaker"><i></i>${line.who}<i></i></div>
      <p class="words">${line.text}</p>
      ${choices ? '' : `<button data-cmd="next" class="more">${key('F')} ${last ? '继续' : '下一句'}${icon('diamond')}</button>`}
    </article>
    <div class="read-progress">${scene.lines.map((_, i) => '<i class="' + (i <= index ? 'lit' : '') + '"></i>').join('')}</div>
  </section>`
}
export function settlement(s: Save) {
  const id = s.result!,
    f = endings[id],
    count = s.memory.deaths[id] || 1
  const dead = f.type === 'death'
  return `<section class="screen settled ${dead ? 'died' : 'departed'}">
    <article>
      <div class="overline">${icon(dead ? 'wave' : 'shell')} 第${tide(s.memory.tides)}次潮汐　/　${dead ? '死亡' : f.type === 'free' ? '普通结局' : '隐藏结局'}</div>
      <h2>${f.title}</h2>
      <div class="outcome">${f.scene.map((line) => '<p>' + line + '</p>').join('')}</div>
      <p class="cause">${f.cause}</p>
      <p class="remark">${f.comment[Math.min(f.comment.length - 1, count - 1)]}</p>
      ${dead ? `<div class="tide-counter">同一死因　第 ${count} 次　·　共死亡 ${deadCount(s.memory)} 次</div>` : `<div class="tide-counter">本次探索　${duration(s.run.seconds)}　·　已见 ${Object.keys(s.memory.deaths).length} 个结局</div>`}
      <nav>
        ${hasTrain(id) && !s.stroll ? choice('afterstation', '番外 · 归乡站', false, 'journal') : ''}
        ${dead ? choice('rewind', '回到上次选择', true, 'resume', 'R') : s.stroll ? choice('walk-again', '继续散步', true, 'sun') : choice('stroll', '潮后散步', true, 'sun')}
        ${dead ? choice('restart', '重新登岛', false, 'wave') : s.stroll ? choice('end-walk', '回到原结局', false, 'resume') : choice('history', '重访抉择', false, 'resume')}
        ${choice('archive', '命运档案', false, 'journal')}
      </nav>
      <div class="settled-tail">${control('replay-' + id, icon('play') + '重看演出', '', 'small-link')}${dead ? '' : control('restart', '重新登岛', '', 'small-link')}${afterStory(id) >= 0 ? control('leaf-' + afterStory(id), icon('journal') + '翻看画页', '', 'small-link') : ''}${dead ? control('hint', '查看提示', icon('eye'), 'small-link') : ''}${control('title', '返回标题', icon('leave'), 'small-link')}</div>
      <p class="end-hint" hidden>${f.hint}</p>
    </article>
  </section>`
}

export function replayPanel(id: Ending, count: number) {
  return `<section class="film screen replay-stage">
    <p id="reel-text"></p>
    <div class="replay-title"><i></i>留影　·　第${tide(count)}次潮汐　/　${endings[id].title}</div>
    <div class="replay-controls">
      <button data-cmd="hide-replay" type="button" aria-label="隐藏控制栏，点画面恢复" title="隐藏控制栏，点画面恢复">${icon('eye')}${key('H')}</button>
      ${control('pause-replay', icon('pause') + '暂停', key('P'), '')}
      ${control('skip', icon('close') + '退出回看', key('Esc'), '')}
    </div>
    <div class="replay-track"><i></i></div>
  </section>`
}
export function confirmPanel(title: string, text: string, action: string, yes = '确认') {
  return `<section class="screen confirm"><article>${ornament}<h2>${title}</h2><p>${text}</p>
    <nav>${choice('back', '取消')}${choice(action, yes, true)}</nav>
  </article></section>`
}
export function fishing() {
  return `<section class="screen fishing">
    <article><span class="overline">${icon('wave')} 白沙湾</span><h2>等鱼游进金色水纹</h2>
      <div class="fish-track"><i></i><b id="shoal">◈</b></div>
      ${control('grab', key('F') + ' 捞鱼', '', 'option primary')}
      <p id="fish-tip">静一点，别惊动它。</p>
    </article>${control('back', icon('close'), key('Esc'), 'close')}</section>`
}
export function bells(s: Save) {
  return `<section class="screen bells">
    <article><span class="overline">${icon('bell')} 潮神社</span>
      <h2>七声归潮</h2>
      <p>${knows(s, 'shells') ? '浪来三，浪退二，归船再二。' : '按次序选取三组铃声。石阵里有提示。'}</p>
      <div class="ring-sequence" id="sequence"></div>
      <div class="bell-options">${[1, 2, 3, 4].map((n) => control('chime-' + n, icon('bell') + tide(n) + ' 声', key(String(n)), 'option')).join('')}</div>
      <p id="bell-tip">听一听潮水的回答。</p>
      ${control('reset-bells', '重新敲响', icon('resume'), 'small-link')}
    </article>${control('back', icon('close'), key('Esc'), 'close')}</section>`
}
