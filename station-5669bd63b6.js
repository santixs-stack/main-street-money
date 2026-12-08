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
const dogTrails=[
  [[12,72],[29,53],[48,67],[67,42],[86,63]],
  [[12,65],[30,72],[48,43],[68,58],[87,40]],
  [[12,72],[28,43],[48,57],[69,72],[87,46]],
  [[12,60],[30,73],[48,49],[67,65],[87,43]]
];
function leashGame(p){
  const dog=p.till.orders%4,route=dogTrails[dog];
  const walk=p.dogWalk??={point:0,sniffs:0,cleaned:false};
  const sniffing=walk.point===2 && walk.sniffs!==7;
  const cleanup=walk.point===3 && !walk.cleaned;
  const done=walk.point===4;
  const hint=done?dogName()+" enjoyed the walk! Time for a drink.":sniffing?"Let "+dogName()+" sniff. Tap the three scent spots.":cleanup?"Pick up after "+dogName()+". Tap the bag beside the path.":"Tap the next paw marker to lead "+dogName()+" along the trail.";
  const [x,y]=route[walk.point];
  const path=route.map(([a,b])=>a+","+b).join(" ");
  let targets="";
  if(sniffing){
    targets=[[39,34],[55,35],[61,64]].map(([a,b],i)=>'<button class="trail-target scent-target" style="left:'+a+'%;top:'+b+'%" data-mini="sniff'+i+'" aria-label="Sniff scent spot '+(i+1)+'" '+(walk.sniffs&(1<<i)?'disabled':'')+'>'+(walk.sniffs&(1<<i)?'✓':'❀')+'</button>').join("");
  }else if(cleanup){
    targets='<button class="trail-target cleanup-target" style="left:76%;top:75%" data-mini="scoop" aria-label="Bag the dog waste">Bag it</button>';
  }else if(!done){
    const [a,b]=route[walk.point+1];
    targets='<button class="trail-target paw-target" style="left:'+a+'%;top:'+b+'%" data-mini="trail" aria-label="Walk to the next paw marker">🐾</button>';
  }
  const board='<div class="dog-trail"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polyline points="'+path+'" fill="none" stroke="#c8a876" stroke-width="14" stroke-linejoin="round" stroke-linecap="round"/><polyline points="'+path+'" fill="none" stroke="#f1d59c" stroke-width="10" stroke-linejoin="round" stroke-linecap="round"/></svg><img class="trail-dog" style="left:'+x+'%;top:'+y+'%" src="sprites/dog'+dog+'-v1.png" alt="'+dogName()+'">'+targets+'<span class="trail-progress">'+walk.point+' / 4 trail stops</span></div>';
  npc("Walk with "+dogName(),"Park trail",hint,board+(done?stationButton("finishTrail","Continue to the water bowl"):"")+stationButton("pauseTrail","Pause walk"));
}
function dogTrailAction(p,key){
  const walk=p.dogWalk??={point:0,sniffs:0,cleaned:false};
  if(key==="pauseTrail"){save();openTown();return;}
  if(key==="trail" && walk.point<4 && (walk.point!==2 || walk.sniffs===7) && (walk.point!==3 || walk.cleaned)){
    walk.point++;gameSound("step");
  }else if(/^sniff[012]$/.test(key) && walk.point===2){
    walk.sniffs|=1<<Number(key.slice(-1));
  }else if(key==="scoop" && walk.point===3){walk.cleaned=true;gameSound("bag");}
  else if(key==="finishTrail" && walk.point===4){
    delete p.leashReady;delete p.dogWalk;p.parkStop=1;save();openTown();announce("Walk to the water bowl for a drink.");return;
  }else return;
  save();leashGame(p);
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
  if(id==="dogs" && step===1 && !p.parkStop && key){dogTrailAction(p,key);return;}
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
