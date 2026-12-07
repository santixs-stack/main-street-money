"use strict";
const songbook={"home": ["Kettle by the Window", "Warm light, come home", 85, 3, "Steam curls up slow", "Stars cross the sill"],
  "cookies": ["Flour on My Sleeves", "Rise up, warm bread", 111, 3, "Flour on my sleeves", "Crumbs for the moon"],
  "dogs": ["Four Paws at the Fork", "Four paws, one trail", 111, 4, "Creek sings our tune", "Paws pat back home"],
  "lemonade": ["Yellow Parasol", "Sun in my cup", 108, 4, "Ice sings like bells", "Last sip of sun"],
  "crafts": ["Thread the Sky", "Red thread, blue sky", 93, 3, "Loop back to me", "Thread in the stars"],
  "plants": ["Glasshouse Rain", "Green leaves reach high", 84, 6, "One new leaf grows", "Close up, green leaves"],
  "bike": ["Spokes in the Sun", "Spin round, ride on", 117, 4, "Bright spokes hum low", "Coast down the lane"],
  "yard": ["Under the Maple", "Red leaves drift down", 96, 6, "Rake to the beat", "Rest, old shade tree"],
  "car": ["Soap and Chrome", "Foam flies, wheels shine", 113, 4, "Sun on the chrome", "Tail lights roll home"],
  "shoes": ["Lace Up", "Tie tight, step light", 105, 4, "Go chase the day", "Step home with me"],
  "web": ["Little Blue Cursor", "One link lights up", 98, 4, "Tap and say hi", "Blue lights blink slow"],
  "design": ["Paper Moons", "Ink blooms on white", 92, 3, "Draw me a moon", "Ink dries by dusk"],
  "devices": ["Copper and Tin", "Click, spark, wake up", 109, 4, "Tin hearts beat on", "Sleep, small bright spark"],
  "mainstreet": ["Meet Me on Main", "Meet me on Main", 104, 4, "Wave as you pass", "Street lamps shine gold"],
  "marketlane": ["Awning to Awning", "Red roofs, bright stalls", 109, 6, "Flags catch the breeze", "Fold up the flags"],
  "workshoprow": ["Windows Full of Light", "Tap time, build dreams", 101, 4, "Hands keep the time", "Tools down, stars out"],
  "bank": ["Pennies in a Pocket", "Small coins grow tall", 88, 3, "Save for the spring", "Count sheep, dream big"],
  "grocer": ["Peaches by the Pound", "Sweet plums, ripe pears", 107, 4, "One for the road", "Shades down, lights low"],
  "garden": ["Where the Bees Sleep", "Soft rain, roots drink", 78, 6, "Wake up, sweet pea", "Bees fold their wings"],
  "workshop": ["Last Bus to Main", "Come ride with me", 92, 4, "Next stop is home", "Last bus rolls home"],
  "study": ["A Lamp Left On", "Turn one more page", 73, 3, "One thought takes flight", "One lamp burns late"],
  "sunroom": ["Oranges at Dusk", "Gold fills this room", 81, 6, "Light warms my knees", "Moon through the glass"]};

// Music and effects have separate saved levels. Browsers unlock the mixer on a player gesture.
const soundPrefs={music:52,effects:72};
try{
  const saved=JSON.parse(localStorage.getItem("main-street-sound")||"{}");
  for(const key of Object.keys(soundPrefs))if(Number.isFinite(saved[key]))soundPrefs[key]=Math.min(100,Math.max(0,saved[key]));
}catch{}
let mixer,scoreBus,fxBus,activeLoop,scoreRequest="",scoreAbort,retryAfter=0,previousRoom,lastOvenCue;
let lastAudioTick=-Infinity,lastBirdAt=0,noiseSeed=391;
function openMixer(){
  if(document.hidden)return;
  const Ctx=window.AudioContext||window.webkitAudioContext;
  if(!Ctx)return;
  try{
    if(!mixer){
      mixer=new Ctx();
      scoreBus=mixer.createGain();fxBus=mixer.createGain();
      scoreBus.gain.value=soundPrefs.music/100;fxBus.gain.value=soundPrefs.effects/100;
      scoreBus.connect(mixer.destination);fxBus.connect(mixer.destination);
      phoneAudio=mixer;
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
  if(document.hidden)mixer.suspend().catch(()=>{});
  else openMixer();
});
function musicLocation(){
  if(insideHome && jobsite && songbook[jobsite])return jobsite;
  return locationKey()||"home";
}
function fadeScore(loop){
  if(!loop)return;
  const t=mixer.currentTime;
  loop.gain.gain.cancelScheduledValues(t);
  loop.gain.gain.setTargetAtTime(0,t,.15);
  loop.source.stop(t+.8);
}
async function changeScore(key){
  scoreAbort?.abort();scoreAbort=null;scoreRequest=key;
  if(!key){fadeScore(activeLoop);activeLoop=null;return;}
  const controller=new AbortController();scoreAbort=controller;
  try{
    const response=await fetch("audio/"+key+".mp3?v=recorded-lofi",{signal:controller.signal});
    if(!response.ok)throw Error("Track unavailable");
    const buffer=await mixer.decodeAudioData(await response.arrayBuffer());
    if(controller.signal.aborted)return;
    const source=mixer.createBufferSource(),gain=mixer.createGain(),t=mixer.currentTime;
    source.buffer=buffer;source.loop=true;
    // Cut MP3 encoder padding at the exact end of the composed 16 bars.
    const night=key.endsWith("-night"),part=songbook[key.slice(0,key.lastIndexOf("-"))];
    const duration=16*part[3]*60/((74+(part[2]-85)*.4)*(night?.82:1))*(part[3]===6?.5:1);
    source.loopStart=Math.max(0,Math.min(.05,buffer.duration-duration));
    source.loopEnd=Math.min(buffer.duration,source.loopStart+duration);
    gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(1,t+.75);
    source.connect(gain);gain.connect(scoreBus);
    source.onended=()=>{source.disconnect();gain.disconnect();};
    source.start(t,source.loopStart);fadeScore(activeLoop);activeLoop={source,gain};
  }catch{
    if(!controller.signal.aborted){scoreRequest="";retryAfter=Date.now()+5000;}
  }
}
function syncSound(){
  if(!mixer || mixer.state!=="running" || document.hidden)return;
  const room=locationKey()||"home";
  if(previousRoom && room!==previousRoom){
    if(room==="cookies")gameSound("bakery-door");
    if(room==="grocer")gameSound("grocer-door");
    if(room==="dogs")gameSound("bark");
  }
  if(room!==previousRoom)lastBirdAt=mixer.currentTime;
  previousRoom=room;
  if(["dogs","garden","yard","bike"].includes(room) && mixer.currentTime-lastBirdAt>19 && !byId("modal").open){
    lastBirdAt=mixer.currentTime;
    if(weatherFor(state.day).name!=="Rainy")gameSound(daylightProgress()>=.68?"cricket":"bird");
  }
  const key=soundPrefs.music?musicLocation()+(daylightProgress()>=.68?"-night":"-day"):"";
  if(key!==scoreRequest && Date.now()>=retryAfter)changeScore(key);
  const oven=jobsite==="cookies" && (employeeSite?state.jobsToday?.cookies?.oven:state.ovenReady);
  if(oven && Date.now()>=oven && oven!==lastOvenCue){lastOvenCue=oven;gameSound("oven");}
}
function tickSound(now){
  if(now-lastAudioTick<180)return;
  lastAudioTick=now;syncSound();
}
function quietForCue(){
  if(!scoreBus || mixer.state!=="running")return;
  const t=mixer.currentTime,level=soundPrefs.music/100;
  scoreBus.gain.cancelScheduledValues(t);
  scoreBus.gain.setTargetAtTime(level*.55,t,.035);
  scoreBus.gain.setTargetAtTime(level,t+.55,.23);
}
function gameSound(kind){
  if(!mixer || mixer.state!=="running" || !soundPrefs.effects || document.hidden)return;
  if(["oven","bakery-door","grocer-door"].includes(kind))quietForCue();
  const now=mixer.currentTime;
  function tone(delay,hz,end,duration,level,wave="sine",cutoff=2200){
    const o=mixer.createOscillator(),g=mixer.createGain(),filter=mixer.createBiquadFilter(),t=now+delay;
    o.type=wave;o.frequency.setValueAtTime(hz,t);o.frequency.exponentialRampToValueAtTime(end,t+duration);
    filter.type="lowpass";filter.frequency.value=cutoff;
    g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(level,t+.009);
    g.gain.exponentialRampToValueAtTime(.0001,t+duration);
    o.connect(filter);filter.connect(g);g.connect(fxBus);o.start(t);o.stop(t+duration+.01);
    o.onended=()=>{o.disconnect();g.disconnect();filter.disconnect();};
  }
  function noise(delay,length,hz,level){
    const count=Math.ceil(mixer.sampleRate*length),buffer=mixer.createBuffer(1,count,mixer.sampleRate);
    const data=buffer.getChannelData(0);
    for(let i=0;i<count;i++){
      noiseSeed=(Math.imul(noiseSeed,1664525)+1013904223)>>>0;
      data[i]=(noiseSeed/2147483648-1)*Math.min(1,i/120)*Math.exp(-3*i/count);
    }
    const src=mixer.createBufferSource(),filter=mixer.createBiquadFilter(),g=mixer.createGain();
    filter.type="bandpass";filter.frequency.value=hz;filter.Q.value=.7;g.gain.value=level;
    src.buffer=buffer;src.connect(filter);filter.connect(g);g.connect(fxBus);src.start(now+delay);
    src.onended=()=>{src.disconnect();filter.disconnect();g.disconnect();};
  }
  function bell(t,hz,gain){tone(t,hz,hz,.58,gain);tone(t,hz*2.68,hz*2.66,.22,gain*.32);}
  switch(kind){
    case "bakery-door":bell(0,1180,.13);bell(.12,1568,.08);break;
    case "grocer-door":noise(.04,.46,710,.17);tone(0,1050,1050,.075,.10);tone(.095,1397,1397,.095,.11);break;
    case "oven":for(const d of [0,.19,.38])tone(d,1640,1640,.12,.12);break;
    case "bark":for(const d of [0,.25]){tone(d,410,145,.17,.22,"sawtooth",1100);tone(d+.012,610,230,.12,.08,"triangle");noise(d,.12,1150,.16);}break;
    case "sale":bell(0,987,.10);bell(.09,1480,.11);break;
    case "trade":tone(0,660,880,.09,.11);tone(.08,988,1175,.14,.10);break;
    case "ice":bell(0,2050,.065);bell(.07,2470,.045);tone(.14,440,180,.11,.10);break;
    case "spray":noise(0,.32,2300,.25);break;
    case "pour":noise(0,.24,1150,.14);tone(.03,510,730,.09,.06);tone(.12,580,810,.09,.05);break;
    case "bird":tone(0,2150,2930,.13,.032);tone(.18,2700,2060,.12,.027);break;
    case "cricket":for(const d of [0,.055,.12,.42,.475])tone(d,2900,3020,.035,.013);break;
    case "wood-step":tone(0,148,85,.075,.042,"triangle");noise(0,.045,750,.037);break;
    case "path-step":noise(0,.085,1250,.058);break;
    case "stir":noise(0,.17,740,.18);noise(.15,.16,930,.15);break;
    case "bead":tone(0,1320,780,.055,.09,"triangle");break;
    case "keys":for(const d of [0,.07,.115]){noise(d,.038,1250,.18);tone(d,360,200,.04,.06,"triangle");}break;
    case "paper":noise(0,.19,1700,.23);noise(.11,.12,2700,.12);break;
    case "tray":tone(0,370,215,.13,.11,"triangle");bell(.035,810,.045);break;
  }
}
function soundSettings(){
  const song=songbook[musicLocation()],phase=daylightProgress()>=.68?"Evening":"Daytime";
  const sliders=Object.keys(soundPrefs).map(key=>'<label class="sound-level">'+(key==="music"?"Music":"Sound effects")+' <input type="range" min="0" max="100" value="'+soundPrefs[key]+'" data-sound-level="'+key+'"><output>'+soundPrefs[key]+'%</output></label>').join("");
  showModal('<h2 id="dialog-title">Town radio</h2><p><strong>'+song[0]+'</strong> · '+phase+'</p><p>“'+song[1]+'<br>'+song[phase==="Evening"?5:4]+'”</p>'+sliders+'<button class="secondary" id="dismiss">Close</button>');
}
document.addEventListener("click",event=>{if(event.target.closest("button")?.id==="town-radio")soundSettings();});
document.addEventListener("input",event=>{
  const key=event.target.dataset?.soundLevel;if(!Object.hasOwn(soundPrefs,key))return;
  soundPrefs[key]=Number(event.target.value);event.target.nextElementSibling.textContent=soundPrefs[key]+"%";
  try{localStorage.setItem("main-street-sound",JSON.stringify(soundPrefs));}catch{}
  if(mixer){
    const volume=(key==="music"?scoreBus:fxBus).gain;
    volume.cancelScheduledValues(mixer.currentTime);volume.setTargetAtTime(soundPrefs[key]/100,mixer.currentTime,.04);syncSound();
  }
});
