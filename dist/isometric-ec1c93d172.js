"use strict";

const illustrations = new Map();
const illustratedProps = {
  bed:['bed',126,89], fridge:['fridge',73,102], stove:['stove',76,81],
  mix:['whisk-bowl',116,92], oven:['oven',118,124], counter:['counter',124,89],
  grocer:['grocer',131,125], bank:['bank',138,132], bakery:['bakery',134,132],
  devices:['tech',130,122], stand:['stand',113,96]
};
let artRevision=0;
const requestedArt=new Set();
function dogSpriteUrl(name){
  return "sprites/"+name+"-v1.png"+(["dog6","dog7"].includes(name)?"?v=clean2":"");
}
function venueScene(id){return id==="cookies"?"scenes/cookies-whisk.jpg":"scenes/"+id+".webp";}
const characterArt=new Set(["resident-walk",...Array.from({length:6},(_,i)=>"hero"+i),...Object.keys(residents).map(name=>name.toLowerCase())]);
function requestArt(name){
  if(typeof Image==='undefined' || requestedArt.has(name))return;
  requestedArt.add(name);
  const img=new Image();
  img.onload=()=>{illustrations.set(name,img);artRevision++;};
  img.src=characterArt.has(name)?'sprites/'+name+'-hd.png':name==='loc-bike'?'scenes/bike-empty.jpg':name.startsWith('loc-')?venueScene(name.slice(4)):name==='apartment'?'sprites/apartment-v1.webp':/^dog[0-7]$/.test(name)?dogSpriteUrl(name):'sprites/'+name+'-v1.png?v=palette3';
}
for(let i=0;i<6;i++)requestArt('hero'+i);
requestArt('resident-walk');
for(const name of Object.keys(residents))requestArt(name.toLowerCase());
const shopArt={house:'house',workshop:'workshop',plants:'greenhouse',crafts:'craftshop',car:'carshop',bike:'cycleshop',shoes:'shoeshop',web:'webstudio',design:'printshop',yard:'yardgate',dogs:'doggate',garden:'gardenmarket'};
const homeArt={computer:'code',paper:'paper',phone:'telephone',wish:'wish',exit:'exit',room:'exit','return-room':'exit',delivery:'delivery',office:'office'};
function illustrationFor(p){
  if(insideHome){
    const domestic={packing:['packtable',74,49],exit:['flatdoor',58,71],room:['flatdoor',53,64],'return-room':['flatdoor',53,64],counter:['packtable',74,49],
      stove:['homestove',67,66],fridge:['homefridge',58,83],mix:['whisk-bowl',67,62],phone:['handset',44,52],computer:['homedesk',74,61],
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
  ctx.imageSmoothingEnabled=characterArt.has(name);
  if(ctx.imageSmoothingEnabled)ctx.imageSmoothingQuality="high";
  ctx.drawImage(img,Math.round(u-w/2),Math.round(v-h),w,h);
  return true;
}
// Floor coordinates remain the units used by walking, bookings and saved jobs.
function scenePoint(x,y,z=0){
  return [x,y-z];
}
function floorPoint(u,v){return [u,v];}
function isoLabel(ctx,title,x,y){
  ctx.save();ctx.font='bold 11px monospace';ctx.textAlign='center';
  const w=ctx.measureText(title).width+12;
  ctx.fillStyle='#40323e';ctx.fillRect(x-w/2-1,y-13,w+2,16);ctx.fillStyle='#fff0d8';ctx.fillRect(x-w/2,y-12,w,14);

  ctx.fillStyle='#40323e';ctx.fillText(title,x,y-1);ctx.restore();
}
let jobAnimation=null;
function animateJob(id,step,action='work'){
  jobAnimation={id,step,action,at:Date.now()};
  if(action==="handoff")return;
  if(id==="cookies")gameSound(step===0?"stir":"tray");
  else if(id==="lemonade")gameSound(step===0?"squeeze":step===1?"ice":"tray");
  else if(["web","design","devices"].includes(id))gameSound("keys");
  else if(id==="bike" && step===0)gameSound("bucket");
  else if(id==="plants")gameSound(step===0?"soil":step===1?"pour":"bag");
  else if(id==="yard")gameSound(step===1?"rake":"bag");
  else if(id==="car")gameSound(step===1?"soap":"spray");
  else if(id==="shoes")gameSound(step===0?"soap":step===1?"bead":"bag");
  else if(id==="crafts")gameSound(step===0?"bead":"bag");
}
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
  if(action==='handoff'){
    if(inApartment())stamp(ctx,'lunchbag',137-40*t,256-19*t,19,22);
    return;
  }
  const [,x,y]=activeStations("cookies")[step];
  const [sx,sy]=action==="place" && !inApartment()?
    [bakerySurface[0]+26,bakerySurface[1]+7]:scenePoint(x-4,y-43,step===1?40:28);
  const [px,py]=scenePoint(avatar.x,avatar.y);
  const outbound=action!=='collect';
  const f=outbound?t:1-t;
  const u=(px+8)*(1-f)+sx*f, v=(py-16)*(1-f)+sy*f-Math.sin(t*Math.PI)*6;
  ctx.fillStyle='#66716b';ctx.fillRect(u-9,v,19,4);
  for(let i=0;i<3;i++)stamp(ctx,cookieArt(bakeryPlan(),action==="load"?"pale":"gold"),u-6+6*i,v,6,5);
}
function spotAnchor(p){
  if(inApartment()){const [x,y,w,h]=apartmentBounds(p);return [x+w/2,y+h/2+12];}
  const [x,y,w,h]=p.box;return [x+w/2,y+h/2+12];
}
function isoPick(u,v){return inApartment()?apartmentPick(u,v):locationPick(u,v);}
function makeIsoScene(ctx,outdoors){return inApartment()?apartmentScene(ctx):locationScene(ctx,outdoors);}
function anchored(ctx,x,y,draw){
  const [u,v]=scenePoint(x,y);ctx.save();ctx.translate(u-x,v-y);draw();ctx.restore();
}
