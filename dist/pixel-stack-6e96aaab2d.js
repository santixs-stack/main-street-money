"use strict";

// Pieces are small groups of pixels for the client's page.
const pixelWidth=8, pixelHeight=12, pixelGoal=5;
const pixelShapes=[
  [[0,0],[1,0],[2,0]],
  [[0,0],[1,0],[0,1]],
  [[0,0],[1,0],[0,1],[1,1]],
  [[0,0],[1,0],[2,0],[1,1]],
  [[0,0],[0,1],[1,1],[2,1]],
  [[0,0],[1,0]],
  [[0,0],[1,0],[2,0],[3,0]],
  [[0,0],[1,0],[1,1],[2,1]]
];
const pixelColors=["#6cdbc6","#ff987a","#ffd074","#ab9be9","#76bafa","#f5a4bc","#add977","#f1af62"];
function pixelRow(){return Array(pixelWidth).fill(0);}
function pixelInterval(run){return Math.max(125,6000*Math.pow(.86,Math.max(0,run.elapsed-6000)/18000));}
function pixelFits(run,x,y,cells=run.cells){
  return cells.every(([dx,dy])=>run.grid[y+dy]?.[x+dx]===0);
}
function nextPixel(run){
  if(!run.bag.length){
    run.bag=pixelShapes.map((_,i)=>i);
    for(let i=run.bag.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [run.bag[i],run.bag[j]]=[run.bag[j],run.bag[i]];
    }
  }
  return run.bag.pop();
}
function spawnPixel(run){
  run.type=run.next;
  run.next=nextPixel(run);
  run.cells=pixelShapes[run.type];
  run.x=Math.floor((pixelWidth-1-Math.max(...run.cells.map(([x])=>x)))/2);
  run.y=0;
  run.fall=0;
  run.over=!pixelFits(run,run.x,0);
}
function newPixelRun(){
  const run={grid:Array.from({length:pixelHeight},pixelRow),bag:[],rows:0,score:0,elapsed:0};
  run.next=nextPixel(run);
  spawnPixel(run);
  return run;
}
function pixelLanding(run){
  let y=run.y;
  while(pixelFits(run,run.x,y+1))y++;
  return y;
}
function turnPixel(run){
  const edge=Math.max(...run.cells.map(([,y])=>y));
  const rotated=run.cells.map(([x,y])=>[edge-y,x]);
  for(const shift of [0,-1,1,-2,2]){
    if(pixelFits(run,run.x+shift,run.y,rotated)){
      run.cells=rotated;
      run.x+=shift;
      return;
    }
  }
}
function lockPixels(run){
  for(const [dx,dy] of run.cells)run.grid[run.y+dy][run.x+dx]=run.type+1;
  run.grid=run.grid.filter(row=>row.includes(0));
  const cleared=pixelHeight-run.grid.length;
  while(run.grid.length<pixelHeight)run.grid.unshift(pixelRow());
  run.rows+=cleared;
  run.score+=cleared*cleared*100;
  state.pixelBest=Math.max(state.pixelBest||0,run.score);
  spawnPixel(run);
  return cleared;
}
function paintPixels(canvas,run){
  const ctx=canvas.getContext("2d");
  const unit=canvas.width/pixelWidth;
  ctx.fillStyle="#182a36";
  ctx.fillRect(0,0,canvas.width,canvas.height);
  function tile(x,y,color,guide=false){
    const left=x*unit+2,top=y*unit+2,size=unit-4;
    ctx.fillStyle=color;
    if(guide){
      ctx.strokeStyle=color;ctx.lineWidth=2;
      ctx.strokeRect(left+2,top+2,size-4,size-4);
      return;
    }
    ctx.fillRect(left,top,size,size);
    if(color==="#213744")return;
    ctx.fillStyle="#fff6d86b";ctx.fillRect(left,top,size,5);
    ctx.fillStyle="#17233340";ctx.fillRect(left,top+size-6,size,6);
    ctx.fillRect(left+size-4,top,4,size-6);
  }
  run.grid.forEach((row,y)=>row.forEach((cell,x)=>tile(x,y,cell?pixelColors[cell-1]:"#213744")));
  if(run.over)return;
  const bottom=pixelLanding(run);
  for(const [dx,dy] of run.cells)tile(run.x+dx,bottom+dy,pixelColors[run.type],true);
  for(const [dx,dy] of run.cells)tile(run.x+dx,run.y+dy,pixelColors[run.type]);
}
function pixelStudio(job,client){
  const run=job.stack??=newPixelRun();
  delete job.tiles;
  delete job.selectedTile;
  save();
  const art=client.scene==="apartment"?"sprites/apartment-v1.webp":venueScene(client.scene);
  showModal(`<div class="pixel-studio">
    <section class="pixel-info">
      <h2 id="dialog-title">Pixel Stack</h2>
      <img src="${art}" alt="${client.name}">
      <strong id="pixel-rows"></strong>
      <progress max="5" id="pixel-progress" aria-label="Rows cleared"></progress>
      <div>Score <b id="pixel-score"></b></div>
      <div>Best <b id="pixel-best"></b></div>
      <button data-stack="left" aria-label="Move left">←</button>
      <button data-stack="right" aria-label="Move right">→</button>
    </section>
    <div class="pixel-field">
      <canvas width="384" height="576" aria-label="Fill five horizontal rows. Left and Right move. Up or Space rotates. Down drops."></canvas>
      <div class="pixel-message" hidden role="status"></div>
    </div>
    <section class="pixel-tools">
      <button id="dismiss">Close ×</button>
      <div>Next</div><div id="pixel-next"></div>
      <button data-stack="pause">Pause</button>
      <button data-stack="finish" hidden>Finish</button>
      <button data-stack="turn" aria-keyshortcuts="ArrowUp Space" title="Rotate (Up or Space)">↻ Turn</button>
      <button data-stack="drop" aria-keyshortcuts="ArrowDown" title="Drop (Down)">↓ Drop</button>
    </section></div>`);
  if(!document.createElement)return;
  const root=byId("modal").querySelector(".pixel-studio");
  const canvas=root.querySelector("canvas"),message=root.querySelector(".pixel-message");
  const control=key=>root.querySelector('[data-stack="'+key+'"]');
  let paused=false,last=performance.now(),preview=-1;
  function draw(){
    paintPixels(canvas,run);
    byId("pixel-rows").textContent=run.rows<pixelGoal?"Rows "+run.rows+" / 5":run.rows+" rows ✓";
    byId("pixel-progress").value=run.rows;
    byId("pixel-score").textContent=run.score;
    byId("pixel-best").textContent=state.pixelBest||0;
    if(preview!==run.next){
      preview=run.next;
      const shape=pixelShapes[preview];
      const width=1+Math.max(...shape.map(([x])=>x));
      const next=byId("pixel-next");
      next.style.gridTemplateColumns="repeat("+width+",1fr)";
      next.innerHTML=shape.map(([x,y])=>'<i style="grid-area:'+(y+1)+' / '+(x+1)+';background:'+pixelColors[preview]+'"></i>').join("");
    }
    const passed=run.rows>=pixelGoal;
    control("finish").hidden=!passed;
    control("pause").hidden=run.over||!!run.offer;
    control("pause").textContent=paused?"Resume":"Pause";
    for(const key of ["left","right","turn","drop"])control(key).disabled=paused||run.over||!!run.offer;
    message.hidden=!(run.over||run.offer||paused);
    if(!message.hidden){
      const title=run.over?(passed?"Goal reached!":"Stack full"):run.offer?"5 rows cleared!":"Paused";
      const action=run.over?(passed?"":"<button data-stack='retry'>Try again</button>"):run.offer?"<button data-stack='continue'>Keep playing</button>":"";
      message.innerHTML='<strong>'+title+'</strong>'+action;
    }
  }
  function place(){
    const before=run.rows;
    const cleared=lockPixels(run);
    if(before<pixelGoal && run.rows>=pixelGoal && !run.over)run.offer=true;
    save();
    if(cleared){
      musicAccent("puzzle");
      if(!window.matchMedia("(prefers-reduced-motion: reduce)").matches)
        canvas.animate([{filter:"brightness(1.55)"},{filter:"brightness(1)"}],{duration:260});
    }
  }
  function act(key){
    if(key==="retry" && run.over && run.rows<pixelGoal){
      delete job.stack;
      pixelStudio(job,client);
      return;
    }
    if(key==="continue" && run.offer){run.offer=false;canvas.focus({preventScroll:true});last=performance.now();save();}
    else if(key==="pause" && !run.over && !run.offer){paused=!paused;last=performance.now();save();}
    else if(paused||run.over||run.offer)return;
    else if(key==="turn")turnPixel(run);
    else if(key==="drop"){run.y=pixelLanding(run);place();}
    else if(key==="down"){
      if(pixelFits(run,run.x,run.y+1))run.y++;
      else place();
      run.fall=0;
    }else{
      const x=run.x+(key==="left"?-1:1);
      if(pixelFits(run,x,run.y))run.x=x;
    }
    draw();
  }
  root.onclick=event=>{
    const key=event.target.closest("button")?.dataset.stack;
    if(key && key!=="finish")act(key);
  };
  root.onkeydown=event=>{
    const key={ArrowLeft:"left",ArrowRight:"right",ArrowDown:"drop",ArrowUp:"turn"," ":"turn",p:"pause"}[event.key];
    if(!key || event.altKey || event.metaKey || event.ctrlKey)return;
    if(event.key===" " && !["turn","left","right","drop"].includes(event.target.dataset.stack) && event.target.tagName==="BUTTON")return;
    event.preventDefault();
    if(!event.repeat || ["left","right"].includes(key))act(key);
  };
  canvas.onclick=()=>act("turn");
  canvas.tabIndex=0;
  canvas.focus({preventScroll:true});
  function tick(now){
    if(!root.isConnected || !byId("modal").open)return;
    const dt=Math.max(0,Math.min(250,now-last));
    last=now;
    if(!paused && !run.offer && !run.over && !document.hidden){
      run.elapsed+=dt;
      run.fall+=dt;
      if(run.fall>=pixelInterval(run))act("down");
    }
    requestAnimationFrame(tick);
  }
  draw();
  requestAnimationFrame(tick);
}
