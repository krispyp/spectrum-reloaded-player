import {rooms} from "./rooms"

// Sherlock v2.0. The last byte of each base record locates the object.
// The holder (14 bytes earlier) distinguishes vehicles, furniture and people.
const places={
  holmes:0x8cc9,chinaActor:0x8cda,oldActor:0x94be,Watson:0x8cfc,Lestrade:0x8ceb,Straker:0x8d0d,
  Daphne:0x8d1e,Basil:0x8d2f,Percival:0x8d40,Tricia:0x8dac,"Mrs Jones":0x9463,
  gardener:0x8d51,cook:0x8d62,maid:0x8d73,officer:0x8d84,guard:0x8d9b,paper:0x8eab,
  cabA:0x8f05,cabB:0x8f4c,driverA:0x8f22,driverB:0x8f69,policeCab:0x9560,
  tube1:0x8f93,tube2:0x8fac,tube3:0x8fc5,tube4:0x8fde,tube5:0x8ff7,tube6:0x9010,
  steamA:0x9029,steamB:0x9042,
  Money:0x8ecd,"Oil lamp":0x8e64,"China disguise":0x8dc3,"Old man’s disguise":0x94cf,
  corpse:0x9085,"Crumpled note":0x9096,body:0x92b5,Clothes:0x924f,
  "Torn note":0x9362,"Ripped note":0x9384,"Singed note":0x93a6
}
type Entity=keyof typeof places
const prompt=[0x52e0,0x53e0,0x54e0,0x55e0,0x56e0]
export const addresses=[...prompt,...Object.values(places).flatMap(p=>[p,p-14]),
  0x9fe1,0x9fe2,0x9fe0,0x9fdf,0x91e4,0x91fa,0x9231,0x93b3,0x93ea,0x9358,0x937a,0x939c,0x9441,0x9433,0xa00a]
const index=new Map(addresses.map((a,i)=>[a,i]))
const streetNames:Record<number,string>={5:"BAKER STREET",10:"PARLIAMENT STREET",12:"SLATER STREET",
  18:"KINGS CROSS ROAD",32:"CAMDEN STREET",40:"SIDMOUTH STREET",45:"PORTMAN STREET"}
const platforms:Record<number,string>={18:"NE",19:"NE",20:"NE",21:"NE",22:"WAIT",23:"SW",54:"N",55:"WAIT"}
const china="China disguise", old="Old man’s disguise"
export const people=["Watson","Lestrade","Straker","Cabbie","Daphne","Basil","Tricia","Mrs Jones","Percival","Policeman","Cook","Gardener","Maid"]
const say=(name:string,words:string)=>'SAY TO '+name.toUpperCase()+' "' +words+'"'
const greet=(name:string)=>say(name,"HELLO")
const follow=(name:string)=>say(name,"FOLLOW ME")
const pay="GIVE MONEY TO CABBIE"
const board="CLIMB INTO TRAIN"
const examine=(name:string)=>"CLOSELY EXAMINE "+name

export function hasPrompt(sample:readonly number[]){
  return sample.length===addresses.length && [4,2,1,2,4].every((v,i)=>sample[i]===v)
}

export function notebook(sample:readonly number[]){
  if(!hasPrompt(sample))return
  const read=(addr:number)=>sample[index.get(addr)!]
  const at=(id:Entity)=>read(places[id])
  const owner=(id:Entity)=>read(places[id]-14)
  const actor=at("holmes")?"holmes":at("chinaActor")&&owner(china)===0?"chinaActor":
    at("oldActor")&&owner(old)===0?"oldActor":undefined
  if(!actor)return
  const room=at(actor),vehicle=owner(actor)
  if(!room||room>105)return
  const carrier=actor==="holmes"?0:actor==="chinaActor"?1:100
  const worn=carrier===1?china:carrier===100?old:undefined
  const day=read(0x9fe1),pm=read(0x9fe2)===112
  const hour=read(0x9fe0)%12+(pm?12:0),minute=read(0x9fdf)
  const [location,localHint,scenery]=rooms[room]??["On location","Use LOOK to check the exits and CLOSELY EXAMINE to investigate something in the description."]
  const riding=vehicle!==255,cab=vehicle===30||vehicle===33,police=vehicle===109
  const steam=vehicle===42||vehicle===43,tube=vehicle>=36&&vehicle<=41
  const nearby:string[]=[],inventory:string[]=[]
  const commands:Record<string,string[]>={},advice:Record<string,string>={}
  let hint=localHint,more="",travel=""
  function add(item:string,actions:string[],description="",group=nearby){
    group.push(item)
    commands[item]=actions
    advice[item]=description
  }
  function here(id:Entity){
    if(at(id)!==room)return false
    const holder=owner(id)
    return holder===vehicle||(!riding && (holder===24||holder===60))
  }
  if(here("Watson")){
    const opening=room===8
    add("Watson",[
      ...(opening?[greet("Watson"),"WAIT"]:[]),
      follow("Watson"),
      ...(room===95&&at("Clothes")===95&&owner("Clothes")===255?[say("Watson","GET CLOTHES")]:[]),
      ...(owner("Clothes")===3?[say("Watson","GIVE ME CLOTHES")]:[]),
      ...(riding?[say("Watson","CLIMB OUT")]:[])
    ],opening?"Greet him, then WAIT until he finishes the news. Press Space at a page break. Ask him to follow before leaving.":"Watch for Watson entering the next room with you.")
  }
  if(here("Lestrade")){
    const actions=[greet("Lestrade"),"FOLLOW LESTRADE",follow("Lestrade")]
    if(room===88&&day>0)actions.push(say("Lestrade","EXAMINE STREAM"))
    if(room===11)actions.push('SAY TO LESTRADE "…"')
    add("Lestrade",actions,room===11?"Put your deduction in quotes. You can also give him evidence.":"")
    if(read(0x9441)===room&&read(0x9433)===2)add("Large rock",["EXAMINE ROCK","EXAMINE GUN"],"Lestrade is carrying it.")
  }
  if(here("Straker"))add("Straker",[greet("Straker"),"WAIT"],"Let the introductions finish before moving on.")
  if(here("Daphne"))add("Daphne",[greet("Daphne"),say("Daphne","TELL ME ABOUT …")],"Replace … with a name you’ve learned.")
  if(here("Basil"))add("Basil",[greet("Basil"),say("Basil","TELL ME ABOUT YOUR ADDRESS")])
  if(here("Percival"))add("Percival",[greet("Percival"),say("Percival","GO SOUTH")])
  if(here("Tricia"))add("Tricia",[greet("Tricia"),say("Tricia",owner("Clothes")===carrier?"TELL ME ABOUT BLOODSTAINED CLOTHES":"TELL ME ABOUT …")])
  if(here("Mrs Jones"))add("Mrs Jones",[greet("Mrs Jones"),follow("Mrs Jones"),
    ...(room===11?[say("Mrs Jones","TELL LESTRADE ABOUT CLOTHES")]:[say("Mrs Jones",cab?"CLIMB OUT OF CAB":"CLIMB INTO CAB")])])
  if(here("guard")||here("officer"))add("Policeman",[greet("Policeman"),...(police?[say("Police","GO TO …")]:[])])
  const driverHere=(at("cabA")===room&&at("driverA")===room)||(at("cabB")===room&&at("driverB")===room)
  const hasMoney=owner("Money")===carrier
  const destination=room===5?"KINGS CROSS ROAD":room===40?"SLATER STREET":room===45?"PARLIAMENT STREET":
    room===10&&(day===1||day===2&&hour<10)?"CAMDEN STREET":room===18&&day===0?"SIDMOUTH STREET":room===18&&day===1&&hour>=10?"PORTMAN STREET":
    room===32?"PARLIAMENT STREET":"KINGS CROSS ROAD"
  if(cab){
    travel="In a hansom cab"
    const moving=room===1
    const street=streetNames[room]
    const go=say("Cabbie","GO TO …")
    const fare=hasMoney?[pay,"CLIMB OUT"]:["CLIMB OUT"]
    add("Cabbie",moving?["WAIT"]:room===5?[go,"CLIMB OUT"]:[...fare,go],
      moving?"Wait for the driver to announce your stop.":hasMoney?
      "Replace … with a street name. Pay when he asks for the fare.":"Replace … with a street name. Use I to check your money.")
    hint=moving?"Watch for the fare. Check where the cab stops before giving another command.":
      room===5?"Ask for Kings Cross Road. Once there, pay the driver and climb out.":street?"At "+location+", climb out to explore. Check your companions have come too.":localHint
    if(!moving)more="For "+destination.toLowerCase()+', type '+say("Cabbie","GO TO "+destination)+"."
  }else if(police){
    travel="In the police cab"
    add("Police cab",room===18?["CLIMB OUT"]:["WAIT","CLIMB OUT"],"Check who’s aboard before setting off.")
    hint=room===18?"Climb out and go NE twice for platform 1. Keep Watson and Lestrade with you.":"Stay with the chase. After returning to the main street, find Lestrade and bring him back to the cab."
  }else if(steam||tube){
    travel=steam?"Aboard the steam train":"Aboard the Underground"
    const moving=room===2||room===3
    const depart=steam&&(room===22||room===55)
    add("Train",moving||depart?["WAIT"]:["CLIMB OUT","WAIT"],moving?"Wait for a platform before climbing out.":depart?"You’re aboard. Wait for departure.":"Check the station name before getting out.")
    hint=room===54?"CLIMB OUT and immediately FOLLOW LESTRADE into the station.":room===23?"CLIMB OUT and go SW five times for Kings Cross Road.":tube?room===30?localHint:"Stay on board through Paddington for Victoria.":"Stay aboard for the journey. Use WAIT one turn at a time near your destination."
  }else if(!riding){
    if(driverHere)add("Cabbie",[greet("Cabbie"),"CLIMB INTO CAB",...(hasMoney?[pay]:[])],"Climb in before asking for a street. Pay when the driver quotes the fare.")
    if(room in streetNames&&!driverHere)add("Street",["HAIL CAB"],"Wait for the driver to answer, then select Cabbie.")
    if(at("policeCab")===room)add("Police cab",["CLIMB INTO CAB"])
    const mainline=[22,23,54,55].includes(room)
    const train=mainline?(at("steamA")===room||at("steamB")===room):
      [20,21,26,30].includes(room)&&(["tube1","tube2","tube3","tube4","tube5","tube6"] as const).some(id=>at(id)===room)
    if(train)add("Train",[board],room===22?"This train serves Leatherhead.":room===55?"This train serves King’s Cross.":"Check your line and destination before boarding.")
    if(room in platforms){
      const late=day===2&&pm&&hour>=17
      const direction=platforms[room]
      if(room>=18&&room<=21){
        add("Directions",room===18?["NE"]:["NE","SW"],"King’s Cross · Platform 1 for Victoria via Paddington, platform 3 for Leatherhead. Each NE takes you one step further into the station.")
        if(late)
        hint="Keep Watson and Lestrade with you. Take the Underground from platform 1 around 6:28 pm and get out at Victoria."
      }else if(room===22||room===55){
        const next=(15-hour*60-minute+1440)%90
        const time=new Date(Date.UTC(2000,0,1,hour,minute+next)).toISOString().slice(11,16)
        add("Platform",train?[board]:["WAIT"],train?"The train is here.":"Look for the next train around "+time+". WAIT advances five minutes. Check after each turn.")
      }else add("Platform",[direction,...(room===54?["S"]:[])],room===54?"S for the station or N for the London train.":"SW leads back towards the station.")
    }
    for(const [name,actions] of Object.entries(scenery??{}))add(name,actions)
  }

  const held=(id:Entity)=>owner(id)===carrier
  const loose=(id:Entity)=>!riding&&owner(id)===255&&at(id)===room
  const both=held(china)&&held(old)
  if(held("paper")){
    add("Daily Chronicle",["READ CHRONICLE","DROP CHRONICLE",...(here("Watson")?["GIVE CHRONICLE TO WATSON"]:[])],"",inventory)
  }else if(owner("paper")===3&&here("Watson")){
    add("Daily Chronicle",[say("Watson","DROP CHRONICLE")],"Watson is holding the paper.")
  }else if(loose("paper")||(!riding&&room===8&&at("paper")===room&&owner("paper")===24)){
    add("Daily Chronicle",["TAKE CHRONICLE","READ CHRONICLE"])
  }
  for(const id of ["Oil lamp","Money",china,old] as const){
    if(id===worn||(!held(id)&&!loose(id)))continue
    const group=held(id)?inventory:nearby
    if(id==="Money")add(id,[...(cab||driverHere?[pay]:[]),"EXAMINE MONEY",held(id)?"DROP MONEY":"TAKE MONEY"],cab?"Give the driver your money when he asks for the fare.":"",group)
    else if(id==="Oil lamp"){
      add(id,["EXAMINE LAMP",held(id)?"DROP LAMP":"TAKE LAMP"],
        !held(id)&&!worn&&!both&&(held(china)||held(old))?"A carried disguise can leave too little room for the lamp.":"",group)
    }else{
      const name=id===china?"CHINA DISGUISE":"OLD MANS DISGUISE"
      const wear="WEAR "+name
      if(held(id))add(id,[wear,"DROP "+name],"",group)
      else if(worn)add(id,["TAKE OFF "+(worn===china?"CHINA MANS DISGUISE":"OLD MANS DISGUISE"),wear],"Remove your current disguise first.")
      else if(held("Oil lamp"))add(id,["DROP LAMP","TAKE "+name],"The lamp leaves too little carrying capacity. Keep your money.")
      else if(id===old&&held(china))add(id,[wear,"TAKE OFF OLD MANS DISGUISE"])
      else add(id,["TAKE "+name,wear])
    }
  }
  if(worn)add(worn,["TAKE OFF "+(worn===china?"CHINA MANS DISGUISE":"OLD MANS DISGUISE")],"Taking it off keeps it in your inventory.",inventory)
  if(loose("Clothes")||held("Clothes"))add("Clothes",[examine("CLOTHES"),...(held("Clothes")?
    here("Lestrade")?["GIVE CLOTHES TO LESTRADE"]:["EXAMINE CLOTHES"]:here("Watson")?[say("Watson","GET CLOTHES")]:["TAKE CLOTHES"])],"",held("Clothes")?inventory:nearby)
  if(loose("Crumpled note")||held("Crumpled note")||(!riding&&room===88&&at("Crumpled note")===room&&owner("Crumpled note")===46&&at("corpse")===room))
    add("Crumpled note",[examine("NOTE"),held("Crumpled note")?"DROP NOTE":"TAKE NOTE"],"",held("Crumpled note")?inventory:nearby)
  for(const [id,container] of [["Torn note",80],["Ripped note",82],["Singed note",84]] as const){
    const p=places[id]
    const visible=at(id)===room&&owner(id)===container&&(read(p-10)&128)
    if(held(id)||loose(id)||visible)add(id==="Singed note"&&visible?"Burning note":id,
      held(id)?["EXAMINE "+id.toUpperCase(),...(id==="Torn note"?["DECIPHER NOTE"]:[])]:["TAKE NOTE"],"",held(id)?inventory:nearby)
  }
  if(!riding){
    if(room===65){
      if(at("cook")===65)add("Cook",[greet("Cook"),say("Cook","TELL ME ABOUT BASIL")])
      if(at("gardener")===65)add("Gardener",[greet("Gardener"),say("Gardener","TELL ME ABOUT MAJOR")])
      if(at("maid")===65)add("Maid",[greet("Maid")])
    }
    if(room===88){
      if(at("corpse")===88&&owner("corpse")===255)add("Corpse",[examine("CORPSE")])
      add("Stream",[...(here("Lestrade")?[say("Lestrade","EXAMINE STREAM")]:[]),examine("STREAM")])
    }
    if(room===94){
      if(at("body")===94)add("Body",[examine("BODY")])
      if(read(0x9231)&32)commands.Bookcase.push("W")
    }
    if(room===72){
      if(read(0x91e4)&64)add("False bottom",["OPEN FALSE BOTTOM","LOOK"])
      if(read(0x91fa)&32){
        add("Account book",["EXAMINE BOOK"])
        add("Note",["EXAMINE NOTE"])
      }
    }
    if(room===47&&(read(0x93b3)&32)){
      add("Unfinished note",["READ NOTE"])
      add("Folder",["EXAMINE FOLDER"])
    }
    if(room===58&&(read(0x93ea)&32))add("Letters",["EXAMINE LETTERS"])
  }
  if(room===5){
    hint="Watson’s news points to Leatherhead. Check Trains & timetables in the Manual to find the London station."
    more='Hail a cab, climb in and type SAY TO CABBIE "GO TO KINGS CROSS ROAD". Pay when you arrive. Go NE four times for platform 3.'
  }
  if(room===8){
    if(both)hint=held("Oil lamp")?"You’re packed. Keep Watson with you and leave west. Head downstairs and hail a cab on Baker Street.":"You have both disguises. Pick up the lamp before leaving with Watson."
    more="Listen to Watson’s news about Leatherhead. You can leave without standing up. OPEN MY DOOR, then W, D, OPEN FRONT DOOR and S. Use HAIL CAB outside."
  }
  if(room===9){
    if(held(china)&&!held(old))hint="Go S to return to the sitting room. Before leaving, WEAR OLD MANS DISGUISE directly from the closet, then take it off."
    else if(held("Oil lamp")&&!both)hint="Go S to return to the sitting room. The lamp is too heavy to carry while picking up a disguise. Drop it here and collect it after trying on the disguises."
    else if(worn)hint="Take off the disguise now. It stays with you. Check your inventory before deciding what else to wear."
    else if(both)hint="You have both disguises. You can travel as Holmes. Collect the lamp before setting off."
    if(!both)more="Try TAKE CHINA DISGUISE, WEAR CHINA DISGUISE, then TAKE OFF CHINA MANS DISGUISE. Next WEAR OLD MANS DISGUISE and TAKE OFF OLD MANS DISGUISE. You can carry both this way."
  }
  if(!riding&&room===40)more="The Major leaves around 11:20 pm. Be ready in a cab. When he gives his destination, ask your driver for Slater Street."
  if(room===54&&!riding&&day>0)hint="Go S twice to the main street. Go N instead to catch the return train from platform 2."
  if(room===53&&day>0)hint="South leads to the main street. For London go N twice to platform 2."
  if(room===50&&!riding&&day===1)hint="Visit Basil’s library off Cobden Lane. Check the letters in the safe before returning to the east bank."
  if(room===88&&day===1)hint="Get Lestrade to examine the stream. Compare the letters with the notes, then return to London for Portman Street."
  if(room===47&&here("Mrs Jones"))hint="Ask Mrs Jones to follow you. Bring her and the clothes to Scotland Yard via Parliament Street."
  if(room===11)more=day===1?"Give the clothes to Lestrade. Ask Mrs Jones to tell him about them. Visit Camden Street in the old man’s disguise tonight.":"Tell Lestrade what you’ve learned. Make sure Watson comes along when you follow him."
  if(room===11&&day===2){
    hint=held("Singed note")?"Tell Lestrade the location of the sale and follow him immediately. Take the 12:15 pm train to Leatherhead.":"Report what the two scraps tell you about Basil. Go back to Camden Street by 9:50 am to find out where the sale will take place."
  }
  if(day===2&&[32,102,35].includes(room)&&!riding)
    hint=held("Singed note")?"Leave by the window, go W, take off the disguise and examine the note. Return to Scotland Yard.":"Wear the old man’s disguise. Approach the window from Camden Street around 9:50 am and take the burning note from the fireplace immediately."
  if(day===2&&room===50)hint=hour<16?"Board the police cab with Watson and Lestrade. Stay aboard as it heads towards Old Mill Road.":"Check platform 2 for Lestrade. Ask him to follow you back to the police cab. Keep Watson with you."
  if(day===2&&room===55)hint="Find Lestrade and ask him to follow you. Return S three times to the police cab."
  if(day===2&&police&&hour>=16&&room!==18)hint="Ask the police to hurry to Kings Cross Road. You need platform 1 for Victoria before 6:30 pm."
  if(cab&&here("Mrs Jones"))hint="Take Mrs Jones to Parliament Street. Ask her to climb out and follow you east into Scotland Yard."
  if(!riding){
    if(room===88&&day===0)more="Cross west, then go N, N, NE and S to Brown’s front door. Come back with Lestrade after checking the letters in Basil’s library."
    if(room===94)more="CLOSELY EXAMINE BODY, then CLOSELY EXAMINE BOOKCASE. LOOK again and go W."
    if(room===61)more="Go D, open the front door, then W, N, N, N, N. Board on platform 2. In London ask a cabbie for Sidmouth Street."
    if(room===13)more="Head south, hail a cab for Kings Cross Road and use platform 3. Back in Leatherhead take the lane to Basil’s house and try the library south of the lounge."
    if(room===47&&here("Tricia"))more="Ask Watson to give you the clothes. Greet Tricia and say TELL ME ABOUT BLOODSTAINED CLOTHES to her."
    if(room===32&&day===1&&held("Torn note")&&held("Ripped note"))hint="Remove the old man’s disguise, examine both notes and take a cab to Parliament Street. Tell Lestrade what you’ve learned at Scotland Yard."
    if(room===32&&day===1&&worn===old&&!held("Torn note"))hint="Go E into the front yard and watch for the window to open around 10 pm."
    if(room===40&&worn===china)hint="Keep this disguise on. Hail a cab and wait for the Major to come out late tonight. Listen for his destination."
    if(room===18&&day===0&&pm)hint="You’re back in London. Hail a cab to Sidmouth Street and keep watch for the Major."
    if(room===18&&day===1&&hour>=10)hint="Hail a cab for Portman Street. Make sure Watson still has the clothes."
    if(room===22&&day>0)hint="Board for Leatherhead as soon as the train arrives. On Wednesday aim for the 12:15 pm service with Watson and Lestrade."
    if(room===55&&day===0)more="Aim for the 3:15 pm service. From platform 4 go SW five times to reach Kings Cross Road."
    if(room===30)more="If Watson and Lestrade are with you, try LOOK after stepping out."
    if(room===50&&day===2&&hour>=16)more="Return from platform 2 by going S three times. Climb in and ask the police to hurry to Kings Cross Road."
  }
  if(cab&&room===40&&worn===china)hint="WAIT until the Major tells his driver where to go. Ask your own cabbie to go to Slater Street."
  if(cab&&room===18&&day===0&&!pm)hint=hasMoney?"GIVE MONEY TO CABBIE, then CLIMB OUT. Go NE four times for platform 3.":"CLIMB OUT and go NE four times to platform 3 for Leatherhead."
  if(room===11&&here("Lestrade")){
    if(here("Mrs Jones"))more='Give Lestrade the clothes and ask her to explain. SAY TO MRS JONES "TELL LESTRADE ABOUT CLOTHES". Investigate Camden Street next.'
    if(held("Torn note")&&held("Ripped note"))more='SAY TO LESTRADE "BASIL HAS THE PLANS". Return to Camden Street on Wednesday morning.'
    if(held("Singed note"))more='SAY TO LESTRADE "SALE IS AT OLD MILL ROAD". Then FOLLOW LESTRADE.'
  }
  if(police&&day===2&&hour>=16&&room!==18)more='SAY TO POLICE "FURIOUSLY GO TO KINGS CROSS ROAD". Take the Underground to Victoria via Paddington.'
  if(cab&&room===18&&day===0&&!pm)more=""
  return {location,room,vehicle,travel,nearby,inventory,commands,advice,hint,more,worn}
}
