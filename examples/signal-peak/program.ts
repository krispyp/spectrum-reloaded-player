// A self-starting Spectrum BASIC program. Build a TAP in memory, with no game file.
const word = (n: number) => [n & 255, n >> 8]
const text = (s: string) => Array.from(s, c => c.charCodeAt(0))
const number = (n: number) => [...text(String(n)), 14, 0, 0, ...word(n), 0]

function line(n: number, ...body: number[]) {
  return [n >> 8, n & 255, ...word(body.length + 1), ...body, 13]
}

function block(flag: number, data: number[]) {
  const checksum = data.reduce((sum, b) => sum ^ b, flag)
  return [...word(data.length + 2), flag, ...data, checksum]
}

export function makeTape() {
  const program = [
    // 10 BORDER 0: PAPER 0: INK 7: CLS
    ...line(10, 0xe7, ...number(0), 58, 0xda, ...number(0), 58, 0xd9, ...number(7), 58, 0xfb),
    // 20 PRINT AT 3,10;"SIGNAL PEAK"
    ...line(20, 0xf5, 0xac, ...number(3), 44, ...number(10), ...text(';"SIGNAL PEAK"')),
    // 30 PRINT AT 18,6;"HOLD SPACE TO SIGNAL"
    ...line(30, 0xf5, 0xac, ...number(18), 44, ...number(6), ...text(';"HOLD SPACE TO SIGNAL"')),
    // 40 LET s=INKEY$=" "
    ...line(40, 0xf1, ...text('s='), 0xa6, ...text('=" "')),
    // 50 PRINT AT 10,15; INK 2+4*s;"*"
    ...line(50, 0xf5, 0xac, ...number(10), 44, ...number(15), 59, 0xd9,
      ...number(2), 43, ...number(4), ...text('*s;"*"')),
    // 60 POKE 32768,160+s
    ...line(60, 0xf4, ...number(32768), 44, ...number(160), ...text('+s')),
    // 70 GO TO 40
    ...line(70, 0xec, ...number(40))
  ]
  const header = [0, ...text('SignalPeak'), ...word(program.length), ...word(10), ...word(program.length)]
  return new File([new Uint8Array([...block(0, header), ...block(255, program)])], 'SignalPeak.tap')
}
