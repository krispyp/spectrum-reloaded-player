export type Bindings = Record<string,string>
export type Device = {id:string; standard:boolean; buttons:number; axes:number; index:number}
export type Preferences = {preset:string; layout:string; custom?:Bindings}
export const directions = ["left","right","up","down"]
const arrows = ["←","→","↑","↓"]
const dpad = [14,15,12,13]
const joystick = ["Joy right","Joy left","Joy down","Joy up","Fire"]
export const presets:Record<string,Bindings> = {
  Kempston:{left:"Joy left",right:"Joy right",up:"Joy up",down:"Joy down",b0:"Fire"},
  "Sinclair 1":{left:"6",right:"7",down:"8",up:"9",b0:"0"},
  "Sinclair 2":{left:"1",right:"2",down:"3",up:"4",b0:"5"},
  "QAOP + Space":{up:"Q",down:"A",left:"O",right:"P",b0:"Space"},
}
const matrix = [
  ["Shift","Z","X","C","V"],[..."ASDFG"],[..."QWERT"],[..."12345"],
  [..."09876"],[..."POIUY"],["Enter","L","K","J","H"],["Space","Ctrl","M","N","B"]
]
export const targets = ["","Pause",...joystick,"Space","Enter","Shift","Ctrl",..."ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"]
export function signals(keys:string[]) {
  const rows = new Uint8Array(8)
  let stick=0
  for(const key of keys){
    const bit=joystick.indexOf(key)
    if(bit>=0) stick |= 1<<bit
    else matrix.forEach((row,i)=>{
      const col=row.indexOf(key)
      if(col>=0) rows[i] |= 1<<col
    })
  }
  return {rows,stick}
}
export const layouts:Record<string,string[]> = {
  Xbox:["A","B","X","Y","LB","RB","LT","RT","View","Menu","LS","RS"],
  Nintendo:["B","A","Y","X","L","R","ZL","ZR","−","+","LS","RS"],
  PlayStation:["×","○","□","△","L1","R1","L2","R2","Share","Options","L3","R3"],
  Position:["South","East","West","North","L1","R1","L2","R2","Select","Start","L3","R3"]
}
export function autoLayout(device:Device){
  if(!device.standard)return "Numbered"
  if(/playstation|dualshock|dualsense|054c|sony/i.test(device.id))return "PlayStation"
  if(/nintendo|057e|switch pro/i.test(device.id))return "Nintendo"
  if(/xbox|xinput|045e/i.test(device.id))return "Xbox"
  return "Position"
}
export function label(input:string,layout:string){
  const dir=directions.indexOf(input)
  if(dir>=0)return arrows[dir]
  const i=Number(input.slice(1))
  if(input.startsWith("b"))return layouts[layout]?.[i] ?? "Button "+(i+1)
  return "Axis "+(Number(input.slice(1,-1))+1)+input.at(-1)
}
export function inputs(device:Device){
  const keys=directions.filter((_,i)=>device.axes>Math.floor(i/2) || (device.standard && device.buttons>dpad[i]))
  for(let i=0;i<device.buttons;i++)if(!device.standard || !dpad.includes(i))keys.push("b"+i)
  for(let i=2;i<device.axes;i++)keys.push("a"+i+"-","a"+i+"+")
  return keys
}
export function pressed(pad:Gamepad,previous:string[]){
  const held:string[]=[]
  pad.buttons.forEach((button,i)=>{
    if(!button.pressed && button.value<0.55)return
    const dir=pad.mapping==="standard"?dpad.indexOf(i):-1
    held.push(dir<0?"b"+i:directions[dir])
  })
  pad.axes.forEach((v,i)=>{
    const input=i<2?directions[2*i+Number(v>0)]:"a"+i+(v>0?"+":"-")
    if(Math.abs(v)<=1 && Math.abs(v)>(previous.includes(input)?0.32:0.55) && !held.includes(input))held.push(input)
  })
  return held
}
export function configuration(device:Device,guide?:Bindings,prefs?:Preferences){
  const options:Record<string,Bindings>=guide?{Recommended:guide,...presets}:presets
  const preset=prefs?.preset==="Custom" && prefs.custom?"Custom":
    prefs && Object.hasOwn(options,prefs.preset)?prefs.preset:Object.keys(options)[0]
  const available=inputs(device)
  const base=preset==="Custom"?prefs!.custom!:{...options[preset],...(device.standard?{b9:"Pause"}:{})}
  const map:Bindings={}
  for(const input of available)if(base[input])map[input]=base[input]
  const layout=prefs?.layout || autoLayout(device)
  return {preset,layout,available,map,options:Object.keys(options)}
}
