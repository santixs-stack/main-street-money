"use strict";
const premises={
  cookies:{shop:"Fern & Flour Bakery",sale:40000,building:150000,rent:1200,station:"Mixing table",second:"Kitchen oven"},
  lemonade:{shop:"Sunbeam Lemon Cart",sale:32000,building:110000,rent:850,station:"Citrus press",second:"Icing station"},
  crafts:{shop:"Buttonwood Makers’ Tent",sale:35000,building:125000,rent:900,station:"Bead tray",second:"Bracelet loom"}
};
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
function activeStations(id){
  if(!homeShift(id))return venues[id].stations;
  const p=premises[id];return [[p.station,317,267,venues[id].stations[0][3]],[p.second,245,211,venues[id].stations[1][3]],["Doorstep pickup",100,351,"delivery"]];
}
function tipHomeWork(id,step){return id==="cookies" && state.ovenReady?(Date.now()<state.ovenReady?"Cookies baking.":"Collect the cookies from the oven."):"Work at the "+activeStations(id)[step][0]+"."; }
function workRoom(){
  const stations=venueStations(jobsite);
  return [...stations,...homeSpots.filter(p=>!["stove","delivery"].includes(p.id)).map(p=>p.id==="phone"?{...p,name:"Order phone"}:p)];
}
function installedGear(){
  return Object.keys(premises).filter(id=>state.opened[id] && !setupDue(id) && tier(id)===1).map(id=>{
    const x={cookies:295,lemonade:460,crafts:610}[id];
    return {id:"gear-"+id,name:premises[id].station,x,y:291,box:[x-32,235,64,56],prop:venues[id].stations[0][3]};
  });
}
function boxes(){
  return Object.keys(state.unpacked??{}).filter(setupDue).map((id,i)=>({id:"box-"+id,name:"Set up "+businesses[id].name,x:300+100*i,y:330,box:[270+100*i,282,60,48],prop:"lunchbag"}));
}
function answerOrder(id){
  const p=state.plans[id];if(!p||!homeShift(id)||p.staff!=="owner")return;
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
  if(b.id?.startsWith("license-") && insideHome && permitDue(id) && spendable()>=permitFee){
    (state.licenses??={})[id]=true;(state.permitsToday??={})[id]=permitFee;state.cash-=permitFee;save();openTownTab("business",id);announce("Business license issued.");return;
  }
  if(b.id?.startsWith("unpack-") && setupDue(id)){
    resetAvatar();openTown();const box=boxes().find(p=>p.id==="box-"+id);walkTo(box.x,box.y,box);return;
  }
  if(b.id?.startsWith("upgrade-") && premises[id] && state.opened[id] && !blockedStartup(id) && !state.plans[id] && !state.jobsToday?.[id] && tier(id)<3){
    const p=premises[id],t=tier(id),cost=t===1?p.sale:p.building;
    if(spendable()<cost)return;
    (state.premises??={})[id]=t+1;recordTownAction((t===1?"Bought business · ":"Bought property · ")+p.shop,-cost);openTownTab("business",id);return;
  }
  if(b.dataset.takeOrder===jobsite && jobsite && homeShift(jobsite)){
    const p=state.plans[jobsite];p.phoneOrder=p.till?.orders??0;save();openTown();announce("Pickup booked. "+(p.till?"Bring the order to the doorstep.":"Start at the "+premises[jobsite].station+"."));return;
  }
});
