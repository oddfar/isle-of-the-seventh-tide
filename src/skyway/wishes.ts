import { kiteFlag, wingCount } from './gliding'

/** 七张从账本上撕下来的纸，折痕两面由两个人隔年作答。 */
export const wishes = [
  ['想去比灯塔高的地方。', '你小时候站在凳子上就敢说这话。凳子腿还是我修的。'],
  ['想让湖里的时间也走一走。', '修过了。每回拨快一刻钟，水里的我就老一岁。'],
  ['想请风把头发吹长。', '小辫子够长了。你看，已经能绕过我的手背。'],
  ['想有一天，晚饭没有鱼。', '记下了。锅里有半只烤地瓜，趁热。'],
  ['想回家，会一会老朋友。', '有人搬了家，有人换了名字。去了记得敲门，别站在门口猜。'],
  ['想听她把那场船难讲完。', '那天我松开了一个人的手。再抬头，才发现海上全是手。'],
  ['想让从前的我，自己选。', '这一行字不是我的。她沿折痕把最后一只纸燕展平，放在我掌心。'],
] as const

export function foldedPages(flags: string[]) {
  const n = wingCount(flags)
  if (!n) return ''
  return (
    '<details class="wishes" ' +
    (n === 7 ? 'open' : '') +
    '><summary>纸燕的背面　' +
    n +
    ' / 7</summary>' +
    wishes
      .map(([line, back], i) =>
        flags.includes(kiteFlag(i))
          ? '<div><b>' +
            String(i + 1).padStart(2, '0') +
            '</b><p>「' +
            line +
            '」<small>' +
            back +
            '</small></p></div>'
          : ''
      )
      .join('') +
    '</details>'
  )
}
