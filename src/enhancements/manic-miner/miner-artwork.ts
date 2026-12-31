import type {Artwork, ArtworkPlan} from "../artwork"

// Shared by the private catalogue and the player. Includes tile signatures for matching.
// The catalogue associates each pose with its source slot independently.
export const materials={
  rose:["#ffe0fb","#f46bda","#843373"], ice:["#d6ffff","#52dbef","#2565a7"],
  amber:["#fff3af","#ffc04a","#aa4e20"], teal:["#cdfff5","#46c9af","#265888"],
  leaf:["#ecffa3","#7de253","#24774e"], coral:["#ffdb9f","#ff7756","#a42b41"],
  blue:["#bfe9ff","#528bff","#373488"], rust:["#ffce85","#cd6941","#712f39"],
  plum:["#fcb0e9","#bd579f","#623569"], moss:["#c0ef88","#52ac4d","#245148"],
  cobalt:["#89caff","#4966db","#33316f"], copper:["#ffb46c","#bd5931","#63333b"],
} as const
export type TileDesign="shelf"|"truss"|"grate"|"branch"|"bracket"|"fracture"|"mesh"|"lever"|"frame"|"post"|
  "brick"|"cross"|"panel"|"pipes"|"trunk"|"check"|"ladder"|
  "thorn"|"icicle"|"spider"|"pendant"|"shard"|"gear"|"spark"|"vine"|"wire"|"spikes"|"coil"
export type TileArtwork=Artwork & {
  design:TileDesign
  palette:keyof typeof materials
  signature:number
  depth:number
}
export type BeltArtwork=Artwork & {
  design:"belt"
  palette:keyof typeof materials
  rail:number
  base:number
  tread:number
  depth:number
}
export type Pickup=Artwork & {design:"pickup",shape:keyof typeof shapes,cells:number[],paper:number}
export type Exit=Artwork & {design:"exit",motif:string,cell:number,rgbHash:number,trim:keyof typeof materials,panel:string}
const families=[
  ["penguin","penguin"],["bird","bird"],["orb","orb"],["lavatory","lavatory"],
  ["jaw","jaw"],["runner","runner"],["ape","barrel"],["amoeba","blade"],
  ["walker","walker"],["phone","switch"],["ape","barrel"],["eye","spring"],
  ["station","debris"],["safe","note"],["dish","dish"],["press","tripod"],
  ["jelly","blade"],["rotor","scope"],["eye","signal"]
] as const
export type Family=typeof families[number][number]
export type Guardian=Artwork & {design:"penguin"|"guardian",families:readonly [Family,Family],poses:number[]}
export type MinerArtwork=(Artwork & {design:"explorer"|"sentry"|"cavern"}) | TileArtwork | BeltArtwork | Pickup | Exit | Guardian
const explorer:MinerArtwork={
  design:"explorer",width:16,height:16,palette:"gold-cyan",review:"pending"
}
const cavern:MinerArtwork={
  design:"cavern",width:8,height:8,palette:"central",review:"pending"
}
// Fingerprint the complete submitted RGB cell, including its paper.
// A damaged floor, moving actor or alternate colour keeps the live picture.
function tile(signature:number,design:TileDesign,palette:TileArtwork["palette"],depth=8):TileArtwork{
  return {...cavern,signature,design,palette,depth}
}
function terrain(platform:TileArtwork,wall:TileArtwork,weak?:TileArtwork){
  return {"terrain-1":platform,"terrain-3":wall,"terrain-2":weak??null}
}

// The second row and bottom five rows stay fixed. The top and return
// treads can be at different stages of a display copy.
function belt(palette:BeltArtwork["palette"],depth:number,rail:number,base:number,tread:number):BeltArtwork{
  return {...cavern,design:"belt",palette,depth,rail,base,tread}
}
const cyanBelt=belt("teal",7,1065930752,3441213440,1714630656)
const greenBelt=belt("moss",4,868337664,2288109568,82065408)
const goldBelt=belt("amber",4,1029132992,4146338660,686177600)
const bush=tile(1288664736,"thorn","moss")
const point=tile(4153655168,"shard","teal")
const pendant=tile(959760028,"pendant","amber")
const wire=tile(4268067192,"wire","coral")
const machinery:[BeltArtwork|null,TileArtwork|null,TileArtwork|null][]=[
  [belt("moss",8,868337664,3155746816,3480762368),null,null],
  [belt("amber",7,2336417792,3450382336,2964137984),null,tile(2277529600,"icicle","ice")],
  [belt("rust",5,890994112,2409965568,2700241920),null,tile(1453356095,"spider","rose")],
  [belt("plum",7,2215186432,3692806144,2422403072),null,tile(2330665472,"pendant","teal")],
  [belt("amber",4,1792658560,3984680576,738217344),tile(3157199008,"thorn","amber"),tile(1269277856,"shard","plum")],
  [cyanBelt,tile(3836793623,"thorn","rose"),tile(460397568,"gear","amber")],
  [belt("moss",3,868337664,0,3476194720),null,tile(1153691648,"spark","amber")],
  [belt("leaf",4,2970771456,814998016,1182113792),bush,point],
  [greenBelt,null,null],
  [null,null,tile(328691296,"vine","moss")],
  [belt("amber",3,2919554048,0,3607291856),pendant,wire],
  [goldBelt,bush,point],
  [greenBelt,null,null],
  [belt("rose",4,1747724928,1733969024,2505007744),null,null],
  [belt("ice",3,2913975488,0,2830384657),pendant,wire],
  [goldBelt,tile(503402112,"spikes","moss"),null],
  [belt("moss",4,2694490112,105670656,3480762368),tile(4126351280,"thorn","amber"),tile(3351039280,"coil","blue")],
  [null,null,null],
  [belt("amber",7,1319076864,3421626368,2129681408),null,null],
  [cyanBelt,tile(2536840704,"pendant","leaf"),null],
]
const gold=tile(3146629888,"brick","amber")
const red=tile(2478769982,"shelf","coral",6)
const yellow=tile(803960622,"shelf","amber",6)
const checked=tile(3377545216,"check","blue")
const pipes=tile(1811775488,"pipes","amber")
const fragileBlue=tile(515662672,"fracture","cobalt",7)
const fragileRed=tile(2028961136,"fracture","rust",7)
export const minerArtwork:ArtworkPlan<MinerArtwork>={
  shared:{miner:explorer},
  scenes:{
    0:{
      guardian:{...explorer,design:"sentry",palette:"brass"},
      pickup:cavern,exit:{...cavern,width:16,height:16},
      ...terrain(red,gold,fragileRed),
      "terrain-0":cavern,"terrain-5":cavern,"terrain-6":cavern,
    },
    1:terrain(tile(2788588448,"shelf","rose",6),gold,tile(2034563952,"fracture","plum",7)),
    2:terrain(tile(2352029824,"truss","ice",7),tile(2874903552,"cross","teal"),tile(1446703936,"fracture","teal",7)),
    3:terrain(yellow,tile(1993346176,"brick","blue"),tile(907088336,"fracture","copper",7)),
    4:terrain(tile(2072591712,"shelf","teal",6),tile(2748055680,"brick","amber"),tile(3685980400,"fracture","moss",7)),
    5:terrain(tile(402571264,"grate","leaf",7),tile(3916652544,"panel","amber")),
    6:terrain(yellow,tile(713218048,"brick","ice"),tile(3312393664,"mesh","rust")),
    7:terrain(red,tile(1542424512,"brick","coral")),
    8:terrain(tile(3189470816,"shelf","amber",6),pipes),
    9:terrain(tile(4269779328,"branch","leaf"),tile(3371294272,"trunk","copper"),tile(4117262416,"branch","rust",7)),
    10:terrain(tile(1339666110,"shelf","blue",6),checked,fragileBlue),
    11:terrain(tile(2695886430,"shelf","rose",6),tile(813758088,"brick","ice"),tile(2894143168,"fracture","plum",7)),
    12:terrain(tile(1371856896,"truss","teal"),pipes),
    13:terrain(tile(3995767313,"bracket","leaf"),tile(399561788,"cross","ice")),
    14:terrain(tile(64005662,"grate","blue",7),checked,fragileBlue),
    15:terrain(red,tile(3551658477,"panel","teal"),fragileRed),
    16:terrain(tile(3215417152,"shelf","moss",6),tile(1160761728,"panel","amber"),tile(3104236032,"mesh","leaf")),
    17:terrain(red,tile(3427307520,"ladder","amber")),
    18:terrain(tile(3799785664,"shelf","moss",6),gold),
    19:terrain(red,tile(3670264704,"brick","amber"),fragileRed),
  }
}
// Hash the silhouette independently of the cycling ink.
export const shapes={
  key:3714696861,flake:3235958625,cube:1943503101,arrow:2421280252,fruit:2541564291,
  coin:3580542027,ring:2841743230,core:2951204844,bag:465069822,links:798146178
}
function item(shape:Pickup["shape"],cells:number[],paper=0):Pickup{
  return {...cavern,design:"pickup",palette:"cycling",shape,cells,paper}
}
function door(cell:number,rgbHash:number,motif:string,trim:Exit["trim"],panel:string):Exit{
  return {...cavern,width:16,height:16,design:"exit",palette:trim,trim,panel,motif,cell,rgbHash}
}
const navy="#172c82",redPanel="#a02036",goldPanel="#c98918"
const objects:[Pickup,Exit][]=[
  [item("flake",[39,56,250,291,403],0x2030c0),door(445,798442496,"bars","rose",redPanel)],
  [item("key",[6,15,23,222,213]),door(381,1015301632,"weave","amber",navy)],
  [item("key",[1,44,57,208,222]),door(61,1177747456,"slash","blue",goldPanel)],
  [item("cube",[62,202,253,391,393],0xc04010),door(431,566228736,"bars","ice",redPanel)],
  [item("key",[207,209,254,321,365]),door(29,890691584,"frame","amber",navy)],
  [item("key",[126,212,251,339,382],0xc04010),door(431,2736074752,"cross","rose",navy)],
  [item("arrow",[77,206,258,445]),door(431,1569374208,"fan","amber",navy)],
  [item("key",[48]),door(1,3651518464,"diamond","amber",navy)],
  [item("fruit",[85,46,204,274,62]),door(428,140318432,"maze","amber","#922487")],
  [item("coin",[24,62,129,211,446]),door(33,2670965312,"grid","amber",redPanel)],
  [item("arrow",[111,240,194,445,186]),door(431,1002459648,"slot","amber","#bd409f")],
  [item("ring",[122,202,307,314,395]),door(417,1384621568,"skull","ice",navy)],
  [item("core",[87,259,251,240],0x2030c0),door(15,1110925312,"diamond","rose",goldPanel)],
  [item("bag",[89,204,474]),door(97,4123730464,"sun","amber",redPanel)],
  [item("links",[94,237,1,337]),door(172,2064987136,"grid","amber","#bd409f")],
  [item("key",[184,239,289,339,378],0x40b010),door(61,382131072,"gate","leaf",navy)],
  [item("key",[48]),door(29,1221410816,"gate","amber",navy)],
  [item("key",[62,161,414],0x40b010),door(33,1120454656,"square","amber",navy)],
  [item("key",[183,222,362,366,371]),door(179,3794129408,"omega","amber","#922487")],
]
// Additional scenery in the eighth definition. Unused and blank entries
// have no binding, even when their attribute aliases the paper.
for(const [room,art] of [
  [2,tile(861850112,"wire","plum")],
  [7,tile(3566264880,"lever","amber")],
  [9,tile(3535518400,"branch","teal")],
  [10,tile(3744659012,"shelf","ice",5)],
  [11,tile(3566264880,"lever","amber")],
  [12,tile(495270400,"frame","amber")],
  [13,tile(1612502800,"bracket","leaf")],
  [14,tile(1481450496,"post","amber")],
] as const)Object.assign(minerArtwork.scenes[room]!,{"terrain-7":art})

// Scene-local signatures of observed video poses.
const poses=[
  [1904618502,588268768,3998063618,2091334552,1389148599,1133362960,372501670,2524451664],
  [2636334262,1259557188,2357030122,4199532371,2367425970,3019813755,4146952042,2125268385],
  [3708379744,3029812535,1662616447,126262666,560778973,430260370,3486746685,3766349162],
  [1014529409,1008736063,2522607206,2013037475,446881077,2911339967,3255932905,2865748551],
  [1568949317,4038842483,959466442,697338595,2123447031,792631168,1054641099,313096453],
  [2069137795,424486139,1074145240,4052358143,3753172732,424872152,228785728,3971612021],
  [1596803697,618114837,3887321406,3975566486,2445942875,678775467,1822726721,1606223115],
  [975175279,3138273643,3889400689,3138273643,770678902,2105785312,2614656505,237303723],
  [2051555611,783881473,3668412557,1083127889,3734061139,2193469537,1014973154,1582209014],
  [1236799755,839922582,1236799755,888151287,3206616739,3669577776,788959454,3705113888],
  [1596803697,618114837,3887321406,3975566486,2445942875,678775467,1822726721,1606223115],
  [1638646884,537573049,1269247229,1858486298,931913165,871944831,3868927683,3597798540],
  [2739455309,1414897807,1318839295,3538020968,1446912478,905151647,1781781058,3433654351],
  [2362919836,1422155315,404706639,3059007082,2845283778,2528773220,677959180,344893942],
  [654873038,2278553812,383285499,1829537174,3050592466,2619913372,3098751860,3168262617],
  [2042132308,2830790074,323196722,2619698026,3589318512,3801491150,781031660,3553948538],
  [2239673662,466149408,3614403073,3986328116,770678902,2105785312,2614656505,237303723],
  [1009959284,1733021771,3457389834,3891710605,4011419686,38315198,1588751062,3361605969],
  [1638646884,537573049,1269247229,1858486298,302757747,3134679094,3516679383,2854197842],
]
for(const [index,[pickup,exit]] of objects.entries()){
  const guardian:Guardian={...explorer,design:index===0?"penguin":"guardian",palette:"live",poses:poses[index],families:families[index]}
  Object.assign(minerArtwork.scenes[index+1]!,{pickup,exit,guardian})
}
for(const [room,[conveyor,a,b]] of machinery.entries()){
  const scene=minerArtwork.scenes[room]!
  scene["terrain-4"]=conveyor
  if(room)Object.assign(scene,{"terrain-5":a,"terrain-6":b})
}
