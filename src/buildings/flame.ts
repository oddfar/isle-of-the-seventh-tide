import { Workshop, type Point, add, ring, tau } from './workshop'

/** 让火苗随上升的热流收尖、错开摆动，根部保持在原处。 */
export function fire(b: Workshop, origin: Point, count: number, scale: number) {
  if (count > 1) {
    woodfire(b, origin, count, scale)
    return
  }
  b.at(
    origin,
    0,
    () => {
      b.moving(
        '烛火',
        () => {
          for (let i = 0; i < count; i++) {
            const base: Point = [(i - (count - 1) / 2) * 0.116, (i % 2) * -0.02, Math.sin(i * 2.498) * 0.033]
            const h = 0.302
            const r = 0.075
            let prev: Point[] = []
            const heights = [0, 0.264, 0.529, 0.776, 1]
            const widths = [0.444, 1, 0.76, 0.336, 0.033]
            for (let j = 0; j < heights.length; j++) {
              const u = heights[j]
              const pts = Array.from({ length: 5 }, (_, k) =>
                add(
                  base,
                  add(ring((k * tau) / 5 + i * 0.422, u * h, widths[j] * r), [
                    u * u * Math.sin(2.544 * i) * 0.057,
                    0,
                    u * u * 0.008,
                  ])
                )
              )
              if (prev.length) {
                b.band(prev, pts, [0xffedb5, 0xffc448, 0xff8529, 0xff5114][j - 1], 1, 0.882)
              }
              prev = pts
            }
          }
        },
        (time, src, dst) => {
          const wind = Math.sin(time * 4.231) * 0.057 + Math.sin(time * 12.398) * 0.022
          for (let j = 0; j < src.length; j += 3) {
            const x = src[j],
              y = src[j + 1],
              z = src[j + 2]
            const lift = Math.sin(time * 9.164 + x * 21 - y * 7.472 + z * 5.401)
            const t = y / 0.301
            dst[j] = x + t * t * (wind + lift * 0.032)
            dst[j + 1] = y * (0.983 + t * 0.193 * lift)
            dst[j + 2] = z + t * 0.03 * Math.cos(time * 7.213 + x * 14.3)
          }
        },
        true
      )
    },
    0,
    0,
    scale
  )
}

/** 把炉火分作前后两层参差的火舌。根部紧贴炭床，膨起的火腰推着细长的梢头向上。 */
function woodfire(b: Workshop, at: Point, count: number, size: number) {
  b.at(
    at,
    0,
    () => {
      b.moving(
        '灶火',
        () => {
          for (let j = 0; j < count * 2 - 1; j++) {
            const front = j % 2 === 1
            const across = (j - count + 1) / (count - 1)
            const h = (front ? 0.213 : 0.293) * (1 - 0.252 * across ** 2) + 0.052 * Math.sin(4.327 * j)
            const r = (front ? 0.059 : 0.086) + 0.014 * Math.cos(j * 2.381)
            const colors = front
              ? [0xff8e37, 0xffcb43, 0xffef99, 0xffea61, 0xffad27, 0xfb7028]
              : [0xec5921, 0xff9623, 0xffc239, 0xff9029, 0xfd6221, 0xde4217]
            const widths = [0.919, 1, 0.827, 0.663, 0.387, 0.219, 0.031]
            let last: Point[] = []
            for (let i = 0; i < widths.length; i++) {
              const v = i / (widths.length - 1)
              const x = 0.379 * across + v * v * (0.051 * Math.sin(0.63 * j + 4.29 * v) - 0.033 * across)
              const z = (front ? 0.083 : -0.043) + 0.027 * Math.sin(j + v * 1.95)
              const y = 0.023 + v * h
              const points = Array.from({ length: 5 }, (_, k) =>
                add([x, y, z], ring((k * tau) / 5 + 0.123 * j, 0, r * widths[i], r * 0.803 * widths[i]))
              )
              if (last.length) b.band(last, points, colors[i - 1], 1, 0.945)
              last = points
            }
          }
        },
        (t, rest, out) => {
          for (let i = 0; i < rest.length; i += 3) {
            const x = rest[i],
              y = rest[i + 1],
              z = rest[i + 2]
            const u = Math.max(0, y - 0.037) / 0.281
            const k = 10.341 * t - 8.061 * y + 15.461 * x + z * 13.37
            const flicker = 0.168 * Math.sin(k) + 0.116 * Math.sin(k * 1.42 + 1.131) + 0.074 * Math.cos(k * 0.532)
            out[i] = x + u * u * (0.042 * Math.cos(4.38 * t - 13 * y) + 0.021 * Math.sin(k))
            out[i + 1] = y + y * u * flicker
            out[i + 2] = z + 0.019 * u * Math.sin(7.43 * t + x * 12.29)
          }
        },
        true
      )
    },
    0,
    0,
    size
  )
}
