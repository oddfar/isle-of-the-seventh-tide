import { lightAt } from './stroll'
import { idle, show } from './dialogue'
import { signals, isLit } from '../marine/chart'
import { act, ask, back, choice, end, lines, look, me, say, wind, type Scene, type SceneID } from './dialogue'
import { flag, has, knows, type Save } from './model'

export function sideScene(id: SceneID, s: Save): Scene {
  switch (id) {
    case 'overlook':
      if (knows(s, 'wing'))
        return lines([
          wind('风车转到第七圈时顿了一下，一张纸条擦过发梢。', 'sail'),
          say('字条', '下回试着自己转弯。我松手了。'),
          me('下句写在背面……「饭在锅里，走之前记得吃。」好嘛，又是鱼。'),
        ])
      return lines([
        wind('风车转了六圈。第七圈，所有叶片都停了。', 'gear'),
        say('海风', '……许、汐。'),
        me('风大得听不清。也可能它在说「休息」。我愿意这么理解。'),
        wind('一道纸燕的影子停在手心，燕尾指着西北边的灯塔。', 'rustle'),
      ])
    case 'dock': {
      const later = lightAt(s) > 0.68 ? show('passage') : idle
      if (knows(s, 'sailors') || knows(s, 'homeward'))
        return lines(
          [
            wind('你往水里看。桥下的人排着队，手里捏着一张张湿车票。'),
            me('三十五、三十六、三十七。人齐了。'),
            say('潮声', knows(s, 'homeward') ? '辛苦你啦，船长。' : '开船的时候，记得喊我们。', 'wave', 'waveHit'),
          ],
          later
        )
      return lines(
        [
          wind('水里映着三十七个人。你回头，木板上只有你一双脚印。', 'extraSteps'),
          me('……都在看我干吗？'),
          say('潮声', '排队。', undefined, 'cold'),
          me('哦，对不起。那我去后面。'),
        ],
        later
      )
    }
    case 'passage':
      return ask(
        [
          wind('水里的队伍走空了。远处的雾里，一扇扇亮起了窗。', 'whistle'),
          say(
            '检票员',
            knows(s, 'passage') ? '许汐小姐，你又来送自己了？' : '归鸟轮，最后一班。请没上船的那位举一下手。'
          ),
          me('我好像……没有买过票。'),
          wind('甲板上的人全都低着头。他们手里那三十七张票，都印着你的名字。'),
        ],
        choice('试着举一下手', show('answerShip')),
        choice('两手揣进兜里', show('hideHand'))
      )
    case 'answerShip':
      return lines(
        [
          me('那个，请问是去……', 'wave'),
          wind('所有人一起转过脸。', 'ticketSnap'),
          say('检票员', '手放下吧。我认得你右眼下的疤。'),
          say('检票员', '等你想好了再来。你说过的，不能再替自己做主了。'),
          wind('湿漉漉的票根粘在手心。有效期一栏只写着「在你愿意的时候」。', 'page'),
        ],
        look('passage')
      )
    case 'hideHand':
      return lines(
        [
          wind('你把手揣进兜里。三十七个人还是一起转过了头。', 'ticketSnap'),
          me('……我都没动。你们怎么知道是我？'),
          say('检票员', '上一班的你说过，一害怕就把手揣兜里的那个，是她。'),
          wind('口袋里多了张湿票根。有效期一栏只写着「在你愿意的时候」。', 'page'),
        ],
        look('passage')
      )
    case 'moor':
      if (!knows(s, 'lamp'))
        return lines([
          say('寻灯号', '近海寻人，天黑返港。'),
          me('船舵上锁了。木牌上说，灯塔没亮以前不许出航。去鱼市找老周问问。'),
        ])
      if (!knows(s, 'patch')) return lines([me('塔已经亮了。该回鱼市把这个好消息告诉老周。')])
      return ask(
        [
          wind('一面米白的帆慢慢鼓了起来。这条小船像在等你。'),
          me(
            knows(s, 'homeward')
              ? '海风比上回暖和。再去兜个圈吧。'
              : '老周说，东南西北各有一盏引航灯。全点亮，天门崖下就会有船回来。'
          ),
        ],
        choice('解开缆绳，出海寻灯', act('sailing')),
        back('这次先不走')
      )
    case 'seaEast':
    case 'seaWest':
    case 'seaNorth':
    case 'seaSouth': {
      const item = signals.find((v) => v.id === id.slice(3).toLowerCase())!
      if (isLit(s.memory.once, item.id)) return lines([say('引航灯', item.line), wind(item.echo)])
      return ask(
        [say('引航灯', item.line), wind(item.echo)],
        choice('借一点光，把灯点亮', { kind: 'lantern', id: item.id }),
        back('先离开')
      )
    }
    case 'seaGate':
      return ask(
        [
          wind('天门崖下，三十七只小小的灯笼浮出海面。'),
          say('航海簿', '白敬安、方小满、方佩云……周木生。三十七个湿漉漉的名字。'),
          say('潮声', '最后一班船，缺个引航员。'),
          me('那些伸出水面的手，或许一直在等人拉他们一把。'),
        ],
        choice('接过船舵，送他们最后一程', end('ferryman')),
        choice('把名单带回岛上', act('letGo')),
        back('留在海上看看')
      )
    case 'seaPort':
      return ask([me('鱼市的灯又亮了。要靠岸吗？')], choice('收帆，回到东岸', act('disembark')), back('继续航行'))
    case 'bell':
      return lines(
        [
          wind('小铜铃摇了两下，树枝间掉下来一颗铃铛。', 'bell'),
          me('我的发带往左飘，它的红布条往右飘。岛上的风还分早晚班？'),
          me('铃舌上刻着「汐」。拿在手里，连影子都退开了。', 'bell'),
        ],
        act('borrowBell')
      )
    case 'desk':
      return lines(
        [
          say('药方', '苦眠草。鱼腹用，每条三钱。服后无梦，可得安睡。'),
          wind('有个「安」字被泪水洇开了。你翻到背面，一道竖线，后面又是密密麻麻的竖线。'),
          me('「今日又洒错了。」……谁家洒错了还论斤称？'),
        ],
        look('bitter')
      )
    case 'cape':
      return lines(
        [
          me('这是我的斗篷吧？我明明穿着呢。'),
          wind('床上那件已经泛黄。你沿着金线摸到贝壳左下角，少了一针。'),
          me('十三岁那年，怕人笑话我没缝好，我把线头偷偷藏在了……果然在这儿。'),
        ],
        look('coat')
      )
    case 'bottle':
      return lines(
        [
          wind('瓶里塞着一封信。收信人那栏写着你的名字。', 'glass'),
          say('旧信', '许汐，别再坐船。往东走，折桅湾里有艘沉船，去看日记最后一页。'),
          say('旧信', '我不会再劝你了。　——许汐'),
          me('好吧。这字丑得很有说服力。'),
        ],
        look('bottle')
      )
    case 'logbook': {
      if (s.run.stage === 'wood' && !has(s, 'boardWreck'))
        return ask(
          [wind('右舷的破口边有半截松动的龙骨。旁边压着一本水渍斑斑的日记。')],
          choice('先翻日记', show('diaryPages')),
          choice('取走还算结实的船板', act('boardWreck')),
          back('暂时不动')
        )
      return sideScene('diaryPages', s)
    }
    case 'diaryPages': {
      return lines(
        [
          say('航海日记', '六月七日。又一次从这个下午醒来。只有我记得那条船上曾有三十七个人。'),
          say('航海日记', '第六十年。灯塔的光没能照到崖外。我看着她跳下船，海里伸出了三十七双手。'),
          say('航海日记', '如果回不了家，就让她一直活在今天吧。'),
          me('最后一页黏着一根金线。和药舍里的针线盒很像。'),
        ],
        look('diary')
      )
    }
    case 'grave':
      return lines(
        [
          say('墓碑', '许汐　十九岁　六月七日午后生　六月七日午后卒'),
          me('埋人都这么敷衍的吗？我好歹活了十九年。'),
          wind(
            s.memory.tides > 1
              ? '石碑背后刻着 ' + s.memory.tides + ' 道浅痕。最末一道还在往外渗水。'
              : '一滴水从石缝里渗出来，沿着你的名字淌进草丛。',
            'cold'
          ),
        ],
        look('name')
      )
    case 'mirror': {
      const first = knows(s, 'glass')
        ? [say('倒影', '这次你还是打算把我留在这里吗？', 'reveal')]
        : [
            wind('水里倒映着你的脸。你抬起手，水面上的人没有动。', 'cold'),
            me('银白的头发、右眼下的疤……我老了以后，会是这个样子？'),
            say('倒影', '我把你拽出海里的时候，你也是这样，拼命抓着我的手。', 'reveal', 'mirror'),
          ]
      if (knows(s, 'scar'))
        return ask(
          first,
          choice(has(s, 'letter') || knows(s, 'passage') ? '把回程票让给她' : '把回家的机会让给她', end('exchange')),
          back('我想带她一起回去')
        )
      return lines(first, look('glass'))
    }
    case 'fisher': {
      if (knows(s, 'lamp'))
        return lines(
          [
            say('老周', '夜里看见两束光了？一束给出海的人，一束给不敢回家的人。'),
            say('老周', '木船的补丁从外头钉的。海里那帮东西啊，一个比一个会拆钉子。'),
            me('好家伙。原来这船还有售后。'),
            say('老周', '东边那艘挂白帆的寻灯号，钥匙给你。它只能在近海走。见着几盏不亮的灯，替我点上。'),
          ],
          look('patch')
        )
      if (has(s, 'lens'))
        return lines([say('老周', '没错，是这一块。拿去西北边的归鸟岬，把它嵌进塔门上的圆槽，光就能回来了。')])
      return lines(
        [
          say(
            '老周',
            flag(s, 'metFisher')
              ? '就往北去，沿东边的海岸走。星砂礁的碎玻璃，天亮了也发蓝光。'
              : '这回的船不收钱。你若不急，能不能先替我捡个东西？'
          ),
          say('老周', '星砂礁在这儿往北。那有块弯玻璃，跟半个月亮一样。灯塔的眼睛，叫浪打掉了。'),
          say('老周', '这罐杨梅给你。路过停针湖，记得给小满留两颗。'),
        ],
        act('fisher')
      )
    }
    case 'lens':
      return lines(
        [
          wind('水边斜插着一块厚玻璃。隔着它，你能看见白昼的星星。', 'glass'),
          me('边缘的螺纹跟灯塔门上的圆槽一样。归鸟岬在西北边。'),
        ],
        act('findLens')
      )
    case 'exitTower': {
      const a = s.run.flight
      if (a?.deck)
        return ask(
          [me('下了塔还有一段路。收好风图，先回到塔门口吗？')],
          choice('走下灯塔', act('downTower')),
          back('再吹会儿风')
        )
      if (a?.fromLand)
        return ask([me('风改了方向。要回到起飞的地方吗？')], choice('返回起飞点', act('downTower')), back('继续滑翔'))
      return ask([me('要收线，回到灯塔的观测台吗？')], choice('返回观测台', act('backTower')), back('继续滑翔'))
    }
    case 'lightDoor': {
      if (knows(s, 'lamp'))
        return ask(
          [
            wind('塔内的齿轮日夜不停地转。地上的光分成两束。'),
            me('一道指向潮神社。另一道，正指着我的脚后跟。'),
            say('字条', '观测台的纸鸢已修好。起飞以前，请先确认自己没有一头栽进海里的打算。'),
            me(knows(s, 'wing') ? '飞上去，再认一认回家的路。' : '听说天上有七只纸燕。它们会往谁家飞呢？'),
          ],
          choice('登上观测台', act('loft')),
          back('先回岛上')
        )
      if (!has(s, 'lens'))
        return lines([
          wind('塔门中间缺了一块圆玻璃。旁边挂着一块木牌。'),
          say('字条', '修灯请找旧鱼市老周。赊账请找别人。'),
        ])
      return lines(
        [
          wind('透镜正好嵌进铜槽。厚重的齿轮在脚下咬合。', 'gear'),
          me('两道光，一道连海，一道连着湖。上面还写着一句话。'),
          say('字条', '浪里的人看一束。留在家里的人，看另一束。'),
        ],
        act('fixLamp')
      )
    }
    case 'girl': {
      if (knows(s, 'pair'))
        return lines([say('小满', '姐姐，等你坐上车，可不可以替我们把窗户开一会儿？'), me('好。让风也搭个顺风车。')])
      if (knows(s, 'reunion'))
        return lines(
          [
            say('小满', '她还留着另一半呀。'),
            wind('小满把两片铜鱼拼在一起。它们咬住彼此的尾巴，正好是一只圆环。', 'bell'),
            say('小满', '你拿着吧。神社的铃响七声，离得多远的人都能听见。'),
            me('小满，我们一起回去。'),
          ],
          act('pair')
        )
      if (has(s, 'charm') || knows(s, 'fishCharm'))
        return lines(
          [
            say('小满', '另一半在我娘脖子上。她脸色不好看，可她真的很温柔。'),
            say(
              '小满',
              s.stroll
                ? '她在风铃坡等我。姐姐，把这条鱼拿给她看看吧。'
                : '夜里她会到风铃坡找吃的。要是看见她，把这条鱼拿给她看看。'
            ),
          ],
          act('girl')
        )
      return lines(
        [
          say(
            '小满',
            has(s, 'berries')
              ? '呀，老周的杨梅！他又把不好吃的那两颗挑出来了。'
              : '大姐姐，你见过一条只有一半的鱼吗？'
          ),
          me('我吃过一整条。……你别哭啊！'),
          say('小满', '是黄铜做的。掉在东南边月螺汀了。退潮后沙地上亮闪闪的那块。我要拿它找我娘。'),
        ],
        act('girl')
      )
    }
    case 'cove':
      return lines(
        [
          wind('你拨开潮湿的细沙。半枚黄铜鱼坠，尾巴缺了个小小的月牙。', 'drop'),
          me('这东西还拴着小孩子用的花绳。带去停针湖问问。'),
        ],
        act('findCharm')
      )
    case 'scarf':
      return lines(
        [
          wind('你解开一截旧发带。反手结。小时候系鞋带，怎么也改不过来。'),
          say('旧信', '七声之后，往有血迹的地方走。那不是死路，是我一次次回来，磨破了指尖。'),
        ],
        look('scarf')
      )
    case 'stones':
      return lines(
        [
          wind('石阵中央嵌着七枚贝壳，三枚朝海，两枚朝湖，最后两枚对着神社。'),
          say('潮祠', '浪来三，浪退二，归船再二。'),
          me('要是这也算谜语，我愿意给出题的人烤条鱼。'),
        ],
        look('shells')
      )
    case 'shrineBell': {
      if (knows(s, 'seven'))
        return lines([
          say('潮祠', '灯不可灭，鱼不可分，昨日的人不可独行。'),
          me(
            !knows(s, 'lamp')
              ? '灯……西北边的灯塔还没亮。先去东岸找老周问问。'
              : !knows(s, 'pair')
                ? '鱼不可分。停针湖边的小满，是不是还在等那半条鱼？'
                : !knows(s, 'scar')
                  ? '灯塔亮了，铜鱼也合在了一起。还得问问木屋里的人。'
                  : '灯塔亮着，铜鱼也在手里。最后那条路，我想牵着她走。'
          ),
        ])
      if (!has(s, 'chime'))
        return lines([wind('铃龛是空的。下面印着一棵向西伸出横枝的老树。'), me('风铃坡上，应该还有和它一样的铃。')])
      return ask(
        [
          say('潮祠', '让七声归为一潮。'),
          me(
            knows(s, 'shells')
              ? '浪来三，浪退二，归船再二。石阵上是这么写的。'
              : '铃下有三道空槽。山脚那座石阵的贝壳，应该藏着敲铃的方法。'
          ),
        ],
        choice('试着敲铃', act('ringCode')),
        back('先离开')
      )
    }
    case 'codeWin':
      return lines(
        [
          wind('第七声消散时，你听见一列火车从海面上驶过。', 'seven'),
          say('潮祠', '海上的灯，湖里的月，两条首尾相接的鱼。把她唤醒，再一起走。'),
        ],
        look('seven')
      )
    case 'oath':
      return lines(
        [
          wind('两行字，前一行被雨水磨得只剩白印，另一行还是新的。'),
          say('旧信', '我一定带你回去。'),
          say('旧信', '别把我一个人丢在昨天。'),
        ],
        look('oath')
      )
    case 'token':
      return lines(
        [
          say('半张车票', '孤魂岛至故乡。六月七日。有效期，一生。'),
          wind('票背写着，「要是又见到那个年轻的我，这次，先问问她愿不愿意。」'),
          me('不是船票。是一张火车票。'),
        ],
        act('vow')
      )
    default:
      return lines([wind('浪声很近。')])
  }
}
