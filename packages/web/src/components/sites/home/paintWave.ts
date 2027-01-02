// The threshold stays locked to the canvas while the surface moves beneath it.
const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]
const palette = [
  [11, 9, 8],
  [48, 22, 9],
  [107, 41, 6],
  [183, 60, 4],
  [243, 91, 7],
  [255, 143, 32],
  [255, 192, 92],
]

function band(distance: number) {
  return 1 / (1 + distance * distance)
}

export function paintWave({ width, height, data }: ImageData, time: number) {
  const t = time * 0.72
  for (let x = 0; x < width; x++) {
    const u = x / width
    const edge = Math.abs(2 * u - 1)
    const center =
      0.88 - 0.3 * edge + 0.11 * Math.sin(9 * u - t) + 0.06 * Math.sin(20 * u + t * 0.7)
    const fold = 0.12 * Math.sin(12 * u + t + 1) + 0.035 * Math.sin(27 * u - t)
    const phase = 30 * u - 1.6 * t
    const glow = 0.09 + 0.87 * Math.min(1, edge ** 1.7 * 2.15)
    for (let y = 0; y < height; y++) {
      const v = y / height
      const dy = v - center
      const ripple = Math.sin(phase + dy * 14 + Math.sin(dy * 22 + t))
      const detail = Math.sin(phase * 2.6 - dy * 31 + ripple * 1.8 + t)
      const d = dy + 0.028 * ripple + 0.009 * detail
      const ridge = band((d - fold) * 27) + 0.7 * band((d + fold * 0.75) * 37)
      const haze = band(d * 5.5) + 0.4 * band((d + fold) * 10)
      const grain = 0.5 + 0.5 * Math.sin(detail * 4 + 86 * u + v * 64 - t)
      const light =
        (ridge * 2.7 + haze * (1.15 + grain * 0.8) + 0.13) * glow * Math.min(1, (1 - v) * 6)
      const threshold = (bayer[(x & 3) + (y & 3) * 4] + 0.5) / 16
      const color = palette[Math.min(palette.length - 1, Math.floor(light + threshold))]
      const p = (y * width + x) * 4
      data[p] = color[0]
      data[p + 1] = color[1]
      data[p + 2] = color[2]
      data[p + 3] = 255
    }
  }
}
