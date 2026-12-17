'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const THREE=require('../vendor/three.min.js');
const src=name=>fs.readFileSync(path.join(__dirname,'..','src',name+'.js'),'utf8');
const sandbox=vm.createContext({THREE});
for(const name of ['brush','ocean','weather'])vm.runInContext(src(name),sandbox);
const Sea=vm.runInContext('Sea',sandbox);
const sky=Sea.U.front.value;
for(let seed=0;seed<32;seed++){
  const id=(seed*235634581)>>>0;
  let previous=null,last=-50,event=-1,observed=new Set(),bolts=0;
  for(let i=0;i<2400;i++){
    const t=i*.1;
    const pattern=Sea.forecast(id,t,'auto',sky);
    const copy=new THREE.Vector4();
    assert.deepEqual(Sea.forecast(id,t,'auto',copy),pattern);
    assert.deepEqual(sky.toArray(),copy.toArray());
    if(!i)assert.equal(sky.length(),0);
    for(const n of sky.toArray())assert(n>=0&&n<=1.05);
    if(previous)assert(previous.sub(sky).length()<.075,'no abrupt changes');
    previous=sky.clone();
    if(sky.z>.9)observed.add('gale');
    if(sky.y>.46&&sky.z<.05)observed.add('rain');
    if(sky.x===0&&t>55)observed.add('clearing');
    if(pattern&&pattern.id!==event){
      assert(t-last>=4.5&&sky.z>.25);
      last=t;event=pattern.id;bolts++;
    }
  }
  assert.equal(observed.size,3);assert(bolts>=4);
}
for(const mode of ['clear','rain','storm']){
  let flashes=0;
  for(let i=0;i<600;i++){
    const flash=Sea.forecast(777,i*.1,mode,sky);
    if(flash)flashes++;
    if(mode==='clear')assert.equal(sky.length(),0);
    if(mode==='rain')assert(sky.y>.5&&sky.z===0);
    if(mode==='storm')assert(sky.z===1);
  }
  assert.equal(flashes>0,mode==='storm');
}
function heightRMS(storm,chart){
  Sea.U.fieldShape.value.w=chart;
  sky.setScalar(storm);
  let squares=0;
  for(let i=0;i<1400;i++){
    Sea.U.time.value=i/25;
    squares+=Sea.height(1,4)**2;
  }
  return Math.sqrt(squares/1400);
}
const fair=heightRMS(0,0),map=heightRMS(1,1),high=heightRMS(1,0);
assert(high>fair*3&&map>fair&&map<high*.58);
console.log('32 weather sequences, 3 presets and sea heights passed.',{fair,map,high});
