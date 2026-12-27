import {
  act,
  ask,
  back,
  choice,
  end,
  granny,
  lines,
  me,
  say,
  show,
  stage,
  wind,
  type Scene,
  type SceneID,
} from './dialogue'
import { has, knows, truthReady, type Save } from './model'

/** 岛上发生的事永远从当下开始。看过的东西只改变眼前的话，不预先说破答案。 */
export function mainScene(id: SceneID, s: Save): Scene | undefined {
  const count = s.memory.deaths
  const met = knows(s, 'scar')
  switch (id) {
    case 'intro':
      return lines([
        wind('海水从靴子里退了出去。你睁开眼，嘴里全是沙子。', 'surf'),
        me('最后记得的，是一个女孩推了我一把。她把船留给了我。'),
        me('几天没吃饭，还逃了半宿的命……行吧，先看看这儿有什么能吃的。'),
      ])
    case 'coconut':
      return lines(
        [
          me(
            s.memory.tides > 1
              ? '又是你，小椰子。我这辈子最稳定的一顿饭。'
              : '奇迹啊，椰子！总算遇见一个不用追就能吃到的。'
          ),
          wind('你捡了块石头，用力一磕。清甜的汁水顺着手腕淌了下来。', 'crack'),
          say('婆婆', '孩子！到这边来。鱼还热着呢。'),
        ],
        act('drink')
      )
    case 'granny': {
      const first = met
        ? [
            granny('汐，来。趁还没凉。', 'offer'),
            me('你明知道我已经认出你了。'),
            granny('我也知道你还会想走。这是我唯一会的办法。', 'offer'),
          ]
        : count['11']
          ? [
              granny(
                count['11'] > 1 ? '这回放得更少了。你说苦，我记着呢。' : '这回别一口吞了。上回你连鱼都没来得及放下。',
                'offer'
              ),
              me('上回？可我刚刚才……'),
              granny('人老了，记混了。要不，你自己去湾里捉一条？', 'offer'),
            ]
          : [
              granny('饿坏了吧？我是送你上岛那女孩的奶奶。她托我来找你。', 'offer'),
              wind('风掀起她的纱巾。烤鱼的皮还在冒油，香得你几乎站不稳。'),
              me(
                knows(s, 'received')
                  ? '「我把药放进了鱼肚子。」那封信里的字，一下子全想起来了。'
                  : '鱼都替我挑好刺了。好得……有点可疑。'
              ),
            ]
      return ask(first, choice('饿坏了，吃掉烤鱼', end('11')), choice('谢谢您，我自己去捉', show('refusal')))
    }
    case 'refusal':
      return lines(
        [granny('……也好。顺着来时的小路往南走，白沙湾里有银鳞鱼。'), me('她叹了口气。那条鱼怎么也跟着叹了口气？')],
        stage('fish')
      )
    case 'fish':
      return ask(
        [wind('一尾银鱼在滩边打转，月牙似的尾巴时隐时现。'), me('先蹲下。等它游到手心里，再一把捞起来。')],
        choice('卷起袖子，摸鱼', act('fish')),
        back('再找找别的东西')
      )
    case 'catch':
      return lines(
        [
          me('抓到了！我宣布，从今天起你就是我的救命恩鱼。', 'fish'),
          me('得找个背风的地方生火。沙滩上那圈石头，好像是个旧火塘。'),
        ],
        act('caught')
      )
    case 'fire':
      return lines(
        [
          wind('木棍转得手心起泡，终于冒出一缕烟。你小心地吹了口气。', 'fire'),
          me('熟了！自己烤的鱼，哪怕有一半是炭，也吃得放心。', 'sit'),
          wind('太阳沉进海里。树丛收住了风，水边的沙地还能看见很远。'),
        ],
        act('cook')
      )
    case 'brush':
      return ask(
        [me('这里暖和，叶子又厚。连枕头都省了。'), wind('左边的叶子动了一下。右边也动了一下。', 'rustle')],
        choice('钻进树丛睡下', end('121')),
        back('再看看岸边')
      )
    case 'shore':
      return ask(
        [me('离海这么近，睡醒大概就能直接洗脸了。至少四周没有遮挡。')],
        choice('枕着背包，在岸边过夜', show('wake')),
        back('再看看树丛')
      )
    case 'wake':
      return lines(
        [
          wind('半夜。你是被脚步声吵醒的。', 'steps'),
          wind('你翻了个身。脚步停下。两秒后，又多走了两步。', 'extraSteps'),
          me(
            has(s, 'chime') ? '有东西趴在我的影子上。铜铃在发烫……' : '枕头下面多了一只小铜铃。铃里有人在喊，快跑！',
            'bell',
            'scare'
          ),
        ],
        act('wake')
      )
    case 'meetPair':
      return lines(
        [
          wind('鞋尖磕到石头。一只布满皱纹的手把你从地上拽了起来。', 'fall'),
          granny('快起来，别在我的树底下摔第二次。'),
          say('女人', '别信她！她是个巫婆。我知道路……快来！'),
          me('她们竟然同时朝我伸出了手。'),
        ],
        act('meet')
      )
    case 'trust':
      return ask(
        [
          granny('进屋来。先把门关上，我告诉你那条鱼是怎么回事。'),
          me(count['11'] ? '这次我一定要听听，她怎么解释自己那手好厨艺。' : '她的手心烫得吓人。'),
        ],
        choice('握住婆婆的手', act('sanctuary')),
        back('先松开手')
      )
    case 'woman':
      if (s.stroll) {
        if (knows(s, 'fishCharm') && !knows(s, 'reunion'))
          return ask(
            [say('女人', '我叫方佩云。那边的孩子，有没有让你替她带什么东西？')],
            choice('拿出半条铜鱼', show('mother')),
            back('再去看看')
          )
        return lines([
          say(
            '女人',
            knows(s, 'reunion')
              ? '她小时候不肯吃鱼。我把酱汁浇在饭上，她还是挑得出来。'
              : '我等的是个扎小辫的姑娘。听说她很喜欢在湖边画画。'
          ),
          me(knows(s, 'reunion') ? '她说，回家以后想吃你做的饭。' : '她叫小满，对吧？她也一直在等你。'),
        ])
      }
      return ask(
        [
          say(
            '女人',
            knows(s, 'reunion')
              ? '小满还在湖边吗……我很饿，别跟着我。'
              : '她给你吃过东西没有？我也好饿。我饿了……很久了。'
          ),
          wind(
            knows(s, 'reunion')
              ? '她摸了摸颈上空荡荡的花绳，另一只手悄悄探进了草里。'
              : knows(s, 'fishCharm')
                ? '她的衣领里有半条鱼。断口和小满画出的月牙严丝合缝。'
                : '她的另一只手一直藏在背后。'
          ),
        ],
        ...(knows(s, 'fishCharm') && !knows(s, 'reunion') ? [choice('把小满的铜鱼拿给她看', show('mother'))] : []),
        choice('跟着她走', end('1222')),
        back('先退一步')
      )
    case 'mother':
      return lines(
        [
          say('女人', '……小满？她还记得我？'),
          me('她说，等你把这条鱼拼好，她就能回家了。'),
          wind('一把短刀掉进草里。女人把自己的半枚铜鱼放到你手心。', 'drop'),
          say('女人', '带她离开。趁我还能认出这东西，走。'),
        ],
        act('reunite')
      )
    case 'indoor': {
      if (s.stroll)
        return ask(
          [
            granny(met ? '饭在锅里，走之前记得吃。红薯，没放鱼。' : '我这间药舍，头一回有客人知道路，还肯回来。'),
            me('屋里的钟怎么还在走？'),
            granny('它想走就让它走吧。明天再见，是件好事。'),
          ],
          ...(!met && truthReady(s) ? [choice('拿出旧斗篷，问她是谁', show('truth'))] : []),
          back('明天见')
        )
      if (s.run.stage === 'home')
        return lines(
          [
            granny('刚刚去药铺查过了。那条烤鱼……我不小心把毒洒上去了。幸亏你没吃。'),
            me(
              count['11']
                ? '没吃？我连死前最后一口是什么味儿都记得。'
                : '毒还能不小心洒到鱼肚子里？还有，您哪来那么大力气？'
            ),
            granny('年轻时爱捣鼓药，大力丸还剩两粒。女孩的船，也是我亲手造的。'),
            granny('我只能救你一次。包放在这儿，东西带全了再上路。'),
            me('她说得很快，像把同一句话背过几百遍。窗外已经有了晨光。'),
          ],
          act('prepare')
        )
      return ask(
        [
          granny(
            met ? '你想好了？要回家，还是和我一起留下来？' : '海那头可没有这儿自在。过几天安生日子，又有什么不好？'
          ),
          me('在家连几点睡觉都有人管。可我突然很想听他们再唠叨一回。'),
        ],
        ...(truthReady(s)
          ? [choice(met ? '我们得谈谈那个下午' : '拿出旧斗篷，问她是谁', show(met ? 'key' : 'truth'))]
          : []),
        choice('准备木筏，我要回家', stage('wood')),
        choice('就留在岛上过日子', end('12212')),
        back('让我再看看这间屋子')
      )
    }
    case 'truth':
      return lines(
        [
          me('金线缺了一针。那是我十三岁做的斗篷，连拆错的地方都对得上。'),
          granny('你还是爱追根究底。过了六十年，也没改。', 'reveal'),
          wind('纱巾垂了下来。右眼下那道斜疤，是小时候爬窗，磕在窗钩上留下的。'),
          me('那道疤……你是我？'),
          granny('有一年，我选择留下来。六十年后我才明白，海里能把人送回来的，只有死。', 'reveal'),
          granny('我见过那条船在崖外翻过来。那下面有比死更坏的事。只要你还会从沙滩上睁眼，我就还有时间。', 'reveal'),
          me('所以每一次，你都说毒是洒错了。'),
        ],
        act('truth')
      )
    case 'key':
      if (s.stroll) return lines([granny('有空回来坐一坐。只要你肯敲门，我就在。', 'reveal')])
      return ask(
        [granny('我一直以为，替你把那天下午留住，就是护着你。', 'reveal'), me('可那天下午过完了，才有明天。')],
        choice('接过钥匙，我来守岛', end('keeper')),
        choice('我要去找另一条路', stage('wood')),
        back('先把这件事记下来')
      )
    case 'timber':
      return lines([me('一块船板。钉眼全裂了，凑合能用。')], act('timber'))
    case 'plank':
      return lines([me('木棚后捡到的杉木板。等我有钱了，一定回这里补个欠条。')], act('plank'))
    case 'haunt':
      return lines(
        [
          wind('天突然黑了。你数了数地上的影子。', 'rumble'),
          me('一、二……这附近，明明只有我一个人。', 'fall', 'scare'),
          say('背包', '指南针、装着一颗子弹的枪、小刀、白蜡烛、打火机。'),
        ],
        stage('hunted')
      )
    case 'backpack':
      return {
        ...ask(
          [me('枪只能打一回。眼前这团东西，连头都数不清。快想办法！')],
          choice('举起蜡烛', end('122111')),
          choice('打火机，点火！', show('scorched')),
          choice('用小刀刺过去', end('122113'))
        ),
        lock: true,
      }
    case 'scorched':
      return lines(
        [
          wind('咔哒。火舌舔上枯枝。鬼好奇地伸手来碰，指尖一下子烧成了灰。', 'flare'),
          me('……婆婆，你这个好人。', 'light'),
          wind('你守着最后一点火，直到天空泛白。海面很平静，像什么都没发生过。'),
        ],
        act('light')
      )
    case 'boat':
      return ask(
        [
          me(
            knows(s, 'patch')
              ? '这些钉子果然都朝里。老周拦着我坐它，恐怕有道理。'
              : '补丁打得还挺结实。能坐着回家，谁想自己划水啊。'
          ),
        ],
        choice('登上小船', end('1221121')),
        back('先不登船')
      )
    case 'drift':
      return ask(
        [me('够粗，也够长。就是这趟回家的船票，得用两条胳膊来付。')],
        choice('抱住浮木，跳下去', show('float')),
        back('再看看船')
      )
    case 'float':
      return lines(
        [
          me('就这么走了？突然有点想来点刺激的……'),
          wind('老天爷听见了。一个浪头拍掉了你手里的浮木。', 'waveHit'),
          me('我开玩笑的！我不要刺激了！我要回家！'),
        ],
        act('float')
      )
    case 'return':
      return lines([me('还是这个岛。连沙子都是刚才那个味儿。', 'fall'), wind('远处的枯树上钉着一张纸，白得扎眼。')])
    case 'note':
      return lines(
        [
          say('字条', '你别想逃出去！不过我很有原则。'),
          say('字条', '树后的路标会指你离开。只要你能选对。哈哈哈哈。'),
          me('还自己把笑声写上去了……'),
          wind('两条路几乎一模一样。左边的树皮上，有人用血抹出了一道向外的箭头。'),
        ],
        act('readNote')
      )
    case 'dawn':
      return ask(
        [wind('崖外的灯映出两道人影。铜鱼的尾巴一齐转向身后。'), granny('走吧。别回头了。', 'reveal')],
        choice('一个人穿过树林', end('12211221')),
        choice('回过头，牵住她的手', end('dawn'))
      )
    case 'seventh':
      return lines(
        [
          say(
            '潮声',
            s.memory.tides > 7
              ? '第七次潮汐里，你没来得及说出口的话，今天终于传回来了。'
              : '第七次。你先听见了自己还没说出口的话。',
            'bell',
            'bell'
          ),
          me('这一次，我想把我们两个都带回去。'),
        ],
        act('seventh')
      )
  }
}
