"use strict";

// Each project pairs a client's request with an edit the player can actually deliver.
let jobEnteredAt=0;
const workOrders={
  web:[
    ["We open at 8 now. Please fix our hours.","Opening time","8 AM","10 AM"],
    ["Our book club meets on Friday. Add it to the events page.","Book club","Friday","Monday"],
    ["A flat tire repair costs $12. Please fix our price list.","Flat tire repair","$12","$21"]
  ],
  design:[
    ["Helmets are on sale. Put that on our window sign.","Window sign","Helmet sale","Bike rentals"],
    ["Add our new lemon cookies to the menu board.","Menu board","Lemon cookies","Berry shakes"],
    ["Our book fair is Saturday. Put the day on our poster.","Book fair","Saturday","Sunday"]
  ],
  devices:[
    ["Our checkout tablet needs to print price labels.","Pair the tablet","Label printer","Music speaker"],
    ["The repair counter needs a tablet for bike check-ins.","Set the home screen","Repair check-in","Photo album"],
    ["Customers need to see their pickup numbers.","Set the display","Pickup orders","Kitchen timer"]
  ]
};
const serviceWork={
  car:[["Spray the mud","Hood","Door","Wheel"],["Scrub the car","Hood","Door","Wheel"],["Rinse off the foam","Hood","Door","Wheel"]],
  bike:[["Wet the bike","Rear wheel","Frame","Front wheel"],["Brush off the grit","Rear wheel","Frame","Front wheel"],["Rinse the bike","Rear wheel","Frame","Front wheel"]],
  shoes:[["Brush off the dirt","Heel","Laces","Toe"],["Clean the sneakers","Heel","Laces","Toe"],["Polish and return","Heel","Laces","Toe"]],
  yard:[["Gather loose leaves","Left patch","Middle patch","Right patch"],["Rake the piles","Left pile","Middle pile","Right pile"],["Bag the leaves","Left bag","Middle bag","Right bag"]]
};
const helperJobs={cookies:"bake the tray",lemonade:"ice the pitcher",crafts:"string the beads",plants:"label the herbs",car:"scrub each car",bike:"brush each bike",shoes:"clean the laces",yard:"rake the piles",web:"edit the page",design:"lay out the artwork",devices:"configure the device"};
function projectCard(id,plan){
  const index=(state.day-1+(plan.client?0:plan.till.orders))%workOrders[id].length;
  return workOrders[id][index];
}
function payForWork(plan,amount){
  if(!amount)return;
  plan.paid=(plan.paid??0)+amount;
  state.cash-=amount;
  bookingEffect={amount,start:Date.now()};
}
function buySupplies(id,plan){
  const b=businesses[id],t=plan.till;
  if(plan.siteStage!=null && (state.siteJob.assetsPaid || plan.siteStage>0))return;
  const units=b.model==="service"?orderSize(id,plan):estimate(id,plan.price,plan.staff).newUnits;
  const key=b.model==="service"?t.orders:0;
  if(plan.purchaseOrder===key || !units)return;
  const amount=units*b.cost;
  if(plan.siteStage!=null)state.siteJob.assetsPaid=true;
  payForWork(plan,amount);
  plan.purchaseOrder=key;
  plan.materialSpend=(plan.materialSpend??0)+amount;
}
function helperProfit(id){
  const p=state.plans[id];
  const terms=estimate(id,p.price,"worker",state.meal,p.client);
  return businessOutcome(businesses[id],terms,p.price,p.till.target,p.materialSpend).profit;
}
function previousBatchNote(id){
  if(businesses[id].model!=="batch")return "";
  const previous=state.lastShopShift?.[id]??state.log.flatMap(e=>(e.businesses??[]).filter(r=>r.id===id).map(r=>({...r,day:e.day})))[0];
  if(!previous)return " This is your first batch. Start small and learn from today’s customers.";
  const missed=previous.extraWanted??Math.max(0,(previous.demand??previous.sold)-previous.sold);
  return " Last time (day "+previous.day+(previous.weather?", "+previous.weather:"")+"): made "+(previous.sold+(previous.gifts??0)+previous.leftover+(previous.waste??0))+", sold "+previous.sold+", left over "+previous.leftover+", unfilled demand "+missed+" "+businesses[id].unit+"."+(previous.unitPrice?" Price was "+money(previous.unitPrice)+" each.":"")+" Today may be different. Compare the weather and your price before choosing.";
}
function productionWindow(id){
  const b=businesses[id],existing=state.inventory[id]??0;
  const suggested=state.batchPlan?.[id];
  const planned=suggested?.day===state.day && suggested.qty<=estimate(id,state.plans[id].price,"owner").capacity?suggested.qty:0;
  const sizes=[...new Set([planned,existing,...(homeShift(id)?[6,12].filter(n=>n>=existing):[]),Math.max(existing,(id==="cookies"?16:Math.ceil(b.batch*.55))),...(id==="cookies"?[22]:[]),estimate(id,state.plans[id].price,"owner").capacity])].filter(n=>n>0);
  const msg=b.model==="inventory"?"You have "+existing+" on the shelf. How many do you want ready to sell?":"How much will you make today? Leftovers spoil when you close.";
  npc(id==="lemonade" && homeShift(id)?"Squeeze a batch of lemonade":b.name,b.model==="inventory"?"Stockroom":"Ingredients",msg+" "+weatherFor(state.day).icon+" "+weatherFor(state.day).name+" today."+previousBatchNote(id),stationView(id,id==="lemonade" && homeShift(id)?"counter-juicer":venues[id].stations[0][3])+sizes.map(size=>'<button class="primary" data-stock-size="'+size+'">'+size+' '+b.unit+(size===planned?' · Your plan':'')+' · Pay '+money((size-existing)*b.cost)+'</button>').join(""));
}
function shiftSummary(id){
  const p=state.plans[id],b=businesses[id],t=p.till;
  if(p.siteStage!=null && p.siteStage<2 && state.work.web===3){
    npc(["Plan approved","Links approved"][p.siteStage],clientFor("web").name,"Shift "+(p.siteStage+1)+" of 3 is done. Your work is saved. Come back another day and book the next website shift. The client pays "+money(clientFor("web").budget)+" at launch.",'<button class="primary" id="evening-home">Go home</button>');return;
  }
  const terms=estimate(id,p.price,p.staff,state.meal,p.client);
  const r=businessOutcome(b,terms,p.price,t.sold,p.materialSpend);
  r.leftover=Math.max(0,r.leftover-(p.waste??0)-(t.gifts??0));
  const cost=businessFinance(r).costs;
  let message=(t.last?.reaction?t.last.reaction+" ":"")+t.sold+" "+b.unit+" · Sales "+money(r.sales)+" · Costs "+money(cost)+". ";
  message+=r.profit<0?"You lost "+money(-r.profit)+".":"You kept "+money(r.profit)+" in profit.";
  if(p.siteStage!=null && state.siteJob?.delivered){
    const project=websiteProjectSummary({...r,equipment:terms.setup});
    message+=" Across the whole project: client paid "+money(project.sales)+", costs were "+money(project.costs)+", leaving "+signed(project.profit)+" after "+project.shifts+" shifts.";
  }
  if(b.model==="inventory")message+=" "+r.leftover+" stay on your shelf for tomorrow.";
  if(b.model==="batch"){
    const extra=Math.max(0,requestedUnits(id,p.price,false)-terms.capacity+(p.waste??0));
    if(p.waste)message+=" "+p.waste+" "+b.unit+(id==="cookies"?" burned.":" spilled.");
    if(t.gifts || t.short)message+=" "+(t.gifts??0)+" free cookies, "+(t.short??0)+" missing, "+r.leftover+" left over.";
    else message+=r.leftover?" "+r.leftover+" "+b.unit+" left over. Try a smaller batch next time.":extra?" You sold out. Customers wanted "+extra+" more.":" You made exactly enough!";
  }
  if(inApartment() && kitchenTools[id] && homeShift(id) && counterTool()===id){
    npc("Shift complete!",b.name,message+" Put the "+kitchenTools[id]+" in the kitchen cupboard to clear the counter.",actionButton("Walk to the cupboard","cleanup-counter"));return;
  }
  const next=Object.entries(state.plans).find(([key,v])=>key!==id && v.staff==="owner" && !shiftReady(key,v));
  const more=next?'<button class="primary" data-venue="'+next[0]+'">Start '+businesses[next[0]].name+'</button>':ownerCount()<ownerLimit()?'<button class="primary" data-town-tab="business">Choose another shift</button>':"";
  npc("Shift complete!",b.name,message,more+'<button class="secondary" id="evening-home">Go home</button><button class="secondary" data-town-tab="market">Check stocks</button>');
}
function cookieTrayOnCounter(plan){
  return Boolean(plan?.trayPlaced || plan?.till?.sold>0);
}
function advanceTask(id,step){
  animateJob(id,step,id==="cookies" && step===1?"collect":"work");
  const p=state.plans[id];
  if(step===2){finishOrder(id);return;}
  if(step===0 && businesses[id].model==="service")buySupplies(id,p);
  state.work[id]=step+1;
  if(step===0 && p.siteStage!=null && state.siteJob.solved===websiteQuestions(state.siteJob).length)state.work[id]=2;
  if(step===0 && p.helper)p.helperReady=Date.now()+3500;
  if(step===1)p.till.arrival=Date.now()-850;
  save();openTown();
  announce(p.helperReady?"Lee will "+helperJobs[id]+(id==="cookies"?". Collect it at the oven.":". Head to the last station."):id==="lemonade" && homeShift(id)?lemonadePrepHint():shiftTasks[id][step+1]);
}
function finishHelper(id){
  const p=state.plans[id];
  if(!p?.helperReady || Date.now()<p.helperReady)return false;
  delete p.helperReady;
  if(id==="cookies"){state.ovenReady=Date.now();save();announce("The tray is ready. Pick it up at the oven.");return true;}
  state.work[id]=2;p.till.arrival=Date.now()-850;save();
  return true;
}
function bikeShift(){
  return employeeSite?state.jobsToday?.bike:state.plans.bike;
}
const riderFarewells=["Those wheels shine!","Ready for the trail!","Thanks for the wash!","Good as new!","Look at those spokes!","That’s my ride!","So shiny. Thanks!","See you next time!"];
const riderExitTime=3600;
function leavingRider(p){
  const exit=p?.riderExit;
  return exit && Date.now()-exit.at<riderExitTime?exit:null;
}
function riderHandoff(p){
  const order=p.till?.orders??0;
  const who=customerLook("bike",p,order);
  p.riderExit={who,at:Date.now(),line:riderFarewells[order%riderFarewells.length]};
  if(who==="Maya")state.mayaWashDay=state.day;
}
function riderNeedsGreeting(p,step){
  return step===0 && p && !leavingRider(p) && p.greetedRide!==(p.till?.orders??0);
}
function bikeWagesSoFar(p){
  return Math.round(jobs.bike.rate*2*p.step/3);
}
const washParts=["Rear wheel","Frame","Front wheel"];
const bikeCuts=[0,33,66,100];
function bikeCoat(plan,step,i){
  const bit=1<<i;
  if(step>=2 || ((plan.rinsed??0)&bit))return "";
  return (plan.spots??0)&bit?"foam":"mud";
}
const bikeColors=["teal","coral","blue","plum","red","orange"];
function riderBikeColor(rider){
  return bikeColors[Math.max(0,shoppers.indexOf(rider))%bikeColors.length];
}
function bikeTexture(coat,rider){
  return coat==="mud"?"sprites/bike-dirt-spots.png":"sprites/wash-foam-"+riderBikeColor(rider)+".png";
}
const bikeCoats={};
const washWaterShape="M5 8 Q9 5 20 6 Q27 3 39 5 Q46 2 54 4 Q60 5 69 4 Q79 3 85 6 Q96 6 94 8 Q92 10 80 9 Q73 13 62 11 Q51 13 41 11 Q31 13 22 10 Q10 11 5 8Z";
const groundBubbles=[[20,8,1.5],[23,7,1],[31,9,.85],[46,6,1.4],[49,5,1],[57,8,.85],[73,7,1.45],[76,6,1],[84,8,.85]];
function washGround(p,step){
  const count=bits=>washParts.reduce((n,_,i)=>n+((bits>>i)&1),0);
  const scrubbed=step===2?3:count(p.spots),rinsed=step===2?3:count(p.rinsed);
  if(!step || !scrubbed)return "";
  const scale=.59+.08*scrubbed+.055*rinsed;
  const foam=groundBubbles.slice(0,3*Math.max(0,scrubbed-rinsed)).map(([x,y,r])=>
    `<circle cx="${x}" cy="${y}" r="${r}" fill="#d6e8df" stroke="#819da0" stroke-width=".4"/><circle cx="${x-.3}" cy="${y-.4}" r=".36" fill="#fff9e8"/>`
  ).join("");
  return `<g class="wash-ground" transform="translate(50 0) scale(${scale} 1) translate(-50 0)"><path d="${washWaterShape}" fill="#729aab" fill-opacity=".54"/><path d="M15 8h8m15 1h6m18-3h7m8 2h6" fill="none" stroke="#d7e4db" stroke-width=".7"/>${foam}</g>`;
}
// Backdrop coordinates: the front edge of the metal footplate is at y=298.
const washFloor={x:319,y:291,width:154};
const groundImages=new Map();
function drawWashGround(ctx,x,y,width,markup){
  if(!markup)return;
  let image=groundImages.get(markup);
  if(!image){
    image=new Image();
    image.src="data:image/svg+xml,"+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="200" height="28" viewBox="0 0 100 14">'+markup+'</svg>');
    groundImages.set(markup,image);
  }
  if(image.naturalWidth)ctx.drawImage(image,x,y,width,width*.14);
}
const washBikeHeight=106;
function drawWashCycle(ctx,x,y,rider){
  stamp(ctx,"wash-"+riderBikeColor(rider),x,y,195,washBikeHeight);
}
function drawWashBike(ctx,x,y,plan,step){
  const height=washBikeHeight,width=height*100/70,left=Math.round(x-width/2),top=y-height;
  drawWashGround(ctx,washFloor.x,washFloor.y,washFloor.width,washGround(plan,step));
  const rider=customerLook("bike",plan,plan.till?.orders??0);
  drawWashCycle(ctx,x,y,rider);
  for(let i=0;i<washParts.length;i++){
    const coat=bikeCoat(plan,step,i);
    if(!coat)continue;
    const texture=bikeTexture(coat,rider);
    if(!bikeCoats[texture]){
      const img=new Image();img.src=texture;bikeCoats[texture]=img;
    }
    const img=bikeCoats[texture],start=bikeCuts[i],w=bikeCuts[i+1]-start;
    if(img.naturalWidth)ctx.drawImage(img,start,0,w,70,left+start*width/100,top,w*width/100,height);
  }
}
function bikeWindow(p,step,justCleaned=false){
  const rider=customerLook("bike",p,p.till?.orders??0);
  const button=(key,label)=>'<button class="primary" data-bike="'+key+'">'+label+'</button>';
  const leave='<button class="secondary" data-bike="leave">End shift early</button>';
  if(riderNeedsGreeting(p,step)){
    const phase=state.day%7;
    const greeting=rider==="Maya" && phase===4?"Could you wash my bike? My little brother and I are riding in Saturday’s parade.":
      rider==="Maya" && phase===6?(state.mayaWashDay<state.day?"You washed my bike before! I brought my little brother to the parade today.":"We just rode in the parade! Could you wash my muddy bike?"):
      rider==="Sam" && phase===6?"My sister Maya rode with me! Can you get the mud off my wheels?":"Hi! Could you wash my bike?";
    npc("Meet your rider",rider,greeting,button("greet","Greet rider and take bike")+leave);return;
  }
  if(step===0){
    const level=p.bucketPumps??0;
    const scene='<svg viewBox="0 0 155 90" width="100%" height="100" role="img" aria-label="Wash bucket at the pump"><svg x="0" y="0" width="155" height="90" viewBox="20 125 255 235"><image href="scenes/bike-empty.jpg" width="1040" height="480"/></svg></svg>';
    npc("Fill the wash bucket","Water pump","Pump water into the bucket. "+level+" of 3 pumps."+(employeeSite?"":" Supplies cost "+money(businesses.bike.cost)+" per wash."),scene+button("pump","Pump water")+leave);return;
  }
  if(step===2){
    npc("Return the clean bike",rider,"That looks great! Is my bike ready?",button("return","Hand back the bike")+leave);return;
  }
  const rinse=p.spots===7,finished=p.rinsed===7,verb=rinse?"Rinse":"Soap";
  const layers=[],buttons=[];
  washParts.forEach((name,i)=>{
    const coat=bikeCoat(p,step,i),start=bikeCuts[i],width=bikeCuts[i+1]-start;
    if(coat)layers.push(`<svg x="${start}" width="${width}" height="70" viewBox="${start} 0 ${width} 70" overflow="hidden"><image href="${bikeTexture(coat,rider)}" width="100" height="70"/></svg>`);
    const done=rinse?!coat:coat==="foam";
    buttons.push(`<button class="bike-part" data-bike="${rinse?"rinse":"soap"}${i}" aria-label="${verb} ${name}" ${done?"disabled":""}><span>${name}</span><small aria-hidden="true">${done?"✓":"&nbsp;"}</small></button>`);
  });
  const glints=justCleaned?[[17,42],[55,39],[87,49]].map(([x,y],i)=>
    `<g transform="translate(${x} ${y})"><path class="bike-glint" style="animation-delay:${i*130}ms" d="M0 -5 L1 -1 L5 0 L1 1 L0 5 L-1 1 L-5 0 L-1 -1 Z"/></g>`
  ).join(""):"";
  const picture=`<div class="bike-workbench"><svg class="bike-backdrop" aria-hidden="true" width="832" height="384" viewBox="0 0 832 384"><image href="scenes/bike-empty.jpg" width="832" height="384"/><g transform="translate(${washFloor.x} ${washFloor.y}) scale(${washFloor.width/100})">${washGround(p,step)}</g></svg><div class="bike-display"><svg class="wash-picture" aria-hidden="true" viewBox="0 0 100 78"><image href="sprites/wash-${riderBikeColor(rider)}-v1.png" width="100" height="70"/>${layers.join("")}${glints}</svg><div class="bike-targets">${buttons.join("")}</div></div></div>`;
  npc(finished?"Bike is clean!":verb+" the bike","Bicycle stand",finished?"Take the clean bike back to its rider.":rinse?"Tap the suds on each part to rinse them away.":"Tap each muddy part to scrub the spots.",picture+(finished?button("ready","Take bike to pickup"):"")+leave);
}
document.addEventListener("click",event=>{
  const btn=event.target.closest("button"),key=btn?.dataset.bike;
  if(!key || btn.disabled || jobsite!=="bike" || !byId("modal").open)return;
  const p=bikeShift();
  if(!p || (!employeeSite && (p.staff!=="owner" || !p.till)))return;
  const step=employeeSite?p.step:(state.work.bike??0);
  if(step>=3 || p.done)return;
  if(key==="leave"){
    const terms=employeeSite?"You’ve earned "+money(bikeWagesSoFar(p))+" for the stations you finished.":"You keep "+money(p.till.sold*p.price)+" in sales. Fees and supplies you already paid still count.";
    npc("End your bike shift early?","Bike wash",terms+" This uses today’s booked shift.",'<button class="primary" data-bike="continue">Keep working</button><button class="secondary" data-bike="stop">End this shift</button>');return;
  }
  if(key==="continue"){bikeWindow(p,step);return;}
  if(key==="stop"){
    p.endedEarly=true;
    if(employeeSite){
      p.earlyWage=bikeWagesSoFar(p);p.done=true;p.step=3;
      if(p.earlyWage)recordTownAction("Bike wash wages · short shift",p.earlyWage);
    }else{state.work.bike=3;delete p.helperReady;}
    save();openTown();announce("Bike shift ended. You can head back to town.");return;
  }
  if(riderNeedsGreeting(p,step)){
    if(key!=="greet")return;
    p.greetedRide=p.till?.orders??0;save();openTown();announce("Bike on the stand. Walk to the pump and fill the bucket.");return;
  }
  if(step===0 && key==="pump"){
    p.bucketPumps=(p.bucketPumps??0)+1;
    if(p.bucketPumps<3){gameSound("bucket");save();bikeWindow(p,step);return;}
    delete p.bucketPumps;delete p.spots;
    delete p.rinsed;
  }else if(step===1 && /^(soap|rinse)[0-2]$/.test(key)){
    const rinse=p.spots===7;
    if(!key.startsWith(rinse?"rinse":"soap"))return;
    const field=rinse?"rinsed":"spots",bit=1<<Number(key.at(-1));
    if((p[field]??0)&bit)return;
    p[field]=(p[field]??0)|bit;
    const justCleaned=rinse && p.rinsed===7;
    save();bikeWindow(p,step,justCleaned);
    gameSound(justCleaned?"bike-clean":rinse?"spray":"soap");return;
  }else if(step===1 && key==="ready" && p.rinsed===7){
    delete p.rinsed;delete p.spots;
  }else if(step!==2 || key!=="return")return;
  if(step===2 && employeeSite)riderHandoff(p);
  if(employeeSite){
    if(step===2){finishPaidJob("bike",p);return;}
    animateJob("bike",step);p.step++;save();openTown();announce(jobs.bike.steps[p.step]);return;
  }
  openTown();advanceTask("bike",step);
});
function taskWindow(id,step){
  const p=state.plans[id],t=p.till,who=customerLook(id,p,t.orders);
  if(p.siteStage!=null){siteWorkshop(p,step);return;}
  if(id==="car" && step===0){washGame(p);return;}
  if(id==="bike"){bikeWindow(p,step);return;}
  if(serviceWork[id]){
    const [action,...spots]=serviceWork[id][step];
    const done=p.spots??0;
    const labels=spots.map((name,i)=>'<button class="secondary" data-spot="'+i+'" '+(done&(1<<i)?"disabled":"")+'>'+name+'</button>').join("");
    const line=id==="yard"?(step===0?"Please clear these three patches of my yard.":"Finish the marked piles before I inspect the yard."):"This is my "+({car:"car",bike:"bike",shoes:"pair of sneakers"}[id])+". "+action+" at each marked spot.";
    npc(action,who,line+(step===0?" Supplies cost "+money(businesses[id].cost)+".":""),'<canvas class="service-detail" style="--station-scene:url(scenes/'+id+'.webp)" id="work-detail" width="380" height="126" aria-label="'+action+'"></canvas>'+labels);
    const drawing=byId("work-detail");
    drawing.onclick=event=>{
      const bounds=drawing.getBoundingClientRect();
      const column=Math.round(((event.clientX-bounds.left)/bounds.width*380-190)/72)+1;
      if(column>=0 && column<3)byId("modal").querySelector('[data-spot="'+column+'"]')?.click();
    };
    const ctx=drawing.getContext("2d");
    ctx.save();ctx.translate(190,89);ctx.scale(2,2);workItem(ctx,id,t.orders,step,done,true);ctx.restore();
    return;
  }
  const [brief,field,answer,other]=projectCard(id,p);
  const controls=step===1?[answer,other].sort().map(v=>'<button class="secondary" data-edit="'+v+'">'+v+'</button>').join(""):'<button class="primary" data-review="yes">'+(step===0?"Take the brief":"Approve and deliver")+'</button>';
  const preview=step===2?'<div class="plan"><strong>'+field+'</strong><p>'+answer+'</p></div>':"";
  npc([ "Read the request",field,id==="web"?"Phone preview":id==="design"?"Print proof":"Device test"][step],who,brief+(step===0?" Tools for this order cost "+money(orderSize(id,p)*businesses[id].cost)+".":""),stationView(id,{design:"swatches",devices:"tools",web:"code"}[id])+preview+controls);
}
function handleWorkStation(id,step){
  const p=state.plans[id],b=businesses[id];
  if(step===0 && b.model!=="service" && !p.batch && !p.till){productionWindow(id);return;}
  const t=beginCustomers(id);
  if(step===0 && b.model!=="service")buySupplies(id,p);
  save();
  if(step===0 && id==="lemonade" && homeShift(id))p.pitcherPlaced=false;
  if(!t.target && !(["cookies","lemonade"].includes(id) && homeShift(id))){render();shiftSummary(id);return;}
  if(serviceWork[id] || workOrders[id]){render();taskWindow(id,step);return;}
  if(step===1 && id==="cookies"){
    if(!p.helper){if(!state.ovenReady){animateJob(id,step,"load");state.ovenReady=Date.now()+3500;save();}ovenGame(p);return;}
    delete state.ovenReady;
  }
  if(id==="crafts" && step===1){craftGame(p);return;}
  if(id==="lemonade" && step===2){
    if(homeShift(id) && !pitcherOnTable(p)){
      p.pitcherPlaced=true;animateJob(id,step,"place");
      if(!t.target){state.work[id]=3;save();render();shiftSummary(id);return;}
      save();openTown();announce(pendingPickup(id)?"Pitcher ready! Answer the ringing phone.":"Pitcher ready for pickup.");return;
    }
    if((p.cups??0)<orderSize(id,p)){pourGame(p);return;}
    if(Date.now()<t.arrival+850){announce("Your customer is walking up.");return;}
    delete p.cups;finishOrder(id);return;
  }
  if(id==="cookies" && step===2 && !cookieTrayOnCounter(p)){
    animateJob(id,step,"place");p.trayPlaced=true;t.arrival=Date.now();save();render();
    if(!t.target){state.work[id]=3;save();render();shiftSummary(id);return;}
    announce(pendingPickup(id)?"Cookies ready! Answer the ringing phone.":"Tray ready for pickup.");return;
  }
  if(id==="cookies" && step===2){packCookies();return;}
  advanceTask(id,step);
}
document.addEventListener("click",event=>{
  const btn=event.target.closest("button");if(!btn || btn.disabled || !jobsite)return;
  const id=jobsite,p=state.plans[id],step=state.work[id]??0;
  if(p?.staff!=="owner" || step>=3)return;
  if(p.siteStage==null && btn.id==="hire-assistant" && p.till && step<2 && !p.helper && canHire() && spendable()>=WORKER_PAY){
    if(id==="cookies")delete state.ovenReady;
    p.helper=true;payForWork(p,WORKER_PAY);
    if(step===1)p.helperReady=Date.now()+3500;
    save();openTown();announce("Lee will "+helperJobs[id]+" this shift.");return;
  }
  if(btn.dataset.stockSize && step===0 && !p.batch && !p.till){
    const size=Number(btn.dataset.stockSize),b=businesses[id];
    if(!Number.isInteger(size)||size<1||size>estimate(id,p.price,"owner").capacity||size<(state.inventory[id]??0))return;
    p.batch=size;handleWorkStation(id,step);return;
  }
  if(!p.till)return;
  if(p.siteStage!=null){
    if(btn.dataset.siteBrief && step===0){advanceTask(id,step);return;}
    if(step===1 && btn.dataset.sitePick!==undefined){
      const job=state.siteJob,question=websiteQuestions(job)[job.solved];
      if(!question)return;
      if(Number(btn.dataset.sitePick)!==question[1]){siteWorkshop(p,step,question[2]);return;}
      job.solved++;musicAccent("puzzle");save();
      if(job.solved===websiteQuestions(job).length)advanceTask(id,step);else siteWorkshop(p,step);
      return;
    }
    if(step===2 && btn.dataset.siteSubmit && (p.siteStage!==2 || p.phonePassed) && state.siteJob.solved===websiteQuestions(state.siteJob).length){
      if(p.siteStage===2){if(Date.now()<p.till.arrival+850)return;state.siteJob.delivered=true;openTown();finishOrder(id);}
      else{state.siteJob.stage++;state.siteJob.solved=0;state.work.web=3;save();render();shiftSummary(id);}
    }
    return;
  }
  if(btn.dataset.spot!==undefined && id!=="bike" && serviceWork[id]){
    const bit=1<<Number(btn.dataset.spot);
    p.spots=(p.spots??0)|bit;
    if(p.spots!==7){save();taskWindow(id,step);return;}
    delete p.spots;
  }else if(btn.dataset.edit && workOrders[id] && step===1){
    if(btn.dataset.edit!==projectCard(id,p)[2]){announce("Check the client’s request and try again.");return;}
  }else if(!(btn.dataset.review && workOrders[id] && step!==1))return;
  openTown();advanceTask(id,step);
});

function workItem(ctx,id,index,step,mask=0,detail=false){
  const color=shirts[index%shirts.length];
  function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(x,y,w,h);}
  function oval(x,y,rx,ry,c){artOval(ctx,x,y,rx,ry,c);}
  function line(x,y,a,b,c,w){ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(a,b);ctx.strokeStyle=c;ctx.lineWidth=w;ctx.stroke();}
  const art={car:index%2?'wagon':'hatch',bike:'cycle',shoes:'sneakers'}[id];
  const drawn=art && stamp(ctx,art,0,5,110,id==='shoes'?38:54);
  if(!drawn && id==="car"){
    artPoly(ctx,[[-52,-4],[-49,-18],[-28,-22],[-14,-37],[18,-37],[35,-23],[51,-17],[54,-4]],color);
    artPoly(ctx,[[-21,-23],[-11,-33],[15,-33],[27,-23]],"#c6e0db");
    rect(0,-33,3,11,color);rect(47,-17,6,4,"#ffdf83");
    for(const x of [-32,34]){oval(x,-4,9,9,"#354047");oval(x,-4,4,4,"#9db0ae");}
  }else if(!drawn && id==="bike"){
    for(const x of [-37,36]){oval(x,-3,16,16,"#354047");oval(x,-3,13,13,"#c1d5c5");}
    for(const [x,y,a,b] of [[-37,-3,-19,-26],[-19,-26,-3,-4],[-3,-4,-37,-3],[-3,-4,21,-24],[21,-24,-19,-26],[36,-3,18,-35]])line(x,y,a,b,color,4);
    line(-27,-29,-15,-29,"#3b4042",4);line(17,-36,29,-36,"#3b4042",3);
  }else if(!drawn && id==="shoes"){
    for(const dx of [-21,24]){ctx.save();ctx.translate(dx,0);artPoly(ctx,[[-20,-3],[-19,-26],[-10,-28],[0,-15],[15,-11],[21,-4],[20,0],[-20,0]],color);rect(-20,-2,42,5,"#f2e8cb");for(let i=0;i<3;i++)rect(-8+i*4,-18+i*2,7,2,"#fff5dc");ctx.restore();}
  }else if(id==="yard"){
    for(let i=0;i<3;i++){
      const complete=!!(mask&(1<<i)),x=(i-1)*34;
      if(step===2 && complete){rect(x-8,-14,16,15,"#907045");rect(x-4,-17,8,3,"#534535");continue;}
      const spread=step===0&&!complete?17:step===1&&!complete?10:5;
      for(let j=0;j<12;j++)oval(x+Math.sin(j*2.7)*spread,-4+Math.cos(j*3.1)*spread*.6,3,2,["#c98835","#944f37","#dab45d"][j%3]);
    }
  }
  if(id!=="yard"){
    for(let i=0;i<3;i++){
      if(mask&(1<<i))continue;
      for(let j=0;j<4;j++)oval((i-1)*32+j*2-3,-10+(j%2)*3,step===2?4:3,3,step===2?"#dcf4f4":step===1?"#b29673":"#805b3e");
    }
  }
  if(detail)for(let i=0;i<3;i++){
    const x=(i-1)*36;oval(x,-39,6,6,(mask&(1<<i))?"#367652":"#324743");
    ctx.fillStyle="#fff";ctx.font="bold 8px sans-serif";ctx.textAlign="center";ctx.fillText((mask&(1<<i))?"✓":String(i+1),x,-36);
  }
}
function drawServiceItem(ctx,id,order,step,spots,y){
  const scale=standingHeight(y)*({car:2.05,bike:1.12,shoes:.35,yard:.95}[id]??1)/110;
  ctx.save();ctx.scale(scale,scale);workItem(ctx,id,order,step,spots);ctx.restore();
}
function drawShiftScene(ctx,id,step){
  const p=state.plans[id],b=businesses[id],t=p?.till;
  if(id==="dogs")return;
  const stations=activeStations(id);
  if(p?.helper){
    const [,x,y]=stations[1];
    const anchor=stations[serviceWork[id]?Math.min(2,step):2];
    const [a,b]=scenePoint(x,y),[c,d]=scenePoint(anchor[1],anchor[2]);
    ctx.save();ctx.translate(a-c-x+anchor[1],b-d-y+anchor[2]);
    drawResident(ctx,x+49,y-7,"Lee",p.helperReady?Date.now():0,-1);
    ctx.font="bold 13px monospace";ctx.fillStyle="#233d35";ctx.fillText("Lee",x+37,y-standingHeight(y)-16);ctx.restore();
  }
  if(id==="car" && p?.staff==="machine"){
    const [,x,y]=stations[2];ctx.save();ctx.translate(x,y);drawServiceItem(ctx,id,0,1,0,y);
    ctx.strokeStyle="#a8dcf1";ctx.lineWidth=2;
    for(let i=0;i<8;i++){const v=(Date.now()/25+i*9)%32;ctx.beginPath();ctx.moveTo(-37+i*10,-50+v);ctx.lineTo(-40+i*10,-45+v);ctx.stroke();}ctx.restore();
  }
  if(id!=="bike" && serviceWork[id] && p?.staff==="owner"){
    const order=t?.orders??0;
    const [,x,y]=stations[Math.min(2,step)];
    ctx.save();ctx.translate(x,y);
    if(step<3){
      const arrival=step===0 ? Math.max(0,1-(Date.now()-(t?.arrival??jobEnteredAt))/850):0;
      ctx.translate(arrival*(830-x),0);
      drawServiceItem(ctx,id,order,step,p.spots??0,y);
      drawResident(ctx,62,0,customerLook(id,p,order),arrival?Date.now():0,-1,standingHeight(y)*1.04);
    }
    ctx.restore();
    if(t?.last && Date.now()-t.last.time<850){
      const [,tx,ty]=stations[2];ctx.save();ctx.translate(tx+(Date.now()-t.last.time)*.19,ty);
      drawServiceItem(ctx,id,order-1,2,7,ty);drawResident(ctx,52,0,customerLook(id,p,order-1),Date.now(),1,standingHeight(ty)*1.04);ctx.restore();
    }
  }
  if(b.model==="service" || id==="cookies" || id==="lemonade")return;
  const remaining=t?Math.max(0,(p.batch??b.batch)-(p.waste??0)-(t.gifts??0)-t.sold):(state.inventory[id]??0);
  const [,x,y]=stations[2];ctx.save();ctx.translate(x-43,y-78);
  ctx.fillStyle="#74533c";ctx.fillRect(-5,-26,93,31);
  for(let i=0;i<remaining;i++){
    const dx=i%10*8,dy=-20+Math.floor(i/10)*8;
    if(id==="plants"){ctx.fillStyle="#aa6545";ctx.fillRect(dx,dy,6,5);artOval(ctx,dx+4,dy-1,3,3,"#69a166");}
    else if(id==="crafts"){ctx.strokeStyle=shirts[i%shirts.length];ctx.lineWidth=2;ctx.beginPath();ctx.arc(dx+2,dy,3,0,Math.PI*2);ctx.stroke();}
    else {artOval(ctx,dx+3,dy,3.7,3,"#e5b672");ctx.fillStyle="#674239";ctx.fillRect(dx+2,dy,1.5,1.5);}
  }
  ctx.fillStyle="#293e38";ctx.fillRect(-5,6,102,17);ctx.fillStyle="#fff3d1";ctx.textAlign="left";ctx.font="bold 11px monospace";ctx.fillText(remaining+" "+b.unit,-1,19);ctx.restore();
}

const websiteBriefs=[
  {item:"cookie box", section:"Menu", action:"Reserve a box", price:6, stock:8, hold:3, opens:8, slug:"cookies"},
  {item:"book club ticket", section:"Events", action:"Book a seat", price:4, stock:12, hold:5, opens:9, slug:"book-club"},
  {item:"bike tune-up", section:"Repairs", action:"Book a repair", price:12, stock:6, hold:2, opens:10, slug:"tune-ups"}
];
const siteStages=["Plan the page","Connect the buttons","Test and launch"];
function websiteQuestions(job){
  const d=websiteBriefs[job.client],left=d.stock-d.hold;
  const pages=[
    [["Which page belongs in the main menu?",1,"Choose the page where a shopper would look for this offer.","Staff birthdays",d.section,"Photo archive"],
     ["A visitor has room for one line before the order button. Which line helps them decide?",2,"Think about what the visitor is buying and its cost.","Welcome to our website","Our logo",d.item+" · $"+d.price],
     ["Which button tells the visitor what happens next?",0,"Choose an action that fits this shop.",d.action,"See photos","Read our story"]],
    [["The menu opens /team. Which destination fixes it?",2,"Match the link to the offer in the client brief.","/team","/about","/"+d.slug],
     ["A customer presses “"+d.action+"” but lands back on the menu. Where should the button lead?",0,"The visitor already picked an item. What information comes next?","Reservation form","Home page","Opening hours"],
     ["The form always says “Booked,” even when the last spot is gone. Which rule fixes both cases?",1,"Test the rule once with a spot left and once with zero spots.","Always confirm, then check stock","If a spot is free, reserve and confirm. Otherwise, show sold out.","If sold out, confirm. Otherwise, show the menu."]],
    [["Order two at $"+d.price+" each. What should checkout show?",2,"Add the price of the two items.","$"+(d.price+2),"$"+(3*d.price),"$"+(2*d.price)],
     ["There were "+d.stock+" spots. Someone booked "+d.hold+". What should the availability counter show?",0,"Take the bookings away from the original number.",String(left),String(d.stock),String(d.stock+d.hold)],
     ["Now try booking "+(left+1)+" spots. What should the site do?",1,"Compare the request with the number still available.","Confirm the whole order","Show only "+left+" available and let me change it","Charge for the extra spot"]]
  ];
  if(job.fee===15000)pages[2].push(["Someone cancels a reservation for two spots. What should happen?",1,"Those spots can be booked again.","Remove two spots","Add two spots back","Close all bookings"]);
  return pages[job.stage];
}
function siteWorkshop(p,step,hint=""){
  const job=state.siteJob,d=websiteBriefs[job.client],name=clientFor("web").name;
  const brief="Our "+d.section.toLowerCase()+" page needs a "+d.item+" offer at $"+d.price+". Visitors should be able to reserve one and see confirmation.";
  const title="Shift "+(p.siteStage+1)+" of 3 · "+siteStages[p.siteStage];
  if(step===0){npc(title,name,brief+" "+["Sketch what a customer needs to see.","Follow the path a visitor takes to reserve.","Test an order and try to break the stock counter."][p.siteStage],stationView('web','brief')+'<button class="primary" data-site-brief="1">Take the brief</button>');return;}
  if(step===2 && p.siteStage===2 && !p.phonePassed){phoneTest(p);return;}
  if(step===2){npc(title,name,["Your plan is ready for my review.","The booking path works from start to finish.","Your checkout passed every test. Ready to launch?"][p.siteStage],stationView('web','code')+'<button class="primary" data-site-submit="1">'+["Show the plan","Demo the links","Launch and collect "+money(clientFor("web").budget)][p.siteStage]+'</button>');return;}
  const q=websiteQuestions(job)[job.solved];
  const offset=(job.client+job.solved+p.siteStage)%3;
  const choices=[offset,(offset+1)%3,(offset+2)%3].map(i=>'<button class="secondary" data-site-pick="'+i+'">'+q[i+3]+'</button>').join("");
  const completed=websiteQuestions(job).slice(0,job.solved).map(q=>q[q[1]+3]);
  const preview=p.siteStage===0?'<div class="plan"><small>Phone preview</small><h3>'+name+'</h3>'+[0,1,2].map((n)=>'<p>'+(completed[n]??["[ Page title ]","[ Offer ]","[ Button ]"][n])+'</p>').join("")+'</div>':p.siteStage===1?'<div class="plan"><small>Visitor path</small><p>'+["Home",...completed,"?"].join(" → ")+'</p></div>':'<div class="plan"><small>Test checkout</small><h3>'+d.item+' · $'+d.price+'</h3><p>'+completed.length+' of '+websiteQuestions(job).length+' tests passed</p></div>';
  npc(title,name,brief,stationView('web','code')+preview+'<p><strong>Check '+(job.solved+1)+' of '+websiteQuestions(job).length+' </strong> · '+q[0]+'</p>'+(hint?'<p role="status">Try again. '+hint+'</p>':'')+choices);
}
