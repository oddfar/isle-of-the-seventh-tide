import { chapterIds, knows, type Save } from '../story/model'
import type { Ending } from '../story/endings'
import { control, icon, tide } from './glyph'

/** 画页按关键场景解锁。旧存档没有夜行标记时，读档案与当前章节判断是否亲历过夜奔。 */
const hasWalkedAtNight = (s: Save) =>
  s.memory.once.includes('night-walk') ||
  chapterIds.indexOf(s.run.stage) >= chapterIds.indexOf('rush') ||
  !!s.memory.deaths.tide ||
  s.history.some((r) => chapterIds.indexOf(r.stage) >= chapterIds.indexOf('rush'))
export const art = [
  {
    id: 'windpage',
    name: '两股海风',
    site: '风铃坡',
    clue: '在海边小路旁，看看那棵挂着铜铃的树。',
    words: [
      '风从海的那面来，铃下的红布便往山上去。',
      '我拆下发带，和它系在一起。两条布拉得笔直，像有两个人隔着一棵树，都不肯松手。',
    ],
    earned: (s: Save) => knows(s, 'wind'),
  },
  {
    id: 'footpage',
    name: '两步之外',
    site: '眠潮滩',
    clue: '选一个听得见海浪的地方过夜。',
    words: ['我数了数，身后那串脚印一共二十三步。', '我只走了二十一。', '真缺德。蹭我的路，连鞋都不穿。'],
    earned: hasWalkedAtNight,
  },
  {
    id: 'sailpage',
    name: '灯火有名字',
    site: '天门崖',
    clue: '搭上寻灯号，去听四盏引航灯。',
    words: [
      '从前我总觉得，天黑了，海上的灯会显得很孤单。',
      '后来我一盏一盏叫他们的名字。',
      '数到三十七的时候，水面上已经挤得像过年。',
    ],
    earned: (s: Save) => !!s.memory.deaths.ferryman || knows(s, 'homeward'),
  },
  {
    id: 'mailpage',
    name: '失信招领',
    site: '候潮邮局',
    clue: '青萝径有只红邮筒。留意一封寄给自己的信。',
    words: [
      '阿沅很郑重地削了铅笔，让我在收件人那一栏签字。',
      '我问她，信搁了六十年，怎么还收昨天的邮费？',
      '她说，涨价通知也在路上。',
    ],
    earned: (s: Save) => knows(s, 'received'),
  },
  {
    id: 'trainpage',
    name: '麦浪',
    site: '归乡站',
    clue: '走到海岛之外，听一听远处的汽笛。',
    words: ['离开站台，天边有一片金色的海。', '我听见风吹过麦田。', '这一次，它只往一个方向吹。'],
    earned: (s: Save) => !!s.memory.deaths['12211221'] || !!s.memory.deaths.dawn,
  },
]
export function afterStory(id: Ending) {
  return id === 'dawn' || id === '12211221' ? 4 : id === 'letter' ? 3 : id === 'ferryman' ? 2 : -1
}
export function artSource(index: number) {
  const page = art[index]
  const source = document.getElementById('illustration-' + page.id)?.textContent
  return source ? 'data:image/webp;base64,' + source : import.meta.env.BASE_URL + 'art/' + page.id + '.webp'
}
export function book(s: Save, index: number, magnify = false) {
  const n = art.filter((a) => a.earned(s)).length
  const page = art[index],
    on = page.earned(s)
  if (magnify && on)
    return `<button data-cmd="art-expand" class="view-original" title="收起大图">
    <img alt="${page.name}" src="${artSource(index)}"><span>${icon('close')}</span></button>`
  return `<section class="book">
    <div class="book-plate">
      ${
        on
          ? `<button data-cmd="art-expand" class="plate-image" title="放大画页"><img alt="${page.name}" src="${artSource(index)}">${icon('full')}</button>`
          : `<div class="plate-missing">${icon('shell')}<i>第 ${tide(index + 1)} 张</i></div>`
      }
    </div>
    <div class="book-description">
      <div class="overline">${icon('journal')} 许汐的画页　${n} / ${art.length}</div>
      <h3>${on ? page.name : '还没画完'}</h3>
      <p class="postmark">${on ? icon('pin') + page.site : '留在岛上的提示'}</p>
      <div class="painting-quote">${(on ? page.words : [page.clue]).map((p) => '<p>' + p + '</p>').join('')}</div>
      <div class="turns">
        ${control('art-prev', icon('arrow'), '', 'back-leaf')}
        <span>第 ${tide(index + 1)} 页</span>
        ${control('art-next', icon('arrow'), '', 'next-leaf')}
      </div>
      <div class="thumbs">${art.map((v, i) => `<button aria-label="${v.earned(s) ? v.name : '尚未解锁的第' + (i + 1) + '页'}" data-cmd="leaf-${i}" class="${i === index ? 'open' : ''}">${v.earned(s) ? '<img alt="" src="' + artSource(i) + '">' : icon('lock')}</button>`).join('')}</div>
    </div>
  </section>`
}
