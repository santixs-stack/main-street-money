"use strict";
const stationButton=(key,label)=>'<button class="secondary" data-mini="'+key+'">'+label+'</button>';
function stationScene(id){
  return (homeShift(id) && inApartment())?"sprites/apartment-v1.webp":"scenes/"+id+".webp";
}
function stationView(id,prop){
  return '<div aria-hidden="true" class="station-view" style="--station-scene:url('+stationScene(id)+')"><img src="sprites/'+prop+'-v1.png" alt=""></div>';
}
function loseStock(p,count){
  p.waste=(p.waste??0)+count;
  p.till.target=Math.max(p.till.sold,Math.min(p.till.target,p.batch-p.waste));
}
function ovenGame(p){
  const ready=employeeSite?p.oven:state.ovenReady;
  npc("Watch the cookie edges","Oven window","Pull the tray when the edges match the golden sample. If they’re pale, keep baking.",
    '<div class="oven-samples station-oven"><span><i class="sample-cookie"></i>Golden sample</span><span><i class="sample-cookie" id="live-cookie"></i><b id="bake-state"></b></span></div>'+stationButton("pull","Pull the tray"));
  const live=byId("live-cookie");
  function paint(){
    if(!live?.isConnected||!byId("modal").open)return;
    const age=Date.now()-ready,stage=age<0?0:age<3300?1:2;
    live.style.backgroundImage="url(sprites/bake-"+["pale","gold","dark"][stage]+"-v1.png)";
    byId("bake-state").textContent=["Pale edges","Golden edges","Dark edges"][stage];requestAnimationFrame(paint);
  }
  paint();
}
const beads=["Red ●","Blue ◆","Gold ★"];
function braceletPattern(p){
  const first=(state.day+p.batch)%3;
  return [first,(first+1)%3,first,(first+2)%3];
}
function beadCord(beadIds){
  return '<div class="bead-cord" aria-hidden="true">'+beadIds.map(i=>'<i class="thread-bead bead-'+i+'"></i>').join("")+'</div>';
}
function craftGame(p){
  const pattern=braceletPattern(p);
  npc("String a sample bracelet","Craft table","Follow this sketch for today’s batch.",
    stationView('crafts','beads')+'<div class="work-sample"><b>Sketch</b> '+pattern.map(i=>beads[i]).join(" · ")+beadCord(pattern)+'<b>Your cord</b> '+((p.beads??[]).map(i=>beads[i]).join(" · ")||"Empty")+beadCord(p.beads??[])+'</div>'+beads.map((b,i)=>stationButton("bead"+i,b)).join("")+stationButton("undo","Slide last bead off")+stationButton("tie","Tie bracelet"));
}
const walkCues=[
  ["Pip lowers his nose to sniff a stump.","Give him slack","Walk on","Pip looks back at you."],
  ["Maple stops at a noisy bike and looks worried.","Pause beside Maple","Keep moving","Maple relaxes and looks back."],
  ["Bean leans toward a squirrel across the path.","Guide Bean away","Follow the squirrel","Bean turns toward you."],
  ["Scout stops to sniff the grass.","Give him slack","Hurry across","Scout looks back at you."]
];
function leashGame(p){
  const i=p.till.orders%4,c=walkCues[i];
  npc("At the fork",dogName(),p.leashReady?c[3]+" The path to the bowl is clear.":c[0],
    stationView("dogs","dog"+i)+(p.leashReady?stationButton("walk","Walk to the water bowl"):(i%2?[stationButton("retry",c[2]),stationButton("calm",c[1])]:[stationButton("calm",c[1]),stationButton("retry",c[2])]).join("")));
}
const dirtTargets=[[28,54],[51,35],[74,57]];
function washGame(p){
  const left=dirtTargets.map(([x,y],i)=>p.cleanMask&(1<<i)?"":'<button class="mud" style="left:'+x+'%;top:'+y+'%" data-mud="'+i+'" aria-label="Spray mud spot '+(i+1)+'">●</button>').join("");
  npc("Spray the mud","Wash bay","Sweep your finger across the mud marks, or tap each one.",
    '<div id="wash-board" class="wash-board"><canvas id="wash-picture" width="340" height="108"></canvas>'+left+'</div>');
  const board=byId("wash-board");if(!board?.isConnected)return;
  const ctx=byId("wash-picture").getContext("2d");ctx.translate(170,101);ctx.scale(2.6,2.6);workItem(ctx,"car",p.till.orders,0,0);
  function spray(e){
    if(e.type==="pointermove"&&!e.buttons)return;
    const hit=document.elementFromPoint(e.clientX,e.clientY)?.closest("[data-mud]");
    if(hit && board.contains(hit))hit.click();
  }
  board.onpointermove=spray;board.onpointerdown=spray;
}
function phoneTest(p){
  const d=websiteBriefs[state.siteJob.client],phase=p.testPhase??0;
  const views=[
    [d.item+" · $"+d.price,stationButton("tryLink",d.action)],
    ["Photo gallery. Your customer wanted to book. Which page should this button open?",stationButton("badLink","Opening hours")+stationButton("fixLink","Reservation form")],
    ["Link saved. Start again as the customer.",stationButton("retest",d.action)],
    ["Reservation form · 1 "+d.item+" · $"+d.price,stationButton("confirmTest","Submit test reservation")]
  ];
  npc("Test the booking button",clientFor("web").name,views[phase][0],stationView("web","phone")+views[phase][1]);
}
function pourGame(p){
  const qty=orderSize("lemonade",p);
  npc("Pour the order",customerLook("lemonade",p,p.till.orders),"Hold to pour. Release at the line. You can top up a short pour. Cups filled: "+(p.cups??0)+" of "+qty+".",
    '<div class="pour-scene"><img class="pour-pitcher" src="sprites/lemon-pitcher-full-v1.png" alt=""><div class="pour-stream"></div><div class="pour-glass"><div class="pour-liquid"><div id="juice"></div></div><span>Fill line</span></div></div><button class="primary" id="pour-control">Hold to pour</button>');
  const btn=byId("pour-control");if(!btn?.isConnected)return;
  let start=null,frame;
  const level=()=>Math.min(125,(p.fill??0)+(start===null?0:(performance.now()-start)/19));
  function paint(){const juice=byId("juice");juice.style.setProperty("--surface",(88-level()*.60)+"%");juice.closest(".pour-scene").classList.toggle("pouring",start!==null);if(start!==null && btn.isConnected)frame=requestAnimationFrame(paint);}
  function down(){if(start===null){gameSound("pour");start=performance.now();paint();}}
  function up(){
    if(start===null)return;const amount=level();start=null;cancelAnimationFrame(frame);
    finishPour(p,amount);
  }
  btn.onpointerdown=e=>{btn.setPointerCapture(e.pointerId);down();};btn.onpointerup=up;btn.onpointercancel=up;
  btn.onkeydown=e=>{if([" ","Enter"].includes(e.key)){e.preventDefault();down();}};btn.onkeyup=e=>{if([" ","Enter"].includes(e.key)){e.preventDefault();up();}};btn.onblur=()=>{if(start!==null){p.fill=level();start=null;cancelAnimationFrame(frame);save();}};paint();
}
function finishPour(p,amount){
  if(amount<94){p.fill=amount;save();pourGame(p);announce("A little short. Top it up.");return;}
  const spilled=amount>109 && p.batch-(p.waste??0)-p.till.sold-(p.cups??0)>1;
  if(spilled)loseStock(p,1);
  p.fill=0;p.cups=(p.cups??0)+1;save();
  if(p.cups>=orderSize("lemonade",p)){
    if(homeShift("lemonade")){finishOrder("lemonade");if(p.parcelOrder===p.till.orders){delete p.cups;save();announce("Take the cups to the front door.");}}
    else{openTown();announce("Order ready. Hand it to the customer.");}
  }
  else pourGame(p);
  if(spilled)announce("Spilled one cup’s worth from the pitcher.");
}
document.addEventListener("click",e=>{
  const btn=e.target.closest("button");if(!btn||!jobsite||!byId("modal").open)return;
  const key=btn.dataset.mini,id=jobsite,p=employeeSite?state.jobsToday?.[id]:state.plans[id];
  if(!p || (!employeeSite && p.staff!=="owner"))return;
  const step=employeeSite?p.step:(state.work[id]??0);
  if(key==="pull" && id==="cookies" && step===1){
    const ready=employeeSite?p.oven:state.ovenReady;if(!ready)return;
    if(Date.now()<ready){announce("Still pale. Leave the tray in a little longer.");return;}
    const dark=Date.now()-ready>=3300;
    if(employeeSite){p.batch=dark?7:9;p.step=2;animateJob(id,1,"collect");save();openTown();}
    else{if(dark)loseStock(p,Math.min(2,Math.max(0,p.batch-1)));delete state.ovenReady;advanceTask(id,1);}
    announce(dark?"Two cookies burned. Carry the rest to the counter.":"Golden edges! Carry the tray to the counter.");return;
  }
  if(employeeSite)return;
  if(id==="crafts" && step===1 && key){
    const cord=p.beads??=[];
    if(/^bead[012]$/.test(key) && cord.length<4){cord.push(Number(key.slice(-1)));gameSound("bead");}
    else if(key==="undo")cord.pop();
    else if(key==="tie"){
      if(cord.join()!==braceletPattern(p).join()){announce("Check the sketch. Slide off beads to fix the pattern.");return;}
      delete p.beads;advanceTask(id,1);return;
    }else return;
    save();craftGame(p);
  }
  if(id==="dogs" && step===1 && !p.parkStop){
    if(key==="retry"){announce("Watch the dog’s body language and try again.");return;}
    if(key==="calm"){p.leashReady=true;save();leashGame(p);}
    if(key==="walk" && p.leashReady){delete p.leashReady;p.parkStop=1;save();openTown();announce("Walk to the water bowl.");}
  }
  if(id==="car" && step===0 && btn.dataset.mud!==undefined){
    gameSound("spray");const bit=1<<Number(btn.dataset.mud);p.cleanMask=(p.cleanMask??0)|bit;save();
    if(p.cleanMask===7){delete p.cleanMask;advanceTask(id,0);}else btn.hidden=true;
  }
  if(id==="web" && p.siteStage===2 && step===2 && !p.phonePassed){
    const phase=p.testPhase??0;
    if(key==="badLink"){announce("Opening hours won’t take a reservation.");return;}
    if(key!==["tryLink","fixLink","retest","confirmTest"][phase])return;
    if(phase===3){p.phonePassed=true;save();siteWorkshop(p,2);}
    else{p.testPhase=phase+1;save();phoneTest(p);}
  }
});
