"use strict";

const lessons={
  baking:[["A customer orders 12 cookies. Your recipe makes 6. How much dough do you mix?","Two batches","Six batches","Double each ingredient to make twelve cookies."],["One tray has thick and thin cookies. How can you help them finish together?", "Roll the dough to an even thickness", "Turn the heat higher", "Cookies of similar thickness bake at a similar pace."]],
  web:[["Where should a bakery’s Order button take a visitor?","The order form","The photo gallery","The button should lead directly to the task."],["How do you check a booking page before launch?","Make a test booking and check the confirmation","Count its pictures","Try the full path a customer will take."],["A menu fits a laptop but runs off a phone screen. What should you change?","Stack the menu items in one column on small screens","Make every word tiny","A single column keeps the menu readable on a phone."],["A customer taps Order twice. How many orders should your checkout create?", "One order", "Two orders", "Prevent duplicate submissions so the customer is charged once."]],
  tools:[["A bike frame still has loose grit. What comes before scrubbing?","Rinse away the grit","Polish the paint","Rinsing first keeps grit from scratching the finish."],["Your rinse nozzle still has soap in it. What should you do before the final rinse?", "Flush it until the water runs clear", "Add more soap", "Clear water rinses the soap off the finished wash."]],
  design:[["A poster has tiny event details. Which change helps readers?","Enlarge the date and place","Add a second border","Customers need to read where and when to go."],["A price is hard to read on a pale yellow sign. Which ink would help?","Dark navy","Pale cream","Dark ink makes the price easier to read against a light background."],["Before printing 50 flyers, what should you check?","One proof at its actual size","Only the file name","A printed proof lets you catch small text and clipped edges before buying a full run."],["A printer will trim the edges of your sign. Where should the price go?", "Inside the safe margin", "Right on the cut line", "A margin keeps important details on the finished sign."]],
  devices:[["How do you check that a shop tablet uses the right printer?","Print a test label","Change its wallpaper","A test label checks the connection."],["A shop tablet was set up on your account. What should you do before handing it over?","Switch to the shop’s account and test access","Leave your account signed in","The shop needs to manage its own apps and settings."],["A receipt printer works until the tablet restarts. What should you test?", "Print again after restarting the tablet", "Print twice before restarting", "Testing after a restart checks that the settings were saved."]]
};
const courses={baking:"Baking basics",web:"Website building",tools:"Wash equipment",design:"Graphic design",devices:"Device setup"};
const kits={lemonade:"countertop lemon squeezer and pitcher",crafts:"loom and bead tools",plants:"pots and potting tools",cookies:"bowl, whisk and baking trays",shoes:"brush and drying rack",yard:"rake and yard cart",bike:"bucket and bicycle stand",car:"wash machine with automatic controls",web:"refurbished laptop and web tools",design:"drawing tablet and pen",devices:"diagnostic toolkit"};
const tradeSkills={cookies:"baking",web:"web",car:"tools",design:"design",devices:"devices"};
const jobs={
  cookies:{title:"Bakery helper",employer:"Fern & Flour Bakery",boss:"Fern",skill:"baking",rate:1500,steps:["Mix Fern’s dough at the mixing table.","Load the tray into the oven.","Take the baked tray to the customer counter."]},
  bike:{title:"Bike wash helper",employer:"Trailhead Cycle Wash",boss:"Trailhead crew",skill:"tools",rate:1400,steps:["Fill the bucket at the pump.","Soap and rinse the bike at the stand.","Return the clean bike at rider pickup."]},
  lemonade:{title:"Lemonade cart helper",boss:"Noor · Sunbeam Lemon Cart",rate:1400,steps:["Squeeze the lemons for Noor’s pitcher at the citrus press.","Add ice to the pitcher at the cart.","Carry the iced pitcher to the picnic table."]},
  dogs:{title:"Dog walker",rate:1500},
  crafts:{title:"Bracelet maker",rate:1400},
  plants:{title:"Greenhouse assistant",rate:1500},
  yard:{title:"Yard crew helper",rate:1600},
  shoes:{title:"Sneaker care assistant",rate:1500},
  car:{title:"Car wash attendant",skill:"tools",rate:1700},
  web:{title:"Junior website builder",skill:"web",rate:2200},
  design:{title:"Print studio assistant",skill:"design",rate:1900},
  devices:{title:"Device setup technician",skill:"devices",rate:2000}
};
for(const [id,job] of Object.entries(jobs)){
  job.employer??=venues[id].name;
  job.boss??=job.employer;
  job.steps??=venues[id].stations.map(([name])=>"Work at the "+name.toLowerCase()+".");
}
function hasJobSkill(id){
  const skill=jobs[id].skill;
  return !skill || skillLevel(skill)>=lessons[skill].length || !!state.workExperience?.[id];
}
function internRole(id){return id==="web" || id==="design";}
function jobRate(id){
  return state.jobsToday?.[id]?.hourlyRate??(internRole(id) && !hasJobSkill(id)?jobs[id].rate/2:jobs[id].rate);
}
function jobTitle(id){
  return jobRate(id)<jobs[id].rate?courses[jobs[id].skill]+" intern":jobs[id].title;
}
function qualifiedForJob(id){
  return internRole(id) || id==="cookies" || id==="bike" || hasJobSkill(id);
}
function jobTerms(id){
  const skill=jobs[id].skill;
  if(internRole(id) && jobRate(id)<jobs[id].rate)return "Internship at half pay. Each completed shift or lesson counts toward full pay of "+money(jobs[id].rate)+"/hour ("+skillLevel(skill)+"/"+lessons[skill].length+" sessions).";
  if(id==="cookies" || id==="bike")return "Paid training in "+courses[skill].toLowerCase()+". Beginners welcome.";
  if(!skill)return "Entry level. Training provided.";
  return qualifiedForJob(id)?"You qualify for this shift.":"Requires "+courses[skill]+" ("+skillLevel(skill)+"/"+lessons[skill].length+" lessons) or a completed hands-on shift in this business.";
}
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
  npc("What will you do today?","Computer desk",shiftStatus()+" A job pays for your time. With your own business, you buy tools and keep what is left after costs. Daytime lessons use one shift. You can also study once for free at bedtime.",
    resume+'<button class="primary" data-career="paper">Read Help Wanted</button><button class="secondary" data-town-tab="business">Business planner</button><button class="secondary" data-career="study">Study a skill</button>');
}
const courseIcons={baking:"whisk-bowl",tools:"hose",web:"code",design:"swatches",devices:"intake"};
function studyScreen(title,body,night){
  showModal(`<section class="study-monitor ${night?"after-dark":""}"><header><span>Home computer</span><span>${night?"Night":"Day"} ${state.day}</span><button id="dismiss" aria-label="Close study window">×</button></header><div class="study-desktop"><h2 id="dialog-title">${title}</h2>${body}</div></section>`);
  byId("modal").scrollTop=0;
}
function courseCatalog(night=false,certificates=false){
  const mode=night?"night":"day";
  const cards=Object.entries(courses).map(([key,name])=>{
    const count=skillLevel(key),total=lessons[key].length,complete=count>=total;
    const button=certificates?`data-certificate="${key}" data-mode="${mode}"`:`id="${night?"night-":""}lesson-${key}" ${complete || (!night && ownerBusy())?"disabled":""}`;
    return `<button class="course-file" ${button}><img src="sprites/${courseIcons[key]}-v1.png" alt=""><span><strong>${name}</strong><small>${complete?"Certified":count+" of "+total+" sessions"}</small><progress value="${count}" max="${total}" aria-label="${name} progress"></progress></span></button>`;
  }).join("");
  const tabs=["Courses","Certifications"].map((label,i)=>`<button data-catalog="${i?"certificates":"courses"}" data-mode="${mode}" aria-pressed="${Boolean(i)===certificates}">${label}</button>`).join("");
  const hint=certificates?"Select a certification to see its requirements.":night?"Choose one free lesson before bed.":shiftStatus()+" Each lesson uses one shift.";
  studyScreen("Study at home",`<nav aria-label="Study menu">${tabs}</nav><p>${hint}</p><div class="course-grid">${cards}</div>${night?actionButton("Go to sleep","sleep-without-study"):""}`,night);
}
function studyMenu(){
  const active=state.studyToday?.find(s=>!s.done);
  if(active){studyQuestion(active);return;}
  courseCatalog();
}
function nightStudyAvailable(){
  return !state.bedtimeScene && !state.nightStudy?.done && Object.keys(courses).some(key=>skillLevel(key)<lessons[key].length);
}
function nightStudyMenu(){
  if(!nightStudyAvailable())return;
  if(state.nightStudy){studyQuestion(state.nightStudy);return;}
  courseCatalog(true);
}
function showStudyShift(lesson){
  npc(courses[lesson.key],"Computer desk",(lesson.night?"Correct! You practice by lamplight before bed.":"Correct! You spend the shift practicing at your desk.")+(skillLevel(lesson.key)>=lessons[lesson.key].length?" You earned your "+courses[lesson.key]+" certificate!":""),
    `<div class="study-shift${lesson.night?" study-night":""}" id="study-shift" role="img" aria-label="You sit at your desk taking notes as the clock advances.">
       ${lesson.night?'<canvas class="study-night-room" width="832" height="384" aria-hidden="true"></canvas>':""}
       <div class="study-clock"><i></i></div>
       <div class="study-furniture"><img class="study-desk" src="sprites/homedesk-v1.png" alt="">
       <img class="study-reader" src="sprites/hero3-v1.png" alt=""><i class="study-chair"></i></div>
       <div class="study-progress"></div>
     </div><button class="secondary" id="skip-study">Skip animation</button>`);
  const scene=byId("study-shift");
  if(lesson.night && scene.isConnected){
    const canvas=scene.querySelector("canvas"),ctx=canvas.getContext("2d"),room=new Image();
    room.onload=()=>{
      if(!canvas.isConnected)return;
      ctx.drawImage(room,0,0,832,384);paintNightWindow(ctx);
      ctx.fillStyle="rgba(25,32,65,.57)";ctx.fillRect(0,0,832,384);
    };
    room.src="sprites/apartment-v1.webp";
  }
  const finish=()=>{
    if(!byId("modal").open || scene!==byId("study-shift"))return;
    openTown();
    if(lesson.night){confirmSleep(false);return;}
    if(lesson.key==="baking" && state.licenses?.cookies && tier("cookies")===1)homeBusiness("cookies");
    else planner();
  };
  const timer=setTimeout(finish,window.matchMedia?.("(prefers-reduced-motion: reduce)").matches?1000:4400);
  byId("skip-study").onclick=()=>{clearTimeout(timer);finish();};
}
function studyQuestion(s,feedback=""){
  const q=lessons[s.key][s.level];
  const answers=[q[1],q[2]].sort().map(value=>`<button class="secondary" data-${s.night?"night":"study"}-answer="${value===q[1]?"yes":"no"}">${value}</button>`).join("");
  studyScreen(courses[s.key],`<p class="study-path">Lesson ${s.level+1} of ${lessons[s.key].length}</p><article class="study-exercise"><img src="sprites/${courseIcons[s.key]}-v1.png" alt=""><div>${feedback?'<p role="status">'+feedback+'</p>':""}<strong>${q[0]}</strong></div></article><div class="study-answers">${answers}</div>`,s.night);
}
function equipmentPanel(id){
  const key=tradeSkills[id],cost=businesses[id].setup;
  return '<div class="plan"><h3>Start '+businesses[id].name+' from home</h3><p>Buy your '+kits[id]+' once for '+money(cost)+'. You keep it between shifts.</p>'+
    (key?'<p>'+courses[key]+': '+skillLevel(key)+' of '+lessons[key].length+' lessons. '+(["cookies","bike","web","design"].some(id=>jobs[id].skill===key)?'A paid training shift also counts.':'Study at the computer desk.')+'</p>':'<p>No lessons required.</p>')+
    (!insideHome?actionButton("Go home to set up","career-home"):!skilled(id)?actionButton("Study at home","career-study"):actionButton("Buy equipment · "+money(cost),"kit-"+id,spendable()<cost))+
    (spendable()<cost?'<p>Save another '+money(cost-spendable())+' for this kit.</p>':'')+'</div>';
}
function jobListing(id){
  if(tier(id)>1)return "";
  const j=jobs[id],s=state.jobsToday?.[id];
  return '<article><small>'+j.employer+'</small><strong>'+jobTitle(id)+'</strong><p>'+money(jobRate(id))+'/hour · 2 hours · '+money(2*jobRate(id))+' per shift. '+jobTerms(id)+' Tools provided.</p><button class="secondary" data-job-visit="'+id+'">'+(s?.done?"Shift finished":s?"Return to work":"Visit employer")+'</button></article>';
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
  npc(jobTitle(id),j.boss,s?.done?"You finished today’s shift and earned "+money(s.earlyWage??jobRate(id)*2)+".":s?(id==="cookies"?bakeryJobHint(s):j.steps[s.step]):
    "I’ll pay "+money(jobRate(id))+" an hour for two hours. I supply the equipment and pay for materials. Finish the shift to earn "+money(jobRate(id)*2)+". "+jobTerms(id)+" "+shiftStatus(),
    s?"":!qualifiedForJob(id)?actionButton("Study at home","job-study"):!ownerLimit()?'<button class="primary" data-home-lunch="'+id+'">Go home to prepare meals</button>':actionButton("Take paid shift","take-job",ownerBusy()));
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
  if(id==="dogs" && s.step===1){if(s.parkStop)dogBowlGame();else leashGame(s);return;}
  if(id==="lemonade" && s.step===0){lemonSqueezeGame(s);return;}
  if(id==="lemonade" && s.step===2){picnicTable(s);return;}
  if(serviceWork[id] || workOrders[id]){taskWindow(id,s.step);return;}
  if(id==="crafts" && s.step===1){craftGame(s);return;}
  if(id==="web"){siteWorkshop(s,s.step);return;}
  advancePaidStation(id,s);
}
function advancePaidStation(id,s){
  if(s.done)return;
  animateJob(id,s.step,s.step===2?"handoff":"work");
  s.step++;
  if(s.step<3){save();openTown();announce(jobs[id].steps[s.step]);return;}
  finishPaidJob(id,s);
}
function finishPaidJob(id,s){
  if(s.done)return;
  const j=jobs[id],rate=s.hourlyRate??jobRate(id),wage=rate*2;
  s.step=3;s.done=true;s.hourlyRate=rate;musicAccent("payday");
  if(j.skill)learn(j.skill);
  if(!internRole(id) || skillLevel(j.skill)>=lessons[j.skill].length)(state.workExperience??={})[id]=true;
  recordTownAction(j.employer+(rate<j.rate?" intern":"")+" wages · 2 hours",wage);
  bookingEffect={amount:-wage,start:Date.now()};
  if(id==="bike"){openTown();return;}
  paidJobReceipt(id);
}
function paidJobReceipt(id){
  const reaction=state.jobsToday?.[id]?.till?.last?.reaction;
  const j=jobs[id];
  npc("Shift complete",j.boss,(reaction?reaction+" ":"")+"You earned "+money(jobRate(id)*2)+" for two hours."+(j.skill?" "+courses[j.skill]+" progress: "+skillLevel(j.skill)+"/"+lessons[j.skill].length+".":""),'<button class="primary" id="evening-home">Go home</button>');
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
  if(b.dataset.jobVisit && jobs[b.dataset.jobVisit]){enterJob(b.dataset.jobVisit,true);jobOffer(jobsite);return;}
  if(b.id==="job-study" && employeeSite){resetAvatar();studyMenu();return;}
  if(b.id==="career-home" || b.dataset.career==="planner"){walkToComputer();return;}
  if(b.dataset.career==="paper"){newspaperWindow();return;}
  if(!insideHome && b.id==="take-job" && employeeSite && jobs[jobsite] && qualifiedForJob(jobsite) && !state.jobsToday?.[jobsite] && !ownerBusy()){
    (state.jobsToday??={})[jobsite]={step:0,hourlyRate:jobRate(jobsite),...(!["cookies","bike"].includes(jobsite)?{batch:6,till:{orders:0,sold:0,target:3,arrival:0}}:{})};
    if(jobsite==="lemonade")prepareFirstLemonadeShift(state);
    save();openTown();announce(jobs[jobsite].steps[0]);return;
  }
  if(!insideHome)return;
  if(b.dataset.catalog){courseCatalog(b.dataset.mode==="night",b.dataset.catalog==="certificates");return;}
  if(b.dataset.certificate && Object.hasOwn(courses,b.dataset.certificate)){
    const key=b.dataset.certificate,night=b.dataset.mode==="night",level=skillLevel(key),total=lessons[key].length;
    const earned=level>=total;
    const action=earned?"":actionButton(level?"Continue course":"Start course",(night?"night-":"")+"lesson-"+key,!night && ownerBusy());
    studyScreen(courses[key],`<article class="study-diploma"><img src="sprites/${courseIcons[key]}-v1.png" alt=""><strong>${earned?"Certificate earned":"Certification requirements"}</strong><p>${level} of ${total} sessions completed.</p></article><div class="study-answers">${action}<button class="secondary" data-catalog="certificates" data-mode="${night?"night":"day"}">Back to certifications</button></div>`,night);return;
  }
  if(b.id==="night-study"){nightStudyMenu();return;}
  if(b.id?.startsWith("night-lesson-")){
    const key=b.id.slice("night-lesson-".length);
    if(!nightStudyAvailable() || state.nightStudy || !lessons[key] || skillLevel(key)>=lessons[key].length)return;
    state.nightStudy={key,level:skillLevel(key),night:true};save();studyQuestion(state.nightStudy);return;
  }
  if(b.dataset.career==="study" || b.id==="career-study"){studyMenu();return;}
  if(b.id?.startsWith("lesson-")){
    const key=b.id.slice(7);
    if(!lessons[key] || ownerBusy() || state.studyToday?.some(s=>!s.done) || skillLevel(key)>=lessons[key].length)return;
    const s={key,level:skillLevel(key)};(state.studyToday??=[]).push(s);save();studyQuestion(s);return;
  }
  if(b.dataset.studyAnswer || b.dataset.nightAnswer){
    const s=b.dataset.nightAnswer?state.nightStudy:state.studyToday?.find(s=>!s.done);
    if(!s || s.done || state.bedtimeScene)return;
    if(s.level!==skillLevel(s.key)){
      if(skillLevel(s.key)>=lessons[s.key].length){s.done=true;save();openTown();return;}
      s.level=skillLevel(s.key);save();studyQuestion(s);return;
    }
    if((b.dataset.studyAnswer??b.dataset.nightAnswer)!=="yes"){studyQuestion(s,"Try again. "+lessons[s.key][s.level][3]+" ");return;}
    s.done=true;learn(s.key);state.townActions.push({label:"Studied "+courses[s.key]+(s.night?" · free night lesson":" · 1 shift"),amount:0});save();showStudyShift(s);return;
  }
  if(b.id?.startsWith("kit-")){
    const id=b.id.slice(4);if(!kits[id]||permitDue(id)||!needsKit(id)||!skilled(id)||spendable()<businesses[id].setup)return;
    state.opened[id]=true;(state.kitsToday??={})[id]=businesses[id].setup;
    state.cash-=businesses[id].setup;bookingEffect={amount:businesses[id].setup,start:Date.now()};
    if(premises[id]){(state.unpacked??={})[id]=true;save();resetAvatar();openTown();homeBusiness(id);return;}
    save();openTownTab("business",id);announce("Your "+kits[id]+" is ready. Choose a shift when you want to work.");
  }
});
