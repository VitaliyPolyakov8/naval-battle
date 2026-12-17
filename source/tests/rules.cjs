'use strict';
const F=require('../src/rules.js'),assert=require('node:assert/strict');
assert.equal(F.name(99),'К10');
assert.equal(F.shape([9,10]),false);
assert(!F.fits([[0,1,2]],[13,14]));
assert(F.fits([[0,1,2]],[14,15]));
const fleet=F.deploy();
assert(!F.valid(fleet.slice(1)));
assert(!F.confirmation(Array(100).fill(0),{k:8,t:3,ship:[8,9]},8));
const chart=Array(100).fill(0);
F.record(chart,{k:0,t:3,ship:[0]});
assert.equal(chart[11],-1);
assert.equal(chart[20],0);
assert.deepEqual(F.remaining(chart),F.sizes.slice(0,-1));
for(let level=0;level<3;level++){
  for(let i=0;i<200;i++){
    const game=F.create('ai',level,i%2);
    assert(game.boards.every(F.valid));
    while(game.win===-1){
      const who=game.turn,m=game.shots[1-who],fleet=game.boards[1-who];
      const k=F.aim(m,level),result=F.resolve(fleet,m,k);
      assert(result);
      F.apply(game,who,result);
      assert.equal(game.turn,result.t===1?1-who:who);
      assert(!F.resolve(fleet,m,k));
      assert(!fleet.some(a=>a.some(x=>m[x]===-1)));
      assert(game.history.length<=200);
      assert.deepEqual(F.remaining(m),fleet.filter(a=>m[a[0]]!==3).map(a=>a.length));
    }
    assert.equal(game.shots[1-game.win].filter(x=>x===3).length,20);
  }
  console.log('Level', level, 'passed 200 simulated games');
}
