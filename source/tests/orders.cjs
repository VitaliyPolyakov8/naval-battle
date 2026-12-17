'use strict';
const assert=require('node:assert/strict');
const F=global.Fleet=require('../src/rules.js');
const C=require('../src/captain.js'),O=require('../src/orders.js');
const profile=C.fresh({wins:0,losses:0});
assert.deepEqual(O.cells('line',99),[97,98,99]);
assert.deepEqual(O.cells('line',9,true),[9,19,29]);
assert.deepEqual(O.cells('scout',0),[0,1,2,10,11,12,20,21,22]);
assert(!O.validKit(['beast','beast','fire']));
assert(!O.validKit(['fire','scout','__proto__']));
assert(O.validKit(['scout','fire','line']));
const used=new Set();
for(let match=0;match<120;match++){
  const g=F.create('ai',match%3,match%2);
  g.voyage=O.fresh(match%6,true);
  for(const i of [0,1])g.voyage.kits[i]=Array.from({length:3},(_,j)=>O.names[(match+i*3+j)%6]);
  const peers=[0,1].map(i=>{
    const f=F.create('net',g.level,g.first);f.boards[i]=g.boards[i];f.boards[1-i]=[];
    f.voyage=structuredClone(g.voyage);return f;
  });
  const tampered={p:'shot',k:1};
  assert.throws(()=>O.plan(g,g.turn,tampered,{rows:[{k:2,t:1}]}));
  while(g.win===-1){
    const who=g.turn,m=g.shots[1-who],hole=g.shots[who].indexOf(2);
    const p=g.voyage.kits[who].find(x=>O.can(g.voyage,who,x)&&(x!=='fix'||hole>=0))||'shot';
    const cmd=who===1?O.bot(g):{p,k:p==='fix'?hole:F.aim(m,g.level),vertical:!!(match%2)};
    const defense=O.plan(peers[1-who],who,cmd);
    const attack=O.plan(peers[who],who,cmd,{rows:defense.rows,found:defense.found});
    assert.deepEqual(attack,defense);used.add(cmd.p);
    O.apply(peers[1-who],defense);O.apply(peers[who],attack);
    O.apply(g,O.plan(g,who,cmd,defense));
    assert.deepEqual(peers[0].shots,peers[1].shots);
    assert.deepEqual(peers[0].shots,g.shots);
    assert.equal(peers[0].turn,peers[1].turn);
    if(g.voyage.moves.length===17){
      assert.deepEqual(C.unpack(C.pack(profile,g)).save,g);
      const bad=JSON.parse(C.pack(profile,g));bad.save.voyage.moves[0].by=3;
      assert.throws(()=>C.unpack(JSON.stringify(bad)));
    }
    assert(g.voyage.moves.length<211);
  }
  for(const f of peers){assert.equal(f.win,g.win);assert.deepEqual(f.history,g.history);}
}
assert.equal(used.size,7);
console.log('120 Corsairs games, private boards, all six orders, save replay and invalid reports OK');
