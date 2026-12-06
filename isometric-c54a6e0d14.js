"use strict";

const illustrations = new Map();
const illustratedProps = {
  bed:['bed',126,89], fridge:['fridge',73,102], stove:['stove',76,81],
  mix:['mix',116,92], oven:['oven',118,124], counter:['counter',124,89],
  grocer:['grocer',131,125], bank:['bank',138,132], bakery:['bakery',134,132],
  devices:['tech',130,122], stand:['stand',113,96]
};
let artRevision=0;
if(typeof Image !== 'undefined'){
  const names=[...new Set([...Object.values(illustratedProps).map(spec=>spec[0]),'tree',...Array.from({length:6},(_,i)=>'hero'+i)])];
  for(const name of names){
    const img=new Image();
    img.onload=()=>{illustrations.set(name,img);artRevision++;};
    img.src='sprites/'+name+'-v1.png';
  }
}
function stamp(ctx,name,u,v,width,height){
  const img=illustrations.get(name);
  if(!img)return false;
  const scale=Math.min(width/img.naturalWidth,height/img.naturalHeight);
  const w=img.naturalWidth*scale,h=img.naturalHeight*scale;
  ctx.drawImage(img,u-w/2,v-h,w,h);
  return true;
}
function groundDetails(ctx,outdoor){
  const random=artRandom(733);
  for(let i=0;i<(outdoor?950:520);i++){
    const x=12+random()*804,y=117+random()*287;
    if(outdoor){
      if(y>212&&y<325)continue;
      const [u,v]=scenePoint(x,y);
      ctx.fillStyle=i%7===0?'#eadb985c':'#486d4e66';
      ctx.fillRect(u,v,1,2+random()*2);
      ctx.fillRect(u+1,v-1,1,2);
    }else{
      floorFace(ctx,x,y,3+random()*12,.7,1,i%3?'#74482a38':'#fff2bc66');
    }
  }
}
// Floor coordinates remain the units used by walking, bookings and saved jobs.
function scenePoint(x,y,z=0){
  return [416+.76*(x-416)-.79*(y-260),258+.30*(x-416)+.40*(y-260)-z];
}
function floorPoint(u,v){
  const dx=u-416,dy=v-258,det=.76*.40+.79*.30;
  return [416+(.40*dx+.79*dy)/det,260+(-.30*dx+.76*dy)/det];
}
function floorFace(ctx,x,y,w,d,z,color){
  artPoly(ctx,[[x,y],[x+w,y],[x+w,y+d],[x,y+d]].map(([a,b])=>scenePoint(a,b,z)),color);
}
function block(ctx,x,y,w,d,height,base,top,front,side){
  const point=(a,b,z)=>scenePoint(x+a,y+b,base+z);
  artPoly(ctx,[point(0,d,0),point(w,d,0),point(w,d,height),point(0,d,height)],front);
  artPoly(ctx,[point(w,0,0),point(w,d,0),point(w,d,height),point(w,0,height)],side);
  floorFace(ctx,x,y,w,d,base+height,top);
}
function isoLabel(ctx,title,x,y){
  ctx.save();ctx.font='600 13px system-ui';ctx.textAlign='center';
  const w=ctx.measureText(title).width+12;
  ctx.fillStyle='#273f39';ctx.fillRect(x-w/2,y-13,w,19);
  ctx.fillStyle='#e4be78';ctx.fillRect(x-w/2,y+5,w,1);
  ctx.fillStyle='#fff3d9';ctx.fillText(title,x,y+1);ctx.restore();
}
function backdrop(ctx,outdoor){
  ctx.fillStyle=artGradient(ctx,0,0,180,480,outdoor?['#aecbc3','#bdd3c4','#8fae9b']:['#404f52','#66716a','#39494c']);
  ctx.fillRect(0,0,832,480);
  const town=!insideHome&&!jobsite;
  const timbers=['#caa27e','#c39a75','#d4ae88','#d3a985'];
  const grass=['#92aa79','#8fa878','#96ae7d','#90a975'];
  const floor=outdoor?grass:timbers;
  block(ctx,8,112,816,300,16,-16,floor[0],outdoor?'#867b5c':'#745b4c','#655b4c');
  for(let row=0;row<10;row++){
    for(let col=-1;col<13;col++){
      const left=8+col*68+(row%2)*34;
      const x=Math.max(8,left),right=Math.min(824,left+68);
      if(right>x)floorFace(ctx,x,112+row*30,right-x-.6,29.5,0,floor[(col+row*3+5)%4]);
    }
  }
  groundDetails(ctx,outdoor);
  if(!outdoor){
    const wall=insideHome?currentHome().wall:venues[jobsite]?.colors?.[0]||'#e7cbb1';
    block(ctx,8,111,816,5,68,0,'#f4e4c3',wall,'#9b8d7d');
    block(ctx,8,112,5,300,68,0,'#f4e4c3',wall,'#afa48d');
    // Timber baseboards and picture rails give the cutaway walls thickness.
    for(const z of [3,8,57]){
      block(ctx,11,117,808,3,2,z,'#dfbf91','#947553','#856d58');
      block(ctx,13,118,3,289,2,z,'#e1c89e','#ad8764','#89745e');
    }
    for(let x=24;x<800;x+=40)block(ctx,x,118,2,2,46,9,'#ae947344','#ba9b7755','#d1b89455');
    for(const x of [105,350,603]){
      block(ctx,x,118,86,4,34,20,'#947e67','#86b7bd','#726657');
      block(ctx,x+40,123,4,2,34,20,'#f3e2c7','#f3e2c7','#ac9580');
      block(ctx,x-4,117,94,11,4,18,'#e7c79d','#a58462','#826e58');
      block(ctx,x,124,86,1,2,36,'#d6c7a7','#dac9a7','#9e8d78');
      block(ctx,x-3,120,4,4,38,18,'#e5c79e','#886e52','#735e4d');
      block(ctx,x+85,120,4,4,38,18,'#e5c79e','#886e52','#735e4d');
      floorFace(ctx,x-16,130,84,87,1,'#fff4bc32');
    }
  }
  if(town){
    floorFace(ctx,8,217,816,111,1,'#cfba98');
    floorFace(ctx,8,241,816,65,2,'#677876');
    for(let x=12;x<802;x+=18){
      floorFace(ctx,x,236,17,4,2,x%4?'#dfcfb4':'#c9b597');
      floorFace(ctx,x,306,17,4,2,'#baa98e');
    }
    for(let x=15;x<805;x+=54)floorFace(ctx,x,272,25,3,3,'#e5c997');
  }else if(outdoor){
    floorFace(ctx,8,237,816,33,1,'#d5bd8b');
    if(jobsite==='dogs')floorFace(ctx,347,112,38,300,2,'#80b4ba');
    for(let x=42;x<803;x+=98){const [u,v]=scenePoint(x,123);if(!stamp(ctx,'tree',u,v,86,93))canopy(ctx,u,v,.62);}
  }else if(insideHome){
    floorFace(ctx,265,264,275,65,1,'#996855');floorFace(ctx,273,269,259,55,2,'#d6aa78');
    for(let x=281;x<522;x+=24)floorFace(ctx,x,284,13,23,3,'#9c7459');
  }
}
function isoShop(ctx,p){
  const [x,,width]=p.box,front=p.y<300?p.y-9:p.y+44;
  const d=54,h=p.y<300?65:43;
  block(ctx,x,front-d,width,d,h,0,p.roof,p.color,'#716857');
  // The original illustrated shop front is an upright plane on the building.
  const [u,v]=scenePoint(x,front,h);
  ctx.save();ctx.transform(.76,.30,0,h/96,u,v);
  storefront(ctx,{...p,box:[0,0,width,96]});ctx.restore();
  floorFace(ctx,x-2,front-d-3,width+4,d+4,h+1,p.roof);
  for(let y=front-d+8;y<front;y+=10)floorFace(ctx,x,y,width,1,h+2,'#ffffff30');
}
function homeProp(ctx,p){
  const x=p.x-25,y=p.y-34;
  const wood=['#deb88a','#aa815b','#846248'];
  const box=(dx,dy,w,d,h,z,colors)=>block(ctx,x+dx,y+dy,w,d,h,z,...colors);
  if(p.id==='bed'){
    box(-22,-25,99,62,12,0,wood);box(-22,-25,99,62,9,12,['#f8eaca','#d8c4a3','#c1aa89']);
    box(-20,-2,95,38,3,21,['#75a398','#567e77','#426964']);
    box(-12,-22,73,15,5,21,['#fff0cc','#d9c9a4','#c6b38e']);return;
  }
  if(['exit','delivery','return-room','wish','room'].includes(p.id)){
    floorFace(ctx,x,y+12,56,28,2,p.id==='wish'?'#f8dda2':'#866b51');
    if(p.id==='delivery'&&state.foodToday==='ordered')box(13,14,25,16,19,2,wood);return;
  }
  if(p.id==='fridge'){box(-4,-6,50,36,63,0,['#dae9dc','#b6cfc2','#8ba69e']);box(31,30,3,3,15,22,wood);return;}
  box(-6,-5,67,34,24,0,wood);
  const colors=p.id==='stove'?['#667773','#364a46','#2f403c']:p.id==='paper'?['#fff1cf','#e6d4af','#beac8b']:['#798f91','#495e60','#344749'];
  box(9,1,33,19,p.id==='office'?23:5,24,colors);
  if(p.id==='paper')for(let i=0;i<3;i++)floorFace(ctx,x+12,y+4+i*4,23,1,30,'#655d51');
}
let jobAnimation=null;
function animateJob(id,step,action='work'){jobAnimation={id,step,action,at:Date.now()};}
function bakeryTransfer(ctx) {
  if (jobsite !== 'cookies' || jobAnimation?.id !== 'cookies') return;
  const {step,action,at}=jobAnimation;
  const t=(Date.now()-at)/650;
  if (t<0 || t>=1 || step===0) return;
  const [,x,y]=venues.cookies.stations[step];
  const [sx,sy]=scenePoint(x-4,y-43,step===1?40:28);
  const [px,py]=scenePoint(avatar.x,avatar.y);
  const outbound=action!=='collect';
  const f=outbound?t:1-t;
  const u=(px+8)*(1-f)+sx*f, v=(py-16)*(1-f)+sy*f-Math.sin(t*Math.PI)*6;
  if(action==='handoff'){artOval(ctx,sx+t*33,sy-4-Math.sin(t*Math.PI)*5,5,3,'#dd9c57');return;}
  ctx.fillStyle='#66716b';ctx.fillRect(u-9,v,19,4);
  for(let i=0;i<3;i++)artOval(ctx,u-6+6*i,v-1,3,2,action==='load'?'#efd3a2':'#d79c60');
}
function bakeryProp(ctx,p,step,clock){
  const x=p.x-48,y=p.y-67;
  block(ctx,x,y,88,48,26,0,'#ddb486','#b3835c','#876247');
  const [u,v]=scenePoint(x+44,y+28,26);
  if(p.prop==='mix'){
    artOval(ctx,u,v-2,14,8,'#689d97');artOval(ctx,u,v-5,12,4,'#efd3a2');
    const stirring=jobAnimation?.id==='cookies'&&jobAnimation.step===0&&Date.now()-jobAnimation.at<1000;
    const offset=stirring?Math.sin(clock/65)*6:4;
    artPoly(ctx,[[u+offset,v-6],[u+offset+5,v-22],[u+offset+8,v-22],[u+offset+2,v-6]],'#855c40');
  }else if(p.prop==='oven'){
    block(ctx,x+8,y+2,66,33,30,26,'#8d9691','#566663','#43534f');
    const baking=!!state.ovenReady||!!state.plans.cookies?.helperReady;
    block(ctx,x+15,y+35,48,2,17,31,'#66716b',baking?'#efab58':'#343e3d','#495648');
    if(baking)for(let i=0;i<3;i++){const phase=(clock/800+i/3)%1;artOval(ctx,u+i*4,v-31-12*phase,2,2,'#f3e8d980');}
  }else if(cookieTrayOnCounter(state.plans.cookies)){
    const p=state.plans.cookies,left=Math.max(0,(p.batch??28)-(p.till?.sold??0));
    floorFace(ctx,x+9,y+6,56,27,27,'#636d67');
    for(let i=0;i<Math.min(left,9);i++){const [a,b]=scenePoint(x+16+i%3*15,y+10+Math.floor(i/3)*7,29);artOval(ctx,a,b,3,2,'#e3a65c');}
  }
}
function spotAnchor(p){
  if(!insideHome&&!jobsite&&!p.direction)return scenePoint(p.x,p.y<300?p.y-8:p.y+44);
  return scenePoint(p.x,p.y);
}
function isoPick(u,v){
  // Signs and upright props get first pick; floor movement uses the inverse camera.
  return places().slice().sort((a,b)=>spotAnchor(b)[1]-spotAnchor(a)[1]).find(p=>{
    const [x,y]=spotAnchor(p),width=p.direction?55:Math.min(63,Math.max(32,p.box[2]*.36));
    return Math.abs(u-x)<width && v>=y-(insideHome?65:82) && v<=y+12;
  });
}
function makeIsoScene(ctx,outdoor){
  backdrop(ctx,outdoor);
  const props=places().map(p=>{
    const [u,v]=spotAnchor(p);
    // Isolate each prop so passing behind it can occlude the player.
    const tile=document.createElement('canvas');tile.width=400;tile.height=360;
    const brush=tile.getContext('2d');brush.scale(2,2);brush.translate(100-u,149-v);
    const key=insideHome?p.id:jobsite?(jobsite==='cookies'?p.prop:null):p.venue??p.id;
    const spec=illustratedProps[key];
    const illustrated=spec && stamp(brush,spec[0],u,v-3,spec[1],spec[2]);
    if(illustrated){ /* The moving work items are drawn separately below. */ }
    else if(insideHome)homeProp(brush,p);
    else if(!jobsite&&!p.direction){
      if(['dogs','yard','garden'].includes(p.venue??p.id)){
        floorFace(brush,p.x-54,p.y-48,106,43,1,'#899864');
        for(let k=0;k<3;k++){const [a,b]=scenePoint(p.x-35+k*34,p.y-30);if(!stamp(brush,'tree',a,b,40,48))canopy(brush,a,b,.35);}
      }else isoShop(brush,p);
    }else if(jobsite&&jobsite!=='cookies'&&p.prop){
      brush.save();brush.translate(u,v+3);brush.scale(.82,.82);paintVenue(brush,jobsite,p.prop);brush.restore();
    }
    const title=p.name.length>22?p.name.slice(0,21)+'…':p.name;
    const draw=(clock)=>{
      if(!illustrated && jobsite==='cookies'&&p.prop)bakeryProp(sceneContext,p,state.work.cookies,clock);
      sceneContext.drawImage(tile,u-100,v-149,200,180);
      if(illustrated && jobsite==='cookies'){
        if(p.prop==='oven' && (state.ovenReady || state.plans.cookies?.helperReady)){
          artOval(sceneContext,u-7,v-49,11,5,'#ffa43b88');
          for(let j=0;j<3;j++){const phase=(clock/1100+j/3)%1;artOval(sceneContext,u+8+phase*5,v-97-phase*13,2+phase,2,'#f1e6cd82');}
        }
        if(p.prop==='mix' && jobAnimation?.id==='cookies' && jobAnimation.step===0 && Date.now()-jobAnimation.at<850){
          const t=clock/80;artOval(sceneContext,u+Math.sin(t)*7,v-38+Math.cos(t)*2,3,2,'#f4d4a0');
        }
        if(p.prop==='counter' && cookieTrayOnCounter(state.plans.cookies)){
          const plan=state.plans.cookies;
          floorFace(sceneContext,p.x-35,p.y-28,38,19,32,'#666e69');
          for(let i=0;i<Math.min(8,(plan.batch??28)-(plan.till?.sold??0));i++){
            const [a,b]=scenePoint(p.x-31+i%4*9,p.y-24+Math.floor(i/4)*9,34);
            artOval(sceneContext,a,b,2.8,1.9,'#df9e57');sceneContext.fillStyle='#6e4737';sceneContext.fillRect(a,b-1,1,1);
          }
        }
      }
      isoLabel(sceneContext,title,u,v-4);
    };
    return {depth:v-2,draw};
  });
  let sceneContext;
  return (target,clock,actors)=>{sceneContext=target;[...props,...actors].sort((a,b)=>a.depth-b.depth).forEach(item=>item.draw(clock));};
}
function anchored(ctx,x,y,draw){
  const [u,v]=scenePoint(x,y);ctx.save();ctx.translate(u-x,v-y);draw();ctx.restore();
}
