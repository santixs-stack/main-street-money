"use strict";

const illustrations = new Map();
const illustratedProps = {
  bed:['bed',126,89], fridge:['fridge',73,102], stove:['stove',76,81],
  mix:['mix',116,92], oven:['oven',118,124], counter:['counter',124,89],
  grocer:['grocer',131,125], bank:['bank',138,132], bakery:['bakery',134,132],
  devices:['tech',130,122], stand:['stand',113,96]
};
let artRevision=0;
const requestedArt=new Set();
function requestArt(name){
  if(typeof Image==='undefined' || requestedArt.has(name))return;
  requestedArt.add(name);
  const img=new Image();
  img.onload=()=>{illustrations.set(name,img);artRevision++;};
  img.src=name==='apartment'?'sprites/apartment-v1.webp':'sprites/'+name+'-v1.png?v=pixel2';
}
for(let i=0;i<6;i++)requestArt('hero'+i);
const shopArt={house:'house',workshop:'workshop',plants:'greenhouse',crafts:'craftshop',car:'carshop',bike:'cycleshop',shoes:'shoeshop',web:'webstudio',design:'printshop',yard:'yardgate',dogs:'doggate',garden:'gardenmarket'};
const homeArt={computer:'code',paper:'paper',phone:'telephone',wish:'wish',exit:'exit',room:'exit','return-room':'exit',delivery:'delivery',office:'office'};
function illustrationFor(p){
  if(insideHome){
    const domestic={packing:['packtable',74,49],exit:['flatdoor',58,71],room:['flatdoor',53,64],'return-room':['flatdoor',53,64],counter:['packtable',74,49],
      stove:['homestove',67,66],fridge:['homefridge',58,83],mix:['homemixer',67,62],phone:['handset',44,52],computer:['homedesk',74,61],
      office:['homedesk',88,73],bed:['homebed',102,78],paper:['homepaper',42,45],wish:['wishboard',40,43]};
    const furniture=domestic[p.prop??p.id];
    if(furniture)return furniture;
    if(p.prop)return illustratedProps[p.prop]??[p.prop,78,64];
    if(p.id==="computer")return [state.desk?"office":"code",84,68];
    const name=homeArt[p.id];
    if(name)return [name,p.id==='office'?90:60,p.id==='delivery'?31:58];
    return illustratedProps[p.id];
  }
  if(jobsite && p.prop)return illustratedProps[p.prop]??[p.prop,119,95];
  if(jobsite || p.direction)return;
  const key=p.venue??p.id;
  return illustratedProps[key]??(shopArt[key] && [shopArt[key],131,119]);
}
function stamp(ctx,name,u,v,width,height){
  const img=illustrations.get(name);
  if(!img){requestArt(name);return false;}
  const scale=Math.min(width/img.naturalWidth,height/img.naturalHeight);
  const w=img.naturalWidth*scale,h=img.naturalHeight*scale;
  ctx.imageSmoothingEnabled=false;
  ctx.drawImage(img,Math.round(u-w/2),Math.round(v-h),w,h);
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
  if(inApartment())return [x,y-z];
  return [416+.76*(x-416)-.79*(y-260),258+.30*(x-416)+.40*(y-260)-z];
}
function floorPoint(u,v){
  if(inApartment())return [u,v];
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
  ctx.save();ctx.font='bold 11px monospace';ctx.textAlign='center';
  const w=ctx.measureText(title).width+12;
  ctx.fillStyle='#40323e';ctx.fillRect(x-w/2-1,y-13,w+2,16);ctx.fillStyle='#fff0d8';ctx.fillRect(x-w/2,y-12,w,14);

  ctx.fillStyle='#40323e';ctx.fillText(title,x,y-1);ctx.restore();
}
// Project painted materials onto the same floor and wall planes as the props.
function surface(ctx,name,origin,axisX,axisY,width,height,repeat,opacity=1){
  const img=illustrations.get(name);
  if(!img){requestArt(name);return false;}
  const scale=repeat/img.naturalWidth;
  ctx.save();ctx.globalAlpha*=opacity;
  ctx.transform(axisX[0]*scale,axisX[1]*scale,axisY[0]*scale,axisY[1]*scale,...origin);
  ctx.fillStyle=ctx.createPattern(img,'repeat');
  ctx.fillRect(0,0,width/scale,height/scale);ctx.restore();
  return true;
}
function paving(ctx,name,x,y,w,h,repeat,opacity=1){
  return surface(ctx,name,scenePoint(x,y),[.76,.30],[-.79,.40],w,h,repeat,opacity);
}
function contactShadow(ctx,x,y,w,h){
  ctx.save();ctx.translate(x,y);ctx.scale(w,h);
  const g=ctx.createRadialGradient(0,0,.12,0,0,1);
  g.addColorStop(0,'rgba(49,34,39,.43)');g.addColorStop(.55,'rgba(51,38,42,.19)');g.addColorStop(1,'rgba(54,40,44,0)');
  artOval(ctx,0,0,1,1,g);ctx.restore();
}
function backdrop(ctx,outdoor){
  ctx.fillStyle=artGradient(ctx,0,0,180,480,outdoor?['#aecbc3','#bdd3c4','#8fae9b']:['#404f52','#66716a','#39494c']);
  ctx.fillRect(0,0,832,480);
  const town=!insideHome&&!jobsite;
  const timbers=['#caa27e','#c39a75','#d4ae88','#d3a985'];
  const grass=['#92aa79','#8fa878','#96ae7d','#90a975'];
  const tileColors={bay:['#829c9d','#799496','#8aa5a4','#8ca9a9'],shop:['#bcc2ba','#b2b9af','#c3cac1','#b7bfb5'],lab:['#90a7a6','#8da1a2','#a0b4b1','#98afaa'],glass:['#b59a78','#ae9577','#bca281','#c1a98a'],gallery:['#cbab8d','#c8a88d','#d0b499','#d5b89b']};
  const kind=venues[jobsite]?.kind;
  const floor=insideHome?['#e7c299','#eac8a0','#e6bf95','#ebcaa4']:tileColors[kind]??(outdoor?grass:timbers);
  block(ctx,8,112,816,300,16,-16,floor[0],outdoor?'#867b5c':'#745b4c','#655b4c');
  for(let row=0;row<10;row++){
    for(let col=-1;col<13;col++){
      const left=8+col*68+(row%2)*34;
      const x=Math.max(8,left),right=Math.min(824,left+68);
      if(right>x)floorFace(ctx,x,112+row*30,right-x-.6,29.5,0,floor[(col+row*3+5)%4]);
    }
  }
  const hardFloor=['bay','lab','shop'].includes(kind);
  const material=outdoor?(kind==='bay'?'asphalt':'turf'):(hardFloor?'stone':kind==='glass'?'stone':'oak');
  if(outdoor){
    paving(ctx,material,-1250,-1350,3300,3400,material==='turf'?190:245);
    // More distant vegetation darkens toward the perimeter of the playable clearing.
    const light=ctx.createRadialGradient(416,254,100,416,254,520);
    light.addColorStop(0,'#28362200');light.addColorStop(1,'#263f3c75');
    ctx.fillStyle=light;ctx.fillRect(0,0,832,480);
  }else paving(ctx,material,8,112,816,300,material==='oak'?225:178,insideHome?.13:.75);
  if(!illustrations.has(material))groundDetails(ctx,outdoor);
  if(!outdoor){
    const wall=insideHome?'#a7b39c':venues[jobsite]?.colors?.[0]||'#e7cbb1';
    block(ctx,8,111,816,5,68,0,'#f4e4c3',wall,'#9b8d7d');
    block(ctx,8,112,5,300,68,0,'#f4e4c3',wall,insideHome?'#98a48f':'#afa48d');
    const masonry=!insideHome && jobsite==='cookies'||kind==='loft'||kind==='gallery';
    const finish=masonry?'brickwall':'plaster';
    surface(ctx,finish,scenePoint(8,116,68),[.76,.30],[0,1],816,68,145,insideHome?.09:masonry?.85:.68);
    surface(ctx,finish,scenePoint(13,112,68),[-.79,.40],[0,1],300,68,145,insideHome?.09:masonry?.76:.58);
    // Timber baseboards and picture rails give the cutaway walls thickness.
    for(const z of (insideHome?[2]:[3,8,57])){
      block(ctx,11,117,808,3,2,z,'#dfbf91','#947553','#856d58');
      block(ctx,13,118,3,289,2,z,'#e1c89e','#ad8764','#89745e');
    }
    if(!insideHome)for(let x=24;x<800;x+=40)block(ctx,x,118,2,2,46,9,'#ae947344','#ba9b7755','#d1b89455');
    for(const x of [105,350,603]){
      if(insideHome){
        const [u,v]=scenePoint(x+43,118,18);stamp(ctx,"homewindow",u,v,64,52);continue;
      }
      block(ctx,x,118,86,4,34,20,'#947e67','#86b7bd','#726657');
      block(ctx,x+40,123,4,2,34,20,'#f3e2c7','#f3e2c7','#ac9580');
      block(ctx,x-4,117,94,11,4,18,'#e7c79d','#a58462','#826e58');
      block(ctx,x,124,86,1,2,36,'#d6c7a7','#dac9a7','#9e8d78');
      block(ctx,x-3,120,4,4,38,18,'#e5c79e','#886e52','#735e4d');
      block(ctx,x+85,120,4,4,38,18,'#e5c79e','#886e52','#735e4d');
      floorFace(ctx,x-16,130,84,87,1,'#fff4bc32');
    }
  }
  if(!insideHome && !outdoor && jobsite){
    const accent=venues[jobsite].colors?.[2]??'#9b7059';
    for(let x=35;x<805;x+=136){
      if(kind==='glass'){
        block(ctx,x,121,114,3,41,15,'#b6dcd5','#b4d9cd','#618e81');
        block(ctx,x+54,124,3,2,41,15,'#92ae95','#749c90','#608d7f');
      }else{
        block(ctx,x,122,48,2,21,28,'#ecd9b3',accent,'#735b4f');
        for(let i=0;i<3;i++)block(ctx,x+4+i*13,125,8,1,6+i*2,31,'#ead4a6','#f3dab0','#ab9073');
      }
    }
  }
  if(town){
    floorFace(ctx,8,217,816,111,1,'#cfba98');
    floorFace(ctx,8,241,816,65,2,'#677876');
    paving(ctx,'stone',-650,214,2140,118,166);
    paving(ctx,'asphalt',-650,241,2140,65,220);
    for(let x=-650;x<1470;x+=18){
      floorFace(ctx,x,236,17,4,2,x%4?'#dfcfb4':'#c9b597');
      floorFace(ctx,x,306,17,4,2,'#baa98e');
    }
    for(let x=-633;x<1450;x+=54)floorFace(ctx,x,272,25,3,3,'#e5c997');
  }else if(outdoor){
    if(kind!=='bay'){
      if(jobsite==='dogs'){
        // The bridge artwork is anchored at its front edge; the deck sits behind that point.
        for(const [x,y,w,depth] of [[-500,228,700,31],[197,201,45,57],[197,180,300,31],[460,180,42,81],[460,231,770,30]])
          paving(ctx,'stone',x,y,w,depth,142,.90);
      }else paving(ctx,'stone',-500,234,1720,43,142,.87);
    }
    if(jobsite==='dogs'){
      // Both trails meet on the deck. Follow the same bend when drawing the banks and ripples.
      const bend=y=>345+13*Math.sin((y-215)/78)+6*Math.sin((y-215)/29);
      const edge=(y,offset)=>scenePoint(bend(y)+offset,y);
      const bankRand=artRandom(4419);
      for(let y=-750;y<1000;y+=10){
        for(const [half,color] of [[24,'#716d4e'],[20,'#649089'],[15,'#43818a']]){
          artPoly(ctx,[edge(y,-half),edge(y,half),edge(y+10,half),edge(y+10,-half)],color);
        }
        const [u,v]=edge(y,(bankRand()-.5)*24);
        artOval(ctx,u,v,2+bankRand()*4,.65,'#c0dfcfad');
        const [a,b]=edge(y,(bankRand()>.5?1:-1)*22);
        artOval(ctx,a,b,2+bankRand()*3,1.6,'#938b65');
      }
    }
    if(kind==='bay')for(let x=28;x<805;x+=110){
      floorFace(ctx,x,226,4,105,2,'#f1d8a2');floorFace(ctx,x+12,317,40,8,2,'#556b69');
      for(let j=0;j<7;j++)floorFace(ctx,x+14+j*5,318,2,6,3,'#91a09a');
    }
    if(kind!=='bay'){
      const rand=artRandom(1709+jobsite.length);
      for(let j=0;j<78;j++){
        const x=20+rand()*786,y=122+rand()*272;
        if((y>224 && y<279) || (jobsite==='dogs' && x>330 && x<400))continue;
        const [a,b]=scenePoint(x,y);
        for(let k=0;k<5;k++){
          const u=a+(rand()-.5)*16,v=b+(rand()-.5)*5;
          artOval(ctx,u,v,2.8,1.4,'#718957');
          if(j%3===0)artOval(ctx,u,v-1.5,1.8,1.3,j%2?'#eee4a4':'#cfa6ae');
        }
      }
      for(let x=36;x<807;x+=79+Math.floor(rand()*33)){
        const [u,v]=scenePoint(x,117+rand()*18),scale=.61+rand()*.43;
        ctx.save();ctx.translate(u,v);ctx.scale(rand()>.5?1:-1,1);
        if(!stamp(ctx,'tree',0,0,86*scale,93*scale))canopy(ctx,0,0,.62*scale);
        ctx.restore();
      }
    }
    const pathRand=artRandom(891);
    for(let j=0;j<280;j++){
      const x=14+pathRand()*801,y=239+pathRand()*28;
      if(jobsite==='dogs' && x>338 && x<393)continue;
      floorFace(ctx,x,y,1+pathRand()*4,1,2,'#8a764c42');
    }
  }else if(insideHome && !extraRoom){
    // Washable kitchen tiles, a runner for visitors and a quiet bedroom corner.
    for(let row=0;row<4;row++)for(let col=0;col<12;col++)
      floorFace(ctx,48+col*23,151+row*22,22,21,1,(row+col)%2?'#b7b8a0':'#d9d6b6');
    floorFace(ctx,16,314,168,48,1,'#426b65');floorFace(ctx,22,319,156,38,2,'#88aaa0');
    for(let x=31;x<169;x+=16)floorFace(ctx,x,322,3,32,3,'#e9ddbb');
    floorFace(ctx,629,175,158,90,1,'#887d90');floorFace(ctx,636,181,144,78,2,'#c4acac');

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
  if(p.prop==='stove')p={...p,id:'stove'};
  if(p.id==='fridge'){box(-4,-6,50,36,63,0,['#dae9dc','#b6cfc2','#8ba69e']);box(31,30,3,3,15,22,wood);return;}
  box(-6,-5,67,34,24,0,wood);
  const colors=p.id==='stove'?['#667773','#364a46','#2f403c']:p.id==='paper'?['#fff1cf','#e6d4af','#beac8b']:['#798f91','#495e60','#344749'];
  box(9,1,33,19,p.id==='office'?23:5,24,colors);
  if(p.id==='paper')for(let i=0;i<3;i++)floorFace(ctx,x+12,y+4+i*4,23,1,30,'#655d51');
}
let jobAnimation=null;
function animateJob(id,step,action='work'){jobAnimation={id,step,action,at:Date.now()};}
function stationFeedback(ctx){
  if(!jobAnimation || jobAnimation.id!==jobsite || jobsite==='cookies')return;
  const t=(Date.now()-jobAnimation.at)/720;
  if(t<0 || t>1)return;
  const station=activeStations(jobsite)[jobAnimation.step];
  if(!station)return;
  const [u,v]=scenePoint(station[1],station[2],33);
  ctx.save();ctx.globalAlpha=1-t;
  for(let i=0;i<5;i++){
    const x=u+(i-2)*t*10,y=v-Math.sin(t*Math.PI)*(9+i*2);
    if(['bike','car','lemonade','plants'].includes(jobsite)){
      artOval(ctx,x,y,1.8,3,'#80dae6');
    }else if(jobsite==='yard'){
      artOval(ctx,x,y,4,2,i%2?'#d99236':'#c86335');
    }else if(['web','devices','design'].includes(jobsite)){
      ctx.fillStyle='#8be9b3';ctx.fillRect(x,y,2,4+i);
    }else if(jobsite==='crafts' || jobsite==='shoes'){
      artOval(ctx,x,y,2.2,2.2,i%2?'#f3cf73':'#a4dfc0');
    }
  }
  ctx.restore();
}
function bakeryTransfer(ctx) {
  if (jobsite !== 'cookies' || jobAnimation?.id !== 'cookies') return;
  const {step,action,at}=jobAnimation;
  const t=(Date.now()-at)/650;
  if (t<0 || t>=1 || step===0) return;
  const [,x,y]=activeStations("cookies")[step];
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
    const baking=employeeSite?state.jobsToday?.cookies?.step===1 && !!state.jobsToday.cookies.oven:!!state.ovenReady||!!state.plans.cookies?.helperReady;
    block(ctx,x+15,y+35,48,2,17,31,'#66716b',baking?'#efab58':'#343e3d','#495648');
    if(baking)for(let i=0;i<3;i++){const phase=(clock/800+i/3)%1;artOval(ctx,u+i*4,v-31-12*phase,2,2,'#f3e8d980');}
  }else if(cookieTrayOnCounter(bakeryPlan())){
    const p=bakeryPlan(),left=Math.max(0,(p.batch??28)-(p.waste??0)-(p.till?.sold??0));
    floorFace(ctx,x+9,y+6,56,27,27,'#636d67');
    for(let i=0;i<Math.min(left,9);i++){const [a,b]=scenePoint(x+16+i%3*15,y+10+Math.floor(i/3)*7,29);artOval(ctx,a,b,3,2,'#e3a65c');}
  }
}
function spotAnchor(p){
  if(inApartment()){const [x,y,w,h]=apartmentBounds(p);return [x+w/2,y+h/2+12];}
  if(!insideHome&&!jobsite&&!p.direction)return scenePoint(p.x,p.y<300?p.y-8:p.y+44);
  return scenePoint(p.x,p.y);
}
function isoPick(u,v){
  if(inApartment())return apartmentPick(u,v);
  // Signs and upright props get first pick; floor movement uses the inverse camera.
  return places().slice().sort((a,b)=>spotAnchor(b)[1]-spotAnchor(a)[1]).find(p=>{
    const [x,y]=spotAnchor(p),width=p.direction?55:Math.min(63,Math.max(32,p.box[2]*.36));
    return Math.abs(u-x)<width && v>=y-(insideHome?65:82) && v<=y+(jobsite?23:13);
  });
}
function makeIsoScene(ctx,outdoor){
  if(inApartment())return apartmentScene(ctx);
  backdrop(ctx,outdoor);
  const props=places().map(p=>{
    const [u,v]=spotAnchor(p);
    // Isolate each prop so passing behind it can occlude the player.
    const tile=document.createElement('canvas');tile.width=400;tile.height=360;
    const brush=tile.getContext('2d');brush.scale(2,2);brush.translate(100-u,149-v);
    brush.imageSmoothingEnabled=false;
    const spec=illustrationFor(p);
    if(spec && illustrations.has(spec[0])){
      const img=illustrations.get(spec[0]);
      const width=Math.min(spec[1],spec[2]*img.naturalWidth/img.naturalHeight);
      contactShadow(brush,u+width*.05,v-6,width*.51,Math.max(4,width*.105));
    }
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
      if(!illustrated && jobsite==='cookies'&&p.prop && p.prop!=='stove')bakeryProp(sceneContext,p,state.work.cookies,clock);
      sceneContext.drawImage(tile,u-100,v-149,200,180);
      if(illustrated && jobsite==='cookies'){
        if((p.prop==='oven' || p.prop==='stove') && (employeeSite?state.jobsToday?.cookies?.step===1 && state.jobsToday.cookies.oven:state.ovenReady || state.plans.cookies?.helperReady)){
          artOval(sceneContext,u-7,v-49,11,5,'#ffa43b88');
          for(let j=0;j<3;j++){const phase=(clock/1100+j/3)%1;artOval(sceneContext,u+8+phase*5,v-97-phase*13,2+phase,2,'#f1e6cd82');}
        }
        if(p.prop==='mix' && jobAnimation?.id==='cookies' && jobAnimation.step===0 && Date.now()-jobAnimation.at<850){
          const t=clock/80;artOval(sceneContext,u+Math.sin(t)*7,v-38+Math.cos(t)*2,3,2,'#f4d4a0');
        }
        if(p.prop==='counter' && cookieTrayOnCounter(bakeryPlan())){
          const plan=bakeryPlan();
          floorFace(sceneContext,p.x-35,p.y-28,38,19,insideHome?22:32,'#666e69');
          for(let i=0;i<Math.min(8,(plan.batch??28)-(plan.waste??0)-(plan.till?.sold??0));i++){
            const [a,b]=scenePoint(p.x-31+i%4*9,p.y-24+Math.floor(i/4)*9,insideHome?24:34);
            artOval(sceneContext,a,b,2.8,1.9,'#df9e57');sceneContext.fillStyle='#6e4737';sceneContext.fillRect(a,b-1,1,1);
          }
        }
      }
      const knocking=insideHome && p.id==="exit" && doorVisitor();
      const ringing=insideHome && p.id==="phone" && jobsite && pendingPickup(jobsite);
      if(knocking || ringing || p.id===avatar.place?.id || (!insideHome && !jobsite)){
        const label=knocking?(state.courierInside?"Lunch delivery":"Knock knock!"):ringing?"Ringing!":title;
        isoLabel(sceneContext,label,u,v+(jobsite?15:4));
      }
    };
    return {depth:v-2,draw};
  });
  if(insideHome){
    const extras=extraRoom?[]:[['houseplant',613,167,38,44]];
    if(extraRoom && state.homeTier===3)extras.push(['sunroom',540,200,99,68]);
    if(!extraRoom && state.rewards?.tank)extras.push(['tank',600,157,63,54]);
    if(!extraRoom && state.rewards?.bike)extras.push(['cycle',48,180,54,38]);
    for(const [name,x,y,w,h] of extras){
      const [u,v]=scenePoint(x,y);
      props.push({depth:v,draw:()=>stamp(sceneContext,name,u,v,w,h)});
    }
  }
  let sceneContext;
  return (target,clock,actors)=>{sceneContext=target;[...props,...actors].sort((a,b)=>a.depth-b.depth).forEach(item=>item.draw(clock));};
}
function anchored(ctx,x,y,draw){
  const [u,v]=scenePoint(x,y);ctx.save();ctx.translate(u-x,v-y);draw();ctx.restore();
}
