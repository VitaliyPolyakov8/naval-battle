'use strict';
const Fleet=(()=>{
  const sizes=[4,3,3,2,2,2,1,1,1,1],letters='АБВГДЕЖЗИК';
  const col=k=>k%10,row=k=>Math.floor(k/10),inside=k=>Number.isInteger(k)&&k>=0&&k<100;
  const name=k=>letters[col(k)]+(row(k)+1);
  const dirs=[[-1,0],[1,0],[0,-1],[0,1]];
  function neighbors(k,steps){
    return steps.map(([x,y])=>[col(k)+x,row(k)+y])
      .filter(([a,b])=>a>=0&&b>=0&&a<10&&b<10).map(([a,b])=>b*10+a);
  }
  const range=Array.from({length:100},(_,k)=>k);
  const straight=range.map(k=>neighbors(k,dirs));
  const corner=range.map(k=>neighbors(k,[[-1,-1],[1,-1],[-1,1],[1,1]]));
  const halo=range.map(k=>[k,...straight[k],...corner[k]]);
  const line=(start,count,vertical)=>Array.from({length:count},(_,i)=>start+i*(vertical?10:1));
  const upright=a=>a.length>1&&a[1]-a[0]===10;
  const shape=a=>Array.isArray(a)&&a.length>=1&&a.length<=4&&a.every(inside)
    &&a.every((k,i)=>upright(a)?k===a[0]+i*10:k===a[0]+i&&row(k)===row(a[0]));
  const options=[[],[],[],[],[]];
  for(let n=1;n<=4;n++)for(const k of range)for(const vertical of (n>1?[true,false]:[false])){
    const a=line(k,n,vertical);if(shape(a))options[n].push(a);
  }
  function fits(ships,ship,old=-1){
    return shape(ship)&&!ships.some((other,i)=>i!==old&&other.some(k=>ship.some(x=>halo[k].includes(x))));
  }
  const valid=ships=>Array.isArray(ships)&&ships.length===10&&ships.every((a,i)=>shape(a)&&fits(ships,a,i))&&
    ships.map(a=>a.length).sort().join('')==='1111222334';
  const pick=a=>a[Math.floor(Math.random()*a.length)];
  function deploy(){
    for(;;){
      const ships=[],busy=new Set();
      for(const size of sizes){
        const shape=pick(options[size].filter(a=>!a.some(x=>busy.has(x))));
        if(!shape)break;
        ships.push(shape.slice());shape.forEach(k=>halo[k].forEach(x=>busy.add(x)));
      }
      if(ships.length===10)return ships;
    }
  }
  // 0 unknown, -1 excluded by the no-touch rule, 1 water, 2 hit, 3 sunk.
  function resolve(ships,marks,k){
    if(!inside(k)||marks[k]!==0)return null;
    const boat=ships.find(a=>a.includes(k));
    if(!boat)return {k,t:1};
    return boat.every(x=>x===k||marks[x]===2)?{k,t:3,ship:boat.slice()}:{k,t:2};
  }
  function record(m,r){
    const exclude=x=>{if(m[x]===0)m[x]=-1;};
    m[r.k]=r.t;
    if(r.t===2)corner[r.k].forEach(exclude);
    if(r.t===3)for(const x of r.ship){m[x]=3;halo[x].forEach(exclude);}
  }
  function remaining(m){
    const pool=sizes.slice();
    for(let k=0;k<100;k++){
      if(m[k]!==3||col(k)&&m[k-1]===3||m[k-10]===3)continue;
      let n=1;
      const step=m[k+10]===3?10:1;
      while(n<4&&(step===10||col(k)+n<10)&&m[k+step*n]===3)n++;
      const i=pool.indexOf(n);if(i<0)return null;
      pool.splice(i,1);
    }
    return pool;
  }
  // The target selector only receives the same shot chart a human sees.
  function aim(m,level){
    const open=range.filter(k=>!m[k]);
    const wounded=range.filter(k=>m[k]===2);
    if(level===0&&(!wounded.length||Math.random()<.54))return pick(open);
    const pool=remaining(m),heat=Array(100).fill(0);
    for(const n of pool)for(const group of options[n]){
      if(group.some(k=>m[k]!==0&&m[k]!==2))continue;
      const count=group.filter(k=>m[k]===2).length;
      if(count===n||wounded.length&&!count)continue;
      if(wounded.some(x=>!group.includes(x)&&group.some(k=>halo[k].includes(x))))continue;
      for(const k of group)if(!m[k])heat[k]+=count?Math.pow(28,count):n;
    }
    if(!wounded.length&&level<2)return pick(open);
    const max=Math.max(...open.map(x=>heat[x]));
    const targets=open.filter(x=>heat[x]>=max*(level===2?.94:.65));
    return pick(targets.length?targets:open);
  }
  function confirmation(m,r,k){
    if(!r||!inside(k)||r.k!==k||m[k]!==0||![1,2,3].includes(r.t))return false;
    if(r.t===3&&(!shape(r.ship)||!r.ship.includes(k)||
        r.ship.some(x=>x!==k&&m[x]!==2)||r.ship.some(x=>halo[x].some(y=>m[y]>=2&&!r.ship.includes(y)))))return false;
    const next=m.slice();record(next,r);
    const pool=remaining(next);if(!pool)return false;
    return next.filter(x=>x>=2).length<=20&&(!next.includes(2)||pool.some(n=>n>1));
  }
  function create(mode,level=1,first=0){
    return {mode,level,first,turn:first,boards:[deploy(),mode==='net'?[]:deploy()],
      shots:[Array(100).fill(0),Array(100).fill(0)],history:[],win:-1};
  }
  function apply(game,who,r){
    const target=1-who,m=game.shots[target];
    if(!confirmation(m,r,r.k)||game.turn!==who||game.win!==-1)throw Error('Недопустимый ход');
    record(m,r);
    if(game.mode==='net'&&r.t===3&&game.boards[target].length<10)game.boards[target].push(r.ship.slice());
    game.history.push([who,r.k,r.t,r.ship?.length||0]);
    if(m.filter(x=>x===3).length===20)game.win=who;
    if(r.t===1)game.turn=target;
  }
  return {sizes,range,letters,col,row,inside,name,line,upright,shape,valid,fits,deploy,resolve,record,remaining,aim,confirmation,create,apply};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=Fleet;
