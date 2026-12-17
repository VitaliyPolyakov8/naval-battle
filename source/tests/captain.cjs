'use strict';
const assert=require('node:assert/strict');
const Fleet=global.Fleet=require('../src/rules.js');
const C=require('../src/captain.js');
const c=C.fresh({wins:8,losses:4});
assert(C.valid(c));assert.equal(c.won,8);assert.equal(c.lost,4);
assert(!C.fit(c,0,4));assert.equal(c.gold,150);
assert(C.fit(c,1,1));assert.equal(c.gold,60);
assert(C.fit(c,1,0));assert(C.fit(c,1,1));assert.equal(c.gold,60);
assert(!C.validLook([5,12,100]));assert(C.validLook([5,5,4]));
assert.equal(C.cleanName(' <fake>'),'fake');
for(let i=0;i<130;i++){
  const g=Fleet.create('ai',i%3,i%2);
  g.battleId='chart-'+i;
  while(g.win===-1){
    const who=g.turn,m=g.shots[1-who],k=Fleet.aim(m,g.level);
    Fleet.apply(g,who,Fleet.resolve(g.boards[1-who],m,k));
    if(g.history.length===18){
      const imported=C.unpack(C.pack(c,g));
      assert.deepEqual(imported.save,g);
      assert.deepEqual(imported.captain,c);
      const corrupted=JSON.parse(C.pack(c,g));corrupted.save.history[9][2]=33;
      assert.throws(()=>C.unpack(JSON.stringify(corrupted)));
    }
  }
  const old=c.gold,oldXP=c.xp;
  const r=C.result(c,g,0,42);
  assert.equal(C.result(c,g,0,44),r);
  assert.equal(r.us.shots+r.them.shots,g.history.length);
  assert.equal(r.us.sunk,r.them.sunk===10?10-Fleet.remaining(g.shots[1]).length:10);
  assert.equal(c.gold,old+(g.win===0?300+g.level*50:0));assert.equal(c.xp,oldXP+r.xp);
  assert(C.valid(c));
}
assert.equal(c.history.length,100);
assert.equal(c.won+c.lost,142);
assert(C.fit(c,0,1));assert(C.fit(c,2,2));
assert(c.badges.includes('style')&&c.badges.includes('hundred'));
for(const [field,v] of [['gold',-1],['badges',['invalid']],['name','<x>'],['owned',{}],['look',[5,3,1]]]){
  assert.throws(()=>C.unpack(C.pack({...c,[field]:v},null)));
}
assert.throws(()=>C.unpack('{"format":"anotherGame"}'));
console.log('Captain OK: legacy totals, 130 matches, rewards, replay, outfits, medals, history, transfer and rejection of corrupted saves');
