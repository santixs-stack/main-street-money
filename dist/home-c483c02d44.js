"use strict";
const deliveryCost=700;
const computerDesk={id:"computer",name:"Computer desk",x:667,y:264,box:[490,129,90,75]};
const homeSpots=[
 computerDesk,
 {id:"paper",name:"Newspaper",x:334,y:263,box:[365,111,73,65]},
 {id:"wish",name:"Wish list",x:712,y:326,box:[711,318,90,49]},
 {id:"fridge",name:"Fridge",x:463,y:201,box:[65,86,78,130]},
 {id:"stove",name:"Stove & oven",x:319,y:225,box:[191,120,108,94]},
 {id:"phone",name:"Home phone",x:244,y:237,box:[175,260,107,89]},
 {id:"bed",name:"Bed",x:697,y:328,box:[631,102,134,142]},
 {id:"packing",name:"Packing table",x:430,y:308,box:[334,205,183,105]},
 {id:"exit",name:"Front door",x:141,y:281,box:[0,270,68,80]}
];
function lunchPlanner(){
  const food=state.foodToday;
  if(food==="ingredients" || food==="ordered"){
    const cooking=food==="ingredients";
    npc("Finish preparing today’s meals","Day "+state.day,cooking?"Your ingredients are ready. Cook them at the stove.":"Your order is paid for. Answer the knock at your front door.",
      '<button class="primary" data-kitchen-spot="'+(cooking?"stove":"exit")+'">'+(cooking?"Go to the stove":"Answer the door")+'</button>');
    return;
  }
  const affordable=spendable()>=deliveryCost;
  const bill=state.expense && !state.expense.paid;
  npc("How will you prepare today’s meals?","Morning · Day "+state.day,
    "Cook this morning and use the afternoon for work or study. Delivery keeps both shifts free."+
    (!affordable?" You need $7 in available cash to order.":"")+(bill?" A bill also arrived in the mail.":""),
    '<button class="primary" data-kitchen-spot="fridge">Cook · $0 extra · 1 shift</button>'+
    actionButton("Order today’s meals · $7 · 2 shifts","order-food",!affordable)+
    (bill?'<button class="secondary" id="read-bill">Read bill</button>':""));
}
function morningAgenda(){
  const ready=ownerLimit()>0;
  const owned=Object.keys(businesses).filter(id=>state.opened[id] || state.plans[id]);
  const tasks=[];
  if(!ready)tasks.push("Make or order today’s meals to pick how many shifts you can work.");
  if(state.siteJob && !state.siteJob.delivered)tasks.push(clientFor("web").name+" website · "+(state.work.web===3?"Today’s work is done.":"Next up: "+siteStages[state.siteJob.stage]+"."));
  if(state.expense && !state.expense.paid)tasks.push(state.expense.name+" · "+money(state.expense.cost)+" due at bedtime.");
  if(state.garden && !state.garden.watered && state.garden.water<3)tasks.push("Water your herbs in the garden.");
  if(state.garden?.water>=3)tasks.push("Your herbs are ready to pick and sell.");
  const labels=owned.map(id=>businesses[id].name+(state.plans[id]?(state.plans[id].staff==="machine"?" · automatic wash booked":state.plans[id].staff==="worker"?" · employee booked":shiftReady(id,state.plans[id])?" · finished":" · your shift booked"):""));
  const homeGear=installedGear();
  if(ready && cupboardSpot().length && !counterTool())tasks.push("Tap the kitchen cupboard to take out your equipment.");
  if(ready && homeGear.length)tasks.push("Tap your "+homeGear.map(p=>p.name.toLowerCase()).join(" or ")+" to work at home.");
  const buttons=(ready && homeGear.length?'':ready?'<button class="primary" data-town-tab="business">Choose a shift</button>':'<button class="primary" id="agenda-lunch">Plan today’s meals</button>')+
    (state.siteJob && !state.siteJob.delivered?'<button class="secondary" data-town-tab="clients">See client project</button>':"")+
    (state.expense && !state.expense.paid?'<button class="secondary" id="read-bill">Read bill</button>':"");
  npc("Your day "+state.day+" plan","Morning at home",
    weatherFor(state.day).icon+" "+weatherFor(state.day).name+" today.<br><br><strong>Your businesses</strong><br>"+(labels.join(" · ")||"Visit your computer desk to plan work or study.")+
    "<br><br><strong>Things to do</strong><br>"+(tasks.length?tasks.join("<br>"):"Choose where you want to work today.")+
    (ready?"<br>Today’s meals are ready. You have "+ownerLimit()+" personal shift"+(ownerLimit()===1?"":"s")+" today.":""),buttons+'<button class="secondary" data-career="planner">Work and study</button><button class="secondary" data-forecast="home">Town forecast</button>');
}
document.addEventListener("click",event=>{
  if(event.target.closest("button")?.id==="agenda-lunch")lunchPlanner();
});
let lunchCookedAt=-Infinity;
function finishLunch(food){
  if(food==="cooked"){lunchCookedAt=Date.now();gameSound("cook");}
  state.foodToday=food;
  const job=state.lunchStop?.day===state.day ? state.lunchStop.id : state.day<=2 ? "cookies" : null;
  const paidVisit=state.lunchStop?.day===state.day && state.lunchStop.employment;
  const atEquipment=state.lunchStop?.day===state.day && state.lunchStop.equipment;
  delete state.lunchStop;
  state.noteDay=state.day;save();openTown();
  if(paidVisit && jobs[job]){enterJob(job,true);jobOffer(job);return;}
  if(atEquipment && premises[job] && tier(job)===1){homeBusiness(job);actionMotion(food==="cooked"?"cook":"delivery","Meals ready");return;}
  if(state.day===2 && job==="cookies" && state.licenses?.cookies && tier("cookies")===1){
    homeBusiness("cookies");actionMotion(food==="cooked"?"cook":"delivery","Meals ready");return;
  }
  if(state.tutorial==="skipped" && state.day<=2){announce("Today’s meals are ready. Choose a business to visit.");actionMotion(food==="cooked"?"cook":"delivery","Meals ready");return;}
  if(!job){morningAgenda();actionMotion(food==="cooked"?"cook":"delivery","Meals ready");return;}
  const yesterday=state.log[0]?.businesses?.find(b=>b.id==="cookies");
  npc("Today’s meals are ready!","Apartment kitchen",
    (food==="cooked"?"You cooked this morning. You can work or study this afternoon.":"You picked up today’s meals. You have time for two shifts.")+
    (job==="cookies"?" Fern is ready to bake with you.":" Your jobsite is ready.")+
    (job==="cookies" && fairDay()?" The park fair brings demand for eight extra cookies today.":"")+
    (job==="cookies" && yesterday?" Yesterday: "+cookieFeedback(yesterday):""),
    '<button class="primary" data-venue="'+job+'">Visit '+(job==="cookies"?"the bakery":venues[job].name)+'</button>');
  actionMotion(food==="cooked"?"cook":"delivery","Meals ready");
}
function mealMessage(){
  if(daylightProgress()>=1)return "Work is done. Walk to your bed to sleep and see today’s profit.";
  return ({ingredients:"Tap the stove to cook the ingredients you’re holding.",ordered:"Your meals are here. Tap your front door to meet the courier.",packed:"Today’s meals are already packed. You can work or study this morning and afternoon.",cooked:"Today’s meals are ready. Your afternoon shift is available. Tap the front door to head into town.",delivered:"Today’s meals are ready. You can work two shifts. Tap the front door to head into town."})[state.foodToday] || "First, plan today’s meals. Tap the fridge to cook for free and work one shift. Or tap the phone to order for $7 and work two shifts.";
}
function doorPickup(id){
  if(!homeShift(id))return false;
  const p=state.plans[id],t=p.till;
  if(p.staff!=="owner" || !t || p.admittedOrder===t.orders)return false;
  return waitingAfterSellout(id) || (state.work[id]===2 && t.sold<t.target && p.phoneOrder===t.orders && (id!=="cookies" || cookieTrayOnCounter(p)) && (id!=="lemonade" || pitcherOnTable(p)));
}
function lunchAtDoor(){
  return inApartment() && state.foodToday==="ordered" && state.courierInside;
}
function doorVisitor(){
  if(!insideHome || extraRoom)return null;
  if(state.foodToday==="ordered" && Date.now()>=(state.lunchCallUntil||0))return "lunch";
  return Object.keys(premises).find(doorPickup);
}
function waitingAtDoor(){
  if(!insideHome || extraRoom)return null;
  return Object.keys(premises).find(id=>{
    const p=state.plans[id],t=p?.till;
    return homeShift(id) && p.staff==="owner" && t && p.admittedOrder===t.orders && (t.sold<t.target || waitingAfterSellout(id));
  });
}
function doorstepHint(id){
  const p=state.plans[id],qty=orderSize(id,p);
  if(waitingAfterSellout(id))return "Tell the customer at the door you’ve sold out.";
  if(p.parcelOrder===p.till.orders)return "Carry the order to the open front door and hand it over.";
  if(id==="lemonade")return "Pour "+qty+" "+(qty===1?"cup":"cups")+" at the table and bring the order to the door.";
  return id==="cookies"?"Pack "+qty+" "+(qty===1?"cookie":"cookies")+" at the table, then bring the bag to the door.":"Prepare the order at the pickup counter, then bring it to the door.";
}
function answerFrontDoor(visitor){
  if(visitor==="lunch"){
    if(!state.courierInside)gameSound("door");
    state.courierInside=true;
    Object.assign(avatar,{x:157,y:299,facing:-1,back:true,step:0,target:null,place:null,route:[]});
    save();openTown();
    npc("Meal delivery","Jo · courier","Here are the meals you ordered. Enjoy!",actionButton("Collect my meals","receive-lunch"));return;
  }
  const p=state.plans[visitor];
  jobsite=visitor;const t=p.till;
  if(p.admittedOrder===t.orders && p.parcelOrder===t.orders){finishOrder(visitor,true);return;}
  const first=p.admittedOrder!==t.orders;
  if(first){gameSound("door");p.admittedOrder=t.orders;p.greetedAt=Date.now();save();}
  openTown();
  if(waitingAfterSellout(visitor)){stationAction({id:"station2"});return;}
  if(!first)announce(doorstepHint(visitor));
}
function homeVisit(place){
  if(place.id==="packing"){homeTableMenu();return;}
  if(place.id==="computer"){
    if(state.computerBootDay!==state.day){state.computerBootDay=state.day;gameSound("computer-start");save();}
    if(place.studyBaking && !skilled("cookies")){studyMenu();return;}
    planner();return;
  }
  if(place.id==="phone"){
    const available=!ownerLimit() && state.foodToday!=="ordered";
    const pickup=Object.keys(premises).find(id=>pendingPickup(id));
    if(pickup){enterJob(pickup);answerOrder(pickup);return;}
    npc("Home phone","Apartment",available?"Order today’s meals for delivery.":state.foodToday==="ordered"?"Your meal courier is at the front door.":"Today’s meals are ready. Customer calls come in when your home business opens.",available?actionButton("Order today’s meals · $7","order-food",spendable()<deliveryCost):"");return;
  }
  if(place.id==="paper"){newspaperWindow();return;}
  if(place.id==="room" || place.id==="return-room"){
    extraRoom=place.id==="room";Object.assign(avatar,{x:extraRoom?410:735,y:extraRoom?303:270,target:null,place:null});
    openTown();return;
  }
  if(place.id==="office"){openTownTab("market");return;}
  if(place.id==="wish"){goalWindow();return;}
  const food=state.foodToday;
  if(place.id==="exit"){insideHome=false;district=1;const door=locationPlace(townPlaces[0],"mainstreet");Object.assign(avatar,{x:door.x,y:door.y,target:null,place:null,route:[]});openTown();return;}
  if(place.id==="bed"){confirmSleep();return;}
  if(ownerLimit()>0){announce(mealMessage());return;}
  if(place.id==="fridge" && !food){
    gameSound("fridge");
    npc("Prepare today’s meals?","Apartment kitchen","Cook rice and vegetables from the weekly groceries. Cooking uses the morning. Your afternoon is free for work or study. Ordering meals costs $7 and leaves time for two shifts.",
      '<div class="lunch-prep"><img src="sprites/lunch-ingredients-v1.png" alt="Rice and vegetables in a wicker basket"></div>'+actionButton("Take ingredients","get-food"));return;
  }
  if(place.id==="stove" && food==="ingredients"){finishLunch("cooked");return;}
  announce(mealMessage());
}
function paintHome(ctx){
  if(extraRoom){paintExtraRoom(ctx);return;}
  const box=(x,y,w,h,c)=>{material(ctx,x,y,w,h,c);};
  const cream="#fff1ce",wood="#90694f",ink="#374c48",teal="#6c9991",rust="#bd725a";
  function sign(text,x,y){ctx.font="bold 13px monospace";let w=ctx.measureText(text).width+16;box(x-w/2,y-14,w,21,ink);ctx.textAlign="center";ctx.fillStyle=cream;ctx.fillText(text,x,y+1);}
  box(0,0,832,480,currentHome().wall);for(let x=5;x<832;x+=24)box(x,0,2,154,"#dbc49e");
  box(0,157,832,323,"#ccaa80");for(let j=0;j<13;j++)for(let x=-95+(j%2)*55;x<832;x+=108){box(x,157+j*28,106,26,j%3?"#dec299":"#d9b88d");}
  box(0,151,832,10,wood);box(569,0,12,165,wood);
  for(let x of [157,460,748]){box(x,39,65,52,wood);box(x+5,44,55,41,daylightProgress()>=.75?"#e6a293":"#9fcac5");box(x+31,43,4,44,cream);box(x+4,62,55,4,cream);}
  box(63,77,81,102,ink);box(66,80,75,96,"#c5dad0");box(67,110,74,4,ink);box(128,119,4,15,wood);
  box(147,137,151,45,teal);box(144,130,156,10,cream);box(202,129,90,47,ink);box(208,146,76,23,"#727e73");for(let x of [214,264]){box(x,121,18,6,ink);box(x+2,114,14,8,rust);}
  box(363,160,106,12,wood);for(let x of [369,455])box(x,170,6,36,wood);box(396,143,29,17,ink);box(400,145,21,9,"#c1deda");
  box(486,163,81,9,wood);box(489,172,5,30,wood);box(558,172,5,30,wood);box(502,148,46,15,"#fff4ca");box(506,150,36,3,ink);box(506,155,17,4,teal);box(526,155,15,2,wood);
  box(624,89,134,123,wood);box(630,97,122,107,cream);box(640,99,96,22,"#e3d6b9");box(630,133,122,68,teal);for(let y=142;y<199;y+=16)box(632,y,117,4,"#91b6a8");
  box(273,261,290,63,rust);box(279,267,278,51,"#d9a277");for(let x=289;x<550;x+=17)box(x,290,7,5,cream);
  box(350,360,120,57,wood);box(356,364,108,47,"#bc936b");box(502,341,91,43,"#a08059");
  if(state.desk){box(73,357,110,11,wood);box(80,367,8,36,ink);box(167,367,8,36,ink);box(107,332,42,24,ink);box(111,335,34,16,teal);}
  // Woven rug, recessed bed frame, and a reading lamp give the room depth.
  for(let x=282;x<556;x+=7){box(x,322,2,4,"#dbc399");}
  for(let y=272;y<=314;y+=42)box(288,y,260,2,"#87614e");
  for(let x=296;x<548;x+=28){
    artPoly(ctx,[[x,291],[x+8,284],[x+16,291],[x+8,298]],"#986d50");
    artPoly(ctx,[[x+4,291],[x+8,288],[x+12,291],[x+8,294]],"#e5c89b");
  }
  artPoly(ctx,[[623,211],[758,211],[772,202],[772,208],[758,219],[623,219]],"#695749");
  artPoly(ctx,[[758,89],[770,81],[770,203],[758,212]],"#997252");
  box(598,146,27,5,wood);box(600,151,3,28,wood);box(621,151,3,28,wood);
  box(610,128,3,17,"#756145");
  artPoly(ctx,[[603,114],[617,114],[622,130],[598,130]],"#efd29b");
  artOval(ctx,610,130,12,2,"#fff2c9");
  if(state.wish)sign(wishes[state.wish].name+" · "+money(wishes[state.wish].price),309,276);
  if(state.rewards?.tank){box(741,322,76,44,ink);box(745,326,68,35,"#93cdd3");box(764,339,12,6,rust);box(760,337,5,10,rust);}
  if(state.homeTier>=1){
    box(44,241,68,25,"#597772");box(40,232,12,38,"#486b65");box(104,232,12,38,"#486b65");
    box(136,250,19,20,"#a97354");artOval(ctx,145,239,12,14,"#70905d");
  }
  if(state.homeTier>=2){box(757,178,63,78,wood);box(763,184,51,67,ink);box(800,218,4,4,cream);}
  for(const p of roomSpots())sign(p.name,p.x,p.id==="exit"?398:p.y-15);
}
