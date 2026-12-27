import { expedition } from './expedition.mjs'
import { writeFile } from 'node:fs/promises'
import path from 'node:path'
const t = await expedition('挑选落点')
try {
  await t.load()
  await t.restore('tests/存档/潮后散步一-带走线索.json')
  const results = await t.page.evaluate((processEnv) => {
    const process = { envSecond: processEnv }
    const { game: g, island: w, player: p, rig, camera: c, render: r } = window.preview
    g.data.stroll.climate = 'clear'
    w.climate = 'clear'
    g.data.stroll.time = 12
    const pictures = []
    const canvas = document.createElement('canvas'),
      ctx = canvas.getContext('2d')
    const width = 357,
      height = 200
    canvas.width = width * 3
    canvas.height = height * 3
    ctx.font = '14px sans-serif'
    const sets = [
      [
        '折桅湾',
        30,
        39,
        [
          [27, 30],
          [25, 32],
          [22.6, 32.4],
          [32.5, 31],
          [37.25, 32],
          [35.8, 29.3],
          [34.3, 34.4],
          [39.9, 34],
          [41, 38],
        ],
      ],
      [
        '归鸟岬',
        24,
        -55.5,
        [
          [12.44, -37],
          [17.22, -37.2],
          [15.4, -41],
          [18.67, -43.1],
          [33.65, -39.8],
          [34.26, -41],
          [36.3, -42.2],
          [38.7, -43.1],
          [38.22, -47.8],
        ],
      ],
      [
        '风车垭',
        62.1,
        -17.1,
        [
          [71, -28],
          [68.2, -28],
          [71.7, -22],
          [77.04, -18.5],
          [78, -13.6],
          [70.24, -9.6],
          [66.72, -6.7],
          [64.2, -4.7],
          [50.8, -19.2],
        ],
      ],
    ]
    if (process.envSecond) {
      sets[0][3] = [
        [24.8, 31.9],
        [23, 31.3],
        [24.3, 30],
        [25, 32],
        [22.6, 32.4],
        [25.6, 31.16],
        [35.8, 30.77],
        [35, 28.5],
        [39.9, 34],
      ]
      sets[1][3] = [
        [7.14, -34.2],
        [11.47, -33.16],
        [10.21, -35.7],
        [12.44, -37],
        [9.28, -38.9],
        [17.04, -34],
        [37, -37.4],
        [34.56, -39.01],
        [15.4, -33.6],
      ]
      sets[2][3] = [
        [70.8, -25.2],
        [71.7, -23.1],
        [71.7, -21.83],
        [68.2, -4.41],
        [65.1, -3.3],
        [51.41, -18.54],
        [47.6, -19.2],
        [50.18, -21.67],
        [42.64, -19.83],
      ]
    }
    for (const [name, tx, tz, ps] of sets) {
      const samples = []
      for (let i = 0; i < ps.length; i++) {
        const [x, z] = ps[i]
        const yaw = Math.atan2(tx - x, z - tz) - 0.055,
          pitch = name === '折桅湾' ? -0.029 : name === '归鸟岬' ? -0.282 : -0.219
        p.teleport([x, z], yaw)
        rig.center(
          yaw,
          process.envSecond ? (name === '折桅湾' ? 0.181 : name === '归鸟岬' ? -0.341 : -0.321) : pitch,
          true
        )
        rig.range = process.envSecond ? 5.23 : 4.77
        w.update(0.016, true)
        const px = (i % 3) * width,
          py = Math.floor(i / 3) * height
        ctx.drawImage(r.domElement, px, py, width, height)
        ctx.fillStyle = '#061727a6'
        ctx.fillRect(px, py + height - 21, width, 21)
        const distance = c.position.distanceTo(p.pos)
        ctx.fillStyle = '#ffedcd'
        ctx.fillText(
          i + 1 + '　' + x + '，' + z + '　' + yaw.toFixed(3) + '　' + Math.round(distance * 10) / 10,
          px + 12,
          py + height - 6
        )
        samples.push([x, z, p.pos.toArray(), yaw, pitch, distance])
      }
      pictures.push([name, canvas.toDataURL(), samples])
    }
    return pictures
  }, !!process.env.SECONDARY)
  for (const [name, data, positions] of results) {
    await writeFile(path.join(t.dir, name + '.png'), Buffer.from(data.split(',')[1], 'base64'))
    await writeFile(path.join(t.dir, name + '.json'), JSON.stringify(positions))
  }
} finally {
  await t.browser.close()
}
