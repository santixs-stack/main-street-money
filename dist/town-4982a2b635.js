"use strict";

const townPlaces = [
  { id:"house", name:"Home", label:"HOME", icon:"🏠", x:104, y:215, box:[44,90,120,98], color:"#bd744a", roof:"#855048" },
  { id:"grocer", name:"Grocer", label:"GROCER", icon:"🥕", x:300, y:215, box:[228,85,144,103], color:"#e2ac54", roof:"#947034" },
  { id:"bakery", name:"Bakery", label:"BAKERY", icon:"🥖", x:496, y:215, box:[430,90,132,98], color:"#d78678", roof:"#945457" },
  { id:"bank", name:"Bank", label:"BANK", icon:"🏦", x:703, y:215, box:[636,85,134,103], color:"#a2b7c0", roof:"#577382" },
  { id:"stand", name:"Lemonade", label:"LEMONADE", icon:"🍋", x:125, y:350, box:[63,367,124,62], color:"#e4bf58", roof:"#a47b27" },
  { id:"garden", name:"Garden", label:"GARDEN", icon:"🌱", x:371, y:350, box:[298,367,145,65], color:"#956144", roof:"#715138" },
  { id:"workshop", name:"Town shuttle", label:"SHUTTLE", icon:"🔧", x:655, y:350, box:[579,367,152,65], color:"#78a292", roof:"#436f66" },
];

function streetShop(id,label,column,row,color,roof){
  const x=[146,414,683][column], y=row?365:93;
  return {id:"door-"+id,venue:id,name:businesses[id].name,label,x,y:row?346:215,box:[x-76,y,152,row?64:102],color,roof};
}
const districts=[
  {name:"Market Lane",shops:[
    streetShop("dogs","DOG PARK",0,0,"#90af89","#487862"),
    streetShop("plants","GREENHOUSE",1,0,"#a9cabc","#527f76"),
    streetShop("crafts","CRAFT TENT",2,0,"#e2b27d","#af6751"),
    streetShop("yard","MAPLE YARD",0,1,"#b9b087","#8c775b"),
    streetShop("bike","CYCLE WASH",2,1,"#85acbb","#576f89")
  ]},
  {name:"Main Street",shops:townPlaces},
  {name:"Workshop Row",shops:[
    streetShop("car","CAR WASH",0,0,"#94b8c2","#547f91"),
    streetShop("shoes","SNEAKER SHOP",1,0,"#d7a689","#8e6356"),
    streetShop("devices","DEVICE LAB",2,0,"#95bab3","#466f6a"),
    streetShop("web","WEB STUDIO",0,1,"#a8aac8","#646588"),
    streetShop("design","PRINT STUDIO",2,1,"#d5aaa0","#96637b")
  ]}
];
let district=1;
function neighbor(direction){return (district+direction+districts.length)%districts.length;}
function roadExits(){
  return [-1,1].map(direction=>{
    const left=direction===-1;
    return {id:left?"road-west":"road-east",direction,name:districts[neighbor(direction)].name,x:left?24:808,y:272,box:[left?0:797,246,35,48]};
  });
}
function crossStreet(direction){
  district=neighbor(direction);
  Object.assign(avatar,{x:direction===1?54:778,target:null,place:null,facing:direction});
  openTown();
}
function venueDoor(id){
  if(id==="cookies" || id==="lemonade")return {district:1,door:townPlaces[id==="cookies"?2:4]};
  for(let i=0;i<districts.length;i++){
    const door=districts[i].shops.find(place=>place.venue===id);
    if(door)return {district:i,door};
  }
}
const shiftTasks = {
  lemonade:["Mix a pitcher at the citrus press","Add ice to the pitcher at the cart","Carry the iced pitcher to the picnic table"],
  bike:["Fill the wash bucket","Soap and rinse the bike","Return the bike to the rider"],
  crafts:["Sort the beads","String a bracelet","Help a customer pick a color"],
  cookies:["Mix the dough","Bake the cookies at the oven","Carry the baked tray to the customer counter"],
  dogs:["Collect the leash","Walk around the park","Return the dog to its owner"],
  plants:["Fill the pots","Label the herbs","Help a customer choose a plant"],
  yard:["Gather the tools","Rake the leaves","Bag the yard waste"],
  car:["Wet the car","Wash the outside","Rinse and dry"],
  shoes:["Brush off the dirt","Clean the laces","Pack the finished pair"],
  web:["Read the project notes","Assemble the six-piece website banner","Check the site on a phone"],
  design:["Read the project notes","Lay out the design","Send the finished files"],
  devices:["Check the device list","Set up the devices","Test everything with the client"],
};
const SEED_COST = 800;
const HERB_SALE = 1800;
const SNACK_COST = 400;
const bedside=homeSpots.find(spot=>spot.id==="bed");
const avatar = { x:bedside.x, y:bedside.y, target:null, place:null, facing:-1, step:0 };
const townKeys = new Map([["arrowleft",[-1,0]],["a",[-1,0]],["arrowright",[1,0]],["d",[1,0]],["arrowup",[0,-1]],["w",[0,-1]],["arrowdown",[0,1]],["s",[0,1]]]);
const heldKeys = new Set();
let townFrame;
let jobsite = null;
let insideHome=true;
function deskShift(){return insideHome && (jobsite==="web" || jobsite==="design");}
function places() {
  if(insideHome && extraRoom)return roomSpots().map(p=>locationPlace(p));
  if(deskShift())return roomSpots();
  if(insideHome && jobsite)return workRoom();
  if(insideHome)return [...roomSpots(),...boxes(),...cupboardSpot(),...installedGear()];
  if(civicRoom)return civicPlaces();
  if(onStreet())return [...districts[district].shops.map(p=>locationPlace(p)),...roadExits()];
  return [...venueStations(jobsite).map(p=>locationPlace(p)),locationPlace(streetExit)];
}
let shopVisit=null;
function enterJob(id, employment=false, atDesk=false) {
  shopVisit=null;
  if(!employment && kitchenTools[id] && tier(id)===1 && state.plans[id]){
    if(kitchenConflict(id)){resetAvatar();openTown();kitchenCupboard();return;}
    state.counterTool=id;save();
  }
  civicRoom=null;employeeSite=employment && !!jobs[id];
  insideHome=atDesk||homeShift(id);extraRoom=false;
  jobsite = id;
  jobEnteredAt=Date.now();
  if(id==="dogs")dogGreetingAt=jobEnteredAt;
  Object.assign(avatar,{x:atDesk?computerDesk.x:insideHome?221:82,y:atDesk?computerDesk.y:343,target:null,place:null});
  heldKeys.clear();
  openTown();
}
function stationAction(place) {
  if(place.id==="exit"){
    if(insideHome){resetAvatar();openTown();return;}
    shopVisit=null;
    const address=venueDoor(jobsite);
    district=address.district;
    const door=locationPlace(address.door,districtArt[district]);
    employeeSite=false;jobsite=null; Object.assign(avatar,{x:door.x,y:door.y,target:null,place:null}); openTown(); return;
  }
  if(shopVisit){if(shopVisit.offered)businessEntrance(jobsite);return;}
  if(jobsite==="cookies" && place.id==="station2" && !inApartment()){
    avatar.facing=-1;avatar.back=false;avatar.step=0;
  }
  if(jobsite==="bike"){
    const p=bikeShift(),step=employeeSite?p?.step:(state.work.bike??0);
    if(leavingRider(p))return;
    if(p && (employeeSite || p.staff==="owner") && riderNeedsGreeting(p,step)){
      if(place.id!=="station2"){announce("Greet the rider at pickup on the right.");return;}
      if(!employeeSite && !beginCustomers("bike").target){shiftSummary("bike");return;}
      bikeWindow(p,step);return;
    }
  }
  if(employeeSite){jobStation(jobsite,place);return;}
  const id=jobsite, step=state.work[id] ?? 0;
  if(pendingPickup(id)){announce("Answer the home phone to take a pickup order.");return;}
  if(!state.plans[id]) {
    quickOffer(id);return;
  }
  if(place.id==="station2" && waitingAtDoor()===id && state.plans[id].parcelOrder===state.plans[id].till.orders){announce(doorstepHint(id));return;}
  if(place.id==="station2" && doorPickup(id)){announce("Someone is knocking. Walk to the front door to answer.");return;}
  if(place.id==="station2" && waitingAfterSellout(id)){
    if(id==="cookies" && !homeShift(id) && Date.now()<bakeryCounterReady(state.plans[id].till)){announce("Your next customer is walking up.");return;}
    const shopper=customerLook(id,state.plans[id],state.plans[id].till.orders);
    npc(id==="cookies"?"Any cookies left?":"Any lemonade left?",shopper,"Do you have any left for me?",'<button class="primary" id="sold-out-reply">Sorry, we sold out!</button>');return;
  }
  if(step>=3 && state.plans[id].till){shiftSummary(id);return;}
  if(state.plans[id].staff==="machine"){npc("Automatic wash is running","Wash bay","The machine takes customers while you work elsewhere. Sales, soap, water and the $8 cycle cost settle tonight.",'<button class="secondary" id="evening-home">Go home</button>');return;}
  if(state.plans[id].staff==="worker"){announce("This shift is covered. Visit home to finish the day.");return;}
  if(id==="dogs" && state.plans.dogs.till?.betweenWalks){walkReceipt();return;}
  if(state.plans[id].helperReady){announce(id==="cookies"?"Lee is baking. Wait at the oven.":"Lee is working. Meet the customer at the last station.");return;}
  if(place.id!=="station"+step){announce("First, visit the "+venueStations(id)[step].name+".");return;}
  if(id!=="dogs"){handleWorkStation(id,step);return;}
  const till=beginCustomers(id);
  if(!till.target){render();shiftSummary(id);return;}
  if(step===2){
    const [, , , ,x,y]=sceneFixtures.dogs.porch;
    Object.assign(avatar,{x,y,facing:1,back:false,step:0,target:null,place:null,route:[]});
    finishOrder(id);return;
  }
  if(step===1){
    if(state.plans.dogs.parkStop)dogBowlGame();else leashGame(state.plans.dogs);
    return;
  }
  if(step===0)gameSound("leash");
  state.work[id]=step+1;
  save();render();
  announce(["Leash clipped. Take "+dogName()+" across the creek bridge.",dogName()+" had a drink. Return to the owner’s porch."][step]);
}

function daylightProgress(){
  let progress=(state.studyToday?.filter(s=>s.done).length??0)+Object.values(state.jobsToday??{}).reduce((n,s)=>n+s.step/3,0);
  for(const [id,plan] of Object.entries(state.plans)){
    if(plan.staff!=="owner" || !plan.till)continue;
    const till=plan.till;
    const fraction=businesses[id].model==="service" && till.sold<till.target ? (state.work[id]??0)/3 : 0;
    if((state.work[id]??0)>=3){progress++;continue;}
    progress+=(till.sold+fraction)/Math.max(1,till.target);
  }
  return Math.min(1,(progress+(state.foodToday==="cooked"?1:0))/2);
}

function resetAvatar(waking=false) {
  shopVisit=null;
  civicRoom=null;employeeSite=false;district=1; jobsite=null; insideHome=true; extraRoom=false;
  Object.assign(avatar, { x:waking?bedside.x:221, y:waking?bedside.y:300, route:[], target:null, place:null, facing:-1, step:0 });
  heldKeys.clear();
}

function renderTown() {
  const location=insideHome?(extraRoom?(state.homeTier===3?"Sunroom":"Study"):currentHome().name):jobsite?venues[jobsite].name:civicNames[civicRoom]??districts[district].name;
  const day=state.bedtimeScene?.day??state.day;
  const light=daylightProgress();
  const phase=state.bedtimeScene || light>=1?"Evening":light>=.5?"Afternoon":"Morning";
  const weather=state.bedtimeScene?.weather??weatherFor(day).name;
  return `<details class="map-menu day-menu"><summary title="${weather} · ${phase}" aria-label="Day ${day}, ${phase}, ${weather}, open game menu">
    <span class="weather-track" data-phase="${phase}" aria-hidden="true"><img src="sprites/weather-${weather.toLowerCase()}.png" alt=""></span>Day ${day}</summary>
    <div><strong>${location}</strong><p>${phase} · ${weather}</p>
    ${insideHome?'<button class="secondary" data-career="paper">Read the newspaper</button>':""}
    ${insideHome && !jobsite && tier("cookies")===1 && (state.opened.cookies || state.plans.cookies) && !setupDue("cookies")?'<button class="secondary" id="home-bakery">My home bakery</button>':""}
    <button class="secondary" data-town-tab="business">Business planner</button>
    <button class="secondary" data-town-tab="home">Home &amp; food</button>
    <details><summary>Help &amp; settings</summary><button class="secondary" id="map-help">Help</button><button class="secondary" id="town-radio">Music &amp; sounds</button></details>
    <details><summary>Walk to a place</summary>${places().map(p=>`<button class="secondary" data-travel="${p.id}">${p.name}</button>`).join("")}</details></div></details>
    <details class="map-menu wallet-menu"><summary aria-label="Wallet ${money(state.cash)}, open balances"><img src="sprites/wallet.png" alt=""> ${money(state.cash)}</summary>
    <div><strong>Cash you can spend</strong><p class="wallet-available">${money(spendable())}</p><p>Cash balance <b>${money(state.cash)}</b></p><p>Savings <b>${money(state.savings??0)}</b></p><p>Investments <b>${money(holdings())}</b></p><p>Total value <b>${money(worth())}</b></p>
    <button class="secondary" data-town-tab="market">Stock market</button><button class="secondary" data-town-tab="ledger">Money log</button></div></details>
  <canvas id="town-map" width="832" height="480" tabindex="0" aria-label="Walk with arrow keys. Press E at a station or choose a destination."></canvas>
  ${jobsite && !employeeSite && helperJobs[jobsite] && state.plans[jobsite]?.siteStage==null && state.plans[jobsite]?.staff==="owner" && state.plans[jobsite].till && !state.plans[jobsite].helper && (state.work[jobsite]??0)<2 && canHire() && spendable()>=WORKER_PAY ? '<button class="secondary hire-assistant" id="hire-assistant">Hire Lee to '+helperJobs[jobsite]+' · '+money(WORKER_PAY)+' · Expected shift result '+signed(helperProfit(jobsite))+'</button>' : ""}
  ${insideHome?'<button type="button" class="scene-tip dismissible-tip" id="map-tip" title="Tap to dismiss"></button>':'<p class="scene-tip" id="map-tip"></p>'}`;

}

const dismissedHomeMessages=new Set();
function homeMessageKey(message){return state.day+"|"+message;}
function dismissHomeMessage(){
  const tip=byId("map-tip");
  if(!insideHome || !tip?.textContent)return;
  dismissedHomeMessages.add(homeMessageKey(tip.textContent));
  tip.textContent="";
}
document.addEventListener("click",event=>{
  if(event.target.closest("#map-tip"))dismissHomeMessage();
});

function openTown() {
  byId("modal").close();
  tab = "town";
  render();
  byId("town-map")?.focus({ preventScroll:true });
}

function openTownTab(next, business) {
  byId("modal").close();
  if (business) {
    shopFilter = "all";
    selectBusiness(business);
  }
  if(next==="business" && !business)filterBusinesses(Object.keys(businesses).some(id=>state.opened[id] || state.plans[id])?"owned":"all");
  tab = next;
  render();
  byId("tab-" + next)?.focus({ preventScroll:true });
}

function npc(title, speaker, line, actions) {
  heldKeys.clear();
  showModal(`<p class="npc-speaker">${speaker}</p><h2 id="dialog-title">${title}</h2><p>${line}</p>
    <div class="actions">${actions}</div><button class="secondary npc-close" id="dismiss" aria-label="Close window">Close ×</button>`);
  const name=Object.keys(residents).find(person=>speaker.includes(person));
  if(name && document.createElement){
    const portrait=document.createElement("img");
    portrait.className="speaker-portrait";portrait.alt="";
    portrait.src="sprites/"+name.toLowerCase()+"-hd.png";
    byId("modal-content").prepend(portrait);
  }
  byId("modal").querySelector("button:not(:disabled)")?.focus({preventScroll:true});
}

function confirmSleep(offerStudy=true,packLunch=false) {
  if(offerStudy && !state.bedtimeScene && !state.nightStudy?.done){
    if(!insideHome)resetAvatar();
    npc("Before bed","Evening · Day "+state.day,state.nightStudy?"Your evening lesson is in progress.":nightStudyAvailable()?"Choose one evening activity. Study for free, or prepare tomorrow’s meals so morning and afternoon are free for work or study.":"Prepare tomorrow’s meals tonight to keep both shifts free tomorrow.",
      (nightStudyAvailable()?actionButton(state.nightStudy?"Resume night lesson":"Study for free","night-study"):"")+
      (!state.nightStudy?actionButton("Prepare tomorrow’s meals","pack-lunch"):"")+actionButton("Go to sleep","sleep-without-study"));
    return;
  }
  const sleepId=packLunch?"pack-and-sleep":"town-sleep";
  const unfinished = Object.entries(state.plans).filter(([id, plan]) => !shiftReady(id, plan));
  const pendingJobs=Object.entries(state.jobsToday??{}).filter(([,s])=>!s.done);
  if(pendingJobs.length || state.studyToday?.some(s=>!s.done)){
    npc("Finish first?","Home","Sleeping now ends unfinished lessons and paid shifts. You earn your wage when you finish the shift.",actionButton(packLunch?"Prepare meals and sleep":"Sleep anyway",sleepId)+actionButton("Keep playing","town-return"));return;
  }
  if (unfinished.length) {
    npc("End the day?", "Home", `Your ${unfinished.map(([id]) => businesses[id].name.toLowerCase()).join(", ")} shift is unfinished. Sleeping ends customer visits. You keep completed sales and pay costs for shifts you started.`,
      '<button class="primary" id="'+sleepId+'">'+(packLunch?"Prepare meals and sleep":"Sleep anyway")+'</button><button class="secondary" id="town-return">Finish my shift</button>');
  } else {
    byId("modal").close();
    resetAvatar();
    closeDay(packLunch);
  }
}

function actionButton(label, id, disabled = false) {
  return `<button class="primary" id="${id}" ${disabled ? "disabled" : ""}>${label}</button>`;
}

function workDialogue(id) {
  const shift = state.plans[id];
  const speaker = id === "lemonade" ? "Maya · neighbor" : "Eli · workshop host";
  const name = businesses[id].name;
  if (!shift) {
    npc(name, speaker, "Book the shift and pick your prices. Then come back here to do the work.", `<button class="primary" data-town-business="${id}">Plan this shift</button>`);
    return;
  }
  enterJob(id);
}

function enterStorefront(id){
  enterJob(id,true);
  shopVisit={id,readyAt:null,offered:false};
  if(id!=="cookies")gameSound("grocer-door");
}
function greetStoreVisitor(now){
  if(!shopVisit || shopVisit.id!==jobsite || shopVisit.offered || byId("modal").open)return;
  if(shopVisit.readyAt===null){
    // Give the player a moment inside the painted venue before opening the offer.
    if(!illustrations.has("loc-"+jobsite) && now-jobEnteredAt<2500)return;
    shopVisit.readyAt=now+700;
  }
  if(now<shopVisit.readyAt)return;
  shopVisit.offered=true;
  businessEntrance(jobsite);
}
function businessEntrance(id){
  const paid=state.jobsToday?.[id],owned=state.opened[id] || state.licenses?.[id] || state.plans[id];
  const wages=paid && !paid.done?"Resume paid shift":"Work for wages · "+money(jobRate(id))+"/hour";
  const ownerAction=state.plans[id]?"Return to your business":owned?"Manage your business":"Start your own business";
  const line=id==="lemonade"?(state.day===1?"It’s a sunny day! I could use a hand squeezing lemons and pouring drinks at the picnic table.":"Could you help me squeeze lemons and serve the folks at the picnic table?"):
    id==="cookies"?"I could use a hand baking cookies for today’s customers.":"You can take a paid shift here or run your own business.";
  const ownerButton='<button class="secondary" data-owner-visit="'+id+'">'+ownerAction+'</button>';
  let ownership=ownerButton;
  if(!state.plans[id] && (!state.opened[id] || permitDue(id))){
    const due=(permitDue(id)?permitFee:0)+(state.opened[id]?0:businesses[id].setup);
    ownership='<details class="entry-cost"><summary>Or '+(owned?'finish setting up':'start your own business')+' · <strong>'+money(due)+'</strong></summary>'+
      '<div class="entry-budget">'+startupCosts(id)+'</div>'+ownerButton+'</details>';
  }
  npc(venues[id].name,jobs[id].boss,line,
    '<div class="entry-choices"><button class="primary" data-job-visit="'+id+'">'+wages+'</button>'+ownership+'</div>');
}
function visit(place) {
  if(inApartment() && place.id==="cupboard"){kitchenCupboard();return;}
  if(inApartment() && kitchenTools[jobsite] && place.id==="station0" && state.work[jobsite]===3 && !waitingAfterSellout(jobsite)){kitchenCupboard();return;}
  if(insideHome && place.id==="exit" && !extraRoom){
    const guest=waitingAtDoor() || doorVisitor();
    if(guest){answerFrontDoor(guest);return;}
    jobsite=null;employeeSite=false;homeVisit(place);return;
  }
  if(inApartment() && place.id==="station2" && homeShift(jobsite) && state.work[jobsite]===3 && !waitingAfterSellout(jobsite)){homeTableMenu();return;}
  if(inApartment() && place.id==="packing" && waitingAtDoor()){
    jobsite=waitingAtDoor();openTown();stationAction({id:"station2"});return;
  }
  if(inApartment() && place.id.startsWith("gear-")){homeBusiness(place.id.slice(5));return;}
  if(insideHome && place.id.startsWith("box-")){
    const id=place.id.slice(4);if(setupDue(id)){delete state.unpacked[id];save();openTown();homeBusiness(id);}return;
  }
  if(deskShift()){
    if(place.id==="computer"){stationAction({id:"station"+(state.work[jobsite]??0)});return;}
    jobsite=null;openTown();homeVisit(place);return;
  }
  if(insideHome && jobsite){
    if(place.id==="phone"){answerOrder(jobsite);return;}
    if(place.id.startsWith("station")||place.id==="exit"){stationAction(place);return;}
    const homePlace=place;resetAvatar();openTown();homeVisit(homePlace);return;
  }
  if(insideHome){homeVisit(place);return;}
  if(jobsite){stationAction(place);return;}
  if(civicRoom){visitCivic(place);return;}
  if(place.direction){crossStreet(place.direction);return;}
  if(place.venue){enterStorefront(place.venue);return;}
  if(civicNames[place.id]){openCivic(place.id);return;}
  if (place.id === "house") {
    resetAvatar();openTown();
  } else if (place.id === "bakery") {
    enterStorefront("cookies");
  } else if (place.id === "stand") {
    enterStorefront("lemonade");
  }
}
function civicAction(id){
  if(id==="grocer"){
    npc("The Grocer", "Jo · shopkeeper", state.snackToday ? "You already bought a snack today. You can still check your grocery budget." : "Today’s snack costs $4. You also buy groceries for the week.",
      actionButton("Buy a snack · $4", "town-snack", state.snackToday || spendable() < SNACK_COST) + '<button class="secondary" data-town-tab="home">Check household budget</button>');
  } else if (id === "bank") {
    npc("Main Street Bank", "Riley · banker", "Deposit money in savings to earn interest every night, or visit the market to buy and sell shares.",
      '<button class="primary" id="bank-savings">Savings account</button><button class="secondary" data-town-tab="market">Visit the stock market</button>');
  } else if (id === "garden") {
    const garden = state.garden;
    const line = !garden ? "An empty bed is ready for herbs. Seeds cost $8. Water them on three different days and you can sell the herbs for $18." :
      garden.water >= 3 ? "Your herbs are ready. I’ll pay $18 for the bunch." :
      garden.watered ? `You watered today. Days watered: ${garden.water} of 3. Come back tomorrow.` :
      `Your herbs need water. Days watered: ${garden.water} of 3.`;
    const actions = !garden ? actionButton("Plant herb seeds · $8", "town-plant", spendable() < SEED_COST) :
      garden.water >= 3 ? actionButton("Pick and sell herbs · $18", "town-harvest") :
      actionButton("Water the herbs", "town-water", garden.watered);
    npc("Community garden", "Ada · gardener", line, actions);
  } else {
    npc("Where are you headed?","Town shuttle","Choose a stop to visit the business.",Object.keys(venues).map(id=>`<button class="secondary" data-venue="${id}">${venues[id].name}</button>`).join(""));

  }
}

function recordTownAction(label, amount) {
  if(amount<0 && label!=="Meal delivery")gameSound("trade");
  state.cash += amount;
  state.townActions.push({ label, amount });
  save();
  render();
}

document.addEventListener("click", event => {
  const button = event.target.closest("button");
  if (!button || button.disabled) return;
  if(button.dataset.venue){enterStorefront(button.dataset.venue);return;}
  if(button.dataset.ownerVisit){
    const id=button.dataset.ownerVisit;
    enterJob(id);
    if(jobsite===id && !state.plans[id])quickOffer(id);
    return;
  }
  if(button.id==="get-food" && insideHome && !state.foodToday){gameSound("fridge-close");state.foodToday="ingredients";save();openTown();announce(mealMessage());return;}
  if(button.id==="receive-lunch" && insideHome && state.foodToday==="ordered" && state.courierInside){
    delete state.courierInside;finishLunch("delivered");return;
  }
  if(button.id==="order-food" && insideHome && [undefined,null,"ingredients"].includes(state.foodToday) && spendable()>=deliveryCost){
    gameSound("lunch-call");state.lunchCallUntil=Date.now()+3000;state.foodToday="ordered";recordTownAction("Meal delivery",-deliveryCost);openTown();announce(mealMessage());return;
  }
  if(button.id==="map-help"){showHelp();return;}
  if (button.dataset.travel) {
    const place = places().find(item => item.id === button.dataset.travel);
    button.closest(".map-menu")?.removeAttribute("open");
    if (place) walkTo(place.x, place.y, place);
  } else if (button.dataset.townTab) {
    openTownTab(button.dataset.townTab);
  } else if (button.dataset.townBusiness) {
    openTownTab("business", button.dataset.townBusiness);
  } else if (button.id === "town-bed") {
    confirmSleep();
  } else if (button.id === "sleep-without-study") {
    confirmSleep(false);
  } else if(button.id==="pack-lunch" && insideHome && !state.nightStudy && !state.bedtimeScene){
    confirmSleep(false,true);
  } else if (button.id === "town-sleep" || button.id==="pack-and-sleep") {
    byId("modal").close();
    resetAvatar();
    closeDay(button.id==="pack-and-sleep");
  } else if (button.id === "town-return") {
    openTown();
  } else if (button.id === "town-snack" && !state.snackToday && spendable() >= SNACK_COST) {
    state.snackToday = true;
    recordTownAction("Snack from the grocer", -SNACK_COST);
    civicAction("grocer");
  } else if (button.id === "town-plant" && !state.garden && spendable() >= SEED_COST) {
    state.garden = { water:0, watered:false };
    recordTownAction("Herb seeds", -SEED_COST);
    civicAction("garden");
  } else if (button.id === "town-water" && state.garden && state.garden.water < 3 && !state.garden.watered) {
    gameSound("pour");state.garden.water += 1;
    state.garden.watered = true;
    save();
    civicAction("garden");
  } else if (button.id === "town-harvest" && state.garden?.water >= 3) {
    state.garden = null;
    recordTownAction("Herbs sold to Ada", HERB_SALE);
    civicAction("garden");
  }
});

function nearbyPlace() {
  return places().find(place => Math.hypot(place.x - avatar.x, place.y - avatar.y) < 33);
}

function walkTo(x, y, place) {
  avatar.route=inApartment()?apartmentPath(x,y):locationPath(x,y);
  avatar.target=avatar.route.shift();
  avatar.place = place ?? null;
  byId("town-map")?.focus({ preventScroll:true });
}

document.addEventListener("keydown", event => {
  if (tab !== "town" || byId("modal").open || event.target.closest(".tabs, input, select")) return;
  const key = event.key.toLowerCase();
  if (townKeys.has(key)) {
    event.preventDefault();
    heldKeys.add(key);
    avatar.target = null;
    avatar.place = null;
  } else if (key === "e") {
    event.preventDefault();
    const place = nearbyPlace();
    if (place) visit(place);
  }
});
document.addEventListener("keyup", event => heldKeys.delete(event.key.toLowerCase()));
window.addEventListener("blur", () => heldKeys.clear());

function followCamera(width,height,player,previous,dt){
  return apartmentCamera(width,height,player);
}
function cameraPick(camera,fx,fy){
  return [camera.x+fx*camera.w,camera.y+fy*camera.h];
}
function mountTown() {
  const canvas = byId("town-map");
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  syncSound();
  const density=Math.min(2,Math.max(1,window.devicePixelRatio || 1));
  let camera=null;
  cancelAnimationFrame(townFrame);
  canvas.addEventListener("pointerdown", event => {
    const rect = canvas.getBoundingClientRect();
    if(!camera || !rect.width || !rect.height)return;
    const [u,v]=cameraPick(camera,(event.clientX-rect.left)/rect.width,(event.clientY-rect.top)/rect.height);
    const [x,y]=floorPoint(u,v);
    const place=isoPick(u,v);
    if(inApartment() && touchApartment(u,v,place))return;
    if (place) walkTo(place.x, place.y, place);
    else if(onStreet() && (x<=24 || x>=808)){const exit=roadExits()[x<=24?0:1];walkTo(exit.x,exit.y,exit);}
    else if(inApartment())walkTo(x,y);
    else walkTo(Math.max(24, Math.min(808, x)), Math.max(200, Math.min(360, y)));
  });
  const scenery = document.createElement("canvas");
  scenery.width = Math.round(832*density);
  scenery.height = Math.round(480*density);
  scenery.getContext("2d").setTransform(scenery.width/832,0,0,scenery.height/480,0,0);
  const outdoors=onStreet() || ["garden","workshop"].includes(civicRoom) || (!insideHome && jobsite && ["park","orchard","trail","lawn","bay"].includes(venues[jobsite].kind));
  const weather=weatherFor(state.day);
  byId('scene').style.background=outdoors && weather.name==="Rainy"
    ?'linear-gradient(150deg,#a6adb1,#939da1 58%,#849095)':outdoors
    ?'linear-gradient(150deg,#b8ccc0,#b8cbb9 58%,#9aafa0)'
    :'linear-gradient(150deg,#465557,#626e68 58%,#3e4d4e)';
  let renderedRevision=artRevision;
  let drawObjects=makeIsoScene(scenery.getContext("2d"),outdoors);
  const reducedMotion=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let previous;
  let hover;

  function tick(now) {
    if (!canvas.isConnected) return;
    if(radioStarted){previous=now;townFrame=requestAnimationFrame(tick);return;}
    tickSound(now);
    const elapsed = Math.min(40, now - (previous ?? now));
    previous = now;
    if (tab==="town" && !byId("modal").open) stepAvatar(elapsed);
    if(!canvas.isConnected)return;
    const near = nearbyPlace();
    if(jobsite && !employeeSite && finishHelper(jobsite)){render();return;}
    const progress = employeeSite?(state.jobsToday?.[jobsite]?.step??0):(state.work[jobsite]??0);
    const tip = insideHome && extraRoom ? "Visit the desk or walk back to the kitchen." : insideHome ? mealMessage() : jobsite ? (!state.plans[jobsite] ? "Visit a station to plan your shift." :
      state.plans[jobsite].staff==="machine"?"Automatic wash is running. Receipts arrive at bedtime.":state.plans[jobsite].staff==="worker" ? "Your employee is working today." : progress>=3 ? "Shift complete · Visit home for your receipt." :
      jobsite==="cookies" && state.ovenReady ? (Date.now()>=state.ovenReady ? "Cookies ready! Collect the tray at the oven." : "Baking · "+Math.ceil((state.ovenReady-Date.now())/1000)+" seconds") :
      jobsite==="dogs" ? ["Clip "+dogName()+"’s leash at the gate.","Walk "+dogName()+" to the "+venueStations("dogs")[1].name+".","Bring "+dogName()+" back to the owner’s porch."][progress] :
      (progress+1)+"/3 · "+(jobsite==="cookies"?["Mix dough at the table","Put the dough in the oven","Hand the tray to the customer"][progress]:shiftTasks[jobsite][progress])) :
      civicRoom ? "Tap "+civicPlaces()[0].name.toLowerCase()+" or choose a place from the day menu." : near ? near.name+" · Press E to visit" : "Tap a place to walk there · Arrow keys to walk · E to interact";
    const tally=jobsite && !employeeSite?shiftCaption(jobsite,progress):"";
    const visitor=doorVisitor();
    const waiting=waitingAtDoor();
    const bikeGreeting=jobsite==="bike" && (employeeSite || state.plans.bike?.staff==="owner") && riderNeedsGreeting(bikeShift(),progress);
    const departure=jobsite==="bike" && leavingRider(bikeShift());
    if(jobsite==="bike" && bikeShift()?.riderExit && !departure && !byId("modal").open && tab==="town"){
      delete bikeShift().riderExit;save();
      if(progress===3){if(employeeSite)paidJobReceipt("bike");else shiftSummary("bike");}
    }
    const hint=departure?"":bikeGreeting?"Greet the rider at pickup on the right.":waiting?doorstepHint(waiting):visitor?(visitor==="lunch" && state.courierInside?"Your courier is here. Tap the front door to collect your meals.":(visitor==="lunch"?"Tap the front door to meet the meal courier.":"Walk to the front door and answer the knock.")):deskShift()?(progress===3?"Computer work finished for today.":"Tap the computer desk · "+shiftTasks[jobsite][progress]):insideHome && jobsite?(progress===3?"Shift finished. Your bed is ready.":!state.plans[jobsite]?"Book your home shift.":pendingPickup(jobsite)?"The home phone is ringing. Tap it to take a pickup order.":jobsite==="lemonade" && !pitcherOnTable(state.plans.lemonade)?lemonadePrepHint():jobsite==="cookies" && progress===0?"Tap the mixing table to choose how many cookies to bake.":jobsite==="cookies" && progress===2 && !cookieTrayOnCounter(state.plans.cookies)?"Set the baked tray on the pickup counter for pickup.":progress===2?"Serve your customer at the pickup counter.":tipHomeWork(jobsite,progress)):employeeSite?(state.jobsToday?.[jobsite]?.done?"Paid shift finished.":state.jobsToday?.[jobsite]?(jobsite==="cookies"?bakeryJobHint(state.jobsToday.cookies):jobsite==="lemonade" && progress===2 && pitcherOnTable(state.jobsToday.lemonade)?picnicHint(state.jobsToday.lemonade):jobs[jobsite].steps[progress]):"Visit a station to meet your employer."):state.plans[jobsite]?.helperReady ? "Lee is working. Head to the "+activeStations(jobsite)[2][0]+"." : tally ? (state.plans[jobsite]?.till?.betweenWalks || progress===3 || (progress===2 && businesses[jobsite].model!=="service") ? tally : tip+" · "+tally) : tip;
    ringForPickup();soundDoorKnock(visitor);
    const visibleHint=insideHome && dismissedHomeMessages.has(homeMessageKey(hint))?"":hint;
    if(byId("map-tip").textContent!==visibleHint)byId("map-tip").textContent=visibleHint;
    hover=hint;
    const width=Math.max(1,canvas.clientWidth),height=Math.max(1,canvas.clientHeight);
    const pixelsW=Math.round(width*density),pixelsH=Math.round(height*density);
    if(canvas.width!==pixelsW || canvas.height!==pixelsH){
      canvas.width=pixelsW;canvas.height=pixelsH;camera=null;
    }
    camera=followCamera(width,height,scenePoint(avatar.x,avatar.y),reducedMotion?null:camera,elapsed);
    const sx=canvas.width/camera.w,sy=canvas.height/camera.h;
    ctx.setTransform(sx,0,0,sy,-camera.x*sx,-camera.y*sy);
    ctx.imageSmoothingEnabled=false;
    if(renderedRevision!==artRevision){drawObjects=makeIsoScene(scenery.getContext("2d"),outdoors);renderedRevision=artRevision;}
    ctx.fillStyle="#30484c";ctx.fillRect(camera.x,camera.y,camera.w,camera.h);
    ctx.drawImage(scenery,0,0,832,480);
    const clock=reducedMotion?0:now;
    const [u,v]=scenePoint(avatar.x,avatar.y);
    const actors=[{depth:v,draw:()=>{
      const active=jobAnimation?.id===jobsite && Date.now()-jobAnimation.at<800 && !reducedMotion;
      const reach=active?Math.sin(Math.PI*(Date.now()-jobAnimation.at)/800):0;
      ctx.save();ctx.translate(u,v);ctx.rotate(avatar.facing*reach*.13);
      const carried=playerCargo(progress,waiting,active);
      sprite(ctx,0,0,"#d75540","#3a262b",avatar.step,avatar.facing,carried);
      ctx.restore();
    }}];
    if(onStreet())paintTraffic(ctx,clock,actors);
    if(jobsite && !deskShift()){
      const p=state.plans[jobsite],stations=activeStations(jobsite);
      if(jobsite==="bike"){
        const shift=bikeShift();
        if(departure){
          const age=Date.now()-departure.at,walk=Math.min(1,Math.max(0,(age-1850)/(riderExitTime-1850)));
          const x=770+walk*180,y=285+walk*12;
          actors.push({depth:y,draw:()=>{
            drawResident(ctx,x,y,departure.who,walkTime(180,12)*walk,1,standingHeight(y));
            drawWashCycle(ctx,x-34,y+5,departure.who);
            if(walk===0)speechCallout(ctx,departure.line,x,y-standingHeight(y)-10,camera);
          }});
        }else if(shift && (employeeSite || shift.staff==="owner") && progress<3){
          const riderX=770,riderY=285;
          const waiting=riderNeedsGreeting(shift,progress);
          const bikeX=waiting?592:393,bikeY=waiting?275:244;
          actors.push({depth:bikeY,draw:()=>drawWashBike(ctx,bikeX,bikeY,shift,progress)});
          actors.push({depth:riderY,draw:()=>drawResident(ctx,riderX,riderY,customerLook("bike",shift,shift.till?.orders??0),0,-1,standingHeight(riderY))});
        }
      }
      if(jobsite==="dogs"){
        const withPlayer=progress===1||progress===2;
        const home=progress>=3||p?.till?.betweenWalks;
        const waiting=sceneFixtures.dogs.gate;
        const dx=withPlayer?avatar.x:home?dogPorchPet[0]:waiting[4]+16;
        const dy=withPlayer?avatar.y:home?dogPorchPet[1]:waiting[5]+3;
        actors.push({depth:scenePoint(dx,dy)[1]+1,draw:()=>anchored(ctx,dx,dy,()=>paintPip(ctx,progress,clock))});
      }else{
        const [,sx,sy]=stations[2];
        const customerDepth=jobsite==="cookies" && !inApartment()?bakeryCustomerSpot.y:scenePoint(sx,sy)[1];
        actors.push({depth:customerDepth+1,draw:()=>anchored(ctx,sx,sy,()=>drawCustomers(ctx,jobsite,progress,camera))});
        const station=stations[serviceWork[jobsite]?Math.min(2,progress):2];
        actors.push({depth:scenePoint(station[1],station[2])[1]+2,draw:()=>anchored(ctx,station[1],station[2],()=>drawShiftScene(ctx,jobsite,progress))});
      }
    }
    drawObjects(ctx,clock,actors);
    if(!reducedMotion){bakeryTransfer(ctx);stationFeedback(ctx);}
    if(outdoors){
      ctx.save();ctx.setTransform(canvas.width/832,0,0,canvas.height/480,0,0);
      drawWeather(ctx,weather,clock);ctx.restore();
    }
    const dusk=state.bedtimeScene?.light??daylightProgress();
    if(dusk>0){ctx.fillStyle="rgba(105,64,109,"+dusk*.12+")";ctx.fillRect(0,0,832,480);}
    if(jobsite){const [,x,y]=activeStations(jobsite)[2];anchored(ctx,x,y,()=>drawPayment(ctx,jobsite));}
    anchored(ctx,avatar.x,avatar.y,()=>drawBookingCost(ctx));
    greetStoreVisitor(Date.now());
    townFrame = requestAnimationFrame(tick);
  }
  townFrame = requestAnimationFrame(tick);
}

function stepAvatar(elapsed) {
  let dx = 0, dy = 0;
  for (const key of heldKeys) {
    const [x, y] = townKeys.get(key);
    dx += x;
    dy += y;
  }
  if (avatar.target && !dx && !dy) {
    dx = avatar.target.x - avatar.x;
    dy = avatar.target.y - avatar.y;
    if (Math.hypot(dx, dy) < 4) {
      if(avatar.route?.length){avatar.target=avatar.route.shift();return;}
      const place = avatar.place;
      avatar.target = null;
      avatar.place = null;
      if (place) visit(place);
      return;
    }
  }
  const distance = Math.hypot(dx, dy);
  if (!distance) { avatar.step = 0; return; }
  const speed=state.rewards?.bike && !insideHome && !jobsite?1.7:1;
  const move = avatar.target ? Math.min(distance, elapsed * tapWalkSpeed*speed) : elapsed * .22*speed;
  const oldX=avatar.x,oldY=avatar.y;
  const nx=avatar.x+dx/distance*move,ny=avatar.y+dy/distance*move;
  if(inApartment()){
    const [x,y]=apartmentFloor(nx,ny);
    if(!tableBlocks(x,y)){avatar.x=x;avatar.y=y;}
  }else{
    const [x,y]=locationFloor(nx,ny),box=islands[locationKey()];
    if(!box || x<=box[0] || x>=box[2] || y<=box[1] || y>=box[3]){avatar.x=x;avatar.y=y;}
  }
  if(onStreet() && heldKeys.size && ((dx<0 && avatar.x<=24)||(dx>0 && avatar.x>=808))){crossStreet(Math.sign(dx));return;}
  if(insideHome && !extraRoom && heldKeys.size && Math.hypot(avatar.x-697,avatar.y-328)<15){
    heldKeys.clear();avatar.x=665;confirmSleep();return;
  }
  const screenX=dx,screenY=dy;
  if(Math.abs(screenX)>.01)avatar.facing=Math.sign(screenX);
  if(Math.abs(screenY)>.01)avatar.back=screenY<0;
  avatar.step += elapsed;
}

function playerCargo(progress,waiting,active){
  if(waiting && state.plans[waiting].parcelOrder===state.plans[waiting].till.orders)
    return waiting==="lemonade"?"lemon-glass-full":"lunchbag";
  if(jobsite==="lemonade" && progress>0 && progress<3 && !pitcherOnTable(employeeSite?state.jobsToday?.lemonade:state.plans.lemonade))
    return progress===2?"lemon-pitcher-full":"lemon-pitcher-juice";
  if(jobsite==="cookies" && progress>0 && progress<3 && !(active && jobAnimation.action==="collect")){
    const p=state.plans.cookies,j=state.jobsToday?.cookies;
    if(employeeSite?!j?.trayPlaced && (!j?.oven || progress===2):!state.ovenReady && !p?.helperReady && !cookieTrayOnCounter(p))
      return progress===1?"dough-tray":"cookie-tray";
  }
  return state.foodToday==="ingredients"?"lunch-ingredients":null;
}
function drawHandItem(ctx,item,x,y){
  if(item==="cookie-tray" || item==="dough-tray"){
    artPoly(ctx,[[x-7,y-2],[x+5,y-4],[x+10,y-2],[x-2,y+1]],"#67666c");
    for(let i=0;i<3;i++)stamp(ctx,cookieArt(bakeryPlan(),item==="dough-tray"?"pale":"gold"),x-3+i*4,y-1-i*.5,5,4);
  }else if(item==="lemon-glass-full"){
    const count=orderSize("lemonade",state.plans.lemonade),cols=Math.min(4,Math.ceil(Math.sqrt(count)));
    const rows=Math.ceil(count/cols),spacing=Math.min(5,13/cols),rise=Math.min(3,8/rows);
    artOval(ctx,x+2,y+5,cols*spacing/2+3,rows*rise/2+2,"#806044");
    for(let i=0;i<count;i++)stamp(ctx,item,x+2+(i%cols-(cols-1)/2)*spacing,y+4+(Math.floor(i/cols)-(rows-1)/2)*rise,8,10);
  }else if(item.startsWith("lemon-pitcher")){
    ctx.save();ctx.translate(x,y);ctx.scale(-1,1);stamp(ctx,item,-5,6,15,17);ctx.restore();
  }else if(item==="lunch-ingredients"){
    stamp(ctx,item,x+1,y+11,19,16);
  }else if(item==="lunchbag"){
    stamp(ctx,item,x+2,y+10,13,17);
  }else stamp(ctx,item,x+1,y+5,12,14);
}
function sprite(ctx,x,y,shirt,hair,step,facing,carried){
  const frame=walkFrame(step);
  const base=avatar.back?3:0,body=illustrations.get("hero"+(base+frame));
  const height=standingHeight(avatar.y);
  if(!body){ctx.save();ctx.translate(x,y);ctx.scale(height/42,height/42);paintPerson(ctx,0,0,shirt,hair,step,facing);ctx.restore();return;}
  ctx.save();ctx.translate(x,y);ctx.scale(facing<0?-1:1,1);
  artOval(ctx,1,1,height*.115,height*.032,'#29362f55');
  const scale=height/48;
  ctx.scale(scale,scale);ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";
  const w=body.naturalWidth/4,h=48,pose=carried && illustrations.get("hero"+(base+2));
  if(!pose){ctx.drawImage(body,-w/2,-h,w,h);ctx.restore();return;}
  // Keep the walking legs and use the sprite's extended arm as the grip.
  const seam=frame===0?36:31,handX=26,handY=avatar.back?26:25;
  ctx.drawImage(body,0,seam*4,w*4,(h-seam)*4,-w/2,seam-h,w,h-seam);
  ctx.drawImage(pose,0,0,w*4,seam*4,-w/2,-h,w,seam);
  drawHandItem(ctx,carried,handX+2-w/2,handY+2-h);
  ctx.drawImage(pose,handX*4,handY*4,16,16,handX-w/2,handY-h,4,4);
  ctx.restore();
}

// Traffic stays in the two painted lanes and has no collision or purchase rules.
function trafficVehicles(now){
  const farLane=[241,241,228][district];
  const nearLane=[280,276,267][district];
  const roadVehicles=[
    {kind:"car",speed:55,start:205,lane:nearLane,color:"#c67155"},
    {kind:"truck",speed:-44,start:738,lane:farLane,color:"#53959a"},
    {kind:"bike",speed:29,start:583,lane:nearLane+3,color:"#e0b34e"},
    {kind:"car",speed:-44,start:218,lane:farLane,color:"#7c91b6"}
  ];
  if(paradeDay(state.day) && daylightProgress()<1){
    for(const [i,start] of [390,324,266,194].entries())
      roadVehicles.push({kind:"bike",speed:29,start,lane:nearLane+2+i%2*4,parade:i+1});
  }
  return roadVehicles.map((vehicle,id)=>({...vehicle,id,x:(((vehicle.start+district*209+now*.001*vehicle.speed)%1330)+1330)%1330-80}));
}
function paintTraffic(ctx,now,actors){
  for(const vehicle of trafficVehicles(now)){
    const x=vehicle.x;
    if(x < -80 || x>912)continue;
    const [u,v]=scenePoint(x,vehicle.lane);
    const scale=(vehicle.speed<0?1.08:1.2)*(vehicle.kind==="truck"?1.2:1);
    actors.push({depth:v,draw:()=>{ctx.save();ctx.translate(u,v);ctx.scale(Math.sign(vehicle.speed)*scale,scale);
    const art=vehicle.kind==='bike'?'cyclist':vehicle.kind==='truck'?'truck':vehicle.speed>0?'hatch':'wagon';
    if(vehicle.parade){
      ctx.strokeStyle="#58473e";ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(-14,-12);ctx.lineTo(-14,-42);ctx.stroke();
      artPoly(ctx,[[-14,-42],[-25,-40],[-14,-36]],["#cf634d","#e5b540","#6194a7","#83a467"][vehicle.parade-1]);
      if(vehicle.parade===2)ctx.scale(.83,.83);
    }
    if(stamp(ctx,art,0,3,vehicle.kind==='bike'?49:97,vehicle.kind==='bike'?41:56)){ctx.restore();return;}
    if(vehicle.kind==="car"){
      workItem(ctx,"car",vehicle.speed>0?1:3,2,7);
    }else if(vehicle.kind==="truck"){
      artOval(ctx,0,1,53,4,"#20332e55");
      material(ctx,-48,-32,62,27,"#d6c6a2");material(ctx,-45,-29,55,2,"#f2e4bd");
      artPoly(ctx,[[14,-4],[14,-27],[34,-27],[47,-16],[48,-4]],vehicle.color);
      artPoly(ctx,[[21,-24],[31,-24],[40,-16],[21,-16]],"#cbdfdd");
      material(ctx,-47,-6,94,4,"#42514f");material(ctx,43,-12,5,3,"#ffdb8f");
      for(const wx of [-32,32]){artOval(ctx,wx,-3,7,7,"#293536");artOval(ctx,wx,-3,3,3,"#a9b4ad");}
    }else{
      ctx.scale(.65,.65);workItem(ctx,"bike",4,2,7);
      const pedal=Math.sin(now/140)*4;
      ctx.strokeStyle="#334653";ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(-12,-30);ctx.lineTo(0,-21+pedal);ctx.lineTo(-2,-7);ctx.stroke();
      artPoly(ctx,[[-14,-32],[-10,-49],[-1,-48],[5,-33]],vehicle.color);
      artOval(ctx,1,-53,6,7,"#ba855f");artOval(ctx,0,-58,7,4,"#536e78");
      ctx.strokeStyle="#ba855f";ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(0,-44);ctx.lineTo(7,-37);ctx.lineTo(21,-35);ctx.stroke();
    }
    ctx.restore();}});
  }
}
function paintTown(ctx) {
  function box(x,y,w,h,color) { material(ctx,x,y,w,h,color); }
  function label(text,x,y,color="#293d35") { ctx.fillStyle=color; ctx.font="bold 14px monospace"; ctx.textAlign="center"; ctx.fillText(text,x,y); }
  box(0,0,832,480,"#73934e");
  for (let y=0; y<480; y+=16) for (let x=0; x<832; x+=16) {
    const n=((x*17+y*31)^((x+37)*(y+19)))&15;
    if (n<7) box(x+4,y+8,5,2,n<3?"#668449":"#829f58");
  }
  meadow(ctx,"town");
  box(0,187,832,48,"#d8c29a"); box(0,308,832,50,"#d8c29a");
  box(0,235,832,73,"#566764"); box(0,239,832,4,"#84918a"); box(0,304,832,4,"#3c514f");
  for(const top of [187,310]){
    ctx.save();ctx.strokeStyle="#a18e764f";ctx.lineWidth=1;
    for(let row=0;row<3;row++){
      const y=top+row*15;
      for(let x=-32+(row%2)*28;x<832;x+=56){
        ctx.strokeRect(x,y,56,15);
      }
    }
    ctx.restore();
  }
  for(let x=16;x<832;x+=68)box(x,271,33,3,"#c6ba77");
  for(const x of [190,527,750]) for(let y=243;y<302;y+=12)box(x,y,31,5,"#d8dcc5");
  for(let x=0;x<832;x+=24){box(x,230,20,2,"#ae9977");box(x,309,20,2,"#ae9977");}
  for (const [x,y] of [[26,97],[185,119],[396,107],[594,132],[801,112],[35,385],[229,412],[481,396],[529,431],[775,403],[804,370],[347,47],[549,52],[716,45],[137,48]]) {
    canopy(ctx,x+6,y+18,.53);
  }
  for (const place of districts[district].shops) {
    const [x,y,w,h]=place.box;
    if(place.venue==="dogs" || place.venue==="yard"){
      box(x,y+12,w,h-10,"#799a65");
      for(let k=0;k<w;k+=16)box(x+k,y+12,4,38,"#ac835b");
      box(x,y+20,w,5,"#bb976d");canopy(ctx,x+w*.75,y+42,.54);
      if(place.venue==="dogs")box(x+12,y+48,35,27,"#b3976b");
      box(x+2,y+h-19,w-4,20,"#344d42");label(place.label,x+w/2,y+h-5,"#fff2cc");continue;
    }
    if(place.id==="garden"){
      const plant=state.garden,stage=plant?Math.min(3,plant.water):0;
      // A break in the front rail marks the path into the beds.
      box(x-20,y-8,w+40,h+15,"#748a51");box(x+w/2-8,y-15,17,h+21,"#c6ad7f");
      for(let i=-20;i<w+20;i+=12){box(x+i,y-14,4,20,"#ab8862");}
      box(x-20,y-8,w+40,4,"#c6ac78");
      for(const side of [0,1]){
        const left=x-12+side*89;
        box(left,y+4,70,45,"#b3986b");box(left+3,y+7,64,38,plant?.watered?"#654a38":"#886547");
        for(let row=0;row<3;row++){
          const by=y+16+row*12;
          box(left+5,by+2,60,2,"#584535");
          for(let col=0;col<5;col++){
            const bx=left+10+col*12;
            if(!plant)continue;
            if(!stage){box(bx,by,3,2,"#d5af69");continue;}
            box(bx,by-stage*2,2,stage*2+1,"#456742");
            artOval(ctx,bx-2,by-stage*2,stage+1,stage,"#679455");
            artOval(ctx,bx+3,by-stage*3,stage+1,stage,"#85ac59");
            if(stage===3)artOval(ctx,bx+1,by-10,2,2,"#d9bedc");
          }
        }
      }
      // Rain barrel, watering can and a fork beside the entry path.
      box(x+w+17,y+11,18,25,"#577e7a");artOval(ctx,x+w+26,y+11,9,3,"#a7c9bd");box(x+w+17,y+28,18,3,"#405b5b");
      box(x+w/2-6,y+33,12,9,"#719caa");artPoly(ctx,[[x+w/2+4,y+36],[x+w/2+14,y+30],[x+w/2+10,y+38]],"#91bfc5");
      box(x-22,y+16,3,27,"#c6a278");for(let k=0;k<3;k++)box(x-25+k*3,y+39,2,7,"#59666a");
      box(x+24,y-31,w-48,18,"#344d42");label("HERB GARDEN",x+w/2,y-18,"#fff2cd");
      continue;
    }
    storefront(ctx,place);
  }
  label(districts[district].name.toUpperCase(),415,293,"#a7b5a7");
  if(fairDay()){for(let x=176;x<650;x+=20){box(x,60,20,2,"#655846");box(x,62,10,8,x%40===16?"#e5ba65":"#c77363");}label("PARK FAIR TODAY",416,55);}

}

function paintJob(ctx) {
  const bakery=jobsite==="cookies";
  const rect=(x,y,w,h,c)=>{material(ctx,x,y,w,h,c);};
  function sign(text,x,y,w) {rect(x-w/2,y-17,w,24,"#4d4435");rect(x-w/2+2,y-15,w-4,20,"#f7dfac");ctx.fillStyle="#503e32";ctx.font="bold 14px monospace";ctx.textAlign="center";ctx.fillText(text,x,y);}
  rect(0,0,832,480,"#e5c99c");
  for(let x=0;x<832;x+=24) rect(x,0,6,175,"#dcbf93");
  rect(0,154,832,18,"#985d47");
  for(let row=0;row<13;row++) for(let col=-1;col<10;col++){
    const x=col*96+(row%2)*48,y=172+row*26;
    rect(x,y,96,26,"#a77751");rect(x+1,y+1,93,23,["#d5a877","#deb685","#dcb07d"][(row+col+6)%3]);rect(x+9,y+16,30,1,"#c99e71");
  }
  for(let i=0;i<3;i++){const x=148+268*i;
    rect(x-60,24,120,48,"#8d7555");rect(x-55,28,110,38,"#a9ccd1");rect(x-3,25,6,45,"#f2dcac");rect(x-56,45,112,4,"#f2dcac");
    rect(x-84,130,168,63,"#7c5241");rect(x-80,144,160,44,"#b87953");rect(x-85,126,170,15,"#f1d7a3");
    if(bakery && i===0){
      rect(x-48,97,23,29,"#eee0b8");rect(x-46,104,19,9,"#b4735b");rect(x-9,114,42,8,"#68989a");rect(x-5,122,34,5,"#467777");rect(x+15,104,4,12,"#8a624a");rect(x+18,99,4,7,"#8a624a");
    } else if(bakery && i===1){
      rect(x-46,81,92,50,"#625b56");rect(x-39,90,78,32,"#473832");rect(x-31,96,62,21,"#e19b55");rect(x-24,109,48,4,"#68483b");
    } else if(i===2){drawResident(ctx,x+37,130,"Fern",0,-1);rect(x-40,111,21,16,"#476064");rect(x-38,113,16,8,"#b5d3ad");}
    else {rect(x-28,94,50,31,"#405a58");rect(x-24,97,42,22,"#a8cbb1");rect(x-12,125,23,3,"#4e6159");}
    sign(venues.cookies.stations[i][0],x,174,157);
  }
  rect(339,333,153,67,"#79554b");rect(345,340,141,53,"#ae7665");sign("Town door",415,371,110);
}
document.addEventListener("keydown",event=>{if(event.key==="Escape" && tab!=="town" && !byId("modal").open)openTown();});
function resumeDay(){
  if(state.bedtimeScene && state.log[0]){showDailyReceipt(state.log[0],true);return;}
  const shifts=Object.entries(state.plans).filter(([,plan])=>plan.staff==="owner");
  if(shifts.length && shifts.length>=ownerLimit() && shifts.every(([id,plan])=>shiftReady(id,plan))){
    npc("Welcome back! Your shifts are finished.","Evening · Day "+state.day,
      "Your work is saved. Sleep to see your receipt and wake up on day "+(state.day+1)+", or stay in town a little longer.",
      '<button class="primary" id="town-bed">Sleep and continue</button>');
  }else if(insideHome && state.wokeDay!==state.day && !state.noteDay){morningReveal();}
  else openingNote();
}
startGame();
resumeDay();
