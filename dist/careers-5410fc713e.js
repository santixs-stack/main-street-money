"use strict";

const lessons={
  baking:[["A customer orders 12 cookies. Your recipe makes 6. How much dough do you mix?","Two batches","Six batches","Double each ingredient to make twelve cookies."]],
  web:[["Where should a bakery’s Order button take a visitor?","The order form","The photo gallery","The button should lead directly to the task."],["How do you check a booking page before launch?","Make a test booking and check the confirmation","Count its pictures","Try the full path a customer will take."]],
  tools:[["A bike frame still has loose grit. What comes before scrubbing?","Rinse away the grit","Polish the paint","Rinsing first keeps grit from scratching the finish."]],
  design:[["A poster has tiny event details. Which change helps readers?","Enlarge the date and place","Add a second border","Customers need to read where and when to go."]],
  devices:[["How do you check that a shop tablet uses the right printer?","Print a test label","Change its wallpaper","A test label checks the connection."]]
};
const courses={baking:"Baking basics",web:"Website building",tools:"Wash equipment",design:"Graphic design",devices:"Device setup"};
const kits={lemonade:"countertop lemon squeezer and pitcher",crafts:"loom and bead tools",plants:"pots and potting tools",cookies:"bowl, whisk and baking trays",shoes:"brush and drying rack",yard:"rake and yard cart",bike:"bucket and bicycle stand",car:"wash machine with automatic controls",web:"refurbished laptop and web tools",design:"drawing tablet and pen",devices:"diagnostic toolkit"};
const tradeSkills={cookies:"baking",web:"web",car:"tools",design:"design",devices:"devices"};
const jobs={
  cookies:{title:"Bakery helper",employer:"Fern & Flour Bakery",boss:"Fern",skill:"baking",rate:1500,steps:["Mix Fern’s dough at the mixing table.","Load the tray into the oven.","Take the baked tray to the customer counter."]},
  bike:{title:"Bike wash helper",employer:"Trailhead Cycle Wash",boss:"Trailhead crew",skill:"tools",rate:1400,steps:["Fill the bucket at the pump.","Soap and rinse the bike at the stand.","Return the clean bike at rider pickup."]}
};
let employeeSite=false;
const skillLevel=key=>state.training?.[key]??0;
const skilled=id=>!tradeSkills[id] || skillLevel(tradeSkills[id])>=lessons[tradeSkills[id]].length;
const needsKit=id=>!!kits[id] && !state.opened[id] && !state.plans[id] && !(id==="web" && state.siteJob);
const careerSlots=()=>Object.keys(state.jobsToday??{}).length+(state.studyToday?.length??0);
function learn(key){
  (state.training??={})[key]=Math.min(lessons[key].length,skillLevel(key)+1);
}
function walkToComputer(studyBaking=false){
  if(!insideHome || extraRoom || jobsite)resetAvatar();
  openTown();walkTo(computerDesk.x,computerDesk.y,{...computerDesk,studyBaking});
}
function planner(){
  const ongoing=["web","design"].filter(id=>state.plans[id]?.staff==="owner" && (state.work[id]??0)<3);
  const resume=ongoing.map(id=>'<button class="primary" data-desk-work="'+id+'">Continue '+businesses[id].name+'</button>').join("");
  npc("What will you do today?","Computer desk",shiftStatus()+" A job pays for your time. With your own business, you buy tools and keep what is left after costs. A lesson uses one shift.",
    resume+'<button class="primary" data-career="paper">Read Help Wanted</button><button class="secondary" data-town-tab="business">Business planner</button><button class="secondary" data-career="study">Study a skill</button>');
}
function studyMenu(){
  const active=state.studyToday?.find(s=>!s.done);
  if(active){studyQuestion(active);return;}
  npc("Study at home","Computer desk",shiftStatus()+" Each lesson takes one personal shift. Answer the question, then spend the shift practicing at your desk.",
    Object.keys(courses).map(k=>actionButton(courses[k]+" · "+skillLevel(k)+"/"+lessons[k].length,"lesson-"+k,ownerBusy()||skillLevel(k)>=lessons[k].length)).join(""));
}
function showStudyShift(lesson){
  npc(courses[lesson.key],"Computer desk","Correct! You spend the shift practicing at your desk.",
    `<div class="study-shift" id="study-shift" role="img" aria-label="You sit at your desk taking notes as the clock advances.">
       <div class="study-clock"><i></i></div>
       <div class="study-furniture"><img class="study-desk" src="sprites/homedesk-v1.png" alt="">
       <img class="study-reader" src="sprites/hero3-v1.png" alt=""><i class="study-chair"></i></div>
       <div class="study-progress"></div>
     </div><button class="secondary" id="skip-study">Skip animation</button>`);
  const scene=byId("study-shift");
  const finish=()=>{
    if(!byId("modal").open || scene!==byId("study-shift"))return;
    openTown();
    if(lesson.key==="baking" && state.licenses?.cookies && tier("cookies")===1)homeBusiness("cookies");
    else planner();
  };
  const timer=setTimeout(finish,window.matchMedia?.("(prefers-reduced-motion: reduce)").matches?1000:4400);
  byId("skip-study").onclick=()=>{clearTimeout(timer);finish();};
}
function studyQuestion(s,feedback=""){
  const q=lessons[s.key][s.level];
  npc(courses[s.key],"Home lesson "+(s.level+1),feedback+q[0],'<div class="station-view" aria-hidden="true" style="--station-scene:url(sprites/apartment-v1.webp)"><img src="sprites/homedesk-v1.png" alt=""></div>'+[q[1],q[2]].sort().map(a=>'<button class="secondary" data-study-answer="'+(a===q[1]?'yes':'no')+'">'+a+'</button>').join(""));
}
function equipmentPanel(id){
  const key=tradeSkills[id],cost=businesses[id].setup;
  return '<div class="plan"><h3>Start '+businesses[id].name+' from home</h3><p>Buy your '+kits[id]+' once for '+money(cost)+'. You keep it between shifts.</p>'+
    (key?'<p>'+courses[key]+': '+skillLevel(key)+' of '+lessons[key].length+' lessons. '+(Object.values(jobs).some(j=>j.skill===key)?'A paid training shift also counts.':'Study at the computer desk.')+'</p>':'<p>No lessons required.</p>')+
    (!insideHome?actionButton("Go home to set up","career-home"):!skilled(id)?actionButton("Study at home","career-study"):actionButton("Buy equipment · "+money(cost),"kit-"+id,spendable()<cost))+
    (spendable()<cost?'<p>Save another '+money(cost-spendable())+' for this kit.</p>':'')+'</div>';
}
function jobListing(id){
  if(tier(id)>1)return "";
  const j=jobs[id],s=state.jobsToday?.[id];
  return '<article><small>'+j.employer+'</small><strong>'+j.title+'</strong><p>'+money(j.rate)+'/hour · 2 hours · '+money(2*j.rate)+' per shift. Learn '+courses[j.skill].toLowerCase()+'. Tools provided.</p><button class="secondary" data-job-visit="'+id+'">'+(s?.done?"Shift finished":s?"Return to work":"Visit employer")+'</button></article>';
}
function bakeryPlan(){return employeeSite?state.jobsToday?.cookies:state.plans.cookies;}
function cookiesForBag(p){
  const reserve=employeeSite?Math.max(0,2-p.till.orders):0;
  return Math.max(0,cookiesLeft(p)-reserve);
}
function packCookies(message=""){
  const p=bakeryPlan(),t=p?.till;
  if(!t || !cookieTrayOnCounter(p) || !orderSize("cookies",p))return;
  if(Date.now()<bakeryCounterReady(t)){announce("Your next customer is walking up.");return;}
  const who=customerLook("cookies",p,t.orders),qty=orderSize("cookies",p);
  const home=homeShift("cookies");
  {
    const packed=p.bag??0,onTray=cookiesOnTray(p),available=Math.max(0,cookiesForBag(p)-packed);
    const tray='<button class="cookie-tray" data-cookie-bag="add" style="--tray-columns:'+Math.max(4,Math.ceil(Math.sqrt(onTray*1.55)))+';--tray-rows:'+Math.max(2,Math.ceil(onTray/Math.max(4,Math.ceil(Math.sqrt(onTray*1.55)))))+'" aria-label="Take a cookie from the tray" '+(!available?'disabled':'')+'>'+('<i class="sample-cookie"></i>'.repeat(onTray))+'</button>';
    const bag='<button class="paper-bag" data-cookie-bag="remove" aria-label="Return one cookie to the tray" '+(!packed?'disabled':'')+'>'+(packed?'<img class="bag-star" src="sprites/'+cookieArt(p,"gold")+'-v1.png" alt="Cookie in the bag">':'')+'<strong>'+packed+'</strong></button>';
    showModal('<h2 id="dialog-title">Pack the order</h2><p>'+(who+"’s order")+' · '+qty+' '+(p.cookieShape && p.cookieShape!=='round'?p.cookieShape+'-shaped ':'round ')+(qty===1?'cookie':'cookies')+'</p><div class="packing-board" data-shape="'+(p.cookieShape??"round")+'">'+tray+bag+'</div><p aria-live="polite">'+'Tray: '+onTray+' · Bag: '+packed+'. '+(message || (!available && onTray?'These cookies are saved for the next customers.':'') || 'Tap the tray to add a cookie. Tap the bag to take one out.')+'</p><div class="actions"><button class="primary" data-cookie-bag="give">'+(home?'Close bag and carry it':'Hand bag to '+who)+'</button><button class="secondary" id="dismiss">Close</button></div>');

  }
}
function bakeryJobHint(s){
  return s.trayPlaced && !s.done?"Pack and hand over each order · "+s.till.orders+" of 3 customers served.":jobs.cookies.steps[s.step];
}
function jobOffer(id){
  const j=jobs[id],s=state.jobsToday?.[id];
  npc(j.title,j.boss,s?.done?"You finished today’s shift and earned "+money(s.earlyWage??j.rate*2)+".":s?(id==="cookies"?bakeryJobHint(s):j.steps[s.step]):
    "I’ll pay "+money(j.rate)+" an hour for two hours. I supply the equipment and pay for materials. Finish the shift to earn "+money(j.rate*2)+" and practice "+courses[j.skill].toLowerCase()+". "+shiftStatus(),
    s?"":!ownerLimit()?'<button class="primary" data-home-lunch="'+id+'">Go home for lunch</button>':actionButton("Take paid shift","take-job",ownerBusy()));
}
function jobStation(id,place){
  const j=jobs[id],s=state.jobsToday?.[id];
  if(!s || s.done){jobOffer(id);return;}
  if(place.id!=="station"+s.step){announce(j.steps[s.step]);return;}
  if(id==="bike"){bikeWindow(s,s.step);return;}
  if(id==="cookies" && s.step===0){doughGame(s);return;}
  if(id==="cookies" && s.step===1){
    if(!s.oven){s.oven=Date.now()+Math.round(ovenWarmupMs);animateJob(id,1,"load");save();}ovenGame(s);return;
  }
  if(id==="cookies" && s.step===2){
    if(s.trayPlaced){packCookies();return;}
    s.batch??=9;s.trayPlaced=true;s.till={orders:0,sold:0,target:s.batch,arrival:Date.now()};
    animateJob(id,2,"place");save();openTown();announce("Tray ready. Pack a bag for each of Fern’s three customers.");return;
  }
  animateJob(id,s.step,s.step===2?"handoff":"work");
  s.step++;
  if(s.step<3){save();openTown();announce(j.steps[s.step]);return;}
  finishPaidJob(id,s);
}
function finishPaidJob(id,s){
  if(s.done)return;
  const j=jobs[id];s.step=3;s.done=true;musicAccent("payday");learn(j.skill);recordTownAction(j.employer+" wages · 2 hours",j.rate*2);
  bookingEffect={amount:-j.rate*2,start:Date.now()};
  if(id==="bike"){openTown();return;}
  paidJobReceipt(id);
}
function paidJobReceipt(id){
  const reaction=state.jobsToday?.[id]?.till?.last?.reaction;
  const j=jobs[id];
  npc("Shift complete",j.boss,(reaction?reaction+" ":"")+"You earned "+money(j.rate*2)+" for two hours. "+courses[j.skill]+" progress: "+skillLevel(j.skill)+"/"+lessons[j.skill].length+".",'<button class="primary" id="evening-home">Go home</button>');
}
document.addEventListener("click",e=>{
  const b=e.target.closest("button");if(!b||b.disabled)return;
  if(jobsite==="cookies" && b.dataset.cookieBag){
    const p=bakeryPlan(),t=p?.till;
    if(!t || (homeShift("cookies") && p.admittedOrder!==t.orders) || !cookieTrayOnCounter(p)||t.sold>=t.target||Date.now()<bakeryCounterReady(t))return;
    if(homeShift("cookies") && p.parcelOrder===t.orders)return;
    const qty=orderSize("cookies",p);
    if(b.dataset.cookieBag==="add"){if((p.bag??0)<cookiesForBag(p))gameSound("cookie-drop");p.bag=Math.min(cookiesForBag(p),(p.bag??0)+1);save();packCookies();return;}
    if(b.dataset.cookieBag==="remove"){if(p.bag>0)gameSound("bag");p.bag=Math.max(0,(p.bag??0)-1);save();packCookies();return;}
    if(b.dataset.cookieBag==="back"){packCookies();return;}
    if(!["give","empty"].includes(b.dataset.cookieBag))return;
    if(!p.bag && b.dataset.cookieBag==="give"){
      npc("The bag is empty","Order slip","Hand it over empty? The customer will pay nothing.",'<button class="primary" data-cookie-bag="back">Keep packing</button><button class="secondary" data-cookie-bag="empty">Hand over empty bag</button>');return;
    }
    p.bag??=0;
    openTown();
    if(!employeeSite){finishOrder("cookies");return;}
    const {paid,reaction}=settleCookieBag(p,qty);
    animateJob("cookies",2,"handoff");gameSound("bag");t.sold+=paid;t.orders++;t.last={time:Date.now(),count:paid,reaction};t.arrival=Date.now();
    if(t.sold===t.target){finishPaidJob("cookies",p);return;}
    save();render();announce((reaction?reaction+" ":"")+"Order delivered. Fern keeps the sale. Your wage is paid after the shift.");return;
  }
  if(b.id==="desk-baking"){walkToComputer(true);return;}
  const remote=b.dataset.deskWork;
  if(insideHome && ["web","design"].includes(remote) && state.plans[remote]?.staff==="owner" && (state.work[remote]??0)<3){enterJob(remote,false,true);stationAction({id:"station"+(state.work[remote]??0)});return;}
  if(b.id==="find-jobs"){byId("paper-jobs")?.focus();return;}
  if(b.dataset.jobVisit && jobs[b.dataset.jobVisit] && tier(b.dataset.jobVisit)===1){enterJob(b.dataset.jobVisit,true);jobOffer(jobsite);return;}
  if(b.id==="career-home" || b.dataset.career==="planner"){walkToComputer();return;}
  if(b.dataset.career==="paper"){newspaperWindow();return;}
  if(!insideHome && b.id==="take-job" && employeeSite && jobs[jobsite] && !state.jobsToday?.[jobsite] && !ownerBusy()){
    (state.jobsToday??={})[jobsite]={step:0};save();openTown();announce(jobs[jobsite].steps[0]);return;
  }
  if(!insideHome)return;
  if(b.dataset.career==="study" || b.id==="career-study"){studyMenu();return;}
  if(b.id?.startsWith("lesson-")){
    const key=b.id.slice(7);
    if(!lessons[key] || ownerBusy() || state.studyToday?.some(s=>!s.done) || skillLevel(key)>=lessons[key].length)return;
    const s={key,level:skillLevel(key)};(state.studyToday??=[]).push(s);save();studyQuestion(s);return;
  }
  if(b.dataset.studyAnswer){
    const s=state.studyToday?.find(s=>!s.done);if(!s)return;
    if(b.dataset.studyAnswer!=="yes"){studyQuestion(s,"Try again. "+lessons[s.key][s.level][3]+" ");return;}
    s.done=true;learn(s.key);state.townActions.push({label:"Studied "+courses[s.key]+" · 1 shift",amount:0});save();showStudyShift(s);return;
  }
  if(b.id?.startsWith("kit-")){
    const id=b.id.slice(4);if(!kits[id]||permitDue(id)||!needsKit(id)||!skilled(id)||spendable()<businesses[id].setup)return;
    state.opened[id]=true;(state.kitsToday??={})[id]=businesses[id].setup;
    state.cash-=businesses[id].setup;bookingEffect={amount:businesses[id].setup,start:Date.now()};
    if(premises[id]){(state.unpacked??={})[id]=true;save();resetAvatar();openTown();homeBusiness(id);return;}
    save();openTownTab("business",id);announce("Your "+kits[id]+" is ready. Choose a shift when you want to work.");
  }
});
