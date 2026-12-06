"use strict";

const lessons={
  baking:[["A customer orders 12 cookies. Your recipe makes 6. How much dough do you mix?","Two batches","Six batches","Double each ingredient to make twelve cookies."]],
  web:[["Where should a bakery’s Order button take a visitor?","The order form","The photo gallery","The button should lead directly to the task."],["How do you check a booking page before launch?","Make a test booking and check the confirmation","Count its pictures","Try the full path a customer will take."]],
  tools:[["A bike frame still has loose grit. What comes before scrubbing?","Rinse away the grit","Polish the paint","Rinsing first keeps grit from scratching the finish."]],
  design:[["A poster has tiny event details. Which change helps readers?","Enlarge the date and place","Add a second border","Customers need to read where and when to go."]],
  devices:[["How do you check that a shop tablet uses the right printer?","Print a test label","Change its wallpaper","A test label checks the connection."]]
};
const courses={baking:"Baking basics",web:"Website building",tools:"Wash equipment",design:"Graphic design",devices:"Device setup"};
const kits={lemonade:"pitcher and folding stand",crafts:"loom and bead tools",plants:"pots and potting tools",cookies:"mixer and baking trays",shoes:"brush and drying rack",yard:"rake and yard cart",bike:"bucket and bicycle stand",car:"wash machine with automatic controls",web:"refurbished laptop and web tools",design:"drawing tablet and pen",devices:"diagnostic toolkit"};
const tradeSkills={cookies:"baking",web:"web",car:"tools",design:"design",devices:"devices"};
const jobs={
  cookies:{title:"Bakery helper",employer:"Fern & Flour Bakery",boss:"Fern",skill:"baking",rate:1500,steps:["Mix Fern’s dough at the mixing table.","Load the tray into the oven.","Take the baked tray to the customer counter."]},
  bike:{title:"Bike wash helper",employer:"Trailhead Cycle Wash",boss:"Trailhead crew",skill:"tools",rate:1400,steps:["Fill the bucket at the pump.","Scrub the frame at the bike stand.","Return the clean bike at rider pickup."]}
};
let employeeSite=false;
const skillLevel=key=>state.training?.[key]??0;
const skilled=id=>!tradeSkills[id] || skillLevel(tradeSkills[id])>=lessons[tradeSkills[id]].length;
const needsKit=id=>!!kits[id] && !state.opened[id] && !state.plans[id] && !(id==="web" && state.siteJob);
const careerSlots=()=>Object.keys(state.jobsToday??{}).length+(state.studyToday?.length??0);
function learn(key){
  (state.training??={})[key]=Math.min(lessons[key].length,skillLevel(key)+1);
}
function planner(){
  npc("What will you do today?","Home work table",shiftStatus()+" A job pays for your time. With your own business, you buy tools and keep what is left after costs. A lesson uses one shift.",
    '<button class="primary" data-career="paper">Read Help Wanted</button><button class="secondary" data-town-tab="business">Start or run a business</button><button class="secondary" data-career="study">Study a skill</button>');
}
function studyMenu(){
  const active=state.studyToday?.find(s=>!s.done);
  if(active){studyQuestion(active);return;}
  npc("Study at home","Home work table",shiftStatus()+" Each lesson takes one personal shift. Practice the skill, then answer a question.",
    Object.keys(courses).map(k=>actionButton(courses[k]+" · "+skillLevel(k)+"/"+lessons[k].length,"lesson-"+k,ownerBusy()||skillLevel(k)>=lessons[k].length)).join(""));
}
function studyQuestion(s,feedback=""){
  const q=lessons[s.key][s.level];
  npc(courses[s.key],"Home lesson "+(s.level+1),feedback+q[0],[q[1],q[2]].sort().map(a=>'<button class="secondary" data-study-answer="'+(a===q[1]?'yes':'no')+'">'+a+'</button>').join(""));
}
function equipmentPanel(id){
  const key=tradeSkills[id],cost=businesses[id].setup;
  return '<div class="plan"><h3>Start '+businesses[id].name+' from home</h3><p>Buy your '+kits[id]+' once for '+money(cost)+'. You keep it between shifts.</p>'+
    (key?'<p>'+courses[key]+': '+skillLevel(key)+' of '+lessons[key].length+' lessons. '+(Object.values(jobs).some(j=>j.skill===key)?'A paid training shift also counts.':'Study at the home work table.')+'</p>':'<p>No lessons required.</p>')+
    (!insideHome?actionButton("Go home to set up","career-home"):!skilled(id)?actionButton("Study at home","career-study"):actionButton("Buy equipment · "+money(cost),"kit-"+id,spendable()<cost))+
    (spendable()<cost?'<p>Save another '+money(cost-spendable())+' for this kit.</p>':'')+'</div>';
}
function jobListing(id){
  if(tier(id)>1)return "";
  const j=jobs[id],s=state.jobsToday?.[id];
  return '<article><small>'+j.employer+'</small><strong>'+j.title+'</strong><p>'+money(j.rate)+'/hour · 2 hours · '+money(2*j.rate)+' per shift. Learn '+courses[j.skill].toLowerCase()+'. Tools provided.</p><button class="secondary" data-job-visit="'+id+'">'+(s?.done?"Shift finished":s?"Return to work":"Visit employer")+'</button></article>';
}
function jobOffer(id){
  const j=jobs[id],s=state.jobsToday?.[id];
  npc(j.title,j.boss,s?.done?"You finished today’s shift and earned "+money(j.rate*2)+".":s?j.steps[s.step]:
    "I’ll pay "+money(j.rate)+" an hour for two hours. I supply the equipment and pay for materials. Finish three tasks to earn "+money(j.rate*2)+" and practice "+courses[j.skill].toLowerCase()+". "+shiftStatus(),
    s?"":!ownerLimit()?'<button class="primary" data-home-lunch="'+id+'">Go home for lunch</button>':actionButton("Take paid shift","take-job",ownerBusy()));
}
function jobStation(id,place){
  const j=jobs[id],s=state.jobsToday?.[id];
  if(!s || s.done){jobOffer(id);return;}
  if(place.id!=="station"+s.step){announce(j.steps[s.step]);return;}
  if(id==="cookies" && s.step===1){
    if(!s.oven){s.oven=Date.now()+3500;animateJob(id,1,"load");save();announce("Tray in the oven. Return when it’s baked.");return;}
    if(Date.now()<s.oven){announce("The tray is still baking.");return;}
  }
  animateJob(id,s.step,s.step===2?"handoff":"work");
  s.step++;
  if(s.step<3){save();openTown();announce(j.steps[s.step]);return;}
  s.done=true;learn(j.skill);recordTownAction(j.employer+" wages · 2 hours",j.rate*2);
  bookingEffect={amount:-j.rate*2,start:Date.now()};
  npc("Shift complete",j.boss,"You earned "+money(j.rate*2)+" for two hours. "+courses[j.skill]+" progress: "+skillLevel(j.skill)+"/"+lessons[j.skill].length+".",'<button class="primary" id="evening-home">Go home</button>');
}
document.addEventListener("click",e=>{
  const b=e.target.closest("button");if(!b||b.disabled)return;
  if(b.id==="find-jobs"){byId("paper-jobs")?.focus();return;}
  if(b.dataset.jobVisit && jobs[b.dataset.jobVisit] && tier(b.dataset.jobVisit)===1){enterJob(b.dataset.jobVisit,true);jobOffer(jobsite);return;}
  if(b.id==="career-home" || b.dataset.career==="planner"){resetAvatar();openTown();planner();return;}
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
    s.done=true;learn(s.key);state.townActions.push({label:"Studied "+courses[s.key]+" · 1 shift",amount:0});save();openTown();planner();return;
  }
  if(b.id?.startsWith("kit-")){
    const id=b.id.slice(4);if(!kits[id]||permitDue(id)||!needsKit(id)||!skilled(id)||spendable()<businesses[id].setup)return;
    state.opened[id]=true;(state.kitsToday??={})[id]=businesses[id].setup;
    state.cash-=businesses[id].setup;bookingEffect={amount:businesses[id].setup,start:Date.now()};
    if(premises[id]){(state.unpacked??={})[id]=true;save();resetAvatar();openTown();announce("Your equipment arrived. Tap the setup box or choose it under At home.");return;}
    save();openTownTab("business",id);announce("Your "+kits[id]+" is ready. Choose a shift when you want to work.");
  }
});
