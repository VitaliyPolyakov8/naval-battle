'use strict';
// A whole order is validated on a copy before either screen advances the turn.
// Only the defender resolves hidden targets. Its report contains public hits,
// sunk ships and the single yes/no answer to a reconnaissance flight.
const Orders=(()=>{
  const F=typeof module==='object'?require('./rules.js'):Fleet;
  const charts=['Карибский рай','Проклятая бухта','Огненный архипелаг','Ледяные воды','Кладбище кораблей','Пиратская гавань'];
  const powers={
    fire:['Зажигательное ядро','Попадание поджигает ещё одну целую палубу того же корабля.'],
    scout:['Попугай-разведчик','Узнай, есть ли целая палуба в квадрате 3 × 3. Ход перейдёт сопернику.'],
    line:['Бортовой залп','Обстреляй три клетки в ряд. Одного попадания достаточно для нового хода.'],
    fix:['Ремонтная команда','Восстанови одну пробитую палубу на плаву и передай ход.'],
    beast:['Кракен','Ударь по случайному кораблю врага. После удара стреляй ещё.'],
    smoke:['Дымовая завеса','Передай ход. Дым скроет результат следующего залпа врага и прервёт его серию.']
  };
  const names=Object.keys(powers);
  const known=id=>typeof id==='string'&&names.includes(id);
  const validKit=kit=>Array.isArray(kit)&&kit.length===3&&kit.every(known)&&new Set(kit).size===3;
  const zone=id=>Number.isInteger(id)&&id>=0&&id<charts.length;
  function fresh(id=0,pirate=false){
    return {zone:zone(id)?id:0,pirate:pirate===true,kits:[['fire','scout','line'],['beast','smoke','fix']],
      used:[[],[]],smoke:[false,false],moves:[],veil:null};
  }
  function cells(power,k,vertical=false){
    if(power!=='line'&&power!=='scout')return [k];
    const x=Math.max(1,Math.min(8,F.col(k))),y=Math.max(1,Math.min(8,F.row(k)));
    if(power==='line')return F.line(vertical?10*(y-1)+F.col(k):10*F.row(k)+x-1,3,vertical);
    return [-10,0,10].flatMap(d=>F.line(y*10+x-1+d,3,false));
  }
  const pick=a=>a[Math.floor(Math.random()*a.length)];
  const can=(v,by,p)=>known(p)&&v.kits[by].includes(p)&&!v.used[by].includes(p);
  function check(condition){if(!condition)throw Error('Недопустимый приказ');}
  function plan(g,by,cmd,report){
    const v=g.voyage,enemy=1-by,m=g.shots[enemy].slice(),ships=g.boards[enemy];
    check(v?.pirate&&g.win===-1&&by===g.turn&&cmd&&F.inside(cmd.k));
    const {p,k}=cmd,vertical=cmd.vertical===true,remote=report!==undefined;
    check(p==='shot'||can(v,by,p));
    if(remote)check(report&&Array.isArray(report.rows)&&report.rows.length<=3);
    const rows=[],where=cells(p,k,vertical),covered=v.smoke[enemy]&&p!=='fix'&&p!=='smoke'&&p!=='scout';
    let found=null;
    function fire(cell){
      check(F.inside(cell)&&m[cell]===0);
      const data=remote?report.rows[rows.length]:F.resolve(ships,m,cell);
      check(data&&F.confirmation(m,data,cell));
      const hit=data.t===3?{k:cell,t:3,ship:data.ship.slice()}:{k:cell,t:data.t};
      if(ships.length===10){
        const real=F.resolve(ships,m,cell);
        check(real?.t===hit.t&&String(real.ship)===String(hit.ship));
      }
      F.record(m,hit);rows.push(hit);return hit;
    }
    if(p==='fix')check(g.shots[by][k]===2);
    else if(p==='smoke')check(!v.smoke[by]);
    else if(p==='scout'){
      found=remote?report.found:ships.some(a=>a.some(x=>where.includes(x)&&!m[x]));
      check(typeof found==='boolean');
      if(ships.length===10)check(found===ships.some(a=>a.some(x=>where.includes(x)&&!m[x])));
    }else if(p==='beast'){
      const cell=remote?report.rows[0]?.k:pick(pick(ships.filter(a=>a.some(x=>!m[x]))).filter(x=>!m[x]));
      check(fire(cell).t>=2);
    }else if(p==='line'){
      for(const x of where){
        if(!m[x])fire(x);
        if(m.filter(t=>t===3).length===20)break;
      }
      check(rows.length>0);
    }else{
      const primary=fire(k);
      if(p==='fire'&&primary.t===2){
        const boat=ships.find(a=>a.includes(k));
        const extra=remote?report.rows[1]?.k:boat.find(x=>!m[x]);
        check(F.inside(extra)&&(!boat||boat.includes(extra)));
        const dx=Math.abs(F.col(k)-F.col(extra)),dy=Math.abs(F.row(k)-F.row(extra));
        check(dx*dy===0&&dx+dy<=3&&fire(extra).t>=2);
        if(rows[1].t===3)check(rows[1].ship.includes(k));
      }
    }
    if(remote)check(rows.length===report.rows.length);
    return {by,p,k,vertical,rows,found,covered};
  }
  function apply(g,move){
    const {by,p,k,rows,covered}=move,enemy=1-by,v=g.voyage;
    if(p!=='shot')v.used[by].push(p);
    if(p==='smoke')v.smoke[by]=true;
    if(p==='fix')g.shots[by][k]=0;
    if(covered){
      v.veil={by,before:g.shots[enemy].slice(),index:v.moves.length};
      v.smoke[enemy]=false;
    }
    for(const r of rows){
      g.turn=by;F.apply(g,by,r);
    }
    g.turn=!covered&&rows.some(r=>r.t>1)?by:enemy;
    if(g.win!==-1||v.veil?.by===g.turn)v.veil=null;
    v.moves.push(move);
  }
  function replay(g,v){
    check(v&&zone(v.zone)&&v.pirate===true&&Array.isArray(v.moves)&&v.moves.length<=210&&
      Array.isArray(v.kits)&&v.kits.length===2&&v.kits.every(validKit));
    g.voyage=fresh(v.zone,true);g.voyage.kits=v.kits.map(a=>a.slice());
    for(const move of v.moves)apply(g,plan(g,move.by,move,move));
  }
  function bot(g){
    const v=g.voyage,m=g.shots[0],available=p=>can(v,1,p);
    const k=F.aim(m,g.level),hole=g.shots[1].indexOf(2);
    if(hole>=0&&available('fix'))return {p:'fix',k:hole};
    if(available('smoke')&&!v.smoke[1]&&g.history.length>=9)return {p:'smoke',k:0};
    if(available('beast')&&g.history.length>=5)return {p:'beast',k:0};
    if(available('scout')&&g.history.length>=2)return {p:'scout',k};
    if(available('line'))return {p:'line',k,vertical:Math.random()<.5};
    if(available('fire')&&m.includes(2))return {p:'fire',k};
    return {p:'shot',k};
  }
  return {charts,powers,names,known,validKit,zone,fresh,cells,can,plan,apply,bot,replay};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=Orders;
