"use strict";

const shoppers=["Maya","Sam","Jo","Ada","Eli","Riley","Noor","Lee"];
const bakeryShoppers=[...shoppers,"Luz","Inez","Kai","Theo"];
const bakeryOccasions=["my birthday","our class picnic","the book club","our soccer team","family game night","the garden club"];
function bakeryShuffle(items){
  const result=[...items];
  for(let i=result.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [result[i],result[j]]=[result[j],result[i]];
  }
  return result;
}
const cookieShapes=["round","star","heart","flower","moon"];
function nextCookieShape(previous){
  if(state.day===1)return "star";
  if(state.day===2)return "round";
  if(!state.cookieCuttersLeft?.length){
    const firstSet=state.cookieCuttersLeft==null;
    state.cookieCuttersLeft=bakeryShuffle(firstSet?cookieShapes.slice(2):cookieShapes);
    const deck=state.cookieCuttersLeft;
    if(deck.at(-1)===previous)[deck[0],deck[deck.length-1]]=[deck.at(-1),deck[0]];
  }
  return state.cookieCuttersLeft.pop();
}
function pickBakeryOrders(p){
  if(p.bakeryOrders || p.client)return;
  const people=bakeryShuffle(bakeryShoppers);
  const previous=state.lastBakeryOrder;
  if(people[0]===(previous?.who??"Maya"))[people[0],people[1]]=[people[1],people[0]];
  const occasion=bakeryShuffle(bakeryOccasions.filter(o=>o!==previous?.occasion))[0];
  const shape=nextCookieShape(previous?.shape);
  // The first three bags share the nine cookies in a paid shift.
  const sizes=bakeryShuffle([2,3,4]);
  for(let i=sizes.length;i<people.length;i++)sizes.push(1+Math.floor(Math.random()*4));
  p.bakeryOrders={people,occasion,shape,sizes};
  state.lastBakeryOrder={who:people[0],occasion,shape};
}
function requestedCookieShape(p){return p.bakeryOrders?.shape??p.legacyCutterShape??"star";}
function hasCutterOrder(p){return !!(p.bakeryOrders || p.birthdayOrder);}
const dogNames=["Pip","Maple","Bean","Scout"];
const shirts=["#527f99","#c66652","#748755","#967494","#bc9045","#50887d"];
const wishes={bike:{name:"Town bike",price:32000},tank:{name:"Bedroom fish tank",price:28000}};
const fairDay=()=>state.day%7===3;
function requestedUnits(id,price,client){
  const p=estimate(id,price,"owner",state.meal,client);
  return client?clientFor(id).units:Math.max(0,p.demand+localDemandChange(id,state.day));
}
function dayDemand(id,price,client){
  if (state.day===1 && id==="dogs" && !client && price===businesses.dogs.standard) return dogNames.length;
  const requested=requestedUnits(id,price,client);
  return client ? requested : Math.min(estimate(id,price,"owner").capacity,requested);
}
function waitingAfterSellout(id){
  if(id!=="cookies" && id!=="lemonade")return false;
  const plan=state.plans[id],capacity=plan?.batch??businesses[id].batch;
  return Boolean(plan?.till && !plan.till.answered && plan.till.sold+(plan.till.gifts??0)===capacity-(plan.waste??0) && requestedUnits(id,plan.price,false)>plan.till.sold+(plan.till.short??0));
}
function cookiesLeft(p){
  return Math.max(0,(p.batch??28)-(p.waste??0)-(p.till?.sold??0)-(p.till?.gifts??0));
}
function cookiesOnTray(p){
  return Math.max(0,cookiesLeft(p)-(p.bag??0));
}
function settleCookieBag(p,requested){
  const t=p.till,packed=p.bag??requested,paid=Math.min(requested,packed);
  const extra=packed-paid,missing=requested-paid;
  t.requestedTarget??=t.target;
  t.gifts=(t.gifts??0)+extra;
  t.short=(t.short??0)+missing;
  t.target=Math.min(t.requestedTarget-t.short,t.sold+cookiesLeft(p));
  delete p.bag;
  let reaction=extra?"“A free cookie! Thanks for the treat!”":missing && !paid?"“My bag is empty! Please take the whole order off my bill.”":missing?"“Oh, I ordered "+requested+" and only got "+paid+". Could you take the missing cookies off my bill?”":"";
  const birthday=p.bakeryOrders?p.bakeryOrders.occasion==="my birthday":p.birthdayOrder;
  if(!t.orders && birthday && p.cookieShape==="star" && paid===requested && !extra){
    reaction=customerLook("cookies",p,0)+": “You remembered the stars! These are perfect for my birthday.”";
    if(!state.birthdayRecipe){state.birthdayRecipe={day:state.day};reaction+=" Birthday Stars recipe card added to your kitchen cupboard.";}
  }
  return {paid,reaction};
}
function cookieFeedback(result){
  if(result.gifts || result.short)return "You sold "+result.sold+" cookies, gave away "+(result.gifts??0)+" and had "+result.leftover+" left. Customers only paid for cookies they ordered and received.";
  if(!result.sold && !result.leftover && result.equipment && !result.operatingFee)return "You bought the baking equipment. Your first selling shift is still ahead.";
  if(result.extraWanted)return "You sold every cookie. Customers wanted "+result.extraWanted+" more.";
  if(result.leftover)return "You sold "+result.sold+" cookies and had "+result.leftover+" left.";
  return "You sold all "+result.sold+" cookies.";
}
function beginCustomers(id){
  const plan=state.plans[id];
  if(!plan.till){
    plan.till={sold:0,orders:0,target:dayDemand(id,plan.price,plan.client),arrival:Date.now()};
    if(id==="cookies" && plan.till.target)pickBakeryOrders(plan);
    if(!plan.till.target && !(id==="cookies" && homeShift(id)))state.work[id]=3;
    save();
  }
  return plan.till;
}
function orderSize(id,plan){
  const t=plan.till;
  if(id==="cookies" && plan.bakeryOrders){
    const sizes=plan.bakeryOrders.sizes;return Math.min(sizes[t.orders%sizes.length],t.target-t.sold);
  }
  const requested=plan.client?t.target:businesses[id].model==="service"?1:[3,2,4,1][t.orders%4];
  return Math.min(requested,t.target-t.sold);
}
function dogName(){return dogNames[(state.plans.dogs?.till?.orders??0)%dogNames.length];}
const dogOwners=["Maya","Sam","Jo","Ada"];
function dogOwnerName(){
  const t=state.plans.dogs?.till;
  const index=t?.orders??0;
  return dogOwners[(t && (t.betweenWalks || t.sold===t.target) ? Math.max(0,index-1) : index)%dogOwners.length];
}
function walkReceipt(){
  const t=state.plans.dogs.till;
  const finished=dogNames[(t.orders-1)%dogNames.length];
  const remaining=t.target-t.sold;
  if (!remaining)musicAccent("last-walk");
  if (!remaining && state.day!==1){shiftSummary("dogs");return;}
  if (!remaining && state.day===1) {
    npc("Congrats! Your first workday is over.",dogOwnerName()+" · "+finished+"’s owner",
      "You walked "+t.sold+" dogs and earned "+money(t.sold*state.plans.dogs.price)+" in sales! Your last walk paid "+money(t.last.amount)+". Head home and walk to your bed to sleep and see today’s profit. You can check stocks first, too.",
      '<button class="primary" id="evening-home">Go home</button><button class="secondary" data-town-tab="market">Check stocks</button>');
    return;
  }
  const owner=dogOwnerName();
  const greeting=owner+" smiles as "+residents[owner][5]+(residents[owner][5]==="they"?" take ":" takes ")+finished+"’s leash. ";
  const invitation=remaining ? (t.orders===1 ? "There "+(remaining===1?"is one more dog":"are "+remaining+" more dogs")+" to walk. Let’s see how many we can walk today!" : "Ready for another walk?") : "That was the last walk today!";
  npc("Great job walking "+finished+"!",dogOwnerName()+" · "+finished+"’s owner",
    greeting+"You got "+money(t.last.amount)+" for this walk. "+invitation,
    remaining ? '<button class="primary" id="next-dog">Meet '+dogName()+'</button>' : "");
}
function finishOrder(id,atDoor=false){
  const plan=state.plans[id],t=plan.till;
  if(homeShift(id) && plan.admittedOrder!==t.orders)return;
  if(!homeShift(id) && Date.now()<t.arrival+850){announce("Your next customer is coming.");return;}
  let count=orderSize(id,plan);
  if(count<=0)return;
  if(homeShift(id)){
    if(!atDoor){gameSound("bag");plan.parcelOrder=t.orders;save();openTown();return;}
    if(!inApartment() || plan.parcelOrder!==t.orders)return;
    delete plan.parcelOrder;delete plan.greetedAt;
  }
  const cookie=id==="cookies"?settleCookieBag(plan,count):null;
  if(cookie)count=cookie.paid;
  const amount=id==="web" && plan.client ? clientFor("web").budget : count*plan.price;
  animateJob(id,2,"handoff");
  if(id==="bike")riderHandoff(plan);
  t.sold+=count;t.orders++;state.cash+=amount;
  t.last={amount,count,reaction:cookie?.reaction,time:Date.now()};t.arrival=Date.now();
  state.work[id]=t.sold===t.target?3:businesses[id].model==="service"?0:2;
  if(id==="dogs")t.betweenWalks=t.sold<t.target;
  delete plan.parkStop;
  save();render();
  actionMotion("sale","Customer paid");
  if(id==="dogs"){walkReceipt();return;}
  if(state.work[id]===3 && !waitingAfterSellout(id)){if(id!=="bike")shiftSummary(id);return;}
  announce((cookie?.reaction?cookie.reaction+" ":"")+count+" × "+money(plan.price)+" = "+money(amount)+". Paid into your wallet.");
}
const bakeryCustomerSpot={x:531,y:341};
const bakeryWalkMs=1700;
function bakeryArrival(t){
  return t.orders>0 && t.last?Math.max(t.arrival,t.last.time+bakeryWalkMs):t.arrival;
}
function bakeryCounterReady(t){
  return homeShift("cookies")?t.arrival+850:bakeryArrival(t)+bakeryWalkMs;
}
function drawBakeryCustomer(ctx,plan,step){
  const {x,y}=bakeryCustomerSpot;
  const t=plan.till,now=Date.now(),exit=sceneFixtures.cookies.exit;
  const leaving=t.orders>0 && t.last && now>=t.last.time && now<t.last.time+bakeryWalkMs;
  const elapsed=now-bakeryArrival(t);
  if(!leaving && (elapsed<0 || !((step===2 && cookieTrayOnCounter(plan) && t.sold<t.target) || (!employeeSite && waitingAfterSellout("cookies")))))return;
  const distance=leaving?(now-t.last.time)/bakeryWalkMs:1-Math.min(1,elapsed/bakeryWalkMs);
  const px=x+(exit[4]-x)*distance,py=y+(exit[5]-y)*distance;
  drawResident(ctx,px,py,customerLook("cookies",plan,t.orders-(leaving?1:0)),(leaving || distance>0)?walkTime(exit[4]-x,exit[5]-y)*(leaving?distance:1-distance):0,leaving?-1:1);
  if(leaving){
    const handY=py-standingHeight(py)*.36;
    stamp(ctx,"lunchbag",px-14,handY+14,18,21);
  }
}
const picnicWalkMs=1800;
function picnicArrival(t){
  return t.last?Math.max(t.arrival,t.last.time+picnicWalkMs):t.arrival;
}
function picnicHint(p){
  const who=customerLook("lemonade",p,p.till.orders),cups=orderSize("lemonade",p);
  if(p.till.last && Date.now()<p.till.last.time+picnicWalkMs)return "Order served! "+who+" is next.";
  if(Date.now()<picnicArrival(p.till)+picnicWalkMs)return who+" is walking to the picnic table.";
  return "Pour "+cups+(cups===1?" cup":" cups")+" for "+who+" at the picnic table.";
}
function drawPicnicCustomer(ctx,p,step,view){
  if(!p?.till || !pitcherOnTable(p))return;
  const t=p.till,now=Date.now();
  const leaving=t.last && now<t.last.time+picnicWalkMs;
  const soldOut=!employeeSite && waitingAfterSellout("lemonade");
  if(!leaving && !(step===2 && t.sold<t.target) && !soldOut)return;
  const elapsed=now-(leaving?t.last.time:picnicArrival(t));
  const travel=Math.max(0,Math.min(1,elapsed/picnicWalkMs));
  const distance=leaving?travel:1-travel;
  const x=765+100*distance,y=309+37*distance;
  const who=customerLook("lemonade",p,t.orders-(leaving?1:0));
  drawResident(ctx,x,y,who,travel<1?walkTime(100,37)*travel:0,leaving?1:-1,standingHeight(y));
  if(leaving){stamp(ctx,"lemon-glass-full",x+15,y-standingHeight(y)*.3,15,19);return;}
  if(travel===1){
    const cups=orderSize("lemonade",p);
    speechCallout(ctx,soldOut?"Any lemonade left?":cups===1?"One cup, please!":cups+" cups, please!",x,y-standingHeight(y)-8,view);
  }
}
function drawCustomers(ctx,id,step,view){
  if(id==="lemonade" && !inApartment()){
    drawPicnicCustomer(ctx,employeeSite?state.jobsToday?.lemonade:state.plans.lemonade,step,view);return;
  }
  if(homeShift(id) || (employeeSite && id!=="cookies") || id==="dogs" || serviceWork[id])return;
  const plan=id==="cookies"?bakeryPlan():state.plans[id],t=plan?.till;if(!t)return;
  const now=Date.now();
  if(id==="cookies"){drawBakeryCustomer(ctx,plan,step);return;}
  const station=activeStations(id)[2];
  const x=station[1]+34,y=station[2]+8;
  const arrival=Math.min(1,Math.max(0,(now-t.arrival)/850));
  ctx.save();
  const lastShopper=!employeeSite && waitingAfterSellout(id);
  if((step===2 && (id!=="cookies" || cookieTrayOnCounter(plan))) || lastShopper){
    const px=x+(1-arrival)*(homeShift(id)?-52:820-x),py=y+(1-arrival)*(homeShift(id)?16:336-y);
    drawResident(ctx,px,py,customerLook(id,plan,t.orders),arrival<1?walkTime(820-x,336-y)*arrival:0,-1);
    if(id==="car"){
      ctx.fillStyle=shirts[t.orders%shirts.length];ctx.fillRect(px-45,py+2,54,12);ctx.fillRect(px-35,py-6,28,10);
      ctx.fillStyle="#b8dfdf";ctx.fillRect(px-32,py-4,20,6);ctx.fillStyle="#334542";ctx.fillRect(px-38,py+12,8,6);ctx.fillRect(px-6,py+12,8,6);
    }

  }
  if(t.last && now-t.last.time<850){
    const leaving=(now-t.last.time)/850;
    drawResident(ctx,x+leaving*116,y+leaving*85,customerLook(id,plan,t.orders-1),walkTime(116,85)*leaving,1);
  }
  ctx.restore();
}
function drawPayment(ctx,id){
  if(employeeSite)return;
  const t=state.plans[id]?.till;if(!t)return;
  const now=Date.now();ctx.save();
  if(t.last && now-t.last.time<1700){
    const p=(now-t.last.time)/1700;const till=homeShift(id)?["Door",115,278]:activeStations(id)[2];
    ctx.globalAlpha=Math.min(1,(1-p)*3);ctx.font="bold 23px monospace";ctx.textAlign="center";ctx.lineWidth=5;ctx.strokeStyle="#193e32";ctx.fillStyle="#eeffac";
    const value="+"+money(t.last.amount),py=till[2]-60-p*36;ctx.strokeText(value,till[1],py);ctx.fillText(value,till[1],py);
  }
  ctx.restore();
}
function shiftCaption(id,step){
  const p=state.plans[id],t=p?.till;if(!t)return "";
  if(p.siteStage!=null)return "Website shift "+(p.siteStage+1)+" of 3 · "+(step===3?(p.siteStage===2?"Launched · "+money(t.last.amount)+" paid":"Saved · Return another day"):money(clientFor("web").budget)+" due at launch");
  const tally=t.sold+" / "+t.target+" "+businesses[id].unit+" · "+money(id==="web" && p.client && t.sold ? t.last.amount : t.sold*p.price)+" in sales";
  if(id==="cookies"){
    if(step===1 && p.helperReady)return "Lee is baking. Collect the tray at the oven when it is ready.";
    if(step===1 && state.ovenReady)return Date.now()<state.ovenReady?"Baking · "+Math.ceil((state.ovenReady-Date.now())/1000)+" seconds":"Pick up the baked tray at the oven.";
    if(step===1)return "Carry the dough to the oven to bake it.";
    if(step===2 && !cookieTrayOnCounter(p))return "Carry the baked tray to the customer counter and set it down.";
  }
  if(id==="dogs" && t.betweenWalks)return tally+" · Visit the leash gate when you want another walk.";
  if(waitingAfterSellout(id))return "Sold out · Talk to the last shopper at the counter.";
  if(step===3)return tally+" · Done for today";
  if(step===2 && id==="lemonade" && !homeShift(id))return pitcherOnTable(p)?tally+" · "+picnicHint(p):"Carry the iced pitcher to the picnic table.";
  if(step===2 && businesses[id].model!=="service")return tally+" · "+(id==="cookies" ? cookiesOnTray(p)+" cookies on tray · " : "")+"Hand over "+orderSize(id,p)+" at the counter";
  return tally;
}
function quickOffer(id){
  const employment=tier(id)===1?'<button class="secondary" data-job-visit="'+id+'">Work for wages · '+money(jobRate(id))+'/hour</button>':"";
  if(blockedStartup(id)){npc(businesses[id].name,"Starting a business","Register and set up at home first. Your equipment is a "+kits[id]+" kit.",'<button class="primary" data-town-business="'+id+'">See startup costs</button>'+employment);return;}
  if(!ownerLimit()){
    npc("Lunch before work",id==="cookies"?"Fern · baker":businesses[id].name,
      "Let’s get lunch ready first. Then come back and we’ll start your shift.",
      '<button class="primary" data-home-lunch="'+id+'">Go home for lunch</button>'+employment);return;
  }
  const b=businesses[id],price=shopPrice(id),plan=estimate(id,price,"owner");
  const canBook=!ownerBusy(id)&&spendable()>=plan.total;
  if(state.opened[id]){
    const fee=bookingFee(id);
    const reason=ownerBusy(id)?"Your personal shifts are full today.":spendable()<plan.total?"You need "+money(plan.total-spendable())+" more available to cover this shift.":"";
    npc("Open for today?",venues[id].name,"Pay "+money(fee)+" for "+dailyFeeNames[id].toLowerCase()+". Your price is "+money(price)+" per "+({bike:"wash",car:"wash",dogs:"walk",cookies:"cookie",lemonade:"cup"}[id]??"item")+". "+reason,
      (canBook?`<button class="primary" data-accept="${id}">Open for today · ${money(fee)}</button>`:"")+`<button class="secondary" data-town-business="${id}">Price and staffing</button>`+employment);return;
  }
  npc(id==="dogs"?"Will you walk "+dogName()+"?":id==="cookies"?"Bake with Fern":b.name,id==="dogs"?"Maya · Pip’s owner":id==="cookies"?"Fern · baker":"Customer request",
    "Customers pay "+money(price)+" per "+({dogs:"walk",cookies:"cookie",car:"wash"}[id]||"unit")+". Pay "+money(bookingFee(id))+" now for equipment and "+dailyFeeNames[id].toLowerCase()+". Keep up to "+money(plan.total-bookingFee(id))+" for supplies. "+shiftStatus()+(id==="yard" && plan.capacity===3?" Neighbors booked on the same route. You can fit a third yard.":""),
    (canBook?`<button class="primary" data-accept="${id}">Take this shift</button>`:"")+`<button class="secondary" data-town-business="${id}">Change price or staffing</button>`+(id==="web"?'<button class="secondary" data-town-tab="clients">Website client projects</button>':"")+employment);
}
function openingNote(){
  if(state.shopBill && !state.shopBill.seen){shopBillWindow();return;}
  if(state.tutorial==="pending"){tutorialChoice();return;}
  if(state.tutorial==="skipped" && state.day<=2){state.noteDay=state.day;save();return;}
  if(state.day>=3 && state.noteDay!==state.day && !state.foodToday){
    state.noteDay=state.day;save();morningAgenda();return;
  }
  if(state.day>1 && !ownerLimit()){lunchPlanner();return;}
  if(state.noteDay===state.day)return;
  state.noteDay=state.day;save();
  if(state.day>=3){morningAgenda();return;}
  if(state.expense && !state.expense.paid){expenseWindow();return;}
  const last=state.log[0]?.businesses?.find(b=>b.id==="cookies");
  const msg=state.day===1?"Welcome to your starter apartment! You packed lunch for your first shift. Pip needs a walk. You can start a dog-walking business, take a paid job, or study a skill at home.":
    (last?"Yesterday at the bakery: "+cookieFeedback(last)+" ":"")+
    (fairDay()?"The park fair is today! Eight extra cookies are in demand.":"Fern needs a baker and Pip needs a walk. Cook to take one shift, or order a $7 lunch to take both.");
  npc(fairDay()?"Park fair today":"A note at your door",state.day===1?"Maya · Pip’s owner":"Fern · baker",msg,
    `<button class="primary" data-venue="${state.day===1?"dogs":"cookies"}">${state.day===1?"Meet Pip":"Visit the bakery"}</button><button class="secondary" data-career="planner">Choose work or study</button>`);
}
function goalWindow(){
  const buttons=Object.entries(wishes).map(([id,v])=>state.rewards?.[id]?"":`<button class="secondary" data-wish="${id}">${state.wish===id?"Buy":"Save for"} ${v.name} · ${money(v.price)}</button>`).join("");
  const goal=wishes[state.wish];
  const progress=goal?" Your goal: "+goal.name+". "+money(Math.min(goal.price,Math.max(0,spendable())))+" of "+money(goal.price)+" ready.":"";
  npc("What are you saving for?","Bedroom wish list","A bike lets you travel faster. A fish tank brings fish to your room. Choose a goal, then buy it when you have enough spending money."+progress,buttons+'<button class="secondary" id="town-rentals">Explore town rentals</button>');
}
document.addEventListener("click",e=>{
  const b=e.target.closest("button");if(!b)return;
  if(b.dataset.homeLunch===jobsite && jobsite && !ownerLimit()){
    state.lunchStop={day:state.day,id:jobsite,employment:employeeSite};save();resetAvatar();openTown();lunchPlanner();return;
  }
  if(b.dataset.kitchenSpot && insideHome && !ownerLimit()){
    const spot=homeSpots.find(place=>place.id===b.dataset.kitchenSpot);
    if(spot){openTown();walkTo(spot.x,spot.y,spot);}return;
  }
  if(b.id==="evening-home"){resetAvatar();openTown();return;}
  if(b.id==="sold-out-reply" && waitingAfterSellout(jobsite) && !doorPickup(jobsite)){
    state.plans[jobsite].till.answered=true;save();openTown();shiftSummary(jobsite);return;
  }
  if(b.id==="next-dog" && jobsite==="dogs" && state.plans.dogs?.till?.betweenWalks){
    state.plans.dogs.till.betweenWalks=false;dogGreetingAt=Date.now();save();openTown();gameSound("happy-bark");announce(dogName()+" is waiting at the leash gate.");return;
  }
  const id=b.dataset.accept;
  if(id && !blockedStartup(id) && !employeeSite && id===jobsite && !state.plans[id] && !ownerBusy(id) && spendable()>=estimate(id,shopPrice(id),"owner").total){
    bookShift(id,{price:shopPrice(id),staff:"owner",client:false});openTown();announce(id==="bike"?"Greet the rider at pickup on the right.":"You’re open. Visit the first station.");return;
  }
  if(b.dataset.wish && wishes[b.dataset.wish]){
    const key=b.dataset.wish,v=wishes[key];if(state.rewards?.[key])return;
    if(state.wish===key){
      if(spendable()<v.price){announce("Save another "+money(v.price-spendable())+" to buy it.");return;}
      state.rewards??={};state.rewards[key]=true;delete state.wish;recordTownAction(v.name,-v.price);
    }else state.wish=key;
    save();openTown();
  }
});

function customerLook(id, plan, order) {
  if(id==="cookies" && plan.bakeryOrders){const people=plan.bakeryOrders.people;return people[order%people.length];}
  if (!plan.client) return shoppers[order % shoppers.length];
  return clientFor(id).name;
}

function drawBookingCost(ctx) {
  if (!bookingEffect) return;
  const progress = (Date.now() - bookingEffect.start) / 2200;
  if (progress >= 1) { bookingEffect = null; return; }
  ctx.save();
  ctx.globalAlpha = Math.min(1, (1-progress)*4);
  ctx.font = "bold 24px monospace";
  ctx.textAlign = "center";
  ctx.lineWidth = 5;
  ctx.strokeStyle = "#451823";
  ctx.fillStyle = bookingEffect.amount<0?"#a6f1ad":"#ff9290";
  const label = (bookingEffect.amount<0?"+":"−")+money(Math.abs(bookingEffect.amount));
  const x = Math.min(780,Math.max(52,avatar.x)), y = Math.max(27,avatar.y-standingHeight(avatar.y)-5-progress*24);
  ctx.strokeText(label,x,y);
  ctx.fillText(label,x,y);
  ctx.restore();
}
