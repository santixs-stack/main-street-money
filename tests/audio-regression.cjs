const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const dist=path.join(__dirname,'../dist'),starts=[],requests=[];
let waiting=null;
function param(){return {value:0,setTargetAtTime(){},setValueAtTime(){},cancelScheduledValues(){}}}
function node(){return {gain:param(),pan:param(),playbackRate:param(),connect(){},disconnect(){},start(){starts.push(this)},stop(){this.stopped=true}}}
const env=vm.createContext({console,document:{hidden:false,addEventListener(){}},localStorage:{getItem:()=>null},window:{},fetch:async file=>{requests.push(file);return {ok:true,arrayBuffer:async()=>new ArrayBuffer(4)}},Date,Math});
vm.runInContext(fs.readFileSync(path.join(dist,fs.readdirSync(dist).find(n=>/^sound-.*\.js$/.test(n))),'utf8'),env);
env.mixerStub={state:'running',currentTime:0,createBufferSource:node,createGain:node,createStereoPanner:node,decodeAudioData:async()=>({duration:1})};
vm.runInContext('var state={};mixer=mixerStub;fxBus={};',env);
const run=s=>vm.runInContext(s,env),flush=()=>new Promise(r=>setImmediate(r));
(async()=>{
 run('gameSound("spray");');await flush();assert.equal(starts.length,1);
 run('gameSound("spray");');await flush();assert.equal(starts.length,1,'rapid taps should not stack');
 run('mixer.currentTime=1;var pending=playFoley("phone");pending.disconnect();');await flush();assert.equal(starts.length,1,'answer cancels loading ring');
 run('mixer.currentTime=2;gameSound("stir");');await flush();run('mixer.currentTime=3;gameSound("stir");');await flush();assert.notEqual(starts[1].playbackRate.value,starts[2].playbackRate.value);
 run('mixer.currentTime=4;playFoley("bag");stopFoley();');await flush();assert.equal(starts.length,3,'scene change cancels pending sounds');assert(starts.every(s=>s.stopped));
 run('state.bedtimeScene={};gameSound("oven");');await flush();assert.equal(starts.length,3,'receipt suppresses next-day effects');
 run('ambientBed("rain");');await flush();assert.equal(starts.length,4);assert.equal(starts[3].loop,true);run('ambientBed(null);');assert(starts[3].stopped);
 run('state.bedtimeScene=null;soundPrefs.effects=0;gameSound("sale");');await flush();assert.equal(starts.length,4,'mute applies to recordings');
 const manifest=JSON.parse(fs.readFileSync(path.join(dist,'audio/sfx/manifest.json')));
 const cues=run('Object.keys(foleyLevels)');for(const cue of cues)assert(manifest.some(a=>a.cue===cue),'Missing cue '+cue);
 for(const clip of manifest){const b=fs.readFileSync(path.join(dist,'audio/sfx',clip.file));assert.equal(b.toString('ascii',0,4),'RIFF');assert(clip.peakDb<=-6);assert(clip.seconds>0);}
 console.log('Recorded audio: cancellation, scene changes, mute, receipt, ambience, variation, assets passed.');
})().catch(e=>{console.error(e);process.exitCode=1});
