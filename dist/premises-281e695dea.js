"use strict";
const premises={
  cookies:{shop:"Fern & Flour Bakery",sale:40000,building:150000,rent:1200,station:"Mixing table",second:"Stove & oven"},
  lemonade:{shop:"Sunbeam Lemon Cart",sale:32000,building:110000,rent:850,station:"Citrus press",second:"Icing station"},
  crafts:{shop:"Buttonwood Makers’ Tent",sale:35000,building:125000,rent:900,station:"Bead tray",second:"Bracelet loom"}
};
const homeWorktables={cookies:[374,213],lemonade:[404,207],crafts:[589,336]};
const permitFee=1500;
const tier=id=>state.premises?.[id]??1;
const permitDue=id=>!!kits[id] && !state.licenses?.[id] && !state.plans[id];
const setupDue=id=>!!state.unpacked?.[id];
const blockedStartup=id=>permitDue(id)||needsKit(id)||setupDue(id);
const homeShift=id=>!!premises[id] && tier(id)===1 && !employeeSite && !!state.plans[id];
const dailyRent=()=>Object.entries(premises).reduce((n,[id,p])=>n+(tier(id)===2?p.rent:0),0);
const businessAssets=()=>Object.entries(premises).reduce((n,[id,p])=>n+(tier(id)>=2?p.sale:0)+(tier(id)===3?p.building:0),0);
function startupCosts(id){
  const business=businesses[id],license=kits[id]?permitFee:0,skill=tradeSkills[id];
  const equipmentDue=state.opened[id]?0:business.setup;
  const due=(permitDue(id)?license:0)+equipmentDue;
  const training=skill?courses[skill]+" · "+lessons[skill].length+" sessions ("+skillLevel(skill)+" completed)":"No lessons required.";
  const shift=estimate(id,shopPrice(id),"owner");
  return "<strong>One-time startup cost · "+money(license+business.setup)+"</strong><br>"+
    (license?"Business license · "+money(license)+(permitDue(id)?"":" (paid)")+"<br>":"")+
    (kits[id]??"Starter equipment")+" · "+money(business.setup)+(equipmentDue?"":" (paid)")+"<br>"+
    (due<license+business.setup?"Still to pay · "+money(due)+"<br>":"")+
    "Training · "+training+"<br><strong>First owner shift</strong> · "+money(business.fixed)+" to open + "+money(shift.supplies)+" supply budget. "+
    "Cash to cover startup and this shift · "+money(due+business.fixed+shift.supplies)+".";
}
function startupPanel(id){
  if(permitDue(id))return '<div class="plan"><h3>Town business license</h3><p>'+startupCosts(id)+'</p>'+(!insideHome?actionButton("Go home to register","registerhome-"+id):actionButton("Buy business license · $15","license-"+id,spendable()<permitFee))+'</div>';
  if(setupDue(id))return '<div class="plan"><h3>Unpack your equipment</h3><p>Your '+kits[id]+' is waiting at home. Tap the equipment box to set it up.</p>'+actionButton("Go to equipment box","unpack-"+id)+'</div>';
  return equipmentPanel(id);
}
function repairRange(id,t){
  const amounts=incidentOptions(id,t).map(e=>e[1]);
  return money(Math.min(...amounts))+" to "+money(Math.max(...amounts));
}
function premisesPanel(id){
  const p=premises[id];if(!p||!state.opened[id]||blockedStartup(id))return "";
  const t=tier(id),cost=t===1?p.sale:p.building;
  return '<div class="plan"><h3>Tier '+t+' · '+(t===1?"Home business":p.shop)+'</h3><p>'+(t===1?'Take phone orders and serve neighbors at your door. Buy '+p.shop+' to reach more customers. Building rent is '+money(p.rent)+' every day, including days you close.':t===2?'You own the business and rent the premises for '+money(p.rent)+' per day. Equipment and shop repairs can still come up. Buying the property ends the rent.':'You own the business and the property. There is no rent. You cover equipment, shop and building repairs.')+'</p>'+
    '<p>Possible surprise bills here: '+repairRange(id,t)+'.'+(t<3?' After upgrading: '+repairRange(id,t+1)+' per bill.':'')+'</p>'+(t<3?actionButton((t===1?'Buy the business':'Buy the property')+' · '+money(cost),'upgrade-'+id,!!state.plans[id]||!!state.jobsToday?.[id]||spendable()<cost)+(state.plans[id]||state.jobsToday?.[id]?'<p>Change locations before booking a shift on another day.</p>':''):'')+'</div>';
}
const homeShopDetails={
  cookies:{title:"My home bakery",unit:"cookie",orders:"cookie",prep:"Choose your batch at the mixing table. Bake it in your oven and set the tray on the pickup counter."},
  lemonade:{title:"My home lemonade business",unit:"cup",orders:"lemonade",prep:"Squeeze your batch here, get ice from the fridge, and set the pitcher on the table."},
  crafts:{title:"My home bracelet business",unit:"bracelet",orders:"bracelet",prep:"Answer the phone for a pickup order, choose your stock at the bead tray, then string your bracelets."}
};
const kitchenTools={cookies:"mixing bowl",lemonade:"lemon squeezer"};
function ownsKitchenTool(id){return !!kitchenTools[id] && tier(id)===1 && !setupDue(id) && !!(state.opened[id] || state.plans[id]);}
function counterTool(){
  if(state.counterTool!==undefined)return ownsKitchenTool(state.counterTool)?state.counterTool:null;
  const owned=Object.keys(kitchenTools).filter(ownsKitchenTool);
  return owned.find(id=>state.plans[id]?.staff==="owner" && state.work[id]!==3)??owned[0]??null;
}
function kitchenCupboard(){
  const current=counterTool(),plan=state.plans[current];
  const busy=plan?.staff==="owner" && (state.work[current]!==3 || waitingAfterSellout(current));
  const actions=current?actionButton("Put away the "+kitchenTools[current],"stow-tool",busy):Object.keys(kitchenTools).filter(ownsKitchenTool).map(id=>actionButton("Take out the "+kitchenTools[id],"equip-"+id)).join("");
  npc("Kitchen cupboard","Apartment",busy?"Finish serving customers before putting the "+kitchenTools[current]+" away.":current?"Put the "+kitchenTools[current]+" away to clear the counter.":"Choose what to set on the counter.",actions+(state.birthdayRecipe?'<figure class="birthday-card"><img src="sprites/pastry-cookie-star-gold-v1.png" alt="A golden star cookie"><figcaption><strong>Birthday Stars</strong><br>Maya’s recipe card · Earned on day '+state.birthdayRecipe.day+'</figcaption></figure>':""));
}
function kitchenConflict(id){
  const current=counterTool();
  return ownsKitchenTool(id) && current && current!==id;
}
function homeTableMenu(){
  const actions=Object.keys(homeShopDetails).filter(id=>tier(id)===1).map(id=>{
    const name={cookies:"cookies",lemonade:"lemonade",crafts:"bracelets"}[id];
    return permitDue(id)?actionButton("See "+name+" startup costs","table-"+id):actionButton("Manage "+name,"table-"+id);
  }).join("");
  npc("Home work table","Apartment","You can sell cookies, lemonade, or bracelets from home. Each business needs its own $15 license. For website or graphic design work, use your computer desk.",actions);
}
function homeBusiness(id,unitPrice=shopPrice(id)){
  if(!insideHome || !premises[id] || tier(id)!==1)return;
  if(kitchenConflict(id)){kitchenCupboard();return;}
  if(ownsKitchenTool(id) && !counterTool()){gameSound("cupboard");state.counterTool=id;save();}
  const p=state.plans[id],b=businesses[id],details=homeShopDetails[id];
  const btn=(label,key,disabled=false)=>actionButton(label,key,disabled);
  let line="",actions="";
  if(p){
    if(p.staff!=="owner" || state.work[id]===3){line=p.staff==="worker"?"Your employee is covering today’s orders.":"Today’s shift is finished. You can open again tomorrow.";}
    else {
      enterJob(id);
      [avatar.x,avatar.y]=homeWorktables[id];
      if(!p.till && !pendingPickup(id))stationAction({id:"station0"});
      return;
    }
  }else if(permitDue(id)){
    line=startupCosts(id);
    actions=btn("Buy business license · $15","license-"+id,spendable()<permitFee);
  }else if(needsKit(id) && !skilled(id)){
    line="You have your license. Finish two baking sessions. Each lesson or completed shift at Fern’s counts.";
    const lesson=state.studyToday?.find(s=>!s.done);
    if(lesson)actions=btn("Resume "+courses[lesson.key],"career-study");
    else if(!ownerLimit())actions=btn("Plan today’s meals for a study shift","agenda-lunch");
    else if(ownerBusy())line+=" Your shifts are full today. You can also study before bed.";
    else actions=btn("Study Baking Basics at the desk · 1 shift","desk-baking")+'<button class="secondary" data-job-visit="cookies">Visit Fern for paid training</button>';
  }else if(needsKit(id)){
    line=id!=="cookies"?"Buy your "+kits[id]+" and unpack it at home.":"Your apartment stove has an oven for baking. Buy a bowl, whisk and trays, then unpack them at home.";
    if(spendable()<b.setup)line+=" You still need "+money(b.setup-spendable())+".";
    actions=btn("Buy "+(id==="cookies"?"bowl, whisk and trays":kits[id])+" · "+money(b.setup),"kit-"+id,spendable()<b.setup);
  }else if(setupDue(id)){
    line="Your equipment box has arrived. Unpack it to set up the "+premises[id].station.toLowerCase()+".";
    actions=btn("Walk to the equipment box","unpack-"+id);
  }else if(!ownerLimit()){line="Your equipment is ready. Make or order today’s meals before opening.";actions='<button class="primary" data-equipment-lunch="'+id+'">Plan today’s meals</button>';}
  else if(ownerBusy()){line="Your equipment is ready. Today’s personal shifts are full. Open tomorrow after preparing your meals.";}
  else{
    const fee=bookingFee(id),budget=estimate(id,unitPrice,"owner").total;
    line="Open for one shift at "+money(unitPrice)+" per "+details.unit+". Pay "+money(fee)+" now and keep up to "+money(budget-fee)+" for supplies. "+details.prep+(id==="crafts"?"":" Then answer the phone for orders.");
    if(spendable()<budget)line+=" You need "+money(budget-spendable())+" more available.";
    selectBusiness(id,false);staff="owner";price=unitPrice;
    actions='<label>Price per '+details.unit+' <select id="home-'+details.orders+'-price" data-home-price="'+id+'">'+b.prices.map(v=>'<option value="'+v+'" '+(v===unitPrice?"selected":"")+'>'+money(v)+'</option>').join("")+'</select></label><button class="primary" data-book="'+id+'" data-at-equipment="true" '+(spendable()<budget?"disabled":"")+'>Open for '+details.orders+' orders</button>';
  }
  npc(details.title,id==="crafts"?"Apartment work table":"Apartment kitchen",line,actions);
}
function activeStations(id){
  if(deskShift() && id===jobsite)return venues[id].stations.map(([name,x,y,prop])=>[name,computerDesk.x,computerDesk.y,prop]);
  if(!homeShift(id))return venues[id].stations.map(([name,x,y,prop])=>{
    const mark=sceneFixtures[id]?.[prop];return [name,mark?.[4]??x,mark?.[5]??y,prop];
  });
  const p=premises[id],stove=homeSpots.find(spot=>spot.id==="stove");
  const fridge=homeSpots.find(spot=>spot.id==="fridge");
  const second=id==="lemonade"?["Fridge",fridge.x,fridge.y,"fridge"]:id==="cookies"?[stove.name,stove.x,stove.y,"stove"]:[p.second,593,266,venues[id].stations[1][3]];
  return [[p.station,...homeWorktables[id],venues[id].stations[0][3]],second,["Pickup counter",430,308,"counter"]];
}
function tipHomeWork(id,step){return id==="cookies" && state.ovenReady?(Date.now()<state.ovenReady?"Cookies baking.":"Collect the cookies from the oven."):"Work at the "+activeStations(id)[step][0]+"."; }
function workRoom(){
  const stations=venueStations(jobsite);
  return [...stations,...cupboardSpot(),...installedGear().filter(p=>p.id!=="gear-"+jobsite),...homeSpots.filter(p=>p.id!=="packing" && (jobsite!=="cookies" || p.id!=="stove") && (jobsite!=="lemonade" || p.id!=="fridge")).map(p=>p.id==="phone"?{...p,name:"Order phone"}:p)];
}
function cupboardSpot(){
  return (state.birthdayRecipe || Object.keys(kitchenTools).some(ownsKitchenTool))?[{id:"cupboard",name:"Kitchen cupboard",x:374,y:213}]:[];
}
function installedGear(){
  return Object.keys(premises).filter(id=>state.opened[id] && !setupDue(id) && tier(id)===1 && (!kitchenTools[id] || counterTool()===id)).map(id=>{
    const [x,y]=homeWorktables[id];
    return {id:"gear-"+id,name:premises[id].station,x,y,box:[x-40,y-56,80,56],prop:venues[id].stations[0][3]};
  });
}
function boxes(){
  return Object.keys(state.unpacked??{}).filter(setupDue).map((id,i)=>({id:"box-"+id,name:"Set up "+businesses[id].name,x:300+100*i,y:330,box:[270+100*i,282,60,48],prop:"lunchbag"}));
}
function pitcherOnTable(p){
  if(!homeShift("lemonade"))return !!(p && (p.pitcherPlaced || p.till?.sold || p.cups || p.fill));
  // Earlier home saves completed prep at the icing station.
  return p?.pitcherPlaced ?? (!!p?.till && state.work.lemonade>=2);
}
function picnicTable(p){
  avatar.facing=1;avatar.back=false;
  if(pitcherOnTable(p)){
    if(Date.now()<picnicArrival(p.till)+picnicWalkMs){announce(picnicHint(p));return;}
    pourGame(p);return;
  }
  p.pitcherPlaced=true;p.till.arrival=Date.now();
  animateJob("lemonade",2,"place");save();openTown();
  announce("Pitcher ready! Your customer is walking over.");
}
function lemonadePrepHint(){
  const step=state.work.lemonade??0;
  if(step===0)return state.plans.lemonade?.batch?"Finish juicing the lemons beside the stove.":"Choose a batch at the lemon squeezer beside the stove.";
  if(step===1)return "Take ice from the fridge for your pitcher.";
  return "Set the iced pitcher on the pickup table.";
}
function pendingPickup(id){
  if(!homeShift(id))return false;
  const p=state.plans[id],t=p.till;
  if(p.staff!=="owner" || state.work[id]===3 || p.phoneOrder===(t?.orders??0))return false;
  if(id==="cookies")return cookieTrayOnCounter(p) && !!t && t.sold<t.target;
  if(id==="lemonade")return pitcherOnTable(p) && !!t && t.sold<t.target;
  return t?t.sold<t.target:dayDemand(id,p.price,false)>0;
}
let phoneAudio,lastRingingPlan,lastRingingOrder,nextPhoneRing=0,phoneRinger;
let lastDoorKnock="";
function soundDoorKnock(visitor){
  if(!visitor){lastDoorKnock="";return;}
  if(!soundPrefs.effects || !phoneAudio || phoneAudio.state!=="running" || document.hidden || byId("modal").open || (visitor==="lunch" && state.courierInside))return;
  const key=[state.day,visitor,state.plans[visitor]?.till?.orders].join("/");
  if(key===lastDoorKnock)return;
  lastDoorKnock=key;quietForCue();
  gameSound("knock");
}
function silencePhone(){
  if(phoneRinger){phoneRinger.disconnect();phoneRinger=null;}
}
function ringForPickup(){
  if(!jobsite || !inApartment() || state.bedtimeScene || tab!=="town" || !soundPrefs.effects || !pendingPickup(jobsite) || !phoneAudio || phoneAudio.state!=="running" || document.hidden || byId("modal").open){
    silencePhone();return;
  }
  const p=state.plans[jobsite],n=p.till?.orders??0,audio=phoneAudio,now=audio.currentTime;
  if(lastRingingPlan===p && lastRingingOrder===n && now<nextPhoneRing)return;
  lastRingingPlan=p;lastRingingOrder=n;nextPhoneRing=now+5.5;
  silencePhone();quietForCue();
  const phone=homeSpots.find(spot=>spot.id==="phone");
  const distance=Math.hypot(avatar.x-phone.x,avatar.y-phone.y);
  phoneRinger=playFoley("phone",{volume:1/(1+distance/540),pan:(phone.x-avatar.x)/600});
}
let lastCallerPlan,lastCallerOrder;
function answerOrder(id){
  const p=state.plans[id];if(!p||!homeShift(id)||p.staff!=="owner")return;
  if(id==="cookies" && !cookieTrayOnCounter(p)){announce(p.till?"Finish baking and set the tray on the pickup counter first.":"Choose your batch at the mixing table first.");return;}
  if(id==="lemonade" && !pitcherOnTable(p)){announce(lemonadePrepHint());return;}
  const n=p.till?.orders??0,qty=p.till?orderSize(id,p):Math.min(3,dayDemand(id,p.price,false));
  if(!qty || state.work[id]===3){announce("No more calls today.");return;}
  const who=customerLook(id,p,n);
  silencePhone();
  if(p.phoneOrder!==n && (lastCallerPlan!==p || lastCallerOrder!==n)){
    lastCallerPlan=p;lastCallerOrder=n;playFoley("customer-voice");
  }
  npc("Pickup order",who+" · on the phone","Can I pick up "+qty+" "+businesses[id].unit+" at your door? I’ll pay "+money(p.price*qty)+" when I get there.",
    p.phoneOrder===n?"":'<button class="primary" data-take-order="'+id+'">Accept pickup order</button>');
}
function settlePremises(rows){
  for(const id of new Set([...(state.shopBill?[state.shopBill.id]:[]),...Object.keys(state.permitsToday??{}),...Object.keys(premises).filter(id=>tier(id)===2)])){
    const license=state.permitsToday?.[id]??0,rent=tier(id)===2?premises[id].rent:0;
    let r=rows.find(row=>row.id===id);
    if(!r){r={id,sold:0,sales:0,unitPrice:businesses[id].standard,profit:0,equipment:0,cashChange:0,operatingFee:0,wages:0,spend:0,leftover:state.inventory[id]??0};rows.push(r);}
    r.license=license;r.rent=rent;r.spend+=rent+license;r.cashChange-=rent+license;r.profit-=rent+license;
    state.cash-=rent;
    if(state.shopBill?.id===id){
      const b=state.shopBill;r.incident={name:b.name,cost:b.cost};r.profit-=b.cost;r.spend+=b.cost;r.cashChange-=b.cost;
      if(!b.paid)state.cash-=b.cost;
    }
  }
  delete state.permitsToday;delete state.shopBill;
}
document.addEventListener("click",e=>{
  const b=e.target.closest("button");if(!b||b.disabled)return;
  const id=b.id?.split("-").slice(1).join("-");
  if(insideHome && premises[b.dataset.equipmentLunch] && !ownerLimit()){
    state.lunchStop={day:state.day,id:b.dataset.equipmentLunch,equipment:true};save();lunchPlanner();return;
  }
  if(inApartment() && b.id==="cleanup-counter"){
    const spot=places().find(p=>p.id==="cupboard");
    if(spot){openTown();walkTo(spot.x,spot.y,spot);}return;
  }
  if(inApartment() && b.id==="stow-tool"){
    const tool=counterTool();if(!tool)return;
    const p=state.plans[tool];
    if(p?.staff==="owner" && (state.work[tool]!==3 || waitingAfterSellout(tool)))return;
    gameSound("cupboard");state.counterTool=null;if(jobsite===tool)jobsite=null;save();openTown();return;
  }
  if(inApartment() && b.id.startsWith("equip-") && !counterTool() && ownsKitchenTool(id)){
    state.counterTool=id;save();openTown();homeBusiness(id);return;
  }
  if(inApartment() && b.id?.startsWith("table-") && homeShopDetails[id]){homeBusiness(id);return;}
  if(b.id?.startsWith("registerhome-") && permitDue(id)){resetAvatar();openTownTab("business",id);return;}
  if(b.id==="home-bakery"){homeBusiness("cookies");return;}
  if(b.id?.startsWith("license-") && insideHome && permitDue(id) && spendable()>=permitFee){
    gameSound("trade");(state.licenses??={})[id]=true;(state.permitsToday??={})[id]=permitFee;state.cash-=permitFee;save();if(premises[id] && tier(id)===1){openTown();homeBusiness(id);return;}openTownTab("business",id);announce("Business license issued.");return;
  }
  if(b.id?.startsWith("unpack-") && setupDue(id)){
    resetAvatar();openTown();const box=boxes().find(p=>p.id==="box-"+id);walkTo(box.x,box.y,box);return;
  }
  if(b.id?.startsWith("upgrade-") && premises[id] && state.opened[id] && !blockedStartup(id) && !state.plans[id] && !state.jobsToday?.[id] && tier(id)<3){
    const p=premises[id],t=tier(id),cost=t===1?p.sale:p.building;
    if(spendable()<cost)return;
    (state.premises??={})[id]=t+1;recordTownAction((t===1?"Bought business · ":"Bought property · ")+p.shop,-cost);openTownTab("business",id);if(id==="cookies" && t===1){npc("Your name is on the bakery","Fern","I kept the sign from my first day. Want to turn it over together?",'<button class="primary" id="bakery-opening">Open the bakery</button><button class="secondary" id="dismiss">Later</button>');}return;
  }
  if(b.dataset.takeOrder===jobsite && jobsite && pendingPickup(jobsite)){
    const p=state.plans[jobsite];p.phoneOrder=p.till?.orders??0;save();openTown();announce("Pickup booked. "+(doorPickup(jobsite)?"Your customer is knocking. Tap the front door.":"Prepare the order at the "+activeStations(jobsite)[state.work[jobsite]??0][0]+"."));return;
  }
});

document.addEventListener("change",event=>{
  const id=event.target.dataset?.homePrice;
  if(!premises[id])return;
  const value=Number(event.target.value);
  if(businesses[id].prices.includes(value))homeBusiness(id,value);
});
