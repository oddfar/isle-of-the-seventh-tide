import {
  act,
  ask,
  back,
  choice,
  end,
  lines,
  me,
  say,
  show,
  wind,
  type Choice,
  type Scene,
  type SceneID,
} from './dialogue'
import { knows, type Save } from './model'
import {
  boxLabel,
  collected,
  filled,
  generator,
  holding,
  isBox,
  isLetter,
  letters,
  metPost,
  readCount,
  receipt,
  sent,
  sentCount,
  type Box,
} from '../cavern/letters'

const clerk = (text: string, pose = 'talk', cue?: string) => say('阿沅', text, pose, cue)
const written = (text: string, cue?: string) => say('旧信', text, 'letter', cue)
function mailbox(s: Save, id: Box) {
  const once = s.memory.once
  const label = boxLabel[id]
  if (filled(once, id)) return lines([say('邮筒', '「' + label + '」已经收过一封了。投递员吃饭时间，恕不退货。')])
  const carried = holding(once)
  if (!carried.length) return lines([me('「' + label + '」。我得先找到能投进去的信。')])
  const intro =
    id === 'before' ? '投往已经过去的日子。' : id === 'now' ? '投递到现在，就在这儿。' : '投往还没来得及过的明天。'
  const choices: Choice[] = carried.map((k) =>
    choice(letters[k].name + '　·　' + letters[k].to, { kind: 'post', id: k, box: id })
  )
  return ask([say('邮筒', '「' + label + '」' + intro + '要寄哪一封？')], ...choices, back('先放回邮袋'))
}

/** 三枚邮戳和主线物品分开记。玩家可以随时上楼，也能带着未投出的信跨过一次潮汐。 */
export function lostMail(id: SceneID, s: Save): Scene | undefined {
  const once = s.memory.once
  if (isBox(id)) return mailbox(s, id)
  if (isLetter(id)) {
    const item = letters[id]
    if (once.includes(sent(id))) return lines([me('信已经送到了。这里还留着一枚小小的凹痕。')])
    if (once.includes(collected(id))) return lines([written(item.to), ...item.lines.map((l) => written(l))])
    return lines(
      [
        wind(
          id === 'rib'
            ? '鲸肋之间卡着封油纸信。封蜡上有一道碗形的豁口。'
            : id === 'hold'
              ? '潮水退开了。破邮船底下的帆布袋里，只有这封信没湿。'
              : '瀑布后有个石洞。一个孩子仔细地把信和干花叠在一起。',
          'rustle'
        ),
        written(item.to, 'page'),
        ...item.lines.map((l) => written(l)),
        me(
          id === 'rib'
            ? '一碗没凉的面，寄到明天可就糊了。'
            : id === 'hold'
              ? '信封的线是从右往左缝的。我小时候也是这么缝。'
              : '写信的人想赶在船出事以前，拉她一把。',
          'letter'
        ),
      ],
      { kind: 'collect', id }
    )
  }
  switch (id) {
    case 'hatch':
      return ask(
        once.includes(metPost)
          ? [me('邮路还开着。下面的回声像是有人在喊我。')]
          : [
              wind('青萝底下有一扇石门，门缝里透出暖光。锁眼堵着一截红线。', 'wood'),
              say('字条', '候潮邮局。失信招领。拾阶而下，水涨勿行。'),
              me('有邮局，应该就有船吧？再不济，把自己寄回去。'),
            ],
        choice('沿石阶走下去', act('descend')),
        back('再逛逛海岛')
      )
    case 'up':
      return ask(
        [me('沿着上行石阶就能回到青萝径。没投出去的信我先替他们收好。')],
        choice('返回地面', act('ascend')),
        back('留在洞里')
      )
    case 'dynamo':
      if (once.includes(generator))
        return lines([
          say('潮汐钟', '退潮闸开。下一次涨潮时间……昨天。', 'talk', 'gear'),
          me('那我大概还有负二十四个小时。'),
        ])
      return ask(
        [
          wind('一根锈红的皮带连着排水闸门。轮子上留着六种记号。'),
          say('字条', '「贝壳听浪，铃响退潮。」从左到右，对准贝、潮、铃。'),
          me('转一个轮子，右边那个就倒着走一格。先从最左边调起。'),
        ],
        choice('握住转柄', act('startWheel')),
        back('等一等')
      )
    case 'wetNote':
      return lines([
        say('潮汐钟', '咔嗒。咔嗒。退潮。', 'talk', 'gear'),
        wind('洞壁里传来一阵沉闷的轰鸣。水沿着石阶，一格一格往下退。', 'rumble'),
        me('中间有条船！舱底下好像压着什么。'),
      ])
    case 'mailwoman':
      if (sentCount(once) === 3) {
        if (!once.includes(receipt))
          return lines(
            [
              clerk('都是签收。小满的回执上，画了牵在一起的两只手。'),
              me('那碗面呢？'),
              clerk('吃完了。六十年来第一碗没泡烂的面。', 'smile'),
              clerk('还有一封没领的。寄信人许汐，收信人也叫许汐。劳驾，伸一下手。', 'deliver', 'page'),
            ],
            act('acknowledge')
          )
        return ask(
          [clerk('许汐。你的信还在这儿。现在要回她吗？')],
          choice('再读一遍信', show('receipt')),
          back('我先想想')
        )
      }
      if (!once.includes(metPost))
        return lines(
          [
            clerk('候潮邮局，阿沅值班。寄件还是取件？'),
            me('你们这儿寄一个活人，按件算还是按斤算？'),
            clerk('活的不收。死了的自个儿就能飘回去。', 'talk'),
            wind('她很认真地翻了两页价目表。', 'page'),
            clerk('船沉那天，有三封信没投出去。鲸骨滩有一封，流萤瀑一封。最后一封压在水底。'),
            clerk(
              once.includes(generator)
                ? '水已经退了。找到信以后，看清它们各自要去的日子。'
                : '东边有个转轮发电机，先把退潮闸打开。信要寄到合适的日子。'
            ),
            clerk('我们不认地址，只认时间。潮前是过去，今夕就是现在，潮后是未来。'),
          ],
          act('postGreeting')
        )
      return lines([
        clerk('已找到 ' + readCount(once) + ' 封，送达 ' + sentCount(once) + ' 封。'),
        clerk(
          !once.includes(generator)
            ? '去东边的机房，调好轮子，水才会退下去。'
            : readCount(once) < 3
              ? '鲸骨滩、流萤瀑，还有湖心那条船。按 M 查看我画的图。'
              : '右手边三个筒，青的送过去，红的送现在，蓝的送未来。'
        ),
      ])
    case 'stampError':
      return lines([
        say('邮筒', '咚！查无此时。', 'talk', 'wood'),
        me('好家伙，还知道退信。看看收件人说的是哪一天。'),
      ])
    case 'stampBefore':
    case 'stampNow':
    case 'stampAfter': {
      const item = id === 'stampBefore' ? letters.cascade : id === 'stampNow' ? letters.rib : letters.hold
      const complete = sentCount(once) === 3
      return lines([
        wind(item.reply, 'bell'),
        complete ? clerk('三封都到了。小姑娘，到柜台来一趟。') : me('还差 ' + (3 - sentCount(once)) + ' 封。'),
      ])
    }
    case 'receipt':
      return ask(
        [
          written('给登岛第一天的我。', 'page'),
          written('你现在十九。我七十九。六十年里，只有你肯给我寄信。'),
          written('第一次看着船沉下去，我躲在木屋里哭了整夜。第二回，我把药放进了鱼肚子。'),
          written('我骗你说是手滑。你问我还要撒几回谎。'),
          written('许汐，害怕了六十年的人，还有资格回家吗？'),
          me(knows(s, 'scar') ? '她问的原来一直是这个。' : '这封信的最后一笔停在纸上。墨还没有干。', 'letter'),
        ],
        choice('写回信，寄往六十年后', show('mailBack')),
        back('先把信带回岛上')
      )
    case 'mailBack':
      return ask(
        [
          me('「我也会害怕。可是如果你每一次都替我选，我就永远不会知道，自己到底有没有勇气。」', 'letter'),
          me('「明天我回家。你要是愿意，我来接你。」', 'letter'),
          clerk('这封信只寄一次。信出了手，这一轮就到站了。'),
        ],
        choice('盖上邮戳，让她收到', end('letter')),
        back('把信折好，再想想')
      )
  }
}
