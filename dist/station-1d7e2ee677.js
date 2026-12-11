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
function rollingMarkerPosition(elapsed){
  const sweep=(elapsed/rollingBeatMs)%2;
  return 1-Math.abs(1-sweep);
}
const stampFillMs=2100,stampTapMs=550;
function stampBeatPosition(elapsed){
  return elapsed%(stampFillMs+stampTapMs);
}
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
  return "pastry-cookie-"+(cookieShapes.includes(shape)?shape:"round")+"-"+stage;
}
function cookieCutters(p){
  const shape=requestedCookieShape(p),who=customerLook("cookies",p,0);
  const occasion=p.bakeryOrders?.occasion??"my birthday";
  const choices=cookieShapes.map(key=>'<button class="secondary cutter-choice" data-mini="'+key+'Cutter"><img src="sprites/'+cookieArt({cookieShape:key},"gold")+'-v1.png" alt="">'+key[0].toUpperCase()+key.slice(1)+' cutter</button>').join("");
  npc("Pick a cookie cutter",who+" · Bakery order","Could you bake "+(shape==="round"?"round":shape+"-shaped")+" cookies for "+occasion+"?",
    '<div class="birthday-slip" aria-hidden="true"><img src="sprites/'+cookieArt({cookieShape:shape},"gold")+'-v1.png" alt=""></div><div class="cutter-rack">'+choices+'</div><p class="bake-status" id="cutter-hint" role="status"></p>');
}
const whiskScene='<span class="pastry-mixing" aria-hidden="true"><img class="pastry-bowl" src="sprites/pastry-bowl.png" alt=""><img class="pastry-whisk" src="sprites/pastry-whisk.png" alt=""></span>';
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
  npc("Whisk the dough","Mixing table","Tap anywhere fast or press Space. Stay green for 2 seconds.",
    '<button class="whisk-board" data-screen-tap data-mini="whisk" aria-label="Stir the dough">'+whiskScene+'<span class="whisk-meter" id="whisk-meter" role="meter" aria-label="Mixing pace" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" style="--green:'+whiskGreen+'%"><i></i><b></b></span></button><strong class="bake-status" id="whisk-count">Build up to green</strong>');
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
    npc("Mix the cookie dough","Mixing table","",'<div class="station-view ingredient-mixer" id="ingredient-mixer" style="--station-scene:url('+stationScene("cookies")+')"><img src="sprites/pastry-bowl.png" alt="Mixing bowl"><i></i></div><strong class="bake-status" id="mix-label" role="status"></strong>');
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
    npc("Mix the cookie dough","Mixing table","Tap the bowl to add ingredients.",
      '<button class="station-view" data-screen-tap data-mini="mixDough" aria-label="Add ingredients" style="--station-scene:url('+stationScene("cookies")+')"><img src="sprites/pastry-bowl.png" alt=""></button>' );
    return;
  }
  const session=doughSession={plan:p,start:Date.now(),lastBeat:-1};
  p.rolledSections??=p.doughHits>=2?7:p.doughHits===1?1:0;
  const portions=doughSections.map((name,i)=>'<button class="dough-portion" data-roll-section="'+i+'" aria-label="Roll the '+name+' portion"><i></i></button>').join("");
  npc("Roll and cut the dough","Mixing table","<span id='dough-hint'>Tap anywhere on green, or press Space.</span>",
    '<div class="dough-board" id="dough-board" tabindex="-1" data-shape="'+(p.cookieShape??"round")+'"><i class="dough-sheet"></i><div class="dough-portions">'+portions+'</div><i class="dough-tool"></i><span class="cut-cookies"></span><button class="dough-action" data-mini="workDough" aria-label="Stamp cookie" hidden></button></div><div class="bake-track beat-track"><i style="left:'+doughBeatWindow.start*100+'%;width:'+Math.round((doughBeatWindow.end-doughBeatWindow.start)*100)+'%"></i><b id="beat-marker"></b></div><span class="bake-status" id="dough-feedback" role="status"></span>');
  const board=byId("dough-board"),marker=byId("beat-marker");
  function paint(){
    if(!board.isConnected || !byId("modal").open || session!==doughSession || p.doughHits===5)return;
    const elapsed=Date.now()-session.start;
    if(p.doughHits<2){
      const phase=rollingMarkerPosition(elapsed);
      marker.style.left=phase*100+"%";
      board.style.setProperty("--swing",Math.sin(phase*Math.PI*2).toFixed(3));
    }else{
      const phase=stampBeatPosition(elapsed);
      board.dataset.stampCue=phase>=stampFillMs?"tap":"wait";
      board.style.setProperty("--cookie-fill",Math.min(100,phase/stampFillMs*100)+"%");
    }
    requestAnimationFrame(paint);
  }
  board.onkeydown=event=>{
    if(event.key!==" " || p.doughHits>=2 || session!==doughSession)return;
    event.preventDefault();
    if(!event.repeat)workDough(p,nextDoughMound(p.rolledSections));
  };
  updateDoughBoard(p);
  if(p.doughHits<2)board.focus({preventScroll:true});
  paint();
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
  byId("dough-hint").textContent=hits===5?"Tap the tray.":rolling?"Tap anywhere on green, or press Space.":"Tap anywhere when the shape fills.";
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
    byId("dough-feedback").textContent="Ready for the oven";return;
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
    if(stampBeatPosition(Date.now()-doughSession.start)<stampFillMs){
      byId("dough-feedback").textContent="Let the color reach the edges.";return;
    }
    p.doughHits++;doughSession.start=Date.now();
    save();updateDoughBoard(p);return;
  }
  const beatMs=rollingBeatMs;
  const elapsed=Date.now()-doughSession.start,beat=Math.floor(elapsed/beatMs);
  if(beat===doughSession.lastBeat)return;
  const phase=rollingMarkerPosition(elapsed);
  if(phase<doughBeatWindow.start || phase>doughBeatWindow.end){
    doughSession.perfects=0;
    byId("dough-feedback").textContent="Tap when the marker reaches green.";return;
  }
  doughSession.lastBeat=beat;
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
    if(p.doughHits<2 && board.isConnected)board.focus({preventScroll:true});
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
  npc("Watch the cookie edges","Oven window","Tap anywhere when the marker reaches the stripes.",
    '<button id="oven-glass" class="oven-glass" data-shape="'+(p.cookieShape??"round")+'" data-screen-tap data-mini="pull" aria-label="Pull the tray">'+('<i></i>'.repeat(6))+'<span class="bake-track oven-track" style="--zone-start:'+ovenGoldStart*100+'%;--zone-width:'+ovenGoldWidth*100+'%"><span class="oven-zone"></span><b id="oven-marker"></b></span></button><div class="oven-labels"><span>Pale</span><span style="left:'+(ovenGoldStart+ovenGoldWidth/2)*100+'%">Pull tray</span><span>Dark</span></div><strong class="bake-status" role="status" id="bake-state"></strong>');
  const glass=byId("oven-glass");
  function paint(){
    if(!glass?.isConnected || !byId("modal").open)return;
    const age=Date.now()-ready,clamp=n=>Math.max(0,Math.min(1,n));
    glass.style.setProperty("--gold",clamp(1+age/ovenWarmupMs));
    glass.style.setProperty("--dark",clamp((age/ovenGoldenMs-.55)/.55));
    byId("oven-marker").style.left=clamp((age+ovenWarmupMs)/ovenSweepMs)*100+"%";
    glass.classList.toggle("tray-ready",age>=0 && age<ovenGoldenMs);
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
const dogPaceMs=[1800,1600,2000,1700];
let trailBeatAt=0,bowlPourAt=null;
// Sprite-space collar anchors keep the lead attached through each walking pose.
const dogSpriteSizes=[[44,41],[44,33],[44,39],[44,34],[44,40],[44,35],[33,44],[42,44]];
const dogCollars=[[31,23],[31,15],[31,22],[31,17],[31,22],[31,17],[23,25],[30,26]];
function trailDogArt(dog,frame=0,pull=0){
  const index=dog*2+frame,[w,h]=dogSpriteSizes[index],[cx,cy]=dogCollars[index];
  const collar=(5+cx+pull)+' '+(cy-h);
  const lead=pull>0?'M-15 -30 L'+collar:'M-15 -30 Q12 4 '+collar;
  return '<path d="'+lead+'" fill="none" stroke="#624b38" stroke-width="2"/>'+
    '<image href="'+dogSpriteUrl("dog"+index)+'" x="'+(5+pull)+'" y="'+(-h)+'" width="'+w+'" height="'+h+'"/>'+
    '<circle cx="'+(5+cx+pull)+'" cy="'+(cy-h)+'" r="1.8" fill="#d6b66d"/>';
}
function trailPeople(dog,frame=0,pull=0){
  return '<ellipse cx="-33" cy="1" rx="15" ry="3" fill="#35423244"/><ellipse cx="'+(26+pull)+'" cy="1" rx="21" ry="3" fill="#35423233"/>'+
    '<svg x="-55" y="-68" width="44" height="45.33" viewBox="0 0 31 32" overflow="hidden"><image href="sprites/hero2-hd.png" width="31" height="48"/></svg>'+
    '<svg x="-55" y="-22.67" width="44" height="22.67" viewBox="0 32 31 16" overflow="hidden"><image href="sprites/hero'+frame+'-v1.png" width="31" height="48"/></svg>'+trailDogArt(dog,frame,pull);
}
function finishDogTrail(p){
  delete p.leashReady;
  delete p.dogWalk;
  p.parkStop=1;
  const bowl=sceneFixtures.dogs.bowl;
  Object.assign(avatar,{x:bowl[4],y:bowl[5],target:null,place:null,route:[],step:0});
  save();openTown();gameSound("pant");dogBowlGame();
}
let recallMeter=null;
function recallLevel(now){
  return Math.max(0,recallMeter.level-(now-recallMeter.at)*.022);
}
function distractionGame(p,dog,x,y){
  const squirrel=p.dogWalk.point===3,name=dogName();
  recallMeter={level:0,at:Date.now()};
  const arrivedAt=Date.now();
  const entryDistance=668+30-(x*8.32+102);
  const lure=squirrel?'<g transform="translate(102 -7)"><g class="squirrel-arrival" style="--entry:'+entryDistance+'px"><g class="squirrel-bound"><g class="park-squirrel"><image class="squirrel-tail" href="sprites/squirrel-tail.png" x="-17" y="-26" width="36" height="29"/><image href="sprites/squirrel-body.png" x="-17" y="-26" width="36" height="29"/></g></g></g></g>':'<g transform="translate(89 -5)"><path d="M0 0q2-12 7-16M2-5l-7-4" fill="none" stroke="#57733d" stroke-width="3"/><g fill="#e7b6bc" stroke="#985966"><circle cx="6" cy="-19" r="4"/><circle cx="11" cy="-16" r="4"/><circle cx="4" cy="-14" r="4"/></g><circle cx="7" cy="-16" r="2" fill="#f6cc70"/></g>';
  const board='<button class="dog-trail recall-trail" data-screen-tap data-mini="recallDog" aria-label="Call '+name+' back"><svg class="trail-scene" viewBox="60 104 608 281" aria-hidden="true"><image href="scenes/dogs.webp" width="832" height="384"/><g transform="translate('+x*8.32+' '+y*3.84+')">'+lure+'<g id="recall-pair">'+trailPeople(dog)+'</g></g></svg><span class="recall-label" id="recall-label" role="status">Call '+name+' back</span><span class="recall-track"><i id="recall-fill"></i></span></button>';
  npc(squirrel?"Squirrel!":"A new scent","Park trail","Tap anywhere rapidly to call "+name+" back.",board+stationButton("pauseTrail","Pause walk"));
  if(!squirrel)gameSound("sniff");
  const meter=byId("recall-fill"),pair=byId("recall-pair");
  let lastPose="";
  function paint(){
    if(!meter?.isConnected || !byId("modal").open || !recallMeter)return;
    const now=Date.now(),won=p.dogWalk.recalled===p.dogWalk.point;
    const level=won?100:recallLevel(now);
    const chaseMs=now-arrivedAt-(squirrel?300:100);
    const reaction=Math.min(1,Math.max(0,chaseMs/660));
    const pull=Math.round(31*reaction*(1-level/100));
    meter.style.width=level+"%";
    const running=reaction>0 && reaction<1 && !won;
    const frame=running?Math.floor(chaseMs/100)%2:Number(pull>4);
    const pose=pull+"-"+frame;
    if(lastPose!==pose){pair.innerHTML=trailPeople(dog,frame,pull);lastPose=pose;}
    if(won){
      const label=byId("recall-label");
      if(!label.classList.contains("recalled")){
        label.classList.add("recalled");
        label.textContent="✓ "+name+" is back!";
      }
      if(now-recallMeter.at>=1100){leashGame(p);return;}
    }
    requestAnimationFrame(paint);
  }
  paint();
}
function leashGame(p,from){
  const dog=p.till.orders%4,route=dogTrails[dog];
  const walk=p.dogWalk??={point:0};
  if(walk.point>=route.length-1){finishDogTrail(p);return;}
  const [x,y]=route[walk.point];
  if((walk.point===1 || walk.point===3) && walk.recalled!==walk.point){distractionGame(p,dog,x,y);return;}
  recallMeter=null;
  const period=dogPaceMs[dog];
  trailBeatAt=Date.now();
  const board='<button class="dog-trail pace-trail" data-screen-tap data-mini="matchPace" aria-label="Match '+dogName()+'’s pace"><svg class="trail-scene" viewBox="60 104 608 281" aria-hidden="true"><image href="scenes/dogs.webp" width="832" height="384"/><g id="trail-walkers" transform="translate('+x*8.32+' '+y*3.84+')"><g id="trail-figures">'+trailPeople(dog)+'</g><foreignObject x="-11" y="-120" width="93" height="65"><span class="pace-cue" id="pace-cue"></span></foreignObject></g></svg></button>';
  npc("Match "+dogName()+"’s pace","Park trail","Tap anywhere when the ring turns green.",board+stationButton("pauseTrail","Pause walk"));
  animateTrailWalk(dog,from,[x,y]);
  const cue=byId("pace-cue");
  function paint(){
    if(!cue?.isConnected || !byId("modal").open)return;
    const phase=((Date.now()-trailBeatAt)%period)/period;
    cue.style.setProperty("--pace",Math.round(phase*100)+"%");
    cue.dataset.ready=phase>=.5 && phase<=.83;
    cue.textContent=cue.dataset.ready==="true"?"Step!":"Wait";
    requestAnimationFrame(paint);
  }
  paint();
}
function dogBowlGame(){
  bowlPourAt=null;
  const dog=(employeeSite?state.jobsToday.dogs:state.plans.dogs).till.orders%4,index=dog*2;
  const [w,h]=dogSpriteSizes[index],scale=54/h;
  const [mx,my]=[[40,15],[41,13],[40,18],[30,23]][dog];
  const pivotX=w*.58,pivotY=h*.94,lean=18*Math.PI/180;
  const muzzleX=pivotX+(mx-pivotX)*Math.cos(lean)-(my-pivotY)*Math.sin(lean);
  const muzzleY=pivotY+(mx-pivotX)*Math.sin(lean)+(my-pivotY)*Math.cos(lean);
  const footY=231+(h-muzzleY)*scale;
  const puppy='<g id="drinking-dog" data-travel="'+(515-(456-w*scale/2+muzzleX*scale))+'" data-foot="'+footY+'"><g transform="translate('+(456-w*scale/2)+' '+(footY-54)+') scale('+scale+')"><g id="lap-lean" data-pivot="'+pivotX+' '+pivotY+'"><image class="thirsty-dog" href="'+dogSpriteUrl("dog"+index)+'" width="'+w+'" height="'+h+'"/><path class="lapping-tongue" d="M'+mx+' '+my+' q2 1 1 3" fill="none" stroke="#e58b89" stroke-width="2" stroke-linecap="round"/></g></g></g>';
  npc("Water break","Water bowl",dogName()+" is thirsty. Tap anywhere to pour. Tap again on green.",
    '<button class="water-game" data-screen-tap data-mini="waterDog" aria-label="Pour water for '+dogName()+'"><svg viewBox="402 146 270 125" aria-hidden="true"><image href="scenes/dogs.webp" width="832" height="384"/>'+
    '<ellipse cx="458" cy="256" rx="22" ry="4" fill="#473e3d" opacity=".26"/>' +puppy+ ''+
    '<defs><radialGradient id="bowl-inside"><stop stop-color="#334653"/><stop offset=".8" stop-color="#637783"/><stop offset="1" stop-color="#a5afb0"/></radialGradient><linearGradient id="fresh-water" x2="0" y2="1"><stop stop-color="#548292"/><stop offset=".55" stop-color="#86bdc6"/><stop offset="1" stop-color="#b7d9d3"/></linearGradient></defs><ellipse cx="529" cy="233" rx="25" ry="5" fill="url(#bowl-inside)"/><ellipse class="bowl-surface" cx="529" cy="234" rx="24" ry="4" fill="url(#fresh-water)"/><g class="impact-rings" fill="none" stroke="#dcf5f2" stroke-width=".65"><ellipse cx="521" cy="233" rx="9" ry="1.9"/><ellipse cx="523" cy="233" rx="14" ry="2.6"/></g>'+
    '<ellipse cx="572" cy="244" rx="17" ry="3" fill="#473e3d" opacity=".22"/><g transform="translate(603 149) scale(-1.95 1.95)"><image href="sprites/hero0-hd.png" x="0" y="0" width="31" height="48" style="image-rendering:pixelated"/><svg width="31" height="33" viewBox="0 0 31 33" overflow="hidden"><image href="sprites/hero2-hd.png" width="31" height="48" style="image-rendering:pixelated"/></svg></g><path class="happy-heart" d="M494 205c-9-6-10-10-6-12 3-2 5 0 6 2 2-3 5-4 7-2 4 4-2 9-7 12z" fill="#df7775" stroke="#6f4142" stroke-width="1.2"/><g class="water-ribbon" fill="none" stroke-linecap="round"><path stroke="#76b8c9" stroke-width="2.2"/><path stroke="#dbf3f0" stroke-width=".7"/></g><image class="park-pitcher" href="sprites/lemon-pitcher-empty-v1.png" x="530" y="184" width="29" height="29"/></svg>'+
    '<span class="bowl-gauge"><i id="bowl-level"></i><b></b></span><span id="water-cue">Start pouring</span></button>');
}
function waterDog(){
  const cue=byId("water-cue"),level=byId("bowl-level");
  if(bowlPourAt===null){
    bowlPourAt=Date.now();gameSound("pour");
    function paint(){
      if(bowlPourAt===null || !level?.isConnected || !byId("modal").open)return;
      const fill=Math.min(1,(Date.now()-bowlPourAt)/2400);
      level.style.height=fill*100+"%";
      const board=level.closest(".water-game");
      board.style.setProperty("--water",fill);
      const angle=Math.min(1,fill*12)*47;
      const radians=-angle*Math.PI/180;
      const lipX=554-22*Math.cos(radians)+11*Math.sin(radians);
      const lipY=200-22*Math.sin(radians)-11*Math.cos(radians);
      board.querySelector(".park-pitcher").setAttribute("transform","rotate("+(-angle)+" 554 200)");
      const flow="M"+lipX+" "+lipY+" Q"+(lipX-6)+" "+(lipY+2)+" 521 233";
      for(const path of board.querySelectorAll(".water-ribbon path"))path.setAttribute("d",flow);
      board.classList.toggle("is-pouring",fill<1);
      cue.textContent=fill<.58?"Pouring…":fill<=.87?"Stop here!":"Tap to try again";
      requestAnimationFrame(paint);
    }
    paint();return;
  }
  const fill=(Date.now()-bowlPourAt)/2400;
  bowlPourAt=null;
  if(fill<.58 || fill>.87){
    level.style?.setProperty("height","0%");
    const board=level.closest?.(".water-game");
    board?.classList.remove("is-pouring");
    board?.querySelector(".park-pitcher").removeAttribute("transform");
    board?.style.setProperty("--water",0);
    cue.textContent=fill<.58?"A little more. Tap to retry.":"Too full. Tap to retry.";return;
  }
  if(employeeSite)state.jobsToday.dogs.step=2;else state.work.dogs=2;save();
  const board=level.closest?.(".water-game");
  if(!board)return;
  board.disabled=true;
  board.classList.remove("is-pouring");
  board.classList.add("drinking");
  const dog=board.querySelector("#drinking-dog"),shadow=board.querySelector("ellipse");
  const travel=Number(dog.dataset.travel),foot=Number(dog.dataset.foot);
  const lean=dog.querySelector("#lap-lean"),tongue=dog.querySelector(".lapping-tongue");
  board.querySelector(".park-pitcher").removeAttribute("transform");
  const name=dogName(),start=performance.now(),reduced=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  cue.textContent=name+" is drinking…";
  let happy=false;
  function drink(now){
    if(!board.isConnected || !byId("modal").open)return;
    const age=now-start,approach=reduced?1:Math.min(1,age/490);
    const laps=Math.min(1,Math.max(0,(age-780)/1650));
    const depth=Math.min(1,Math.max(0,(age-490)/290),Math.max(0,(2690-age)/260));
    const beat=(laps*5)%1;
    const angle=depth*(reduced?18:17-Math.cos(beat*Math.PI*2));
    lean.setAttribute("transform","rotate("+angle+" "+lean.dataset.pivot+")");
    const hop=age>=2690 && !reduced?4*Math.abs(Math.sin(Math.min(1,(age-2690)/600)*Math.PI*2)):0;
    const dx=travel*approach;
    dog.setAttribute("transform","translate("+dx+" "+(-hop-(reduced?0:1.4*Math.abs(Math.sin(approach*Math.PI*3))))+")");
    shadow.setAttribute("cx",456+dx);shadow.setAttribute("cy",foot-1);
    tongue.style.opacity=(!reduced && laps>0 && laps<1 && beat>.30 && beat<.77)?1:0;
    board.style.setProperty("--water",fill*(1-.78*laps));
    board.style.setProperty("--lap-ring",laps>0 && laps<1?1-beat:0);
    if(age>=2690 && !happy){
      happy=true;board.classList.add("satisfied");cue.textContent=name+" is happy!";gameSound("happy-bark");
    }
    if(age<3650){requestAnimationFrame(drink);return;}
    openTown();announce(name+" had a drink. Return to the owner’s porch.");
  }
  requestAnimationFrame(drink);
}
function animateTrailWalk(dog,from,to){
  const walkers=byId("trail-walkers");
  if(!from || !walkers?.isConnected || window.matchMedia("(prefers-reduced-motion: reduce)").matches)return;
  const started=Date.now(),duration=700;
  function frame(){
    if(!walkers.isConnected || !byId("modal").open)return;
    const t=Math.min(1,(Date.now()-started)/duration),ease=t*t*(3-2*t);
    walkers.setAttribute("transform","translate("+((from[0]+(to[0]-from[0])*ease)*8.32)+" "+((from[1]+(to[1]-from[1])*ease)*3.84)+")");
    byId("trail-figures").innerHTML=trailPeople(dog,t===1?0:Math.floor(t*8)%2);
    if(t<1)requestAnimationFrame(frame);
  }
  frame();
}
function dogTrailAction(p,key){
  const walk=p.dogWalk??={point:0},route=dogTrails[p.till.orders%4];
  if(key==="pauseTrail"){save();openTown();return;}
  if((walk.point===1 || walk.point===3) && walk.recalled!==walk.point){
    if(key!=="recallDog" || !recallMeter)return;
    const now=Date.now(),level=Math.min(100,recallLevel(now)+15);
    recallMeter={level,at:now};
    if(level===100){walk.recalled=walk.point;save();}
    return;
  }
  if(key!=="matchPace")return;
  const period=dogPaceMs[p.till.orders%4];
  const phase=((Date.now()-trailBeatAt)%period)/period;
  if(phase<.5 || phase>.83){announce("Watch for green, then tap.");return;}
  const from=route[walk.point++];
  if(walk.point===route.length-1){finishDogTrail(p);return;}
  save();leashGame(p,from);
}
const dirtTargets=[[28,54],[51,35],[74,57]];
function washGame(p){
  const left=dirtTargets.map(([x,y],i)=>p.cleanMask&(1<<i)?"":'<button class="mud" style="left:'+x+'%;top:'+y+'%" data-mud="'+i+'" aria-label="Spray mud spot '+(i+1)+'">●</button>').join("");
  npc("Spray the mud","Wash bay","Tap or swipe the mud.",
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
function lemonSqueezeTarget(p){
  return 4*Math.min(5,Math.max(2,Math.ceil(p.batch/3)));
}
function lemonSqueezeGame(p){
  const target=lemonSqueezeTarget(p),done=p.lemonPresses??0;
  const art='<span class="citrus-tools"><span class="citrus-press"><img src="sprites/counter-juicer-v1.png" alt=""><i class="lemon-half"></i><i class="citrus-drops"></i></span><span class="citrus-jug"><img src="sprites/lemon-pitcher-empty-v1.png" alt=""><img class="citrus-fill" src="sprites/lemon-pitcher-juice-v1.png" alt=""></span></span>';
  npc("Juice the lemons",employeeSite?jobs.lemonade.boss:homeShift("lemonade")?"Kitchen counter":"Citrus press","Tap the lemon to fill the pitcher.",
    '<button class="citrus-game" id="lemon-press" data-screen-tap data-mini="squeezeLemon" aria-label="Squeeze the lemon" style="--juice:'+done/target*100+'%;--rind:'+(1-(done%4)*.15)+'">'+art+'<span class="citrus-count" id="lemon-count">Lemon half '+(1+Math.floor(done/4))+' of '+target/4+'</span></button>');
  const press=byId("lemon-press");
  press.focus({preventScroll:true});
  press.onkeydown=e=>{if(e.repeat && (e.code==="Space" || e.key==="Enter"))e.preventDefault();};
}
function squeezeLemon(p){
  const target=lemonSqueezeTarget(p);
  p.lemonPresses=(p.lemonPresses??0)+1;
  if(p.lemonPresses>=target){
    delete p.lemonPresses;
    if(employeeSite){advancePaidStation("lemonade",p);return;}
    advanceTask("lemonade",0);
    announce("Pitcher juiced! Take it to the fridge for ice.");return;
  }
  save();
  const press=byId("lemon-press");
  if(!press.isConnected)return;
  press.style.setProperty("--juice",p.lemonPresses/target*100+"%");
  press.style.setProperty("--rind",1-(p.lemonPresses%4)*.15);
  byId("lemon-count").textContent="Lemon half "+(1+Math.floor(p.lemonPresses/4))+" of "+target/4;
  press.dataset.pulse=p.lemonPresses%2;
}
function lemonadeTray(count){
  if(!count)return "";
  const cups='<img src="sprites/lemon-glass-full-v1.png" alt="">'.repeat(count);
  return '<div class="lemonade-tray" role="img" aria-label="'+count+' filled '+(count===1?'cup':'cups')+'">'+cups+'</div>';
}
function pourGame(p){
  const qty=orderSize("lemonade",p),filled=p.cups??0;
  const who=customerLook("lemonade",p,p.till.orders);
  if(filled>=qty){
    npc("Order ready",who,filled+" "+(filled===1?"cup is":"cups are")+" ready.",
      '<div class="lemonade-service finished">'+lemonadeTray(filled)+'</div>'+stationButton("takeLemonade",homeShift("lemonade")?"Pick up the order":"Serve the order"));
    return;
  }
  const scene='<button id="pour-control" class="lemon-pour" aria-label="Hold the pitcher or glass to pour lemonade"><svg viewBox="68 0 175 120" aria-hidden="true">'+
    '<defs><clipPath id="glass-level"><rect id="juice-height" x="88" y="114" width="80" height="80"/></clipPath></defs>'+
    '<ellipse cx="125" cy="114" rx="24" ry="4" fill="#654532" opacity=".38"/>'+
    '<image href="sprites/lemon-glass-empty-v1.png" x="91" y="45" width="72" height="74"/>'+
    '<image href="sprites/lemon-glass-full-v1.png" x="91" y="45" width="72" height="74" clip-path="url(#glass-level)"/>'+
    '<path class="lemon-ribbon" d="M126 42 Q123 47 125 93" stroke="#ffe18a" stroke-width="3.5" fill="none"/>'+
    '<image class="lemon-source" href="sprites/lemon-pitcher-full-v1.png" x="130" y="1" width="90" height="92"/>'+
    '<path d="M104 64h39" stroke="#72472b" stroke-width="1.6" stroke-dasharray="3 2"/><path d="m102 64-5-3v6z" fill="#fff2cb" stroke="#72472b"/></svg></button>';
  npc("Pour the lemonade",who,"Hold to pour. Release at the line. Cup "+(filled+1)+" of "+qty+".",
    '<div class="lemonade-service">'+scene+lemonadeTray(filled)+'</div>');
  const btn=byId("pour-control");if(!btn?.isConnected)return;
  btn.focus({preventScroll:true});
  let start=null,frame,pourVoice;
  const level=()=>Math.min(125,(p.fill??0)+(start===null?0:(performance.now()-start)/19));
  function paint(){
    byId("juice-height").setAttribute("y",Math.max(48,114-level()*.50));
    btn.classList.toggle("pouring",start!==null);
    if(start!==null && btn.isConnected)frame=requestAnimationFrame(paint);
  }
  function down(){if(start===null){pourVoice=gameSound("pour");start=performance.now();paint();}}
  function up(){
    if(start===null)return;pourVoice?.disconnect();const amount=level();start=null;cancelAnimationFrame(frame);
    finishPour(p,amount);
  }
  btn.onpointerdown=e=>{btn.setPointerCapture(e.pointerId);down();};btn.onpointerup=up;btn.onpointercancel=()=>{if(start!==null){p.fill=level();start=null;cancelAnimationFrame(frame);pourVoice?.disconnect();save();paint();}};
  btn.onkeydown=e=>{if([" ","Enter"].includes(e.key)){e.preventDefault();down();}};btn.onkeyup=e=>{if([" ","Enter"].includes(e.key)){e.preventDefault();up();}};btn.onblur=()=>{pourVoice?.disconnect();if(start!==null){p.fill=level();start=null;cancelAnimationFrame(frame);save();}};paint();
}
function finishPour(p,amount){
  if(amount<94){p.fill=amount;save();pourGame(p);announce("A little short. Top it up.");return;}
  const spilled=amount>109 && p.batch-(p.waste??0)-p.till.sold-(p.cups??0)>1;
  if(spilled)loseStock(p,1);
  p.fill=0;p.cups=(p.cups??0)+1;save();
  pourGame(p);
  if(spilled)announce("Spilled one cup’s worth from the pitcher.");
}
document.addEventListener("click",e=>{
  const modal=byId("modal");
  if(!jobsite || !modal.open)return;
  let btn=e.target.closest("button");
  if(!btn){
    // Native modal backdrops send their clicks to the dialog itself.
    if(e.target.closest("dialog")!==modal || e.target.closest("a,input,select,textarea,summary,label"))return;
    btn=modal.querySelector('[data-screen-tap]:not(:disabled):not([hidden]),[data-tool="roll"] [data-roll-section]:not(:disabled),[data-tool="cut"] [data-mini="workDough"]:not([hidden])');
  }
  if(!btn || btn.disabled)return;
  const key=btn.dataset.mini,id=jobsite,p=employeeSite?state.jobsToday?.[id]:state.plans[id];
  if(!p || (!employeeSite && p.staff!=="owner"))return;
  const step=employeeSite?p.step:(state.work[id]??0);
  if(key==="takeLemonade" && id==="lemonade" && step===2 && p.till && p.cups>0 && p.cups>=orderSize(id,p)){
    if(employeeSite){
      const t=p.till,now=Date.now();
      t.sold+=orderSize(id,p);t.orders++;t.last={time:now};t.arrival=now;
      delete p.cups;
      if(t.sold>=t.target){advancePaidStation(id,p);return;}
      animateJob(id,2,"handoff");save();openTown();announce("Order served. Your next customer is on the way.");return;
    }
    if(!homeShift(id) && Date.now()<p.till.arrival+850){announce("Your customer is walking up.");return;}
    if(homeShift(id) && p.admittedOrder!==p.till.orders)return;
    byId("modal").close();delete p.cups;finishOrder(id);
    if(homeShift(id))announce("Take the cups to the front door.");
    return;
  }
  if(key==="squeezeLemon" && id==="lemonade" && step===0 && (employeeSite || homeShift(id)) && p.batch && p.till){
    squeezeLemon(p);return;
  }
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
  if(employeeSite && !["dogs","crafts","car"].includes(id))return;
  if(id==="crafts" && step===1 && key){
    const cord=p.beads??=[];
    if(/^bead[012]$/.test(key) && cord.length<4){cord.push(Number(key.slice(-1)));gameSound("bead");}
    else if(key==="undo")cord.pop();
    else if(key==="tie"){
      if(cord.join()!==braceletPattern(p).join()){announce("Check the sketch. Slide off beads to fix the pattern.");return;}
      delete p.beads;if(employeeSite)advancePaidStation(id,p);else advanceTask(id,1);return;
    }else return;
    save();craftGame(p);
  }
  if(id==="dogs" && step===1 && p.parkStop && key==="waterDog"){waterDog();return;}
  if(id==="dogs" && step===1 && !p.parkStop && key){dogTrailAction(p,key);return;}
  if(id==="car" && step===0 && btn.dataset.mud!==undefined){
    gameSound("spray");const bit=1<<Number(btn.dataset.mud);p.cleanMask=(p.cleanMask??0)|bit;save();
    if(p.cleanMask===7){delete p.cleanMask;if(employeeSite)advancePaidStation(id,p);else advanceTask(id,0);}else btn.hidden=true;
  }
  if(id==="web" && p.siteStage===2 && step===2 && !p.phonePassed){
    const phase=p.testPhase??0;
    if(key==="badLink"){announce("Opening hours won’t take a reservation.");return;}
    if(key!==["tryLink","fixLink","retest","confirmTest"][phase])return;
    if(phase===3){p.phonePassed=true;save();siteWorkshop(p,2);}
    else{p.testPhase=phase+1;save();phoneTest(p);}
  }
});
