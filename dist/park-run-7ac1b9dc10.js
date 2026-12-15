// Distances in trail pixels. Every gate has a clear path through its biscuit.
function newParkRun(){
  const course=[];
  let at=360,lane=1;
  for(let i=0;i<14;i++){
    const previous=lane;
    lane=(lane+1+Math.floor(Math.random()*2))%3;
    const hazards=[previous];
    if(i>=4 && Math.random()<.65)hazards.push(3-previous-lane);
    course.push({at,bone:lane,hazards,wet:Math.random()<.5});
    at+=245+Math.floor(Math.random()*66);
  }
  return {course,end:at,breakAt:5+Math.floor(Math.random()*5),squirrel:Math.random()<.5,
    lane:1,point:0,distance:0,bones:0,streak:0,slow:0};
}
function tickPark(p,travel){
  const w=p.dogWalk;
  if(w.point===w.breakAt && !w.recalled)return;
  w.distance+=travel;
  w.slow=Math.max(0,w.slow-travel);
  const gate=w.course[w.point];
  if(gate && w.distance>=gate.at){
    w.point++;
    if(gate.bone===w.lane){
      gate.won=true;w.bones++;w.streak++;
      gameSound(w.streak%3?"bead":"happy-bark");
    }else{
      w.streak=0;
      if(gate.hazards.includes(w.lane)){
        gate.hit=true;w.slow=85;gameSound("sniff");
      }
    }
    save();
    if(w.point===w.breakAt)leashGame(p);
  }
  if(w.distance>=w.end)finishDogTrail(p);
}
function leashGame(p){
  const dog=p.till.orders%4;
  if(!p.dogWalk?.course){p.dogWalk=newParkRun();save();}
  const w=p.dogWalk;
  if(w.point===w.breakAt && !w.recalled){
    distractionGame(p,dog,41,78);return;
  }
  recallMeter=null;
  showModal(`<div class="park-run">
    <header><strong id="dialog-title">${dogName()} · Park dash</strong>
    <progress max="${w.end}" value="${w.distance}" aria-label="Trail progress"></progress>
    <b id="park-score"></b><button id="park-pause">Pause</button><button id="dismiss" aria-label="Leave walk">×</button></header>
    <div class="park-field"><canvas width="1440" height="640" tabindex="0" aria-label="Tap a lane or use up and down. Collect bones and dodge cones and puddles."></canvas>
    <svg viewBox="0 0 720 320" aria-hidden="true">${[0,1].map(frame=>'<g class="park-pair">'+trailPeople(dog,frame)+'</g>').join("")}</svg>
    <div id="park-tip">Tap a lane · Catch bones · Dodge cones &amp; puddles</div></div></div>`);
  if(!document.createElement)return;
  const root=document.querySelector(".park-run"),canvas=root.querySelector("canvas"),ctx=canvas.getContext("2d");
  const pause=byId("park-pause"),tip=byId("park-tip"),score=byId("park-score"),progress=root.querySelector("progress");
  const pairs=root.querySelectorAll(".park-pair");
  const park=new Image();park.src="scenes/dogs.webp";
  let last=performance.now(),running=false,y=laneY(w.lane);
  function laneY(lane){return 164+lane*66;}
  function start(lane){
    w.lane=Math.min(2,Math.max(0,lane));
    if(!running){running=true;last=performance.now();tip.hidden=true;pause.textContent="Pause";}
    canvas.focus({preventScroll:true});
  }
  function stop(){
    running=false;pause.textContent="Go";tip.hidden=false;tip.textContent="Tap a lane to run";save();
  }
  pause.textContent="Go";
  pause.onclick=()=>running?stop():start(w.lane);
  root.onkeydown=e=>{
    if(!["ArrowDown","ArrowUp","w","s"," "].includes(e.key))return;
    if(e.key===" " && e.target.tagName==="BUTTON")return;
    e.preventDefault();
    if(e.repeat)return;
    if(e.key===" ")pause.click();
    else start(w.lane+("ArrowUp"===e.key||e.key==="w"?-1:1));
  };
  function steer(e){
    const rect=canvas.getBoundingClientRect();
    start(Math.floor(((e.clientY-rect.top)*320/rect.height-112)/66));
  }
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);steer(e);};
  canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId))steer(e);};
  canvas.focus({preventScroll:true});
  ctx.scale(2,2);
  function oval(x,y,rx,ry,color){
    ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fill();
  }
  function prop(x,y,kind){
    ctx.save();ctx.translate(x,y);
    oval(1,0,26,6,"#6d402e50");
    ctx.lineWidth=2;ctx.lineJoin="round";ctx.strokeStyle="#773c26";
    if(kind==="bone"){
      ctx.translate(0,-22+3*Math.sin(w.distance/30));ctx.rotate(-.36);
      oval(0,0,24,23,"#fff8b862");
      const bone=new Path2D("M-11 -5C-13 -17 -28 -9 -20 0C-28 10 -13 16 -11 5H11C13 16 28 10 20 0C28 -9 13 -17 11 -5Z");
      ctx.fillStyle="#cd8232";ctx.fill(bone);ctx.stroke(bone);
      ctx.translate(0,-3);ctx.fillStyle="#ffec9b";ctx.fill(bone);ctx.stroke(bone);
      oval(-17,-5,3,2,"#fff9db");oval(16,-5,3,2,"#fff9db");
    }else if(kind==="wet"){
      oval(0,-6,32,12,"#895a3c");oval(0,-5,30,10,"#598699");
      oval(0,-3,28,8,"#88c5ce");oval(-11,-6,10,1.7,"#e4f7ec");oval(12,-1,7,1.4,"#fff6cb");
    }else{
      ctx.fillStyle="#9c4326";ctx.fillRect(-23,-8,46,9);
      ctx.fillStyle="#e77538";ctx.fillRect(-22,-9,44,5);
      const cone=new Path2D("M-15 -7L-4 -43H4L15 -7Q0 -1 -15 -7Z");
      ctx.fillStyle="#f4762f";ctx.fill(cone);ctx.stroke(cone);ctx.clip(cone);
      ctx.fillStyle="#ffefc6";for(const h of [-34,-20])ctx.fillRect(-15,h,30,6);
      ctx.fillStyle="#93312466";ctx.fillRect(4,-42,12,40);
    }
    ctx.restore();
  }
  function strip(sx,sy,sw,sh,dy,dh,speed){
    const scale=park.naturalWidth/832,offset=w.distance*speed;
    for(let n=Math.floor(offset/sw);n*sw-offset<720;n++){
      ctx.save();ctx.translate(Math.round(n*sw-offset)+(n%2?sw:0),dy);
      if(n%2)ctx.scale(-1,1);
      ctx.drawImage(park,sx*scale,sy*scale,sw*scale,sh*scale,0,0,sw+.5,dh);
      ctx.restore();
    }
  }
  function paint(now){
    if(!root.isConnected || !byId("modal").open)return;
    if(document.hidden && running)stop();
    const dt=Math.max(0,Math.min(64,now-last))/1000;last=now;
    if(running && park.naturalWidth){
      const speed=(165+dog*8+128*w.distance/w.end)*(w.slow ? .44 : w.streak>=3 ? 1.14 : 1);
      tickPark(p,speed*dt);
      if(!root.isConnected)return;
    }
    y+=(laneY(w.lane)-y)*Math.min(1,dt*17);
    ctx.fillStyle="#eec296";ctx.fillRect(0,0,720,320);
    if(park.naturalWidth){
      strip(0,0,580,133,0,112,.21);
      for(let i=0;i<3;i++)strip(302,278,242,61,110+i*66,68,1);
      strip(370,355,180,27,309,14,1);
    }
    for(let i=0;i<3;i++){
      const top=laneY(i)-52;
      if(i===w.lane){ctx.fillStyle="#fff5b643";ctx.fillRect(0,top,720,66);}
      ctx.fillStyle="#fff7d496";
      for(let x=-(w.distance%54);x<720;x+=54)ctx.fillRect(x,top,30,3);
    }
    const finish=151+w.end-w.distance;
    if(finish<720)for(let i=0;i<18;i++)for(let j=0;j<2;j++){
      ctx.fillStyle=(i+j)%2?"#493a36":"#fff9df";ctx.fillRect(finish+j*11,112+i*11,11,11);
    }
    for(const gate of w.course){
      const x=151+gate.at-w.distance;
      if(x<-40 || x>760)continue;
      if(!gate.won)prop(x,laneY(gate.bone),"bone");
      gate.hazards.forEach((lane,i)=>prop(x,laneY(lane),Boolean(i)!==gate.wet?"wet":"cone"));
    }
    const frame=Math.floor(w.distance/21)%2;
    pairs.forEach((g,i)=>{
      g.style.display=i===frame?"":"none";
      g.setAttribute("transform","translate(119 "+(y-3*Math.abs(Math.sin(w.distance/13)))+") scale(1.2)");
    });
    const prev=w.course[w.point-1];
    if(prev && w.distance-prev.at<100 && (prev.won||prev.hit)){
      ctx.font="bold 21px sans-serif";ctx.lineWidth=4;ctx.strokeStyle="#50352a";
      const msg=prev.hit?"Slow!":w.streak===3?"Zoom!":"+1";
      ctx.strokeText(msg,136,y-62);ctx.fillStyle="#fff5bc";ctx.fillText(msg,136,y-62);
    }
    progress.value=w.distance;
    const label="Bones "+w.bones+(w.streak>=3?" · Boost":"");
    if(score.textContent!==label)score.textContent=label;
    requestAnimationFrame(paint);
  }
  requestAnimationFrame(paint);
}
