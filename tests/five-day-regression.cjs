// Run from the project root: node tests/five-day-regression.cjs
process.chdir(require("node:path").join(__dirname,"../dist"));
const fs=require("fs"),vm=require("vm"),assert=require("node:assert/strict");
const buttons=[],els={},storage=new Map();let now=0,seed=1;const math=Object.create(Math);math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/2**32);
const el=id=>els[id]??=( {addEventListener(){},focus(){},close(){this.open=false},getContext(){return new Proxy({},{get:()=>()=>{}})}});
const doc={getElementById:el,querySelector:()=>el("q"),addEventListener(n,f){if(n==="click")buttons.push(f)}};
const env=vm.createContext({fetch:async()=>({ok:false}),setTimeout,clearTimeout,document:doc,window:el("window"),Math:math,Date:class extends Date{static now(){return now}},assert,log:console.log,seedIt:n=>seed=n,advanceMs:ms=>now+=ms,stepTime:()=>now+=4000,localStorage:{setItem:(k,v)=>storage.set(k,v),getItem:k=>storage.get(k)},clickD:(dataset,id='')=>{const b={dataset,id,closest:s=>s==="button"?b:null};buttons.forEach(f=>f({target:b}));}});
for(const [,f] of fs.readFileSync("index.html","utf8").matchAll(/src="([^"]+)" defer/g))vm.runInContext(fs.readFileSync(f,"utf8").replace(/startGame\(\);\s*resumeDay\(\);\s*$/,''),env);
vm.runInContext(`
let screen;render=()=>{};openTown=()=>byId("modal").close();showModal=s=>{screen=s;byId("modal").open=true};npc=(a,b,c,d)=>showModal(a+c+d);announce=()=>{};
function playPixelStack(job){
 const run=job.stack;
 assert(run);
 clickD({stack:"finish"});clickD({siteSubmit:"1"});
 assert.equal(employeeSite?job.step:state.work.web,1);
 const initial=pixelInterval(run);assert.equal(initial,6000);
 assert.equal(pixelInterval({elapsed:5999}),initial);
 run.elapsed=60000;assert(pixelInterval(run)<initial);
 for(let i=0;i<6;i++){
   run.grid[11]=[1,1,1,1,1,1,0,0];
   run.x=6;run.y=0;run.cells=pixelShapes[5];
   run.y=pixelLanding(run);assert.equal(lockPixels(run),1);
   if(i===3){clickD({stack:"finish"});assert.equal(employeeSite?job.step:state.work.web,1);}
 }
 assert.equal(run.rows,6);assert.equal(run.score,600);
 save();assert(load().pixelBest>=600);
 clickD({stack:"finish"});
}
function shapeCookies(){
 for(const [sweep,pos] of [[0,0],[.25,.25],[1,1],[1.25,.75],[2,0],[2.25,.25]])assert(Math.abs(rollingMarkerPosition(sweep*rollingBeatMs)-pos)<1e-8);
 assert.deepEqual([0,1,3,4,5].map(nextDoughMound),[0,1,2,0,1]);
 clickD({mini:"mixDough"});
 const p=employeeSite?state.jobsToday.cookies:state.plans.cookies;
 assert(screen.includes("ingredient-mixer"));clickD({mini:"workDough"});assert.equal(p.doughHits,undefined);
 advanceMs(2800);stationAction({id:"station0"});assert(screen.includes("ingredient-mixer"));
 advanceMs(50);stationAction({id:"station0"});assert(screen.includes("whisk-board"));
 advanceMs(10000);assert.equal(p.whiskStrokes,0);
 for(let n=0;n<17;n++)clickD({mini:"whisk"});
 assert.equal(whiskSession.level,100);advanceMs(1800);clickD({mini:"whisk"});
 assert.equal(whiskSession.greenSince,Date.now());assert.equal(p.doughHits,undefined);
 openTown();stationAction({id:"station0"});assert.equal(whiskSession.level,0);
 for(let n=0;n<17;n++)clickD({mini:"whisk"});
 advanceMs(1500);clickD({mini:"whisk"});advanceMs(499);updateWhisk(whiskSession,false);
 assert.equal(p.doughHits,undefined);advanceMs(1);updateWhisk(whiskSession,false);assert(screen.includes("dough-board"));
 advanceMs(497);clickD({rollSection:"2"});assert.equal(p.doughHits,0);
 advanceMs(250);clickD({rollSection:"2"});clickD({rollSection:"1"});assert.equal(p.rolledSections,4);assert.equal(p.doughHits,1);
 assert.equal((employeeSite?load().jobsToday.cookies:load().plans.cookies).doughHits,1);
 openTown();stationAction({id:"station0"});advanceMs(700);
 clickD({rollSection:"2"});assert.equal(p.rolledSections,4);const pressRoll=repeat=>byId("dough-board").onkeydown({key:" ",repeat,preventDefault(){}});
 pressRoll(true);assert.equal(p.rolledSections,4);pressRoll(false);assert.equal(p.rolledSections,5);advanceMs(1556);clickD({rollSection:"1"});assert.equal(p.rolledSections,7);advanceMs(700);
 if(hasCutterOrder(p)){
   const shape=requestedCookieShape(p);
   assert(screen.includes("Pick a cookie cutter"));clickD({mini:shape==="star"?"roundCutter":"starCutter"});clickD({mini:"workDough"});assert.equal(p.doughHits,2);
   clickD({mini:shape+"Cutter"});assert.equal(p.cookieShape,shape);advanceMs(700);
 }
 for(let i=2;i<5;i++){
   advanceMs(stampFillMs+stampTapMs-stampBeatPosition(Date.now()-doughSession.start));clickD({mini:"workDough"});assert.equal(p.doughHits,i);
   advanceMs(stampFillMs-1);clickD({mini:"workDough"});assert.equal(p.doughHits,i);
   advanceMs(i===3?stampTapMs:1);clickD({mini:"workDough"});assert.equal(p.doughHits,i+1);
 }
 assert.equal(p.doughHits,5);clickD({mini:"workDough"});assert.equal(p.doughHits,5);
 clickD({mini:"takeDoughTray"});assert.equal(employeeSite?p.step:state.work.cookies,1);
}
function playShift(id,client=false){
 selectBusiness(id,client);clickD({book:id});assert(state.plans[id],"book "+id);const p=state.plans[id];
 for(let guard=0;state.work[id]!==3 && guard<160;guard++){
  stepTime();const step=state.work[id]??0;if(pendingPickup(id)){visit({id:"phone"});clickD({takeOrder:id});}if(doorPickup(id)){visit({id:"exit"});stepTime();}stationAction({id:"station"+step});
  if(id==="dogs" && step===1 && !p.parkStop){
    const walk=p.dogWalk;
    assert(walk.course.length>=12);
    clickD({mini:"pauseTrail"});stationAction({id:"station1"});
    assert.equal(p.dogWalk,walk);
    for(const gate of walk.course){
      assert(!gate.hazards.includes(gate.bone));
      if(walk.point===walk.breakAt){
        assert(screen.includes("recall-track"));
        clickD({mini:"recallDog"});advanceMs(1200);assert.equal(recallLevel(Date.now()),0);
        for(let k=0;k<9;k++){advanceMs(110);clickD({mini:"recallDog"});}
        assert.equal(walk.recalled,walk.point);
        leashGame(p);
      }
      walk.lane=walk.point===0?gate.hazards[0]:gate.bone;
      tickPark(p,gate.at-walk.distance);
      if(walk.point===1)assert(walk.slow>0);
    }
    assert.equal(walk.bones,walk.course.length-1);
    tickPark(p,walk.end-walk.distance);
    assert.equal(load().plans.dogs.parkStop,1);assert.equal(state.work.dogs,1);
    assert(screen.includes("Water break"));clickD({mini:"waterDog"});advanceMs(1650);clickD({mini:"waterDog"});
    assert.equal(state.work.dogs,2);
  }
  if(id==="cookies" && step===1 && state.ovenReady)clickD({mini:"pull"});
  if(id==="lemonade" && step===2 && p.till && (!homeShift(id) || (waitingAtDoor()===id && p.parcelOrder!==p.till.orders)) && (p.cups??0)<orderSize(id,p)){
    const cups=orderSize(id,p);for(let i=p.cups??0;i<cups;i++)finishPour(p,100);
    assert.equal((screen.split('src="sprites/lemon-glass-full-v1.png"').slice(1)).length,cups);clickD({mini:"takeLemonade"});
  }
  if(id==="web" && p.siteStage===2 && step===2)for(const key of ["tryLink","fixLink","retest","confirmTest"])clickD({mini:key});
  if(!p.till){clickD({stockSize:id==="cookies"?"22":"30"});continue;}
  if(id==="lemonade" && homeShift(id) && step===0){
    for(let i=0;i<lemonSqueezeTarget(p);i++)clickD({mini:"squeezeLemon"});
  }
  if(id==="cookies" && step===0 && (state.work.cookies??0)===0)shapeCookies();
  if(id==="cookies" && step===2 && p.trayPlaced && p.till.sold<p.till.target){
    for(let i=0;i<orderSize(id,p);i++)clickD({cookieBag:"add"});
    clickD({cookieBag:"give"});
  }
  if(homeShift(id) && p.parcelOrder===p.till.orders)visit({id:"exit"});
  if(id==="dogs" && p.till.betweenWalks)clickD({},"next-dog");
  if(serviceWork[id])for(let j=0;j<3;j++)clickD({spot:String(j)});
  if(id==="web"){
    if(step===0)clickD({siteBrief:"1"});
    if(step===1){
      const job=client?state.siteJob:p;
      playPixelStack(job);
      assert.equal(state.work.web,2);
    }
    if(step===2)clickD({siteSubmit:"1"});
  }
 }
 assert.equal(state.work[id],3);if(waitingAfterSellout(id)){if(doorPickup(id))visit({id:"exit"});clickD({},"sold-out-reply");}
}
function order(k,dir,qty){
 const before=state.cash;clickD({trade:String(dir),symbol:k});byId("trade-quantity").value=String(qty);byId("trade-quantity").oninput();assert(!byId("confirm-trade").disabled);assert.equal(state.cash,before);byId("confirm-trade").onclick();assert.equal(state.cash,before-dir*qty*state.prices[k]);
}
state=newRun();resetAvatar();state.opened.web=true;(state.licenses??={}).web=true;state.foodToday="cooked";playShift("web",false);
const clientsByName=new Set(websiteClients.map(c=>c.name));
for(const name of [...Object.values(venues).map(v=>v.name),...Object.values(civicNames),...homes.map(h=>h.name),...districts.map(d=>d.name)])assert(clientsByName.has(name),name);
for(const [i,path] of [["food",["dogs","cookies","lemonade","cookies","lemonade"]],["client",["dogs","web","web","web","dogs"]],["investor",["dogs","cookies","dogs","yard","dogs"]]].entries()){
 const [name,ids]=path;seedIt(876+i);state=newRun();recordPrices();resetAvatar();deliverExpense();const rows=[];
 // Exercise returning owners whose equipment was purchased before training was introduced.
 for(const id of ids)if(kits[id]){state.opened[id]=true;(state.licenses??={})[id]=true;}
 for(const id of ids){
  forecastWindow();assert(!/customer|sales|cups|Cookies|Car washes|Bracelets|Herb plants/i.test(screen));assert(screen.includes("next two days"));
  const d=state.day;homeVisit({id:"paper"});assert(screen.includes("Main Street Daily"));assert(screen.includes("Three-day weather"));assert(screen.includes("Classifieds"));const index=paperMarketData();assert.equal(index.length,5);assert(index.every(p=>Number.isFinite(p.value)));assert(Math.abs(index.at(-1).value-100*["PIX","TRL","SUN"].reduce((n,k)=>n+state.prices[k]/stocks[k].price,0)/3)<0.00001);if(d>1 && state.log[0].marketClose.length)assert(screen.includes("Yesterday’s close"));
  if(d>1){clickD({},"get-food");homeVisit({id:"stove"});assert.equal(ownerLimit(),1);}
  if(name==="investor" && d===1){order("PIX",1,2);byId("bank-amount").value="100.00";clickD({bank:"deposit"});assert.equal(state.savings,10000);}
  if(name==="investor" && d===3)order("PIX",-1,1);
  if(kitchenTools[id] && kitchenConflict(id)){visit({id:"cupboard"});clickD({},"stow-tool");assert(!byId("modal").open);visit({id:"cupboard"});clickD({},"equip-"+id);}
  playShift(id,id==="web");
  if(kitchenTools[id]){visit({id:"cupboard"});clickD({},"stow-tool");assert.equal(counterTool(),null);assert(!byId("modal").open);state=load();assert.equal(counterTool(),null);}
  clickD({},"town-bed");if(state.day===d)clickD({},"sleep-without-study");assert.equal(state.day,d+1);const e=state.log[0];rows.push({day:d,shop:id,sales:e.businesses[0].sales,profit:e.businesses[0].profit,cash:e.cash,worth:e.worth,questions:(e.review?.length??0)+(receiptQuestion(e)?1:0),bill:e.home.surprise?.cost??0});
  const finance=dailyFinance(e);assert.equal(finance.sales-finance.costs,finance.profit);assert.equal(finance.startup+finance.daily+finance.unspecified,finance.costs);
  const learning=nightlyLearning(e),main=learning.split('<details class="extra-learning">')[0];
  assert.equal((main.match(/data-money-review=|data-quiz-day=/g)||[]).length,1);
  assert(!learning.includes('<details class="extra-learning" open'));
  if(id==="web"){
    const ps=e.businesses[0].projectSummary;
    assert.equal(ps.shifts,d-1);assert.equal(ps.costs,1150+(d-2)*750);assert.equal(ps.partial,false);
    if(d===4){assert.equal(ps.sales,10000);assert.equal(ps.profit,7350);assert(ps.complete);assert(screen.includes('Whole-project profit / loss'));assert(screen.includes('$73.50'));}
  }
  if(id==="cookies"||id==="lemonade"){
    const note=previousBatchNote(id),r=e.businesses[0];assert(note.includes('day '+d));assert(note.includes('sold '+r.sold));assert(note.includes('left over '+r.leftover));assert(note.includes('unfilled demand '));
  }
  state=load();assert.equal(state.day,d+1);
 }
 log(name+" "+JSON.stringify(rows));
}
`,env);

vm.runInContext(`
state=newRun();recordPrices();
const startCash=state.cash;
openingNote();assert(screen.includes('Skip tutorial'));
clickD({tutorial:'skipped'});
assert.equal(state.tutorial,'skipped');assert.equal(state.cash,startCash);assert.equal(state.day,1);assert.equal(state.foodToday,'packed');
state=load();screen='unchanged';openingNote();assert.equal(screen,'unchanged');
state.day=2;state.foodToday=null;screen='unchanged';openingNote();assert.equal(screen,'unchanged');
clickD({tutorial:'guided'});assert.equal(state.tutorial,'guided');assert(screen.includes('meals'));
state=newRun();recordPrices();clickD({tutorial:'guided'});assert(screen.includes('Meet Pip'));assert.equal(state.cash,startCash);
log('Tutorial choice, skip persistence, unchanged starting resources and guidance restoration passed.');
`,env);

vm.runInContext(`
state=newRun();recordPrices();resetAvatar();
const cash=state.cash;
assert(renderTown().includes('data-career="paper">Read the newspaper'));clickD({career:"paper"});assert(screen.includes("Help Wanted"));assert(screen.includes("Bakery helper"));assert(screen.includes("Bike wash helper"));
selectBusiness("cookies");clickD({book:"cookies"});assert(!state.plans.cookies);
clickD({},"kit-cookies");assert(!state.opened.cookies);
clickD({jobVisit:"cookies"});clickD({},"take-job");assert.equal(ownerCount(),1);
stationAction({id:"station0"});shapeCookies();stationAction({id:"station1"});advanceMs(7000);clickD({mini:"pull"});
assert.equal(state.jobsToday.cookies.step,0);assert.equal(state.cash,cash);assert(!state.jobsToday.cookies.oven);
stationAction({id:"station0"});shapeCookies();stationAction({id:"station1"});stepTime();stationAction({id:"station1"});clickD({mini:"pull"});
stationAction({id:"station2"});assert(state.jobsToday.cookies.trayPlaced);
for(const adjustment of [1,-1,0]){
 const qty=orderSize("cookies",state.jobsToday.cookies)+adjustment;
 stepTime();stationAction({id:"station2"});clickD({cookieBag:"give"});assert.equal(state.cash,cash);
 for(let i=0;i<qty;i++)clickD({cookieBag:"add"});
 state=load();clickD({cookieBag:"give"});
}
assert.equal(state.jobsToday.cookies.till.gifts,1);assert.equal(state.jobsToday.cookies.till.short,1);assert.equal(state.jobsToday.cookies.till.sold,8);
stationAction({id:"station2"});assert.equal(state.cash,cash+3000);assert.equal(skillLevel("baking"),1);
resetAvatar();clickD({},"town-bed");clickD({},"night-study");clickD({},"night-lesson-baking");
assert.equal(ownerCount(),1);clickD({nightAnswer:"no"});assert.equal(skillLevel("baking"),1);
state=load();clickD({},"town-bed");clickD({},"night-study");const nightCash=state.cash;
clickD({nightAnswer:"yes"});assert(screen.includes('study-night-room'));assert.equal(state.cash,nightCash);
clickD({nightAnswer:"yes"});assert.equal(skillLevel("baking"),2);assert(!nightStudyAvailable());assert.equal(ownerCount(),1);
byId("skip-study").onclick();assert.equal(state.log[0].businesses.length,0);assert(state.log[0].townActions.some(a=>a.amount===3000));
state=load();assert.equal(skillLevel("baking"),2);assert(!state.nightStudy);clickD({},"license-cookies");clickD({},"kit-cookies");assert(setupDue("cookies"));visit({id:"box-cookies"});assert(!setupDue("cookies"));const paid=state.cash;clickD({},"kit-cookies");assert.equal(state.cash,paid);
clickD({},"wake-note");state.foodToday="cooked";clickD({},"lesson-web");assert(!screen.includes("study-shift"));assert(screen.includes("data-study-answer"));assert.equal(ownerCount(),1);clickD({studyAnswer:"no"});assert(screen.includes("Try again"));assert(!screen.includes("study-shift"));assert.equal(skillLevel("web"),0);
state=load();clickD({studyAnswer:"yes"});assert(screen.includes("study-shift"));byId("skip-study").onclick();assert.equal(skillLevel("web"),1);assert(!skilled("web"));
closeDay();assert.equal(state.log[0].businesses[0].equipment,7800);assert.equal(state.log[0].businesses[0].profit,-9300);
clickD({},"wake-note");state.foodToday="cooked";clickD({},"lesson-web");clickD({studyAnswer:"yes"});assert(screen.includes("study-shift"));byId("skip-study").onclick();assert(!skilled("web"));closeDay();clickD({},"wake-note");state.foodToday="cooked";
clickD({},"lesson-web");clickD({studyAnswer:"yes"});byId("skip-study").onclick();assert(!skilled("web"));clickD({},"wake-note");clickD({},"town-bed");clickD({},"night-study");clickD({},"night-lesson-web");clickD({nightAnswer:"yes"});byId("skip-study").onclick();assert(skilled("web"));assert.equal(bookingFee("cookies"),businesses.cookies.fixed);
log("Paid employment, training, shift caps, startup expense and save recovery passed.");
`,env);

vm.runInContext(`
state=newRun();resetAvatar();recordPrices();state.cash=300000;const initial=state.cash;
for(const id of ["lemonade","crafts"]){
  clickD({},"kit-"+id);assert(!state.opened[id]);clickD({},"license-"+id);clickD({},"kit-"+id);
  assert(setupDue(id));selectBusiness(id);clickD({book:id});assert(!state.plans[id]);visit({id:"box-"+id});assert(!blockedStartup(id));
}
state.training={baking:2};clickD({},"license-cookies");clickD({},"kit-cookies");visit({id:"box-cookies"});
const small=dayDemand("cookies",250,false),v=worth();clickD({},"upgrade-cookies");assert.equal(tier("cookies"),2);assert.equal(worth(),v);assert.equal(dailyRent(),1200);assert(dayDemand("cookies",250,false)>small);
closeDay();assert.equal(state.log[0].businesses.find(r=>r.id==="cookies").rent,1200);
state=load();assert.equal(tier("cookies"),2);const pre=worth();clickD({},"upgrade-cookies");assert.equal(tier("cookies"),3);assert.equal(dailyRent(),0);assert.equal(worth(),pre);
assert.equal(jobListing("cookies"),"");closeDay();assert(!state.log[0].businesses.some(r=>r.rent));log("License, home installation, shop acquisition, idle rent and building ownership passed.");
`,env);
vm.runInContext(`
state=newRun();recordPrices();resetAvatar();clickD({},"license-car");state.training={tools:2};
clickD({},"kit-car");assert(!state.opened.car);
state.cash=80000;clickD({},"kit-car");assert.equal(state.cash,15000);
selectBusiness("car");staff="machine";clickD({book:"car"});assert.equal(state.plans.car.staff,"machine");assert.equal(ownerCount(),0);
const start=state.cash+state.plans.car.paid;closeDay();const r=state.log[0].businesses.find(r=>r.id==="car");
assert.equal(r.autoFee,800);assert.equal(r.wages,0);assert.equal(r.profit,r.sales-65000-1500-950-800-r.sold*160);assert.equal(state.cash,start+r.sales-950-800-r.sold*160);
log("Machine purchase, independent shift, cycle expense and automatic settlement passed.");
`,env);
vm.runInContext(`
for(const early of [true,false]){
 state=newRun();recordPrices();resetAvatar();state.opened={car:true};state.nextShopBill=1;deliverShopBill();save();
 const bill=state.shopBill,cash=state.cash;assert.equal(bill.id,"car");state=load();deliverShopBill();assert.equal(state.shopBill.name,bill.name);
 if(early){clickD({},"pay-shop-bill");clickD({},"pay-shop-bill");assert.equal(state.cash,cash-bill.cost);}
 closeDay();const row=state.log[0].businesses[0];assert.equal(row.incident.name,bill.name);assert.equal(row.profit,-bill.cost);assert.equal(state.cash,cash-bill.cost);
 assert(screen.includes(bill.name));
}
state=newRun();state.nextShopBill=1;deliverShopBill();assert(!state.shopBill);
assert.equal(Object.keys(shopIncidents).length,Object.keys(businesses).length);
log("Owned-business expense eligibility, save stability, early payment and bedtime accounting passed.");
`,env);
vm.runInContext(`
for(const t of [1,2,3]){
 state=newRun();recordPrices();resetAvatar();state.opened.cookies=true;state.premises={cookies:t};
 const names=incidentOptions("cookies").map(e=>e[0]);
 assert(names.includes("Replacement whisk"));
 assert.equal(names.includes("Display case repair"),t>=2);assert.equal(names.includes("Roof leak repair"),t===3);
 state.nextShopBill=1;deliverShopBill();assert.equal(state.shopBill.id,"cookies");
 const cost=state.shopBill.cost,rent=t===2?1200:0;closeDay();const r=state.log[0].businesses[0];
 assert.equal(r.profit,-cost-rent);assert.equal(r.rent,rent);
}
log("Home, rented shop and owned building all keep operating expenses; rent applies only at tier two.");
`,env);
vm.runInContext(`
for(const id of Object.keys(premises)){
 for(const [name,base] of shopIncidents[id]){
  assert.equal(incidentOptions(id,1).find(e=>e[0]===name)[1],base);
  assert.equal(incidentOptions(id,2).find(e=>e[0]===name)[1],Math.round(base*1.8));
  assert.equal(incidentOptions(id,3).find(e=>e[0]===name)[1],Math.round(base*2.6));
 }
}
assert.equal(repairRange("cookies",2),"$12.60 to $33.30");log("Tier prices and the pre-purchase repair range match actual bills.");
`,env);
vm.runInContext(`
for(const id of ["crafts","car","cookies","lemonade"]){
 state=newRun();resetAvatar();state.opened[id]=true;state.licenses={[id]:true};
 selectBusiness(id);clickD({book:id});const p=state.plans[id];
 stationAction({id:"station0"});
 if(id==="car"){for(const i of [2,0,1])clickD({mud:String(i)});assert.equal(state.work.car,1);continue;}
 if(homeShift(id)){answerOrder(id);clickD({takeOrder:id});stationAction({id:"station0"});}
 clickD({stockSize:"6"});
 if(id==="cookies")shapeCookies();
 if(id==="lemonade")for(let n=0;n<8;n++)clickD({mini:"squeezeLemon"});
 stationAction({id:"station1"});
 if(id==="crafts"){
   clickD({mini:"bead0"});clickD({mini:"tie"});assert.equal(state.work.crafts,1);
   clickD({mini:"undo"});for(const i of braceletPattern(p))clickD({mini:"bead"+i});
   clickD({mini:"tie"});assert.equal(state.work.crafts,2);
 }else if(id==="cookies"){
   clickD({mini:"pull"});assert.equal(state.work.cookies,1);assert.equal(state.ovenReady-Date.now(),3182);advanceMs(3182+2250);
   const before=state.cash,target=p.till.target;
   clickD({mini:"pull"});assert.equal(state.work.cookies,0);assert.equal(state.cash,before-384);
   assert.equal(p.till.target,target);assert(!state.ovenReady);assert(!p.trayPlaced);
   state=load();stationAction({id:"station0"});shapeCookies();assert.equal(state.cash,before-384);
   stationAction({id:"station1"});advanceMs(3182+2249);clickD({mini:"pull"});assert.equal(state.work.cookies,2);
   closeDay();const receipt=state.log[0].businesses[0];assert.equal(receipt.waste,6);
   assert.equal(receipt.replacementSpend,384);assert.equal(receipt.profit,-(receipt.operatingFee+768));
 }else{
   assert(!pendingPickup(id));assert(!doorPickup(id));assert(!pitcherOnTable(p));assert.equal(state.work[id],2);
   const brush=byId("town-map").getContext("2d"),drawRoom=apartmentScene(brush);let frames=0;
   for(const clock of [100,0]){
     drawRoom(brush,clock,[{depth:201,draw:()=>frames++}]);
   }
   assert.equal(frames,2,"The player renders after collecting ice with either motion setting");

   assert.equal(isoPick(404,115).id,"station0");assert.equal(isoPick(463,88).id,"station1");
   stationAction({id:"station2"});assert(pitcherOnTable(p));assert(pendingPickup(id));
   answerOrder(id);clickD({takeOrder:id});assert(doorPickup(id));visit({id:"exit"});stepTime();
   finishPour(p,52);assert.equal(p.fill,52);finishPour(p,118);assert.equal(p.waste,1);
   assert(p.till.target<=5);assert.equal(p.cups,1);
 }
}
log("Station mistakes, retries, clean spots, bead patterns and waste accounting passed.");
`,env);
vm.runInContext(`
state=newRun();resetAvatar();recordPrices();state.foodToday='cooked';state.training={baking:1};state.licenses={cookies:true};
clickD({},"home-bakery");assert(screen.includes("Study Baking Basics"));assert(!screen.includes("Buy business license"));
clickD({},"lesson-baking");clickD({studyAnswer:"yes"});assert(screen.includes("study-shift"));byId("skip-study").onclick();assert(screen.includes("Buy bowl, whisk and trays"));
clickD({},"kit-cookies");assert(screen.includes("Walk to the equipment box"));visit(boxes()[0]);
assert(screen.includes("shifts are full"));closeDay();clickD({},"wake-note");tab="town";state.foodToday="cooked";resetAvatar();
const idle=installedGear().find(p=>p.id==="gear-cookies");
visit(idle);assert(screen.includes("My home bakery"));assert(screen.includes("home-cookie-price"));assert(screen.includes("Open for cookie orders"));clickD({book:"cookies"});
assert.equal(insideHome,true);assert.equal(jobsite,"cookies");const table=places()[0];
assert.deepEqual([idle.x,idle.y],[table.x,table.y]);
for(const id of ["station0","station1","wish","phone"]){
 const spot=places().find(p=>p.id===id),[u,v]=spotAnchor(spot);
 assert.equal(isoPick(u,v-15).id,id);
}
assert(!pendingPickup("cookies"));clickD({takeOrder:"cookies"});assert.equal(state.plans.cookies.phoneOrder,undefined);
visit(table);assert(screen.includes("How much will you make"));clickD({stockSize:"6"});shapeCookies();
visit({id:"station1"});stepTime();clickD({mini:"pull"});assert(!pendingPickup("cookies"));
visit({id:"station2"});assert(pendingPickup("cookies"));
let voices=0,tones=0,stops=0;const originalFoley=playFoley;
playFoley=kind=>{if(kind==="customer-voice"){assert.equal(stops,2);voices++;return;}assert.equal(kind,"phone");tones++;return {disconnect(){stops++;}};};
phoneAudio={state:"running",currentTime:1};
ringForPickup();ringForPickup();assert.equal(tones,1);phoneAudio.currentTime+=6;ringForPickup();assert.equal(tones,2);assert.equal(stops,1);
visit({id:"phone"});assert(screen.includes("Accept pickup order"));assert.equal(phoneRinger,null);assert.equal(stops,2);answerOrder("cookies");assert.equal(voices,1);playFoley=originalFoley;clickD({takeOrder:"cookies"});assert(!pendingPickup("cookies"));
const homeOven=places().find(p=>p.id==="station1"),stove=homeSpots.find(p=>p.id==="stove");
assert.deepEqual([homeOven.x,homeOven.y,homeOven.prop],[stove.x,stove.y,"stove"]);
assert.equal(illustrationFor(homeOven)[0],illustrationFor(stove)[0]);
assert.equal(places().filter(p=>p.prop==="oven" || p.prop==="stove" || p.id==="stove").length,1);
for(const spot of places()){const [u,v]=spotAnchor(spot);assert.equal(isoPick(u,v-12)?.id,spot.id,"tap "+spot.id);}
assert.equal(doorVisitor(),"cookies");
const cashBefore=state.cash;
stepTime();visit({id:"station2"});clickD({cookieBag:"add"});assert(!state.plans.cookies.bag);
visit({id:"exit"});assert(insideHome);assert(!doorVisitor());stepTime();visit({id:"station2"});
const packedOrder=orderSize("cookies",state.plans.cookies)-1;
for(let i=0;i<packedOrder;i++)clickD({cookieBag:"add"});
clickD({cookieBag:"give"});assert.equal(state.cash,cashBefore);assert.equal(waitingAtDoor(),"cookies");
const orderBefore=state.plans.cookies.till.orders;state=load();
assert.equal(state.plans.cookies.parcelOrder,orderBefore);
visit({id:"exit"});assert.equal(state.cash,cashBefore+packedOrder*state.plans.cookies.price);assert.equal(state.plans.cookies.till.short,1);assert.equal(state.plans.cookies.till.orders,orderBefore+1);
const paidOnce=state.cash;visit({id:"exit"});assert.equal(state.cash,paidOnce);
log("Front door admission, pickup payment and shared kitchen stove passed.");
log("Licensed first-time owner reached home orders; table, oven, phone and wish list have distinct tap targets.");
`,env);
vm.runInContext(`
state=newRun();resetAvatar();recordPrices();visit(computerDesk);assert(screen.includes("Study a skill"));
homeVisit({id:"phone"});assert(!screen.includes("Work and study"));state.day=2;state.training={baking:1};state.licenses={cookies:true};finishLunch("delivered");
assert(screen.includes("My home bakery"));clickD({},"desk-baking");assert.equal(avatar.place.id,"computer");visit(avatar.place);assert(screen.includes("Certifications"));assert(!screen.includes(">Courses<"));clickD({certificate:"baking",mode:"day"});assert(screen.includes("Continue course"));clickD({},"lesson-baking");clickD({studyAnswer:"yes"});assert(screen.includes("study-shift"));byId("skip-study").onclick();assert(screen.includes("Buy bowl, whisk and trays"));
state.opened.design=true;state.licenses.design=true;selectBusiness("design");clickD({book:"design"});
assert(deskShift());visit(computerDesk);assert(screen.includes("Take the brief"));clickD({review:"yes"});assert.equal(state.work.design,1);
log("Day 2 bakery guidance, computer lessons, desk work and phone separation passed.");
`,env);

vm.runInContext(`
state=newRun();resetAvatar();state.day=2;state.foodToday=null;
const lunchCash=state.cash;clickD({},"order-food");stepTime();assert.equal(doorVisitor(),"lunch");
visit({id:"exit"});assert(insideHome && state.courierInside);assert(screen.includes("Collect my meals"));
openTown();visit({id:"exit"});clickD({},"receive-lunch");clickD({},"receive-lunch");
assert.equal(state.cash,lunchCash-deliveryCost);assert.equal(state.foodToday,"delivered");
assert(!doorVisitor());visit({id:"exit"});assert(!insideHome);
log("Lunch courier entered once, handed over lunch and left the door free for town.");
`,env);
vm.runInContext(`
state=newRun();resetAvatar();state.homeTier=2;
const apartmentTargets=[...places(),{id:"mixer",x:388,y:213}];
const realVisit=visit;let reached;
visit=p=>{reached=p.id;};
for(const start of apartmentTargets)for(const end of apartmentTargets){
  [avatar.x,avatar.y]=apartmentFloor(start.x,start.y);
  reached=null;walkTo(end.x,end.y,end);
  for(let i=0;i<520 && !reached;i++)stepAvatar(16);
  assert.equal(reached,end.id,"Apartment route "+start.id+" to "+end.id);
}
visit=realVisit;log("Walked between every apartment furnishing and the kitchen mixer.");
`,env);
vm.runInContext(`
state=newRun();resetAvatar();
const originalVisit=visit;let visited;
visit=p=>{visited=p.id;};
function checkLocation(){
  const all=places();
  for(const p of all){
    const [x,y,w,h]=p.box;
    assert.equal(locationPick(x+w/2,y+h/2)?.id,p.id,locationKey()+" hit area "+p.id);
  }
  for(const start of all)for(const p of all){
    [avatar.x,avatar.y]=locationFloor(start.x,start.y);visited=null;
    walkTo(p.x,p.y,p);for(let i=0;i<650 && !visited;i++)stepAvatar(16);
    assert.equal(visited,p.id,locationKey()+" walking from "+start.id+" to "+p.id);
  }
}
insideHome=false;
for(district=0;district<3;district++)checkLocation();
district=1;
for(const id of Object.keys(venues)){
 enterJob(id);checkLocation();
 if(id==="dogs"){state.work.dogs=1;state.plans.dogs={parkStop:1};checkLocation();delete state.plans.dogs;}
}
jobsite=null;
for(const id of Object.keys(civicNames)){openCivic(id);checkLocation();}
resetAvatar();extraRoom=true;for(const tier of [2,3]){state.homeTier=tier;checkLocation();}
visit=originalVisit;extraRoom=false;
log("Tap and walking routes passed in every district, jobsite, public stop and upgraded room.");
`,env);

vm.runInContext(`
for(const id of ["lemonade","crafts"]){
 state=newRun();resetAvatar();state.cash=100000;state.foodToday="cooked";
 state.opened={cookies:true,[id]:true};state.licenses={[id]:true,cookies:true};
 if(id==="lemonade"){visit({id:"cupboard"});clickD({},"stow-tool");assert(!byId("modal").open);visit({id:"cupboard"});clickD({},"equip-lemonade");}
 visit(installedGear().find(p=>p.id==="gear-"+id));
 assert.equal(selected,id);assert(screen.includes('data-book="'+id+'"'));
 clickD({book:id,atEquipment:"true"});assert.equal(jobsite,id);
 assert.equal(insideHome,true);assert(state.plans[id]);assert(!state.plans.cookies);
 if(id==="lemonade"){assert(screen.includes("Squeeze a batch"));clickD({stockSize:"6"});
   assert(screen.includes("Juice the lemons"));clickD({mini:"squeezeLemon"});
   assert.equal(load().plans.lemonade.lemonPresses,1);
   const paid=state.cash;stationAction({id:"station0"});assert.equal(state.cash,paid);
   for(let i=1;i<8;i++)clickD({mini:"squeezeLemon"});
   assert.equal(state.work.lemonade,1);assert.equal(paid,state.cash);
 }
 const cashBefore=state.cash;resetAvatar();visit(installedGear().find(p=>p.id==="gear-"+id));
 assert.equal(jobsite,id);assert.equal(state.cash,cashBefore);
 assert.equal(places().some(p=>p.id==="gear-cookies"),id==="crafts");
 if(id==="lemonade"){const cash=state.cash;clickD({},"stow-tool");assert.equal(counterTool(),id);assert.equal(state.cash,cash);}
}
log("Lemonade and bracelets opened and resumed from their own equipment.");
`,env);

vm.runInContext(`
for(const paid of [false,true]){
  state=newRun();recordPrices();state.opened.bike=true;resetAvatar();
  enterJob("bike",paid);
  if(paid)clickD({},"take-job");
  else state.plans.bike={staff:"owner",price:600,paid:0};
  const stage=()=>paid?bikeShift().step:(state.work.bike??0);
  const washes=paid?1:2;
  for(let order=0;order<washes;order++){
    stationAction({id:"station0"});assert(riderNeedsGreeting(bikeShift(),stage()));
    stationAction({id:"station2"});assert(screen.includes("Meet your rider"));
    if(!paid)bikeShift().till.target=2;
    clickD({bike:"greet"});assert(!riderNeedsGreeting(bikeShift(),stage()));
    stationAction({id:"station0"});assert(screen.includes("Fill the wash bucket"));assert(!screen.includes("Rear wheel"));
    const cash=state.cash;
    clickD({bike:"pump"});state=load();stationAction({id:"station0"});
    assert(screen.includes("1 of 3 pumps"));clickD({bike:"pump"});clickD({bike:"pump"});
    assert.equal(stage(),1);assert.equal(state.cash,cash-(paid?0:businesses.bike.cost));
    stationAction({id:"station1"});assert(screen.includes("Soap the bike"));assert.equal(screen.split("sprites/wash-"+riderBikeColor(customerLook("bike",bikeShift(),bikeShift().till?.orders??0))+"-v1.png").length-1,1);assert.equal((screen.match(/bike-dirt-spots\.png/g)||[]).length,3);
    assert.equal(washGround({},0),"");assert.equal(washGround({},1),"");
    assert(washGround({spots:1},1).includes("<circle"));
    assert(washGround({spots:7,rinsed:7},1).includes("wash-ground"));assert(!washGround({spots:7,rinsed:7},1).includes("<circle"));
    clickD({bike:"rinse0"});assert.equal(bikeShift().rinsed,undefined);
    for(let i=0;i<3;i++)clickD({bike:"soap"+i});
    assert(screen.includes("Rinse the bike"));clickD({bike:"rinse1"});state=load();
    stationAction({id:"station1"});assert.equal((screen.match(/wash-foam-(?:teal|coral|blue|plum|red|orange)\.png/g)||[]).length,2);
    const previousSound=gameSound,cues=[];gameSound=cue=>cues.push(cue);
    clickD({bike:"rinse0"});assert(!screen.includes("bike-glint"));
    clickD({bike:"rinse2"});assert(screen.includes("bike-glint"));
    clickD({bike:"rinse2"});stationAction({id:"station1"});
    assert(!screen.includes("bike-glint"));assert.deepEqual(cues.filter(c=>c==="bike-clean"),["bike-clean"]);gameSound=previousSound;
    assert(screen.includes("Bike is clean!"));clickD({bike:"ready"});
    assert.equal(stage(),2);stationAction({id:"station2"});clickD({bike:"return"});
    assert.equal(stage(),order===washes-1?3:0);
    assert.equal(leavingRider(bikeShift()).who,shoppers[order]);
    assert(!riderNeedsGreeting(bikeShift(),stage()));
    const handoffCash=state.cash;state=load();assert(leavingRider(bikeShift()));
    stepTime();assert(!leavingRider(bikeShift()));assert.equal(state.cash,handoffCash);
  }
}
log("Bike wash passed for a paid shift and two owner customers, including a saved bucket fill.");
`,env);

vm.runInContext(`
for(const paid of [false,true]){
  state=newRun();resetAvatar();state.opened.bike=true;
  enterJob("bike",paid);
  if(paid)clickD({},"take-job");
  else state.plans.bike={staff:"owner",price:600,paid:0};
  stationAction({id:"station2"});clickD({bike:"greet"});
  stationAction({id:"station0"});for(let i=0;i<3;i++)clickD({bike:"pump"});
  stationAction({id:"station1"});clickD({bike:"leave"});clickD({bike:"continue"});
  assert(screen.includes("Soap the bike"));assert.equal(screen.split("sprites/wash-"+riderBikeColor(customerLook("bike",bikeShift(),bikeShift().till?.orders??0))+"-v1.png").length-1,1);
  const before=state.cash;
  clickD({bike:"leave"});clickD({bike:"stop"});clickD({bike:"stop"});
  assert.equal(state.cash,before+(paid?933:0));
  state=load();assert(bikeShift().endedEarly);
  if(paid)assert(bikeShift().done);else{assert(shiftReady("bike",bikeShift()));assert.equal(bikeShift().till.sold,0);}
}
log("Ending a bike shift early keeps completed work, persists and pays only once.");
`,env);

vm.runInContext(`
state=newRun();resetAvatar();state.opened.bike=true;state.licenses={bike:true};state.shopPrices={bike:700};
selectBusiness("bike");const bikePlanner=renderBusiness();
assert(bikePlanner.includes('data-visit-owned="bike"'));assert(!bikePlanner.includes('data-book="bike"'));
assert(bikePlanner.indexOf('id="staff"')<bikePlanner.indexOf('id="price"'));
assert(bikePlanner.includes("<details><summary>Costs and estimated profit</summary>"));
const beforeVisit=state.cash;clickD({visitOwned:"bike"});assert.equal(state.cash,beforeVisit);assert(!state.plans.bike);
assert(screen.includes("Open for today"));clickD({accept:"bike"});clickD({accept:"bike"});
assert.equal(state.cash,beforeVisit-businesses.bike.fixed);assert.equal(state.plans.bike.price,700);
log("Planner visit is free. Opening an owned bike wash charges the daily fee once and uses the saved price.");
`,env);

vm.runInContext(`
state=newRun();resetAvatar();recordPrices();
for(const day of [4,5,6,7,13]){
  state.day=day;
  newspaperWindow();
  assert.equal(screen.includes("parade"),[4,5,6,13].includes(day));
}
state.day=6;
bikeWindow({till:{orders:0}},0);assert(screen.includes("We just rode"));
state.mayaWashDay=4;save();state=load();
bikeWindow({till:{orders:0}},0);assert(screen.includes("You washed my bike before"));
const rideResult={id:"bike",sold:5,unitPrice:600};
const paradeQuiz=receiptQuestion({day:6,businesses:[rideResult]});
assert.equal(Number(paradeQuiz.options[paradeQuiz.correct]),Math.ceil(WORKER_PAY/(600-businesses.bike.cost)));
assert(nightlyLearning({day:6,businesses:[rideResult]}).includes("After the parade"));
state.plans.cookies={price:businesses.cookies.standard,staff:"owner"};
clickD({batchPlan:"cookies",qty:"9"});state=load();
productionWindow("cookies");assert(screen.includes('data-stock-size="9"'));assert(screen.includes("Your plan"));
state.day++;productionWindow("cookies");assert(!screen.includes("Your plan"));
log("Weekly parade, returning rider, wage question and next-day batch plan passed.");
`,env);

vm.runInContext(`
state=newRun();resetAvatar();state.deck[0]=1;state.deck[1]=0;
state.tutorial="skipped";recordPrices();
scoreRequest="room-home-night";ambience={kind:"rain"};closeDay();
assert.equal(state.day,2);assert.equal(weatherFor(state.day).name,"Sunny");
state=load();assert.equal(state.bedtimeScene.weather,"Rainy");
resumeDay();assert(screen.includes("Start day 2"));
const cachedScore=changeScore,cachedBed=ambientBed,heard=[];
changeScore=key=>heard.push(key);ambientBed=key=>heard.push(key);
mixer={state:"running"};scoreRequest="";syncSound();
assert.deepEqual(heard,[null,"room-home-night","rain"]);
mixer=null;changeScore=cachedScore;ambientBed=cachedBed;
clickD({},"wake-note");assert.equal(load().bedtimeScene,undefined);
log("Rain and evening audio survive the receipt and reload until Start day.");
`,env);

vm.runInContext(`
state=newRun();resetAvatar();visit({id:"packing"});
for(const id of ["cookies","lemonade","crafts"])assert(screen.includes("table-"+id));
clickD({},"table-lemonade");assert(screen.includes("$24.00"));assert(screen.includes("license-lemonade"));
const tableCash=state.cash;clickD({},"license-lemonade");visit({id:"packing"});
assert(screen.includes("table-lemonade"));assert(screen.includes("table-cookies"));
assert.equal(state.cash,tableCash-permitFee);clickD({},"license-lemonade");assert.equal(state.cash,tableCash-permitFee);
`,env);

vm.runInContext(`
{
  state=newRun();resetAvatar();employeeSite=true;jobsite="cookies";
  const t={orders:0,sold:0,target:9,arrival:Date.now()},p={trayPlaced:true,till:t};
  const drawn=[],originalDraw=drawResident;
  drawResident=(_ctx,x,y,name,_step,facing)=>drawn.push({x,y,name,facing});
  function checkCustomer(expected,facing=1){
    drawn.length=0;drawBakeryCustomer({},p,2);
    assert.equal(drawn.length,1);assert.equal(drawn[0].name,expected);assert.equal(drawn[0].facing,facing);
  }
  checkCustomer("Maya");advanceMs(bakeryWalkMs);checkCustomer("Maya");
  assert.equal(drawn[0].x,bakeryCustomerSpot.x);assert(drawn[0].x<activeStations("cookies")[2][1]);
  t.orders=1;t.sold=3;t.last={time:Date.now()};t.arrival=Date.now();
  checkCustomer("Maya",-1);advanceMs(bakeryWalkMs-1);checkCustomer("Maya",-1);
  advanceMs(1);checkCustomer("Sam");assert(Date.now()<bakeryCounterReady(t));
  advanceMs(bakeryWalkMs);assert.equal(Date.now(),bakeryCounterReady(t));
  drawResident=originalDraw;
  const batch={batch:9,bag:4,till:{sold:3,orders:1,target:9}};
  assert.equal(cookiesOnTray(batch),2);
  assert.equal(cookiesForBag(batch)-batch.bag,1);
  const sale=settleCookieBag(batch,4);batch.till.sold+=sale.paid;batch.till.orders++;
  assert.equal(cookiesOnTray(batch),2);
  assert.equal(cookiesForBag(batch),2);
  doughGame({doughHits:0});assert(screen.includes('data-roll-section="2"'));
  ovenGame({oven:Date.now()});assert(screen.includes('<button id="oven-glass"'));
  log("Bakery draws one shopper per frame across the handoff and uses the equipment as the tap target.");
}
`,env);

vm.runInContext(`
state=newRun();const birthdayBatch={cookieShape:"star",birthdayOrder:true,batch:9,bag:3,till:{orders:0,sold:0,target:9}};
assert(settleCookieBag(birthdayBatch,3).reaction.includes("remembered the stars"));save();state=load();
kitchenCupboard();assert(screen.includes("Birthday Stars"));assert(cupboardSpot().length);
`,env);

vm.runInContext(`
state=newRun();seedIt(27);
const seenPeople=new Set(),seenShapes=new Set(),seenSizes=new Set();
for(let day=1;day<=24;day++){
  state.day=day;const previous=state.lastBakeryOrder,p={};
  pickBakeryOrders(p);const o=p.bakeryOrders;
  assert.equal(new Set(o.people).size,12);assert.notEqual(o.people[0],previous?.who);
  assert.notEqual(o.shape,previous?.shape);assert.notEqual(o.occasion,previous?.occasion);assert.equal(o.sizes.slice(0,3).reduce((a,b)=>a+b),9);
  const snapshot=JSON.stringify(o);pickBakeryOrders(p);assert.equal(JSON.stringify(p.bakeryOrders),snapshot);
  if(day>=3 && day<=5)assert(cookieShapes.slice(2).includes(o.shape));
  seenPeople.add(customerLook("cookies",p,0));seenShapes.add(requestedCookieShape(p));seenSizes.add(o.sizes[0]);
}
assert(seenPeople.size>=8);assert.equal(seenShapes.size,5);assert.equal(seenSizes.size,3);
log("Verified 24 bakery shifts with varied shoppers, quantities, cutter orders and stable retries.");
`,env);

vm.runInContext(`
state=newRun();state.jobsToday={cookies:{birthdayOrder:true,cookieShape:"star"}};save();state=load();
assert.equal(state.lastBakeryOrder.shape,"star");
state.day=2;state.jobsToday={cookies:{}};pickBakeryOrders(state.jobsToday.cookies);save();state=load();
assert.equal(requestedCookieShape(state.jobsToday.cookies),"round");
cookieCutters(state.jobsToday.cookies);assert(screen.includes("round cookies"));
for(const chosen of [undefined,"star"]){
  state=newRun();state.day=2;state.jobsToday={cookies:{birthdayOrder:true,cookieShape:chosen}};
  save();state=load();assert.equal(requestedCookieShape(state.jobsToday.cookies),chosen??"round");
}
`,env);

vm.runInContext(`
for(const lastShape of ["star","round"]){
  for(const owner of [false,true]){
    state=newRun();state.day=2;state.lastBakeryOrder={who:"Maya",shape:lastShape};
    const p={step:0,doughHits:2,staff:"owner",bakeryOrders:{shape:"star",people:["Maya"],occasion:"my birthday",sizes:[2,3,4]}};
    if(owner)state.plans.cookies=p;else state.jobsToday={cookies:p};
    save();state=load();employeeSite=!owner;jobsite="cookies";
    const batch=bakeryPlan();doughGame(batch);assert(screen.includes("Could you bake round cookies"));
    clickD({mini:"starCutter"});assert.equal(batch.cookieShape,undefined);
    clickD({mini:"roundCutter"});assert.equal(batch.cookieShape,"round");
    const fresh={};pickBakeryOrders(fresh);assert.equal(requestedCookieShape(fresh),"round");
  }
}
`,env);

vm.runInContext(`
state=newRun();resetAvatar();
assert.deepEqual(Object.keys(jobs).sort(),Object.keys(businesses).sort());
assert.deepEqual(Object.fromEntries(Object.entries(lessons).map(([key,course])=>[key,course.length])),{baking:2,web:4,tools:2,design:4,devices:3});
for(const id of Object.keys(jobs)){
 state=newRun();recordPrices();resetAvatar();clickD({career:"paper"});assert(screen.includes('data-job-visit="'+id+'"'));
 clickD({jobVisit:id});const before=state.cash;clickD({},"take-job");
 if(["car","devices"].includes(id)){
   assert(!state.jobsToday?.[id]);state.training={[jobs[id].skill]:lessons[jobs[id].skill].length};clickD({},"take-job");
 }
 assert(state.jobsToday[id]);assert.equal(state.cash,before);
}
for(const id of ["web","design"]){
 state=newRun();recordPrices();resetAvatar();
 for(let day=0;day<5;day++){
   state.foodToday="cooked";clickD({jobVisit:id});clickD({},"take-job");
   const agreed=day<4?jobs[id].rate/2:jobs[id].rate;
   assert.equal(jobRate(id),agreed);const before=state.cash;
   stationAction({id:"station0"});clickD(id==="web"?{siteBrief:"1"}:{review:"yes"});
   stationAction({id:"station1"});state=load();const shift=state.jobsToday[id];
   if(id==="web"){
     playPixelStack(shift);
   }else clickD({edit:projectCard(id,shift)[2]});
   assert.equal(shift.step,2);stationAction({id:"station2"});clickD(id==="web"?{siteSubmit:"1"}:{review:"yes"});
   assert.equal(shift.done,true);assert.equal(state.cash,before+agreed*2);
   finishPaidJob(id,shift);assert.equal(state.cash,before+agreed*2);assert.equal(jobRate(id),agreed);
   assert.equal(skillLevel(id),Math.min(day+1,4));closeDay();state=load();
 }
}
log("All 12 employers, course lengths, qualification gates and intern-to-full-pay transitions passed.");
`,env);

vm.runInContext(`
for(const paid of [false,true]){
  state=newRun();resetAvatar();state.foodToday="cooked";state.day=3;
  const shift={step:2,batch:9,price:200,staff:"owner",till:{orders:0,sold:0,target:paid?3:7,arrival:0}};
  if(paid)state.jobsToday={lemonade:shift};
  else{state.premises={lemonade:2};state.plans.lemonade=shift;state.work.lemonade=2;}
  enterJob("lemonade",paid);
  const table={id:"station2"};
  stationAction(table);stationAction(table);assert(!byId("modal").open);
  const residents=[],requests=[],prevDraw=drawResident,prevCall=speechCallout;
  drawResident=(ctx,x,y,name,walk)=>residents.push([name,x,walk]);
  speechCallout=(ctx,line)=>requests.push(line);
  advanceMs(900);drawCustomers({},"lemonade",2);
  assert.equal(residents[0][0],"Maya");assert(residents[0][2]>0);assert.equal(requests.length,0);
  advanceMs(900);drawCustomers({},"lemonade",2);assert(residents[1][1]<residents[0][1]);assert.equal(requests[0],"3 cups, please!");
  stationAction(table);assert(screen.includes("Cup 1 of 3"));
  for(let i=0;i<3;i++)finishPour(shift,100);
  clickD({mini:"takeLemonade"});
  if(paid)assert(shift.done);
  else{assert.equal(shift.till.sold,3);advanceMs(3600);drawCustomers({},"lemonade",2);assert.equal(residents.at(-1)[0],"Sam");assert.equal(requests.at(-1),"2 cups, please!");}
  drawResident=prevDraw;speechCallout=prevCall;
}
log("Picnic customers walk in, ask for the correct cups, and advance paid and owner shifts.");
`,env);

vm.runInContext(`
state=newRun();resetAvatar();state.foodToday="cooked";clickD({jobVisit:"lemonade"});clickD({},"take-job");
const startingCash=state.cash;
stationAction({id:"station0"});
for(let i=0;i<lemonSqueezeTarget(state.jobsToday.lemonade);i++)clickD({mini:"squeezeLemon"});
stationAction({id:"station1"});stationAction({id:"station2"});
for(const [i,size] of [3,2,4,1].entries()){
  stepTime();state=load();const p=state.jobsToday.lemonade;
  assert.equal(p.step,2);assert.equal(p.till.orders,i);assert.equal(state.cash,startingCash);
  stationAction({id:"station2"});assert(screen.includes("Cup 1 of "+size));
  for(let cup=0;cup<size;cup++)finishPour(p,118);
  clickD({mini:"takeLemonade"});assert.equal(p.till.orders,i+1);
}
assert(state.jobsToday.lemonade.done);assert.equal(state.cash,startingCash+jobs.lemonade.rate*2);
log("Four sunny opening-day customers served across reloads and spills, with one wage payout.");
`,env);

vm.runInContext(`
function checkEntry(id){
 visit(venueDoor(id).door);
 assert.equal(locationKey(),id);assert(!byId("modal").open);
 illustrations.set("loc-"+id,{});
 greetStoreVisitor(Date.now());advanceMs(699);greetStoreVisitor(Date.now());assert(!byId("modal").open);
 advanceMs(1);greetStoreVisitor(Date.now());assert(byId("modal").open);
}
for(const id of Object.keys(jobs)){
 state=newRun();resetAvatar();insideHome=false;
 checkEntry(id);
 const wage=screen.indexOf('data-job-visit="'+id+'"'),owner=screen.indexOf('data-owner-visit="'+id+'"');
 assert(wage>=0 && owner>wage,id+" door choices");assert(screen.includes("Start your own business"));
 assert(screen.indexOf('<details class="entry-cost">')>wage);assert(screen.indexOf("</summary>")<screen.indexOf("One-time startup cost"));
 if(id==="lemonade")assert(screen.includes("sunny day"));
 clickD({jobVisit:id});assert(employeeSite && jobsite===id);
 resetAvatar();insideHome=false;checkEntry(id);clickD({ownerVisit:id});assert(!employeeSite && jobsite===id);
}
log("All twelve business entrances offer wages first and ownership second.");
`,env);

vm.runInContext(`
state=newRun();resetAvatar();insideHome=false;checkEntry("car");
const cashAtDoor=state.cash;
for(const detail of ["$15.00","$650.00","$665.00","2 sessions","$9.50","$9.60","$684.10"])assert(screen.includes(detail),detail);
clickD({ownerVisit:"car"});assert(screen.includes("$665.00"));assert.equal(state.cash,cashAtDoor);
clickD({},"registerhome-car");assert(insideHome);assert.equal(selected,"car");assert.equal(state.cash,cashAtDoor);
clickD({},"license-car");assert.equal(state.cash,cashAtDoor-permitFee);assert(startupCosts("car").includes("Still to pay · $650.00"));
`,env);

vm.runInContext(`
state=newRun();resetAvatar();assert(renderTown().includes("Day 1, Morning"));assert.equal(ownerLimit(),2);
clickD({},"town-bed");assert(screen.includes("Prepare tomorrow’s meals"));clickD({},"pack-lunch");
state=load();assert.equal(state.day,2);assert.equal(state.foodToday,"packed");
clickD({},"wake-note");assert(renderTown().includes("Day 2, Morning"));assert.equal(ownerLimit(),2);
clickD({},"lesson-web");clickD({studyAnswer:"yes"});byId("skip-study").onclick();
assert(renderTown().includes("Day 2, Afternoon"));assert(!ownerBusy());
clickD({},"lesson-design");clickD({studyAnswer:"yes"});byId("skip-study").onclick();
assert(renderTown().includes("Day 2, Evening"));assert(ownerBusy());
clickD({},"town-bed");clickD({},"night-study");clickD({},"night-lesson-tools");
clickD({},"pack-lunch");assert.equal(state.day,2);
clickD({nightAnswer:"yes"});byId("skip-study").onclick();clickD({},"wake-note");
assert.equal(state.day,3);assert.equal(ownerLimit(),0);assert(renderTown().includes("Day 3, Morning"));
clickD({},"get-food");visit({id:"stove"});assert.equal(ownerLimit(),1);assert(renderTown().includes("Day 3, Afternoon"));
log("Packing lunch preserves two shifts, nightly study excludes packing, and morning cooking advances the time indicator.");
`,env);

vm.runInContext(`
state=newRun();resetAvatar();state.training={baking:2};
studyMenu();clickD({certificate:"baking",mode:"day"});assert(screen.includes("Certificate earned"));
clickD({catalog:"certificates",mode:"day"});assert(screen.includes('data-certificate="web"'));
nightStudyMenu();clickD({certificate:"web",mode:"night"});assert(screen.includes('id="night-lesson-web"'));clickD({},"night-lesson-web");assert(screen.includes("data-night-answer"));
`,env);
