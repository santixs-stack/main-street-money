// Check every station and storefront against the same lookup the game uses.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const dist = path.join(__dirname, '../dist');
const element = {addEventListener(){}};
const context = vm.createContext({
  window: element,
  document: {addEventListener(){},querySelector(){return element}, getElementById(){return element}},
  exists(name){return fs.existsSync(path.join(dist,'sprites',name+'-v1.png'))},
  assert
});
const html = fs.readFileSync(path.join(dist,'index.html'),'utf8');
for (const [,file] of html.matchAll(/src="([^"]+)" defer/g)) {
  const source = fs.readFileSync(path.join(dist,file),'utf8');
  vm.runInContext(source.replace(/startGame\(\);\s*resumeDay\(\);\s*$/,''),context);
}
vm.runInContext(`
function verify(place){
  const spec=illustrationFor(place);
  assert(spec && exists(spec[0]), 'Missing illustration for '+(jobsite??'town')+'/'+place.name);
}
state=newRun();
insideHome=true;
for(const place of [...homeSpots,roomDoor,returnDoor,officeDesk])verify(place);
insideHome=false;
for(const area of districts)for(const place of area.shops)verify(place);
for(const [id,venue] of Object.entries(venues)){
  jobsite=id;
  for(const [name,x,y,prop] of venue.stations)verify({name,prop});
}
verify({name:'Water bowl',prop:'bowl'});
for(const name of Object.keys(residents))assert(exists(name.toLowerCase()),name);
for(let i=0;i<8;i++)assert(exists('dog'+i));
for(const name of ['truck','cyclist','wagon','hatch','cycle','sneakers','lunchbag','tank','sunroom'])assert(exists(name),name);
`,context);
console.log('Illustrations verified for every venue, district, home station, resident, dog pose and vehicle.');
