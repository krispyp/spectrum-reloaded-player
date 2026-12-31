// Setting: a snowbound relay station at dusk. The signal changes the light
// on the mast and roof. Both pictures use a 256 × 192 grid and stepped ridges.
export function paintValley() {
  return [false, true].map(lit => {
    const canvas = document.createElement("canvas")
    canvas.width = 256
    canvas.height = 192
    const ctx = canvas.getContext("2d")!
    function box(x: number, y: number, w: number, h: number, color: string) {
      ctx.fillStyle = color
      ctx.fillRect(Math.floor(x), Math.floor(y), w, h)
    }
    function disk(x: number, y: number, radius: number, color: string) {
      for (let dy = -radius; dy <= radius; dy++) {
        const half = Math.floor(Math.sqrt(radius ** 2 - dy ** 2))
        box(x - half, y + dy, half * 2 + 1, 1, color)
      }
    }

    const sky = ["#111436","#202052","#30346e","#51488a","#925d98","#e38293","#ffbd91"]
    sky.forEach((color, i) => box(0, i * 16, 256, 16, color))
    for (let i = 1; i < 82; i++) box(i * 97 % 256, i * i * 7 % 71, 1, 1, "#d8d8ff")
    for (let y = -14; y <= 14; y++) {
      for (let x = -14; x <= 14; x++) {
        if (x*x + y*y <= 196 && (x+5)**2 + (y+4)**2 > 144)
          box(204+x, 58+y, 1, 1, "#fff5cd")
      }
    }

    for (let x = 0; x < 256; x++) {
      const ridge = Math.floor(60 + Math.abs((x + 26) % 152 - 76) * .47 + 6 * Math.sin(x * .17))
      const peak = Math.min(ridge, 99 - Math.abs(x - 126) / 4 + 6 * Math.cos(x * .11))
      box(x, peak, 1, 88, "#6462a2")
      box(x, peak, 1, 3 + (x * 3 % 5), "#ffcfca")
      box(x, 110 + 9 * Math.sin(x * .044) + 3 * Math.cos(x * .19), 1, 55, "#333866")
      box(x, 127 + Math.abs(x - 124) * .15, 1, 70, "#1a2349")
    }
    const ink = "#10132d"
    for (let i = 0; i < 36; i++) {
      const x = i * 37 % 256
      const height = 12 + i * 13 % 36
      box(x, 142 - height, 2, height, ink)
      for (let y = 0; y < height; y++) {
        const w = Math.floor(y / 6 + y % 6 / 2)
        box(x - w, 142 - height + y, 2 * w + 1, 1, ink)
      }
    }
    // The BASIC star at row 10, column 15 is centred on (124, 84).
    for (let y = 0; y < 44; y++) {
      const w = Math.floor(y / 6)
      box(123 - w, 84 + y, 2, 1, ink)
      box(124 + w, 84 + y, 2, 1, ink)
      if (y % 8 === 0) box(122 - w, 84 + y, 5 + 2 * w, 2, ink)
    }
    box(98, 118, 38, 18, ink)
    for (let i = 0; i < 10; i++) box(94 + i, 120 - i, 46 - 2 * i, 1, i < 3 ? "#567ba7" : "#c4dafa")
    for (let i = 0; i < 4; i++) box(102 + i * 8, 124, 5, 6, "#ffc575")
    if (lit) {
      disk(124, 84, 18, "#ff994838")
      disk(124, 84, 10, "#ffbd5766")
      box(101, 84, 47, 1, "#fff1aa")
      box(124, 69, 1, 31, "#fff1aa")
      box(107, 111, 21, 3, "#fff6b7")
    }
    disk(124, 84, 4, ink)
    disk(124, 84, 3, lit ? "#fffdb2" : "#f05254")
    for (let x = 0; x < 256; x++) box(x, 149 + 6 * Math.cos(x / 27), 1, 56, ink)
    for (let x = 0; x < 256; x++) {
      box(x, 172 + 7 * Math.sin(x / 51), 1, 32, "#323966")
      box(x, 179 + 6 * Math.cos(x / 40), 1, 32, "#1c2146")
    }
    return canvas
  })
}
