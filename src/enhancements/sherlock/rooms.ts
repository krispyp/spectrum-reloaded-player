// Fixed scenery and suggestions for observed rooms. Keep movable objects in
// the live reader. Directions describe the door, even when already open.
type Scenery = Record<string,string[]>
type Room = [name:string,hint:string,nearby?:Scenery]
const door=(name:string,direction:string)=>["OPEN "+name,direction]
const inspect=(name:string)=>["CLOSELY EXAMINE "+name]
const gate="If the police turn you away, you may have missed the introduction. Go back to a save at Leatherhead station and stay with Lestrade until Straker finishes speaking."
const platform="For Leatherhead continue NE to platform 3. The Underground serves the first two platforms."
const path="Follow the winding path towards the river. Use LOOK after each turn to check your bearings."
const bridge="Try examining the bridge closely. You can cross it even when LOOK omits the crossing from the list of exits."
const train="Check where the train has stopped before you climb out. People may leave as soon as the doors open."
export const rooms:Partial<Record<number,Room>>={
  1:["London streets","Wait for the cabbie to announce your stop before paying."],
  3:["Countryside",train],
  5:["Baker Street","HAIL CAB, then CLIMB INTO CAB. Ask for Kings Cross Road to reach the station.",{"Front door":door("FRONT DOOR","N")}],
  6:["Entrance hall","The front door leads south onto Baker Street.",{"Front door":door("FRONT DOOR","S"),Stairway:["U"]}],
  7:["Hall","Go D to head downstairs to the front door.",{"Your door":door("MY DOOR","E"),Stairway:["D"]}],
  8:["Sitting room","Visit the closet through the plain door before taking the lamp. Bring both disguises if you can, then collect the lamp and keep Watson with you. Leave by your west door.",{
    "Your door":door("MY DOOR","W"),"Plain door":door("PLAIN DOOR","N"),
    "Your armchair":["EXAMINE MY ARMCHAIR"],"Watson’s chair":["EXAMINE WATSONS ARMCHAIR"]}],
  9:["Closet","Go S to return to the sitting room. Drop the lamp first. Take the China disguise, wear it and take it off. Then wear the old man’s disguise straight from the closet and take that off too. Check I before collecting the lamp.",{"Plain door":door("PLAIN DOOR","S")}],
  2:["Underground","Stay aboard through Paddington for Victoria."],
  10:["Parliament Street","Go east to Scotland Yard. Check your witnesses are still with you."],
  11:["Scotland Yard","Bring your witness and evidence to Lestrade. Leave west to find a cab."],
  12:["Slater Street","Follow the Major north while still disguised."],
  13:["Opium den","Take off the China disguise here and speak to Percival. Ask him to go south. Return to King’s Cross for Leatherhead."],
  23:["King’s Cross · Platform 4","This is the arrival platform. Go SW five times for the road, or once for the Leatherhead train."],
  26:["Paddington · Platform 1","Stay on the Underground for Victoria."],
  30:["Victoria · Platform 1","Keep Watson and Lestrade together. Once the train stops, climb out and look around."],
  32:["Camden Street","Wear the old man’s disguise here. Go E to the yard before approaching the window."],
  33:["Basil’s entrance hall","Go NE into the passage. Return SE through the oak door for the bedroom.",{"Oak door":door("OAK DOOR","SE"),"Front door":door("FRONT DOOR","SW")}],
  34:["Basil’s passage","Search both the library to the southeast and the yard through the kitchen to the northeast.",{"Heavy door":door("HEAVY DOOR","SE"),"Plain door":door("PLAIN DOOR","NE"),"Dining room door":door("DININGROOM DOOR","NW")}],
  35:["Basil’s bedroom","The oak door leads northwest. On your return, check the fireplace before the evidence burns.",{"Oak door":door("OAK DOOR","NW"),Window:["SW"],Fireplace:inspect("FIREPLACE")}],
  36:["Basil’s kitchen","Take the back door northeast to reach the trash pile.",{"Back door":door("BACK DOOR","NE"),"Plain door":door("PLAIN DOOR","SW")}],
  38:["Basil’s library","Check the rubbish bin. Take the scrap of paper and return NW.",{"Rubbish bin":inspect("BIN"),"Heavy door":door("HEAVY DOOR","NW")}],
  39:["Basil’s yard","Examine the pile closely. Keep both scraps and return through the bedroom window.",{"Trash pile":inspect("PILE"),"Back door":door("BACK DOOR","SW")}],
  40:["Sidmouth Street","Wear the China disguise outside the Major’s house. Watch for his cab late on Monday evening. Listen for the destination and follow him by cab.",{"Oak door":door("OAK DOOR","NW")}],
  41:["Main passage","Keep watch outside the house on Sidmouth Street. The Major leaves late in the evening.",{"Oak door":door("OAK DOOR","SE")}],
  45:["Portman Street","Enter the house to the south with Watson and the clothes.",{"Front door":door("FRONT DOOR","S")}],
  46:["Tricia’s entrance hall","Talk to the woman in the lounge. When you leave, check that she follows you out to the cab.",{"Front door":door("FRONT DOOR","N"),"Heavy door":door("HEAVY DOOR","S")}],
  47:["Tricia’s lounge","Examine the safe’s contents. Get the clothes from Watson and ask Tricia about them. Listen carefully to how she responds.",{"Wall safe":["OPEN SAFE","LOOK"],"Heavy door":door("HEAVY DOOR","N")}],
  51:["Cobden Lane","Try the back way into Basil’s house. Go S to the small lane.",{"Front door":door("FRONT DOOR","E")}],
  52:["Small lane","Go east through the back gate, then north through the back door.",{"Back gate":door("BACK GATE","E"),Hedge:inspect("HEDGE")}],
  55:["Leatherhead · Platform 2","This is the London train. Wait for it here. You’ll arrive at King’s Cross platform 4."],
  56:["Basil’s entrance hall","Go upstairs to check the bedroom. West returns to Cobden Lane.",{Stairway:["U"],"Front door":door("FRONT DOOR","W"),"Sitting room door":door("SITTINGROOM DOOR","E")}],
  57:["Basil’s lounge","Go south for the library. West leads to the stairs.",{"Sitting room door":door("SITTINGROOM DOOR","W"),"Plain door":door("PLAIN DOOR","E")}],
  58:["Basil’s library","Open the safe and examine the letters. Compare them with the evidence from Brown’s study. Find Lestrade by the river.",{"Wall safe":["OPEN SAFE","LOOK"]}],
  59:["Basil’s kitchen","Go west through the plain door.",{"Plain door":door("PLAIN DOOR","W"),"Back door":door("BACK DOOR","S")}],
  60:["Small yard","Go north through the back door.",{"Back door":door("BACK DOOR","N"),"Back gate":door("BACK GATE","W")}],
  61:["Basil’s bedroom","Compare the bed and the window. Return to London via platform 2 and investigate Sidmouth Street.",{Bed:inspect("BED"),Window:inspect("WINDOW"),Gramophone:inspect("GRAMOPHONE"),Piano:inspect("PIANO"),Stairway:["D"]}],
  65:["Brown’s kitchen","Ask the cook about Basil and the gardener about the Major.",{"Plain door":door("PLAIN DOOR","E")}],
  68:["Brown’s dining room","Go west through the plain door to meet the staff.",{"Plain door":door("PLAIN DOOR","W"),"Dining room door":door("DININGROOM DOOR","N")}],
  102:["Basil’s front yard","Wait until the window opens around 10 pm on Tuesday. Go NE through it while wearing the old man’s disguise.",{Window:["EXAMINE WINDOW","NE"]}],
  103:["Old Mill Road","Stay with the police during the chase."],
  105:["Police cab","Watch the clock and stay aboard during the chase."],
  18:["King’s Cross Road","Go NE four times for Leatherhead. Each step takes time. Leave enough time to board before the train pulls out."],
  19:["King’s Cross",platform],
  20:["King’s Cross · Platform 1",platform],
  21:["King’s Cross · Platform 2",platform],
  22:["King’s Cross · Platform 3","Board for Leatherhead as soon as the train arrives, around 9:15 am. If you miss it, another arrives around 10:45 am. To travel with Lestrade, restore an earlier save."],
  54:["Leatherhead · Platform 1","FOLLOW LESTRADE immediately after getting out. He can introduce you to Straker. If you wait on the platform they may leave without you."],
  53:["Leatherhead station","Stay for the conversation with Straker. Give everyone time to speak before leaving for the main street."],
  50:["Main street","Investigate Brown’s gate to the west and Jones’s gate to the east. South takes you towards Cobden Lane."],
  62:["Brown’s gate",gate],
  63:["Brown’s front door","The large oak door leads south.",{"Large oak door":door("OAK DOOR","S")}],
  64:["Brown’s entrance hall","The heavy door leads into the sitting room. The passage is to the south.",{
    "Heavy oak door":door("HEAVY DOOR","E"),"Large oak door":door("OAK DOOR","N"),"Wide stairway":["S"]}],
  67:["Brown’s sitting room","Ask Daphne about Tricia Fender and Basil about his address. Check the kitchen through the dining room, then the study off the passage.",{
    "Heavy oak door":door("HEAVY DOOR","W"),"Dining room door":door("DININGROOM DOOR","S"),"Plush sofa":inspect("SOFA")}],
  69:["Long passage","Try the wooden door to the west.",{"Wooden door":door("WOODEN DOOR","W"),"Daphne’s door":door("DAPHNES DOOR","S")}],
  72:["Brown’s study","Examine the drawer closely after opening it. Look for a false bottom. Compare the account book with the note, then return to the main street for Jones’s house.",{
    "Desk":inspect("DESK"),"Drawer":["OPEN DRAWER",...inspect("DRAWER")],"Wooden door":door("WOODEN DOOR","E"),"Side door":door("SIDE DOOR","NE")}],
  76:["Garden path","South leads to the house. Southwest follows the winding path."],
  77:["Winding path",path],
  78:["Winding path",path],
  89:["West bank",bridge,{"Bridge":[...inspect("BRIDGE"),"E"]}],
  88:["East bank","Examine the evidence yourself, even if Lestrade has already inspected it.",{"Bridge":[...inspect("BRIDGE"),"W"]}],
  92:["Jones’s gate",gate],
  93:["Jones’s front door","The front door leads south into the house.",{"Front door":door("FRONT DOOR","S")}],
  96:["Jones’s entrance hall","The sitting room is to the west.",{"Front door":door("FRONT DOOR","N"),
    "Sitting room door":door("SITTINGROOM DOOR","W"),"Dining room door":door("DININGROOM DOOR","SE"),Stairway:["U"]}],
  97:["Jones’s sitting room","Try the solid door to the south.",{"Solid door":door("SOLID DOOR","S"),"Sitting room door":door("SITTINGROOM DOOR","E")}],
  94:["Library","Examine the body and then the bookcase closely. Look around again afterwards.",{
    "Bookcase":inspect("BOOKCASE"),"Sofa":inspect("SOFA"),"Solid door":door("SOLID DOOR","N")}],
  95:["Behind the bookcase","Read the label and ask Watson to get the clothes. Keep them for questioning in London. Next investigate Cobden Lane south of the main street."],
}
