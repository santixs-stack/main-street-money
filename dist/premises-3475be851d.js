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
function startupPanel(id){
  if(permitDue(id))return '<div class="plan"><h3>Town business license</h3><p>Register '+businesses[id].name+' before taking orders. Your one-time $15 license covers this business at home and in a shop.</p>'+(!insideHome?actionButton("Go home to register","career-home"):actionButton("Buy business license · $15","license-"+id,spendable()<permitFee))+'</div>';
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
function homeBakery(unitPrice=businesses.cookies.standard){
  if(!insideHome || tier("cookies")!==1)return;
  const id="cookies",p=state.plans.cookies,b=businesses.cookies;
  const btn=(label,key,disabled=false)=>actionButton(label,key,disabled);
  let line="",actions="";
  if(p){
    if(p.staff!=="owner" || state.work.cookies===3){line=p.staff==="worker"?"Your employee is covering today’s orders.":"Today’s cookie shift is finished. You can open again tomorrow.";}
    else {enterJob(id);return;}
  }else if(permitDue(id)){
    line="Register your home cookie business. Next you’ll learn baking and set up a mixer and trays.";
    actions=btn("Buy business license · $15","license-cookies",spendable()<permitFee);
  }else if(needsKit(id) && !skilled(id)){
    line="You have your license. Learn Baking Basics by studying here for one shift or finishing a paid shift at Fern’s.";
    const lesson=state.studyToday?.find(s=>!s.done);
    if(lesson)actions=btn("Resume "+courses[lesson.key],"career-study");
    else if(!ownerLimit())actions=btn("Plan lunch for a study shift","agenda-lunch");
    else if(ownerBusy())line+=" Your shifts are full today. Come back tomorrow.";
    else actions=btn("Study Baking Basics at the desk · 1 shift","desk-baking")+'<button class="secondary" data-job-visit="cookies">Visit Fern for paid training</button>';
  }else if(needsKit(id)){
    line="Your apartment stove has an oven for baking. Buy a mixer and trays, then unpack them at home.";
    if(spendable()<b.setup)line+=" You still need "+money(b.setup-spendable())+".";
    actions=btn("Buy mixer and trays · "+money(b.setup),"kit-cookies",spendable()<b.setup);
  }else if(setupDue(id)){
    line="Your equipment box has arrived. Unpack it to set up the mixing table.";
    actions=btn("Walk to the equipment box","unpack-cookies");
  }else if(!ownerLimit()){line="Your kitchen is ready. Make or order lunch before opening.";actions=btn("Plan lunch","agenda-lunch");}
  else if(ownerBusy()){line="Your kitchen is ready. Today’s personal shifts are full. Open tomorrow after lunch.";}
  else{
    const fee=bookingFee(id),budget=estimate(id,unitPrice,"owner").total;
    line="Open your kitchen for one shift at "+money(unitPrice)+" per cookie. Pay "+money(fee)+" now and keep up to "+money(budget-fee)+" for ingredients. Choose your batch at the mixing table. Bake it in your own oven and set the tray on the pickup counter. Then answer the phone for orders.";
    if(spendable()<budget)line+=" You need "+money(budget-spendable())+" more available.";
    selectBusiness(id,false);staff="owner";price=unitPrice;
    actions='<label>Price per cookie <select id="home-cookie-price">'+b.prices.map(v=>'<option value="'+v+'" '+(v===unitPrice?"selected":"")+'>'+money(v)+'</option>').join("")+'</select></label><button class="primary" data-book="cookies" '+(spendable()<budget?"disabled":"")+'>Open for cookie orders</button>';
  }
  npc("My home bakery","Apartment kitchen",line,actions);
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
  return [...stations,...homeSpots.filter(p=>p.id!=="packing" && (jobsite!=="cookies" || p.id!=="stove") && (jobsite!=="lemonade" || p.id!=="fridge")).map(p=>p.id==="phone"?{...p,name:"Order phone"}:p)];
}
function installedGear(){
  return Object.keys(premises).filter(id=>state.opened[id] && !setupDue(id) && tier(id)===1).map(id=>{
    const [x,y]=homeWorktables[id];
    return {id:"gear-"+id,name:premises[id].station,x,y,box:[x-40,y-56,80,56],prop:venues[id].stations[0][3]};
  });
}
function boxes(){
  return Object.keys(state.unpacked??{}).filter(setupDue).map((id,i)=>({id:"box-"+id,name:"Set up "+businesses[id].name,x:300+100*i,y:330,box:[270+100*i,282,60,48],prop:"lunchbag"}));
}
function pitcherOnTable(p){
  // Earlier saves completed prep at the icing station.
  return p?.pitcherPlaced ?? (!!p?.till && state.work.lemonade>=2);
}
function lemonadePrepHint(){
  const step=state.work.lemonade??0;
  if(step===0)return "Choose a batch at the lemon squeezer beside the stove.";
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
let phoneAudio,lastRingingPlan,lastRingingOrder;
function enablePhoneAudio(){
  if(!insideHome || document.hidden)return;
  const Audio=window.AudioContext||window.webkitAudioContext;
  if(!Audio)return;
  try{
    phoneAudio??=new Audio();
    if(phoneAudio.state==="suspended")phoneAudio.resume().catch(()=>{});
  }catch{}
}
document.addEventListener("click",enablePhoneAudio,true);
document.addEventListener("keydown",enablePhoneAudio);
let lastDoorKnock="";
function soundDoorKnock(visitor){
  if(!visitor){lastDoorKnock="";return;}
  if(!phoneAudio || phoneAudio.state!=="running" || document.hidden || byId("modal").open || (visitor==="lunch" && state.courierInside))return;
  const key=[state.day,visitor,state.plans[visitor]?.till?.orders].join("/");
  if(key===lastDoorKnock)return;
  lastDoorKnock=key;
  for(const delay of [0,.16,.37]){
    const start=phoneAudio.currentTime+delay,gain=phoneAudio.createGain(),tone=phoneAudio.createOscillator();
    tone.type="triangle";tone.frequency.value=134;gain.gain.setValueAtTime(.16,start);gain.gain.linearRampToValueAtTime(0,start+.08);
    tone.connect(gain);gain.connect(phoneAudio.destination);tone.start(start);tone.stop(start+.08);
    tone.onended=()=>{tone.disconnect();gain.disconnect();};
  }
}
function ringForPickup(){
  if(!["cookies","lemonade"].includes(jobsite) || !pendingPickup(jobsite) || !phoneAudio || phoneAudio.state!=="running" || document.hidden || byId("modal").open)return;
  const p=state.plans[jobsite],n=p.till.orders;
  if(lastRingingPlan===p && lastRingingOrder===n)return;
  lastRingingPlan=p;lastRingingOrder=n;
  const audio=phoneAudio,now=audio.currentTime;
  for(const offset of [0,.22]){
    const start=now+offset,end=start+.15,gain=audio.createGain();
    gain.gain.setValueAtTime(0,start);gain.gain.linearRampToValueAtTime(.045,start+.015);gain.gain.linearRampToValueAtTime(0,end);
    gain.connect(audio.destination);
    for(const hz of [440,480]){
      const tone=audio.createOscillator();tone.frequency.value=hz;tone.connect(gain);
      tone.start(start);tone.stop(end);tone.onended=()=>tone.disconnect();
    }
  }
}
function answerOrder(id){
  const p=state.plans[id];if(!p||!homeShift(id)||p.staff!=="owner")return;
  if(id==="cookies" && !cookieTrayOnCounter(p)){announce(p.till?"Finish baking and set the tray on the pickup counter first.":"Choose your batch at the mixing table first.");return;}
  if(id==="lemonade" && !pitcherOnTable(p)){announce(lemonadePrepHint());return;}
  const n=p.till?.orders??0,qty=p.till?orderSize(id,p):Math.min(3,dayDemand(id,p.price,false));
  if(!qty || state.work[id]===3){announce("No more calls today.");return;}
  const who=shoppers[n%shoppers.length];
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
  if(b.id==="home-bakery"){homeBakery();return;}
  if(b.id?.startsWith("license-") && insideHome && permitDue(id) && spendable()>=permitFee){
    (state.licenses??={})[id]=true;(state.permitsToday??={})[id]=permitFee;state.cash-=permitFee;save();if(id==="cookies" && tier(id)===1){openTown();homeBakery();return;}openTownTab("business",id);announce("Business license issued.");return;
  }
  if(b.id?.startsWith("unpack-") && setupDue(id)){
    resetAvatar();openTown();const box=boxes().find(p=>p.id==="box-"+id);walkTo(box.x,box.y,box);return;
  }
  if(b.id?.startsWith("upgrade-") && premises[id] && state.opened[id] && !blockedStartup(id) && !state.plans[id] && !state.jobsToday?.[id] && tier(id)<3){
    const p=premises[id],t=tier(id),cost=t===1?p.sale:p.building;
    if(spendable()<cost)return;
    (state.premises??={})[id]=t+1;recordTownAction((t===1?"Bought business · ":"Bought property · ")+p.shop,-cost);openTownTab("business",id);return;
  }
  if(b.dataset.takeOrder===jobsite && jobsite && pendingPickup(jobsite)){
    const p=state.plans[jobsite];p.phoneOrder=p.till?.orders??0;save();openTown();announce("Pickup booked. "+(doorPickup(jobsite)?"Your customer is knocking. Tap the front door.":"Prepare the order at the "+activeStations(jobsite)[state.work[jobsite]??0][0]+"."));return;
  }
});

document.addEventListener("change",event=>{
  if(event.target.id!=="home-cookie-price")return;
  const value=Number(event.target.value);
  if(businesses.cookies.prices.includes(value))homeBakery(value);
});
