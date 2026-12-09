"use strict";
const stationButton=(key,label)=>'<button class="secondary" data-mini="'+key+'">'+label+'</button>';
function stationScene(id){
  return (homeShift(id) && inApartment())?"sprites/apartment-v1.webp":venueScene(id);
}
function stationView(id,prop){
  return '<div aria-hidden="true" class="station-view" style="--station-scene:url('+stationScene(id)+')"><img src="sprites/'+(prop==='mix'?'whisk-bowl':prop)+'-v1.png" alt=""></div>';
}
function loseStock(p,count){
  p.waste=(p.waste??0)+count;
  p.till.target=Math.max(p.till.sold,Math.min(p.till.target,p.batch-p.waste));
}
const rollingBeatMs=1400/.9;
const stampFillMs=2100;
const whiskGreen=76,whiskGain=6,whiskDrainPerMs=.014,whiskHoldMs=2000;
let whiskSession;
function nextDoughMound(rolled){
  return doughSections.findIndex((_,index)=>!(rolled & (1<<index)));
}
const doughBeatWindow={start:.32,end:.68};
const perfectRollWindow={start:.44,end:.56};
const doughSections=["left","middle","right"];
let doughSession;
const ingredientBeat=950;
function cookieArt(p,stage){
  const shape=p?.cookieShape;
  return (cookieShapes.includes(shape) && shape!=="round"?shape:"bake")+"-"+stage;
}
function cookieCutters(p){
  const qty=p.till?orderSize("cookies",p):(p.bakeryOrders?.sizes[0]??3);
  const shape=requestedCookieShape(p),who=customerLook("cookies",p,0);
  const occasion=p.bakeryOrders?.occasion??"my birthday";
  const choices=cookieShapes.map(key=>'<button class="secondary cutter-choice" data-mini="'+key+'Cutter"><img src="sprites/'+cookieArt({cookieShape:key},"gold")+'-v1.png" alt="">'+key[0].toUpperCase()+key.slice(1)+' cutter</button>').join("");
  npc("Pick a cookie cutter",who+" · Bakery order","Could you bake "+qty+" "+(shape==="round"?"round":shape+"-shaped")+" "+(qty===1?"cookie":"cookies")+" for "+occasion+"?",
    '<div class="birthday-slip" aria-hidden="true">'+('<img src="sprites/'+cookieArt({cookieShape:shape},"gold")+'-v1.png" alt="">').repeat(qty)+'</div><div class="cutter-rack">'+choices+'</div><p class="bake-status" id="cutter-hint" role="status"></p>');
}
const whiskScene=`<svg xmlns="http://www.w3.org/2000/svg" class="whisk-scene" aria-hidden="true" viewBox="0 -20 160 150">
<defs><linearGradient id="ceramic"><stop stop-color="#437c76"/><stop offset=".32" stop-color="#9dd8c0"/><stop offset=".7" stop-color="#60a69a"/><stop offset="1" stop-color="#316962"/></linearGradient></defs>
<ellipse cx="79" cy="117" rx="41" ry="5" fill="#412f25" opacity=".25"/>
<path d="M17 69 Q19 111 58 117 Q77 123 101 116 Q135 106 143 69Z" fill="url(#ceramic)" stroke="#3c4540" stroke-width="4"/>
<ellipse cx="80" cy="68" rx="63" ry="19" fill="#e9ddbb" stroke="#42544b" stroke-width="4"/>
<ellipse cx="80" cy="70" rx="55" ry="13" fill="#d7a76b"/>
<path class="dough-swirl" d="M40 71q5-11 41-11t38 11q-5 9-37 8t-21-9q10-5 28-2" fill="none" stroke="#b6824f" stroke-width="2.5" stroke-linecap="round"/>
<g class="moving-whisk"><g transform="rotate(37 100 45)" stroke-linecap="round"><path d="M100 0v34" stroke="#54382c" stroke-width="13"/><path d="M99 2v28" stroke="#c1844d" stroke-width="8"/><path d="M100 33q-31 48 0 54q29-7 0-54Z M100 34q-12 36 0 52q13-18 0-52" fill="none" stroke="#434d50" stroke-width="4"/><path d="M98 39q-21 40-5 44" fill="none" stroke="#e1e3d7" stroke-width="2"/></g></g>
<path d="M26 79q51 22 109-1" stroke="#d5eed5" stroke-width="3" fill="none"/></svg>`;
function updateWhisk(session,stir){
  const now=Date.now(),elapsed=Math.max(0,now-session.last);
  const level=Math.max(0,session.level-elapsed*whiskDrainPerMs);
  // A frame can arrive after the marker has passed back out of green.
  const greenUntil=session.last+(session.level-whiskGreen)/whiskDrainPerMs;
  if(session.greenSince!=null && Math.min(now,greenUntil)-session.greenSince>=whiskHoldMs){
    delete session.plan.whiskStrokes;session.plan.doughHits=0;
    whiskSession=null;save();doughGame(session.plan);return;
  }
  if(level<whiskGreen)session.greenSince=null;
  session.level=Math.min(100,level+(stir?whiskGain:0));session.last=now;
  if(session.level>=whiskGreen && session.greenSince==null)session.greenSince=now;
  const meter=byId("whisk-meter");
  if(!meter.isConnected)return;
  meter.style.setProperty("--level",session.level+"%");
  meter.setAttribute("aria-valuenow",Math.round(session.level));
  const status=session.greenSince==null?"Build up to green": "Keep stirring! "+((now-session.greenSince)/1000).toFixed(1)+" / 2.0 s";
  const label=byId("whisk-count");
  if(label.textContent!==status)label.textContent=status;
}
function whiskGame(p){
  const session=whiskSession={plan:p,level:0,last:Date.now(),greenSince:null};
  npc("Whisk the dough","Mixing table","Tap the bowl or press Space repeatedly. Keep the meter in green for 2 seconds.",
    '<button class="whisk-board" data-mini="whisk" aria-label="Stir the dough">'+whiskScene+'<span class="whisk-meter" id="whisk-meter" role="meter" aria-label="Mixing pace" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" style="--green:'+whiskGreen+'%"><i></i><b></b></span></button><strong class="bake-status" id="whisk-count">Build up to green</strong>');
  const meter=byId("whisk-meter");
  function paint(){
    if(!meter.isConnected || !byId("modal").open || whiskSession!==session)return;
    updateWhisk(session,false);
    if(whiskSession===session)requestAnimationFrame(paint);
  }
  paint();
}
function doughGame(p){
  if(p.doughHits===2 && hasCutterOrder(p) && !p.cookieShape){cookieCutters(p);return;}
  if(p.mixingSince!=null){
    const elapsed=()=>Math.max(0,Date.now()-p.mixingSince);
    function finishMix(){
      delete p.mixingSince;p.whiskStrokes=0;save();doughGame(p);
    }
    if(elapsed()>=3*ingredientBeat){finishMix();return;}
    npc("Mix the cookie dough","Mixing table","",'<div class="station-view ingredient-mixer" id="ingredient-mixer" style="--station-scene:url('+stationScene("cookies")+')"><img src="sprites/whisk-bowl-v1.png" alt="Mixing bowl"><i></i></div><strong class="bake-status" id="mix-label" role="status"></strong>');
    const mixer=byId("ingredient-mixer");
    function paintMix(){
      if(!mixer.isConnected || !byId("modal").open)return;
      const time=elapsed(),stage=Math.floor(time/ingredientBeat);
      if(stage>=3){finishMix();return;}
      mixer.dataset.stage=stage;
      mixer.style.setProperty("--drop",Math.min(1,(time%ingredientBeat)/700));
      const label=["Adding flour","Adding butter","Adding sugar"][stage];
      if(byId("mix-label").textContent!==label)byId("mix-label").textContent=label;
      requestAnimationFrame(paintMix);
    }
    paintMix();return;
  }
  if(p.whiskStrokes!=null){whiskGame(p);return;}
  if(p.doughHits==null){
    npc("Mix the cookie dough","Mixing table","Tap the bowl to add flour, butter and sugar. Then whisk the dough.",
      '<button class="station-view" data-mini="mixDough" aria-label="Add ingredients" style="--station-scene:url('+stationScene("cookies")+')"><img src="sprites/whisk-bowl-v1.png" alt=""></button>' );
    return;
  }
  const session=doughSession={plan:p,start:Date.now(),lastBeat:-1};
  p.rolledSections??=p.doughHits>=2?7:p.doughHits===1?1:0;
  const portions=doughSections.map((name,i)=>'<button class="dough-portion" data-roll-section="'+i+'" aria-label="Roll the '+name+' portion"><i></i></button>').join("");
  npc("Roll and cut the dough","Mixing table","Roll each mound in the green zone. To stamp, watch the color spread from the center. Tap the cookie when it turns green.",
    '<div class="dough-board" id="dough-board" data-shape="'+(p.cookieShape??"round")+'"><i class="dough-sheet"></i><div class="dough-portions">'+portions+'</div><i class="dough-tool"></i><span class="cut-cookies"></span><button class="dough-action" data-mini="workDough" aria-label="Stamp cookie" hidden></button></div><div class="bake-track beat-track"><i style="left:'+doughBeatWindow.start*100+'%;width:'+Math.round((doughBeatWindow.end-doughBeatWindow.start)*100)+'%"></i><b id="beat-marker"></b></div><span class="bake-status" id="dough-feedback" role="status"></span>');
  const board=byId("dough-board"),marker=byId("beat-marker");
  function paint(){
    if(!board.isConnected || !byId("modal").open || session!==doughSession || p.doughHits===5)return;
    const elapsed=Date.now()-session.start;
    if(p.doughHits<2){
      const phase=(elapsed%rollingBeatMs)/rollingBeatMs;
      marker.style.left=phase*100+"%";
      board.style.setProperty("--swing",Math.sin(phase*Math.PI*2).toFixed(3));
    }else{
      board.dataset.stampCue=elapsed>=stampFillMs?"tap":"wait";
      board.style.setProperty("--cookie-fill",Math.min(100,elapsed/stampFillMs*100)+"%");
    }
    requestAnimationFrame(paint);
  }
  updateDoughBoard(p);paint();
}
function updateDoughBoard(p){
  const hits=p.doughHits,board=byId("dough-board");
  if(!board.isConnected)return;
  const count=Math.max(0,hits-2),rolling=hits<2,action=board.querySelector(".dough-action");
  const portions=board.querySelectorAll(".dough-portion");
  portions.forEach((portion,i)=>{
    portion.disabled=Boolean(p.rolledSections & (1<<i));
    portion.tabIndex=rolling && !portion.disabled?0:-1;
  });
  if(rolling)board.style.setProperty("--roll-left",(26+nextDoughMound(p.rolledSections)*24)+"%");
  action.hidden=rolling;
  byId("beat-marker").parentElement.hidden=!rolling;
  if(!rolling && board.contains(document.activeElement))action.focus({preventScroll:true});
  board.dataset.tool=hits===5?"ready":hits<2?"roll":"cut";
  board.style.setProperty("--slot",Math.min(2,count));
  if(!rolling && hits<5)action.setAttribute("aria-label","Stamp the "+doughSections[count]+" cookie");
  const cookies=board.querySelector(".cut-cookies");
  while(cookies.childElementCount<count)cookies.appendChild(document.createElement("i"));
  board.style.setProperty("--width",(32+Math.min(hits,2)*18)+"%");
  if(hits===5){
    action.dataset.mini="takeDoughTray";action.setAttribute("aria-label","Pick up the finished cookie tray");
    byId("dough-feedback").textContent="Three cookies stamped! Tap the tray to carry it to the oven.";return;
  }

  byId("dough-feedback").textContent=rolling?Array.from(portions).filter(button=>button.disabled).length+" of 3 portions rolled":count+" of 3 cookies stamped";
}
function workDough(p,section){
  if(doughSession?.plan!==p || p.doughHits==null || p.doughHits>=5)return;
  if(p.doughHits===2 && hasCutterOrder(p) && !p.cookieShape)return;
  const rolling=p.doughHits<2;
  if(rolling && (!Number.isInteger(section) || section<0 || section>=3 || (p.rolledSections & (1<<section))))return;
  if(!rolling && section!=null)return;
  if(!rolling){
    if(Date.now()-doughSession.start<stampFillMs){
      byId("dough-feedback").textContent="Let the color reach the edges.";return;
    }
    p.doughHits++;doughSession.start=Date.now();
    save();updateDoughBoard(p);return;
  }
  const beatMs=rollingBeatMs;
  const elapsed=Date.now()-doughSession.start,beat=Math.floor(elapsed/beatMs);
  if(beat===doughSession.lastBeat)return;
  doughSession.lastBeat=beat;
  const phase=(elapsed%beatMs)/beatMs;
  if(phase<doughBeatWindow.start || phase>doughBeatWindow.end){
    doughSession.perfects=0;
    byId("dough-feedback").textContent=(phase<doughBeatWindow.start?"A little early.":"A little late.")+" Try the next beat.";return;
  }
  const perfect=rolling && phase>=perfectRollWindow.start && phase<=perfectRollWindow.end;
  if(rolling){
    doughSession.perfects=perfect?(doughSession.perfects??0)+1:0;
    if(perfect){gameSound("cookie-drop");perfectRollNote(doughSession.perfects);}
    p.rolledSections|=1<<section;
    p.doughHits=p.rolledSections===7?2:1;
    const board=byId("dough-board");
    if(board.isConnected){
      if(perfect)board.querySelectorAll(".dough-portion")[section].classList.add("perfect-roll");
      if(!window.matchMedia("(prefers-reduced-motion: reduce)").matches){
        board.querySelector(".dough-portion:nth-child("+(section+1)+") i").animate([{scale:"1.06 .84"},{scale:"1"}],{duration:290});
      }
    }
    if(p.doughHits===2){doughSession.start=Date.now();doughSession.lastBeat=-1;}
  }
  save();
  if(p.doughHits===2 && hasCutterOrder(p) && !p.cookieShape){cookieCutters(p);return;}
  updateDoughBoard(p);
  if(perfect)byId("dough-feedback").textContent="Perfect roll! "+byId("dough-feedback").textContent;
}
function takeDoughTray(p){
  if(p.doughHits!==5)return;
  doughSession=null;delete p.doughHits;delete p.rolledSections;
  if(employeeSite){p.step=1;animateJob("cookies",0,"work");save();openTown();announce("Tray shaped! Carry it to Fern’s oven.");}
  else advanceTask("cookies",0);
}
const ovenSweepMs=8000/1.10;
const ovenGoldStart=.4375;
const ovenGoldWidth=.4125*.75;
const ovenWarmupMs=ovenSweepMs*ovenGoldStart;
const ovenGoldenMs=Math.round(ovenSweepMs*ovenGoldWidth);
function ovenGame(p){
  const ready=employeeSite?p.oven:state.ovenReady;
  npc("Watch the cookie edges","Oven window","Tap the oven window to pull the tray when the edges turn golden and the marker reaches the green stripes.",
    '<button id="oven-glass" class="oven-glass" data-shape="'+(p.cookieShape??"round")+'" data-mini="pull" aria-label="Pull the tray">'+('<i></i>'.repeat(6))+'<span class="bake-track oven-track" style="--zone-start:'+ovenGoldStart*100+'%;--zone-width:'+ovenGoldWidth*100+'%"><span class="oven-zone"></span><b id="oven-marker"></b></span></button><div class="oven-labels"><span>Pale</span><span style="left:'+(ovenGoldStart+ovenGoldWidth/2)*100+'%">Pull tray</span><span>Dark</span></div><strong class="bake-status" role="status" id="bake-state"></strong>');
  const glass=byId("oven-glass");
  function paint(){
    if(!glass?.isConnected || !byId("modal").open)return;
    const age=Date.now()-ready,clamp=n=>Math.max(0,Math.min(1,n));
    glass.style.setProperty("--gold",clamp(1+age/ovenWarmupMs));
    glass.style.setProperty("--dark",clamp((age/ovenGoldenMs-.55)/.55));
    byId("oven-marker").style.left=clamp((age+ovenWarmupMs)/ovenSweepMs)*100+"%";
    const label=age<0?"Golden in "+Math.ceil(-age/1000)+" s":age<ovenGoldenMs?"Golden edges! Pull now.":"Burnt tray. Tap the oven to start over.";
    if(byId("bake-state").textContent!==label)byId("bake-state").textContent=label;
    if(age+ovenWarmupMs<ovenSweepMs)requestAnimationFrame(paint);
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
  [[17,83],[32,78],[46,72],[59,81],[64,70]],
  [[18,78],[31,84],[46,72],[61,83],[64,70]],
  [[17,86],[34,81],[46,72],[60,77],[64,70]],
  [[19,81],[33,85],[46,72],[62,80],[64,70]]
];
const dogScentSpots=[[34,64],[58,64],[72,61]];
// Sprite-space collar anchors keep the lead attached through each walking pose.
const dogSpriteSizes=[[44,41],[44,33],[44,39],[44,34],[44,40],[44,35],[33,44],[42,44]];
const dogCollars=[[31,23],[31,15],[31,22],[31,17],[31,22],[31,17],[23,25],[30,26]];
function trailDogArt(dog,frame=0){
  const index=dog*2+frame,[w,h]=dogSpriteSizes[index],[cx,cy]=dogCollars[index];
  return '<path d="M-15 -30 Q12 4 '+(5+cx)+' '+(cy-h)+'" fill="none" stroke="#624b38" stroke-width="2"/>'+
    '<image href="sprites/dog'+index+'-v1.png" x="5" y="'+(-h)+'" width="'+w+'" height="'+h+'"/>'+
    '<circle cx="'+(5+cx)+'" cy="'+(cy-h)+'" r="1.8" fill="#d6b66d"/>';
}
function trailPeople(dog,frame=0){
  return '<ellipse cx="-33" cy="1" rx="15" ry="3" fill="#35423244"/><ellipse cx="26" cy="1" rx="21" ry="3" fill="#35423233"/>'+
    '<svg x="-55" y="-68" width="44" height="45.33" viewBox="0 0 31 32" overflow="hidden"><image href="sprites/hero2-v1.png" width="31" height="48"/></svg>'+
    '<svg x="-55" y="-22.67" width="44" height="22.67" viewBox="0 32 31 16" overflow="hidden"><image href="sprites/hero'+frame+'-v1.png" width="31" height="48"/></svg>'+trailDogArt(dog,frame);
}
function leashGame(p,from){
  const dog=p.till.orders%4,route=dogTrails[dog];
  const walk=p.dogWalk??={point:0,sniffs:0,cleaned:false};
  const sniffing=walk.point===2 && walk.sniffs!==7;
  const cleanup=walk.point===3 && !walk.cleaned;
  const done=walk.point===4;
  const hint=done?dogName()+" enjoyed the walk! Time for a drink.":sniffing?"Tap each sparkling bush to let "+dogName()+" sniff.":cleanup?"Pick up after "+dogName()+". Tap the bag beside the path.":"Tap the paw prints to walk with "+dogName()+".";
  const [x,y]=walk.position??route[walk.point];
  let targets="";
  if(sniffing){
    targets=dogScentSpots.map(([a,b],i)=>'<button class="trail-target scent-target" style="left:'+a+'%;top:'+b+'%" data-mini="sniff'+i+'" aria-label="Sniff bush '+(i+1)+'" '+(walk.sniffs&(1<<i)?'disabled':'')+'><span class="scent-spark" aria-hidden="true"></span></button>').join("");
  }else if(cleanup){
    targets='<button class="trail-target cleanup-target" style="left:66%;top:83%" data-mini="scoop" aria-label="Pick up and bag the dog waste"><img src="sprites/i-bag.png" alt=""><span class="trail-waste" aria-hidden="true"></span></button>';
  }else if(!done){
    const [a,b]=route[walk.point+1];
    targets='<button class="trail-target paw-target" style="left:'+a+'%;top:'+b+'%" data-mini="trail" aria-label="Walk to the next paw marker"><span class="pixel-paw" aria-hidden="true"></span></button>';
  }
  const board='<div class="dog-trail"><svg class="trail-scene" viewBox="0 0 832 384" aria-hidden="true"><image href="scenes/dogs.webp" width="832" height="384"/><g id="trail-walkers" transform="translate('+x*8.32+' '+y*3.84+')">'+trailPeople(dog)+'</g></svg>'+targets+'<span class="trail-progress">'+walk.point+' / 4 stops</span></div>';
  npc("Walk with "+dogName(),"Park trail",hint,board+(done?stationButton("finishTrail","Continue to the water bowl"):"")+stationButton("pauseTrail","Pause walk"));
  animateTrailWalk(dog,from,[x,y]);
}
function animateTrailWalk(dog,from,to){
  const walkers=byId("trail-walkers");
  if(!from || !walkers?.isConnected || window.matchMedia("(prefers-reduced-motion: reduce)").matches)return;
  const started=Date.now(),duration=700;
  function frame(){
    if(!walkers.isConnected || !byId("modal").open)return;
    const t=Math.min(1,(Date.now()-started)/duration),ease=t*t*(3-2*t);
    walkers.setAttribute("transform","translate("+((from[0]+(to[0]-from[0])*ease)*8.32)+" "+((from[1]+(to[1]-from[1])*ease)*3.84)+")");
    walkers.innerHTML=trailPeople(dog,t===1?0:Math.floor(t*8)%2);
    if(t<1)requestAnimationFrame(frame);
  }
  frame();
}
function dogTrailAction(p,key){
  const walk=p.dogWalk??={point:0,sniffs:0,cleaned:false},route=dogTrails[p.till.orders%4];
  const from=walk.position??route[walk.point];
  if(key==="pauseTrail"){save();openTown();return;}
  if(key==="trail" && walk.point<4 && (walk.point!==2 || walk.sniffs===7) && (walk.point!==3 || walk.cleaned)){
    walk.point++;walk.position=route[walk.point];
  }else if(/^sniff[012]$/.test(key) && walk.point===2){
    const spot=Number(key.slice(-1));walk.sniffs|=1<<spot;gameSound("sniff");
    const [x,y]=dogScentSpots[spot];walk.position=[x-2,y+8];
  }else if(key==="scoop" && walk.point===3){walk.cleaned=true;gameSound("bag");}
  else if(key==="finishTrail" && walk.point===4){
    delete p.leashReady;delete p.dogWalk;p.parkStop=1;save();openTown();announce("Walk to the water bowl for a drink.");return;
  }else return;
  save();leashGame(p,from);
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
  const d=websiteClients[state.siteJob.client],phase=p.testPhase??0;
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
  let start=null,frame,pourVoice;
  const level=()=>Math.min(125,(p.fill??0)+(start===null?0:(performance.now()-start)/19));
  function paint(){const juice=byId("juice");juice.style.setProperty("--surface",(88-level()*.60)+"%");juice.closest(".pour-scene").classList.toggle("pouring",start!==null);if(start!==null && btn.isConnected)frame=requestAnimationFrame(paint);}
  function down(){if(start===null){pourVoice=gameSound("pour");start=performance.now();paint();}}
  function up(){
    if(start===null)return;pourVoice?.disconnect();const amount=level();start=null;cancelAnimationFrame(frame);
    finishPour(p,amount);
  }
  btn.onpointerdown=e=>{btn.setPointerCapture(e.pointerId);down();};btn.onpointerup=up;btn.onpointercancel=up;
  btn.onkeydown=e=>{if([" ","Enter"].includes(e.key)){e.preventDefault();down();}};btn.onkeyup=e=>{if([" ","Enter"].includes(e.key)){e.preventDefault();up();}};btn.onblur=()=>{pourVoice?.disconnect();if(start!==null){p.fill=level();start=null;cancelAnimationFrame(frame);save();}};paint();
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
  if(id==="cookies" && step===0){
    if(key==="mixDough" && p.doughHits==null && p.mixingSince==null && p.whiskStrokes==null){if(!p.birthdayOrder && (employeeSite || p.till?.target))pickBakeryOrders(p);p.mixingSince=Date.now();animateJob(id,0,"work");save();doughGame(p);return;}
    if(key==="whisk" && whiskSession?.plan===p && p.whiskStrokes!=null){
      btn.dataset.side=btn.dataset.side==="left"?"right":"left";
      gameSound("stir");updateWhisk(whiskSession,true);return;
    }
    if(p.doughHits===2 && hasCutterOrder(p) && !p.cookieShape){
      if(cookieShapes.some(name=>key===name+"Cutter")){
        const shape=requestedCookieShape(p);
        if(key!==shape+"Cutter"){byId("cutter-hint").textContent="Look for the "+shape+" shape on the order.";return;}
        p.cookieShape=shape;save();doughGame(p);return;
      }
    }
    if(key==="takeDoughTray"){takeDoughTray(p);return;}
    if(btn.dataset.rollSection!==undefined){workDough(p,Number(btn.dataset.rollSection));return;}
    if(key==="workDough"){workDough(p);return;}
  }
  if(key==="pull" && id==="cookies" && step===1){
    const ready=employeeSite?p.oven:state.ovenReady;if(!ready)return;
    if(Date.now()<ready){announce("Still pale. Leave the tray in a little longer.");return;}
    if(Date.now()-ready>=ovenGoldenMs){
      delete p.cookieShape;
      let message="The tray burned. Go back to the mixing table at Station 1. ";
      if(employeeSite){
        delete p.oven;p.step=0;
        message+="Fern supplies the new ingredients.";
      }else{
        delete state.ovenReady;state.work.cookies=0;
        const cost=p.batch*businesses.cookies.cost;
        payForWork(p,cost);
        p.replacementSpend=(p.replacementSpend??0)+cost;
        p.materialSpend=(p.materialSpend??0)+cost;
        p.burnedCookies=(p.burnedCookies??0)+p.batch;
        message+="Fresh ingredients for "+p.batch+" cookies cost "+money(cost)+".";
      }
      save();openTown();announce(message);return;
    }
    if(employeeSite){delete p.oven;p.batch=9;p.step=2;animateJob(id,1,"collect");save();openTown();}
    else{delete state.ovenReady;advanceTask(id,1);}
    announce("Golden edges! Carry the tray to the counter.");return;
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
