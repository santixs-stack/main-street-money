"use strict";
// Music and effects have separate saved levels. Browsers unlock the mixer on a player gesture.
const soundPrefs={music:25,effects:72};
try{
  const saved=JSON.parse(localStorage.getItem("main-street-sound")||"{}");
  for(const key of Object.keys(soundPrefs))if(Number.isFinite(saved[key]))soundPrefs[key]=Math.min(100,Math.max(0,saved[key]));
}catch{}
let radioStarted=0,radioPlayer;
let mixer,scoreBus,fxBus,activeLoop,scoreRequest="",scoreAbort,retryAfter=0,previousRoom,lastOvenCue;
let lastAudioTick=-Infinity,lastBirdAt=0;
function mixGain(key){
  return soundPrefs[key]/100*(key==="music"?.5:1.5);
}
// Generated ElevenLabs foley. Files are local, normalized, and require no account at play time.
const foleyLevels={"bakery-door":.8,"grocer-door":.65,oven:.9,"happy-bark":.55,pant:.55,bark:.58,sale:.6,trade:.4,bag:.62,ice:.65,spray:.65,pour:.65,bird:.25,cricket:.18,stir:.65,bead:.5,keys:.4,paper:.55,tray:.65,"bike-clean":.65,"cycle-bell":.45,"customer-voice":.75,phone:.85,knock:.8,soap:.65,bucket:.65,squeeze:.65,door:.6,fridge:.55,leash:.6,sniff:.5,rain:.25,creek:.3,soil:.6,rake:.6,cook:.6,"lunch-call":.6,"computer-start":.5,"fridge-close":.5,cupboard:.55,"cookie-drop":.5,bedtime:.5,"traffic-car":.24,"traffic-truck":.28,"traffic-bike":.2,"traffic-wet":.2};
const foleyCache=new Map(),foleyVoices=new Set(),foleyLast=new Map(),foleyCounts=new Map();
let foleyEpoch=0,foleyScene="",foleyWarmed=false;
function foleyBuffer(file){
  if(!foleyCache.has(file)){
    const request=fetch("audio/sfx/"+(file==="rain"?"rain-soft":file)+".wav").then(r=>{if(!r.ok)throw Error("Missing sound");return r.arrayBuffer();}).then(b=>mixer.decodeAudioData(b)).catch(()=>{foleyCache.delete(file);return null;});
    foleyCache.set(file,request);
  }
  return foleyCache.get(file);
}
function warmFoley(){
  if(foleyWarmed)return;foleyWarmed=true;
  const files=Object.keys(foleyLevels);
  async function worker(){while(files.length)await foleyBuffer(files.shift());}
  for(let i=0;i<4;i++)worker();
}
function stopFoley(){foleyEpoch++;for(const voice of [...foleyVoices])voice.disconnect();}
function playFoley(kind,options={}){
  if(!mixer || mixer.state!=="running" || !soundPrefs.effects || document.hidden || radioStarted || (state.bedtimeScene && !options.ambient))return null;
  const now=mixer.currentTime,epoch=foleyEpoch,started=Date.now();
  if(foleyVoices.size>=12 && !options.ambient && !["oven","phone","customer-voice","knock"].includes(kind))return null;
  if(!options.loop && now-(foleyLast.get(kind)??-Infinity)<.09)return null;
  foleyLast.set(kind,now);
  const count=(foleyCounts.get(kind)??0)+1;foleyCounts.set(kind,count);
  const file=kind;
  let source,gain,pan,filter,cancelled=false;
  const handle={active:true,setMix(volume,position,cutoff=20000){
    options.volume=volume;options.pan=position;options.cutoff=cutoff;
    if(gain)gain.gain.setTargetAtTime((foleyLevels[kind]??.5)*volume,mixer.currentTime,.2);
    if(pan)pan.pan.setTargetAtTime(Math.max(-.7,Math.min(.7,position)),mixer.currentTime,.2);
    if(filter)filter.frequency.setTargetAtTime(cutoff,mixer.currentTime,.2);
  },disconnect(){cancelled=true;handle.active=false;if(source){try{source.stop();}catch{}source.disconnect();gain.disconnect();pan?.disconnect();filter?.disconnect();}foleyVoices.delete(handle);}};
  foleyVoices.add(handle);
  foleyBuffer(file).then(buffer=>{
    if(!buffer || cancelled || epoch!==foleyEpoch || (state.bedtimeScene && !options.ambient) || document.hidden || radioStarted || !soundPrefs.effects || mixer.state!=="running" || (!options.loop && Date.now()-started>650)){handle.disconnect();return;}
    source=mixer.createBufferSource();gain=mixer.createGain();source.buffer=buffer;source.loop=!!options.loop;
    const level=(foleyLevels[kind]??.5)*(options.volume??1);
    gain.gain.value=options.loop?0:level;
    if(options.loop)gain.gain.setTargetAtTime(level,mixer.currentTime,.4);
    // Slight texture variation for repeated hand actions, never for alerts or ambience.
    if(["stir","soap","bead","keys"].includes(kind))source.playbackRate.value=.97+(count%5)*.015;
    if(options.cutoff && mixer.createBiquadFilter){filter=mixer.createBiquadFilter();filter.type="lowpass";filter.frequency.value=options.cutoff;source.connect(filter);filter.connect(gain);}else source.connect(gain);
    if(mixer.createStereoPanner && Number.isFinite(options.pan)){pan=mixer.createStereoPanner();pan.pan.value=Math.max(-.7,Math.min(.7,options.pan));gain.connect(pan);pan.connect(fxBus);}
    else gain.connect(fxBus);
    source.onended=()=>handle.disconnect();source.start();
  });
  return handle;
}

function openMixer(){
  if(document.hidden || radioStarted)return;
  const Ctx=window.AudioContext||window.webkitAudioContext;
  if(!Ctx)return;
  try{
    if(!mixer){
      mixer=new Ctx();
      scoreBus=mixer.createGain();fxBus=mixer.createGain();
      scoreBus.gain.value=mixGain("music");fxBus.gain.value=mixGain("effects");
      scoreBus.connect(mixer.destination);
      const limiter=mixer.createDynamicsCompressor();limiter.threshold.value=-10;limiter.knee.value=8;limiter.ratio.value=6;limiter.attack.value=.003;limiter.release.value=.15;
      fxBus.connect(limiter);limiter.connect(mixer.destination);
      phoneAudio=mixer;warmFoley();
    }
    if(mixer.state!=="running")mixer.resume().then(()=>syncSound()).catch(()=>{});
    else syncSound();
  }catch{}
}
document.addEventListener("pointerdown",openMixer,true);
document.addEventListener("click",openMixer,true);
document.addEventListener("keydown",openMixer,true);
document.addEventListener("visibilitychange",()=>{
  if(!mixer)return;
  if(document.hidden){stopFoley();ambientBed(null);silencePhone();mixer.suspend().catch(()=>{});}
  else openMixer();
});
function musicLocation(){
  if(tab==="market")return "bank";
  if(insideHome && deskShift())return jobsite;
  return locationKey()||"home";
}
function fadeScore(loop){
  if(!loop)return;
  const t=mixer.currentTime;
  loop.gain.gain.cancelScheduledValues(t);
  loop.gain.gain.setTargetAtTime(0,t,.15);
  loop.source.stop(t+.8);
}
function sessionFor(place){
  const progress=daylightProgress();
  return sceneTrack(place,place==="home"?progress>apartmentDuskStart:progress>=.68);
}
async function changeScore(key){
  scoreAbort?.abort();scoreAbort=null;scoreRequest=key;
  if(!key){fadeScore(activeLoop);activeLoop=null;return;}
  const controller=new AbortController();scoreAbort=controller;
  try{
    const response=await fetch(trackFile(key),{signal:controller.signal});
    if(!response.ok)throw Error("Track unavailable");
    const buffer=await mixer.decodeAudioData(await response.arrayBuffer());
    if(controller.signal.aborted)return;
    const source=mixer.createBufferSource(),gain=mixer.createGain(),t=mixer.currentTime;
    source.buffer=buffer;source.loop=true;
    source.loopStart=0;source.loopEnd=buffer.duration;
    gain.gain.setValueAtTime(0,t);// Leave space for the oven timer and customer knocks in the evening bakery mix.
    const sceneGain=key==="room-cookies-night"?10**(-4/20):1;
    gain.gain.linearRampToValueAtTime(sceneGain,t+.75);
    source.connect(gain);gain.connect(scoreBus);
    source.onended=()=>{source.disconnect();gain.disconnect();};
    source.start(t);
    fadeScore(activeLoop);activeLoop={source,gain};
  }catch{
    if(!controller.signal.aborted){scoreRequest="";retryAfter=Date.now()+5000;}
  }
}
let lastParadeBellDay=0;
function syncSound(){
  if(radioStarted || !mixer || mixer.state!=="running" || document.hidden)return;
  if(state.bedtimeScene){
    if(foleyScene!=="bedtime"){stopFoley();ambientBed(null);silencePhone();foleyScene="bedtime";if(pendingSleepSound){pendingSleepSound=false;playFoley("bedtime",{ambient:true});}}
    const key=soundPrefs.music?state.bedtimeScene.track:"";
    if(key!==scoreRequest && Date.now()>=retryAfter)changeScore(key);
    ambientBed(state.bedtimeScene.ambient);
    return;
  }
  const room=locationKey()||"home";
  if(foleyScene!==room){stopFoley();ambientBed(null);foleyScene=room;silencePhone();}
  if(previousRoom && room!==previousRoom){
    if(room==="cookies")gameSound("bakery-door");
    if(room==="grocer")gameSound("grocer-door");
    if(room==="dogs" && !state.work.dogs && !state.plans.dogs?.till?.betweenWalks)gameSound("happy-bark");
  }
  if(room!==previousRoom)lastBirdAt=mixer.currentTime;
  previousRoom=room;
  if(["dogs","garden","yard","bike"].includes(room) && mixer.currentTime-lastBirdAt>19 && !byId("modal").open){
    lastBirdAt=mixer.currentTime;
    if(weatherFor(state.day).name!=="Rainy")gameSound(daylightProgress()>=.68?"cricket":"bird");
  }
  if(paradeDay(state.day) && daylightProgress()<.8 && (inApartment() || onStreet()) && lastParadeBellDay!==state.day && !byId("modal").open){
    lastParadeBellDay=state.day;gameSound("cycle-bell");
  }
  const place=musicLocation();
  ambientBed(room==="dogs" && state.work.dogs===1?"creek":weatherFor(state.day).name==="Rainy" && (insideHome || onStreet())?"rain":null);
  const key=soundPrefs.music?sessionFor(place):"";
  if(key!==scoreRequest && Date.now()>=retryAfter)changeScore(key);
  const oven=jobsite==="cookies" && (employeeSite?state.jobsToday?.cookies?.oven:state.ovenReady);
  if(oven && Date.now()>=oven && oven!==lastOvenCue){lastOvenCue=oven;gameSound("oven");}
}
let ambience=null;
function ambientBed(kind){
  if(ambience?.kind===kind || !ambience && !kind)return;
  ambience?.voice?.disconnect();ambience=null;
  if(kind){const voice=playFoley(kind,{loop:true,ambient:true});if(voice)ambience={kind,voice};}
}
function tickSound(now){
  if(now-lastAudioTick<180)return;
  lastAudioTick=now;syncSound();syncTrafficSound(now);
}
function quietForCue(oven=false){
  if(!scoreBus || mixer.state!=="running")return;
  const t=mixer.currentTime,level=mixGain("music");
  scoreBus.gain.cancelScheduledValues(t);
  scoreBus.gain.setTargetAtTime(level*(oven?.05:.55),t,.035);
  scoreBus.gain.setTargetAtTime(level,t+(oven?.92:.55),.23);
}
function perfectRollNote(streak){
  if(!mixer || mixer.state!=="running" || document.hidden || !soundPrefs.effects || radioStarted)return;
  const pitches=[523.25,659.25,783.99],notes=streak===3?pitches:[pitches[Math.min(2,streak-1)]];
  notes.forEach((frequency,i)=>{
    const start=mixer.currentTime+i*.11,osc=mixer.createOscillator(),gain=mixer.createGain();
    osc.frequency.value=frequency;gain.gain.setValueAtTime(.001,start);
    gain.gain.exponentialRampToValueAtTime(.13,start+.012);gain.gain.exponentialRampToValueAtTime(.001,start+.21);
    osc.connect(gain);gain.connect(fxBus);osc.start(start);osc.stop(start+.22);
    osc.onended=()=>{osc.disconnect();gain.disconnect();};
  });
}
function gameSound(kind){
  if(!Object.hasOwn(foleyLevels,kind))return null;
  if(["oven","bakery-door","grocer-door","knock","phone"].includes(kind))quietForCue(kind==="oven");
  return playFoley(kind);
}
function soundSettings(){
  const song=recordings.get(sessionFor(musicLocation()));
  const sliders=Object.keys(soundPrefs).map(key=>'<label class="sound-level">'+(key==="music"?"Music":"Sound effects")+' <input type="range" min="0" max="100" value="'+soundPrefs[key]+'" data-sound-level="'+key+'"><output>'+soundPrefs[key]+'%</output></label>').join("");
  showModal('<h2 id="dialog-title">Town radio</h2><p><strong>'+song.title+'</strong> · '+song.phase+'</p>'+sliders+'<button class="primary" id="listen-radio">Listen to Town Radio</button><button class="secondary" id="dismiss">Close</button>');
}
function musicAccent(name){
  if(!mixer || radioStarted || !soundPrefs.music)return;
  const context=mixer;
  fetch("audio/"+name+".mp3").then(r=>r.arrayBuffer()).then(b=>context.decodeAudioData(b)).then(buffer=>{
    if(radioStarted || document.hidden || context.state!=="running")return;
    const src=context.createBufferSource();src.buffer=buffer;src.connect(scoreBus);src.start();src.onended=()=>src.disconnect();
  }).catch(()=>{});
}
function beginRadio(opening=false){
  if(radioStarted)return;
  stopFoley();silencePhone();radioStarted=Date.now();ambientBed(null);changeScore("");
  showModal('<h2 id="dialog-title">Town Radio</h2><section class="radio-player"></section><div class="actions"><button id="radio-return" class="primary">Back to game</button><a href="radio.html'+(opening?'#opening':'')+'" target="_blank" rel="noopener">Standalone player</a></div>');
  radioPlayer=mountRadio(byId("modal-content").querySelector(".radio-player"),{opening,volume:mixGain("music")});radioPlayer.play();
}
function endRadio(){
  if(!radioStarted)return;
  radioPlayer.audio.pause();
  const elapsed=Date.now()-radioStarted;
  function shift(obj,key){if(obj?.[key])obj[key]+=elapsed;}
  shift(state,"ovenReady");
  for(const plan of [...Object.values(state.plans),...Object.values(state.jobsToday??{})]){
    shift(plan,"oven");shift(plan,"helperReady");shift(plan?.till,"arrival");
  }
  radioStarted=0;radioPlayer=null;save();openMixer();
}
document.addEventListener("close",event=>{if(event.target.id==="modal")endRadio();},true);
document.addEventListener("click",event=>{
  const id=event.target.closest("button")?.id;
  if(id==="listen-radio")beginRadio();
  if(id==="bakery-opening")beginRadio(true);
  if(id==="radio-return"){byId("modal").close();endRadio();}
});
document.addEventListener("click",event=>{if(event.target.closest("button")?.id==="town-radio")soundSettings();});
document.addEventListener("input",event=>{
  const key=event.target.dataset?.soundLevel;if(!Object.hasOwn(soundPrefs,key))return;
  soundPrefs[key]=Number(event.target.value);event.target.nextElementSibling.textContent=soundPrefs[key]+"%";
  try{localStorage.setItem("main-street-sound",JSON.stringify(soundPrefs));}catch{}
  if(mixer){
    const volume=(key==="music"?scoreBus:fxBus).gain;
    volume.cancelScheduledValues(mixer.currentTime);volume.setTargetAtTime(mixGain(key),mixer.currentTime,.04);syncSound();
  }
});

// Traffic follows the same positions as the drawn vehicles, with a small indoor bleed.
let pendingSleepSound=false;
const trafficVoices=new Map();
function syncTrafficSound(now){
  const indoor=insideHome || ["cookies","grocer","bank"].includes(locationKey());
  const allowed=mixer?.state==="running" && soundPrefs.effects && !document.hidden && !radioStarted && !state.bedtimeScene && (onStreet() || indoor) && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const wanted=new Set();
  if(allowed){
    const listener=onStreet()?avatar.x:420;
    const vehicles=trafficVehicles(now).filter(v=>Math.abs(v.x-listener)<420).sort((a,b)=>Math.abs(a.x-listener)-Math.abs(b.x-listener)).slice(0,2);
    for(const v of vehicles){
      const distance=Math.abs(v.x-listener),volume=(1-distance/420)**2*(onStreet()?1:.12),pan=(v.x-listener)/480*(onStreet()?1:.25),cutoff=onStreet()?14000:700;
      for(const kind of ["traffic-"+v.kind,...(v.kind!=="bike" && weatherFor(state.day).name==="Rainy"?["traffic-wet"]:[])]){
        const key=district+":"+v.id+":"+kind;wanted.add(key);
        let voice=trafficVoices.get(key);
        if(!voice?.active){voice=playFoley(kind,{loop:true,volume,pan,cutoff});if(voice)trafficVoices.set(key,voice);}
        voice?.setMix(volume,pan,cutoff);
      }
    }
  }
  for(const [key,voice] of trafficVoices)if(!wanted.has(key)){voice.disconnect();trafficVoices.delete(key);}
}
