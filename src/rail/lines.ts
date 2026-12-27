import type { Save } from '../story/model'
import { knows } from '../story/model'
import { type Stop, type RailState } from './trip'

export type Voice = '许汐' | '乔姨' | '列车广播' | '站台' | '车窗' | '行李条' | '邮戳' | '菜单'
export type Cue = 'bell' | 'punch' | 'smile' | 'rustle' | 'page' | 'wave' | 'glass' | 'sigh'
export type RailLine = { who: Voice; words: string; cue?: Cue }
type Answer = { title: string; reply?: 1 | 2; leave?: boolean; later?: boolean }
export type RailTalk = { lines: RailLine[]; answers?: Answer[] }
const say = (who: Voice, words: string, cue?: Cue): RailLine => ({ who, words, cue })
const me = (words: string, cue?: Cue) => say('许汐', words, cue)
const jo = (words: string, cue?: Cue) => say('乔姨', words, cue)
const wind = (words: string, cue?: Cue) => say('站台', words, cue)

export const actions: Record<Stop, string> = {
  gate: '回望来路',
  board: '看看车次',
  sign: '站名牌',
  case: '查看旧皮箱',
  clock: '听一听钟',
  bench: '看看椅背',
  ticket: '请乔姨检票',
  tea: '拿一杯热茶',
  wheat: '听麦田里的风',
  mail: '寄一张明信片',
  engine: '和火车头打招呼',
  aisle: '核对车厢号',
  seat: '在窗边坐下',
  bag: '看行李架',
  diner: '看看今天的菜单',
  tail: '朝来时的路看',
}
export function lineFor(id: Stop, s: Save): RailTalk {
  const r = s.rail!
  const pair = s.result === 'dawn'
  switch (id) {
    case 'gate':
      return {
        lines: [
          say('列车广播', '各位旅客，请妥善保管自己的行李，以及来时的记忆。'),
          me('走回去，海会不会还在那里？'),
        ],
        answers: [
          { title: '留在归乡站', later: true },
          { title: '回到结局页', leave: true },
        ],
      }
    case 'ticket':
      return r.checked
        ? {
            lines: [
              jo('不用再剪了。再剪就只剩围着洞的一圈纸啦。', 'smile'),
              jo(pair ? '老太太的票也验过了。她把七号车靠窗的座儿留给你了。' : '七号车，靠窗。车门开着呢。'),
            ],
          }
        : {
            lines: [
              jo('小姑娘，鞋底擦一擦。你差点把海也带上车了。', 'smile'),
              me(pair ? '乔姨，我买的是两张票。' : '请问这趟车，真的到家吗？'),
              jo(pair ? '看见了。那位老太太说，窗边的座儿留给你。' : '车只负责开到站。回家那段路，得你自己走。'),
              jo('咔嚓。七号车，靠窗。', 'punch'),
              me('票上缺了块小月亮。'),
              jo('我剪得圆吧？跟一个姑娘练了六十年。', 'smile'),
            ],
          }
    case 'board':
      return {
        lines: [
          say('列车广播', '开往故乡的列车即将出发。'),
          wind(
            r.checked
              ? '七号车门敞开着。右手边的窗边座位上，铺着一块叠好的白手帕。'
              : '车门上贴着一张纸条。「未检票的旅客，请先去站房找乔姨。」',
            'page'
          ),
        ],
      }
    case 'sign':
      return {
        lines: [
          wind('「归乡站」。牌子背面有好几排身高线，最矮的一道只到你的膝盖。', 'rustle'),
          wind('旁边写着：「这次长高了三厘米。下回不许踮脚。」'),
          me('……字是我妈写的。'),
        ],
      }
    case 'clock':
      return {
        lines: [
          wind('这只钟不是不准。最后一分钟，秒针会多走一圈。', 'glass'),
          me('它在等谁？'),
          say('列车广播', '正在奔跑的旅客，请慢些。本次列车等您。'),
        ],
      }
    case 'bench':
      return {
        lines: [
          wind('椅背上刻着「许汐坐过这里」。'),
          me('谁这么没公德心？'),
          wind('下面是你刚学会写名字时那个歪歪扭扭的「汐」。', 'rustle'),
          me('……批评得有点早了。'),
        ],
      }
    case 'case':
      return {
        lines: [
          say('行李条', '拾得地点，海面。失主，许汐。件数，六十。', 'page'),
          me('这么小的箱子，装得下六十件？'),
          wind('搭扣自己弹开了。里面是六十张日历，每一张都撕到了六月七日。', 'glass'),
        ],
      }
    case 'tea':
      return {
        lines: r.seen.includes('tea')
          ? [wind('柜台上又放了一杯茶，杯底压着上回的欠条。'), me('好吧，原来「下次再给」真有下次。', 'smile')]
          : [
              wind('柜台上放着两只杯子。一只还热，一只已经凉了。', 'rustle'),
              me('多少钱？'),
              wind('茶钱箱上贴着「下次再给」。你对这个说法向来有点警惕。'),
              me('我把热的拿走。凉的那杯，是我上次倒的吧。'),
            ],
      }
    case 'wheat':
      return {
        lines: [
          wind('风过麦梢，一浪赶着一浪。', 'rustle'),
          me('原来离开海了，还是听得见潮声。'),
          wind(
            knows(s, 'antler')
              ? '麦穗晃了晃。两截白白的鹿角一闪就没了。'
              : '路边的麻雀蹦了两步。这一次，你没急着回头。'
          ),
        ],
      }
    case 'mail':
      return r.reply
        ? { lines: [say('邮戳', '已寄出。寄达时间，昨天。', 'page'), me('好快。就是不敢问怎么寄的。')] }
        : {
            lines: [
              wind('候潮邮局的红邮筒旁留着一张空白明信片。背面有行小字，「替我开一会儿车窗吧。　小满」', 'page'),
              me('只够写一句话。寄给谁呢？'),
            ],
            answers: [
              { title: '寄给昨天的我　别怕，路上有人等你', reply: 1 },
              { title: '寄给小满　我会替你把车窗打开', reply: 2 },
              { title: '先收好，等想清楚再写', later: true },
            ],
          }
    case 'engine':
      return {
        lines: [
          me('你好，能送我回去吗？', 'wave'),
          wind('蒸汽忽地喷了出来。', 'rustle'),
          me('……点头就行，倒也不用吐口水。', 'smile'),
        ],
      }
    case 'aisle':
      return {
        lines: [wind('七号车，座位从一号排到三十七号。', 'rustle'), wind('窗边的那一张，没有号码，只写着你的名字。')],
      }
    case 'bag':
      return {
        lines: [
          wind('网兜里有顶旧草帽。帽檐上别着一枚铜鱼。', 'glass'),
          me(knows(s, 'pair') ? '拼起来了。她们两个一定已经见过面了。' : '只有一半。另一半，会不会在谁的衣领里？'),
        ],
      }
    case 'diner':
      return {
        lines: [
          say('菜单', '今日供应　椰汁、杨梅、香煎海鱼。', 'page'),
          me(
            (s.memory.deaths['11'] ?? 0) > 0
              ? '能不点鱼吗？我有非常具体的过敏史。'
              : '要一杯椰汁。鱼就免了，我路上刚吃过。',
            'smile'
          ),
          say('菜单', '温馨提示　本车的鱼先由厨师尝过。厨师目前健在。'),
        ],
      }
    case 'tail':
      return {
        lines: [
          say('车窗', '铁轨在麦子里合成了一条细线。'),
          me(pair ? '我们走过这么远啊。' : '那座岛，好像比我想的要小。'),
          say('车窗', '玻璃上留着两个人的呼吸。'),
        ],
      }
    case 'seat':
      return r.checked
        ? {
            lines: [
              wind(
                pair
                  ? '靠过道的座位上搭着件旧斗篷。斗篷的主人去找热水了。'
                  : '坐垫上叠着一条白手帕，角上绣着一枚金色的贝壳。',
                'rustle'
              ),
              me(
                knows(s, 'reunion') || r.reply === 2
                  ? '答应过小满，要替她开一会儿窗。'
                  : '窗扣没有生锈。这一次，我想把风也带回家。'
              ),
            ],
            answers: [{ title: '坐在窗边' }, { title: '再去走走', later: true }],
          }
        : { lines: [wind('座位上压着一张便签。「先去检票，别又忙着给海鸥让座。」', 'page'), me('先去找乔姨。')] }
  }
}
export function aside(r: RailState, pair: boolean) {
  const t = r.seconds
  if (t > 2.7 && t < 7.7) return '站台往后退了。这一次，我没有。'
  if (t > 17 && t < 22.6)
    return r.seen.includes('tea') ? '热茶没洒。我把另一只杯子也带上了。' : '一只麻雀跟着车窗飞了一小段。'
  if (t > 28.8 && t < 34.3)
    return r.open
      ? pair || r.reply === 2
        ? '小满，听得见吗？是麦子在响。'
        : '听得见吗？是麦子在响。'
      : '玻璃里，海岸线和我的影子重叠了。'
  if (t > 41.8 && t < 47.5)
    return pair ? '旁边的人睡着了。她的手还握着我的。' : '车窗起了雾。有人在另一边画了个笑脸。'
  if (t > 54.6 && t < 59.8)
    return r.reply === 1
      ? '昨天的我已经收到了。她在明信片上画了一道弯弯的月亮。'
      : r.open
        ? '海风一直跟到了这里。'
        : '远处那扇亮着的窗，我认得。'
  if (t >= 61) return '下一站，故乡。'
  return ''
}
