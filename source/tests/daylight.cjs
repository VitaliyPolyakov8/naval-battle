'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const THREE=require('../vendor/three.min.js');
const sandbox=vm.createContext({THREE});
for(const name of ['brush','daylight']){
  vm.runInContext(fs.readFileSync(path.join(__dirname,'..','src',name+'.js'),'utf8'),sandbox);
}
const Sea=vm.runInContext('Sea',sandbox);
const sun=Sea.daylight(),U=Sea.U;
const labels=[];
const note=tag=>labels.push(tag);
sun.choose('auto',note);
const read=()=>[...U.mood.value.toArray(),...U.dial.value.toArray(),...U.light.value.toArray(),...U.moon.value.toArray()];
let previous=null;
for(let i=0;i<2*108*60;i++){
  const t=i/60;
  sun.update(t,1/60);
  const a=read();
  assert(a.every(Number.isFinite));
  assert(a.slice(0,7).every(x=>x>=-1e-8&&x<=1.00001));
  assert(Math.abs(a[0]+a[1]+a[2]-1)<1e-6);
  assert(Math.abs(U.light.value.length()-1)<1e-6&&Math.abs(U.moon.value.length()-1)<1e-6);
  if(previous)assert(a.every((v,k)=>Math.abs(v-previous[k])<.006),'discontinuity at '+t);
  previous=a;
}
assert.deepEqual(labels,['day','sunset','night','dawn','day','sunset','night','dawn','day']);
const auto=t=>{sun.update(t,1/60);return read();};
assert.equal(auto(0)[0],1);
assert.equal(auto(48)[1],1);
assert(U.light.value.y>0&&U.light.value.y<.10);
const night=auto(72);
assert.equal(night[2],1);assert.equal(night[4],1);assert.equal(night[5],1);assert.equal(night[6],0);
assert(U.light.value.y<0&&U.moon.value.y>0);
assert.equal(auto(92)[3],1);
assert.equal(auto(100)[4],0);
assert.deepEqual(auto(72+108*12),night);
for(const [mode,age] of [['sunset',48],['night',72],['dawn',92],['day',12]]){
  const before=read();
  sun.choose(mode,note);
  sun.update(4,1/60);
  assert(read().every((v,k)=>Math.abs(v-before[k])<.1));
  for(let i=0;i<42;i++)sun.update(i/30,1/30);
  const held=read();
  assert.deepEqual(auto(1013),held);
  sun.choose('auto',note);sun.update(age,1);
  assert.deepEqual(read(),held);
}
console.log('Daylight: two full cycles, continuous light, lamps, manual modes and restored clock OK');
