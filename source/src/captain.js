'use strict';
// A single local captain. A duel only exchanges the three cosmetic indices.
const Captain=(()=>{
  const items={
    sail:[
      ['Красный корсар',0,'#c92a27'],['Северная звезда',180,'#236591'],['Зов глубин',300,'#127263'],
      ['Солнечная корона',450,'#eee0ae'],['Ночной дозор',550,'#24263c'],['Багровая буря',680,'#7c336e']
    ],
    flag:[
      ['Чёрный вымпел',0,'#212238'],['Алый крест',90,'#c43524'],['Морская пена',125,'#109887'],
      ['Двойная ласточка',175,'#275286'],['Золотая полоса',240,'#e79532'],['Полярная ночь',320,'#342052']
    ],
    trim:[
      ['Латунь',0,'#b67a35'],['Ледяные шипы',250,'#649aba'],['Изумрудный риф',390,'#298b76'],
      ['Крылья грифона',490,'#e4a941'],['Корона корсара',720,'#cc4934']
    ]
  };
  const keys=Object.keys(items),levels=['Матрос','Капитан','Адмирал'];
  const ranks=['Юнга','Матрос','Боцман','Штурман','Старпом','Капитан','Коммодор','Адмирал','Владыка морей'];
  const medals=[
    ['first','Боевое крещение','Выиграй первый бой','swords',p=>p.won>=1],
    ['salvo','Гром орудий','Попади 5 раз подряд','target',p=>p.streak>=5],
    ['eye','Орлиный глаз','Победи с точностью от 50%','compass',(p,r)=>r.win&&r.us.hits*2>=r.us.shots],
    ['survive','Последний борт','Победи с одним уцелевшим кораблём','ship',(p,r)=>r.win&&r.them.sunk===9],
    ['duel','Вольный корсар','Победи в сетевой дуэли','globe',(p,r)=>r.win&&r.mode==='net'],
    ['hard','Вызов адмиралу','Победи адмирала','cup',(p,r)=>r.win&&r.mode==='ai'&&r.level===2],
    ['hundred','Морской волк','Потопи 100 кораблей','anchor',p=>p.sunk>=100],
    ['veteran','Гроза морей','Одержи 10 побед','crown',p=>p.won>=10],
    ['style','С иголочки','Купи паруса, флаг и украшение','flag',p=>keys.every(k=>p.owned[k].length>1)]
  ];
  const uint=(n,max=1e9)=>Number.isSafeInteger(n)&&n>=0&&n<=max;
  function cleanName(s){
    return typeof s==='string'?s.replace(/[^\p{L}\p{M}\p{N} ._\-]/gu,'').trim().replace(/ +/g,' ').slice(0,20):'';
  }
  function rank(xp){
    const level=1+Math.floor(xp/300);
    return {level,name:ranks[Math.min(level-1,ranks.length-1)],progress:xp%300};
  }
  function validLook(a){
    return Array.isArray(a)&&a.length===3&&a.every((n,i)=>uint(n,items[keys[i]].length-1));
  }
  function fresh(stats={}){
    const won=uint(stats.wins)?stats.wins:0,lost=uint(stats.losses)?stats.losses:0;
    const p={name:'Корсар',gold:150,xp:0,won,lost,soloWon:won,soloLost:lost,legacy:won+lost,shots:0,hits:0,sunk:0,streak:0,
      owned:{sail:[0],flag:[0],trim:[0]},look:[0,0,0],badges:[],history:[]};
    unlock(p);return p;
  }
  function unlock(p,r={}){
    const earned=[];
    for(const [id,,,icon,test] of medals){
      if(!p.badges.includes(id)&&test(p,r)){p.badges.push(id);earned.push(id);}
    }
    return earned;
  }
  function fit(p,which,i){
    const k=keys[which],item=items[k]?.[i];
    if(!item||!uint(i))return false;
    if(!p.owned[k].includes(i)){
      if(p.gold<item[1])return false;
      p.gold-=item[1];p.owned[k].push(i);
    }
    p.look[which]=i;
    return unlock(p);
  }
  function statsOf(history,who){
    let shots=0,hits=0,sunk=0,streak=0,chain=0;
    for(const [by,,t] of history)if(by===who){
      shots++;
      if(t>=2){hits++;streak=Math.max(streak,++chain);}else chain=0;
      if(t===3)sunk++;
    }
    return {shots,hits,sunk,streak};
  }
  function result(p,g,who,seconds){
    if(g.win<0||!g.battleId)return null;
    const old=p.history.find(x=>x.id===g.battleId);
    if(old)return old;
    const us=statsOf(g.history,who),them=statsOf(g.history,1-who),win=who===g.win;
    const bonus=g.mode==='ai'?[0,50,100][g.level]:g.mode==='net'?100:0;
    const gold=win?300+bonus:0,xp=win?100+bonus/2:10+us.hits*2;
    const r={id:g.battleId,when:Date.now(),mode:g.mode,level:g.level,seconds:Math.round(seconds),
      us,them,win,gold,xp,from:p.xp,badges:[]};
    p.gold+=gold;p.xp+=xp;p[win?'won':'lost']++;
    if(g.mode==='ai')p[win?'soloWon':'soloLost']++;
    p.shots+=us.shots;p.hits+=us.hits;p.sunk+=us.sunk;p.streak=Math.max(p.streak,us.streak);
    r.badges=unlock(p,r);
    p.history.unshift(r);p.history.length=Math.min(100,p.history.length);
    return r;
  }
  const unique=a=>new Set(a).size===a.length;
  const badges=a=>Array.isArray(a)&&a.length<=medals.length&&unique(a)&&a.every(id=>medals.some(m=>m[0]===id));
  const gameID=s=>typeof s==='string'&&/^[a-zA-Z0-9-]{5,64}$/.test(s);
  function validRow(r){
    const side=s=>s&&uint(s.shots,101)&&uint(s.hits,21)&&s.hits<=s.shots&&uint(s.sunk,10)&&s.sunk<=s.hits&&uint(s.streak,s.hits);
    return r&&gameID(r.id)&&uint(r.when,8640000000000000)&&uint(r.seconds)&&uint(r.level,2)
      &&['net','ai','local'].includes(r.mode)&&typeof r.win==='boolean'&&side(r.us)&&side(r.them)
      &&uint(r.from)&&uint(r.gold,400)&&uint(r.xp,150)&&badges(r.badges);
  }
  function valid(p){
    return !!p&&typeof p.name==='string'&&!!p.name&&cleanName(p.name)===p.name
      &&['gold','xp','won','lost','soloWon','soloLost','legacy','shots','hits','sunk','streak'].every(k=>uint(p[k]))
      &&badges(p.badges)&&Array.isArray(p.history)&&p.history.length<=100&&p.history.every(validRow)
      &&unique(p.history.map(r=>r.id))&&p.hits<=p.shots&&p.streak<=21&&validLook(p.look)
      &&keys.every((k,j)=>{
        const ids=p.owned?.[k];
        return Array.isArray(ids)&&ids.includes(0)&&ids.includes(p.look[j])&&unique(ids)&&ids.every(n=>uint(n,items[k].length-1));
      });
  }
  // Rebuild an imported solo game by replaying legal shots. Never trust a
  // serialized turn, winner, hit map or elapsed clock supplied by the file.
  function restore(s){
    if(!s||s.mode!=='ai'||!uint(s.level,2)||!uint(s.first,1)||!Array.isArray(s.boards)||s.boards.length!==2
      ||!s.boards.every(Fleet.valid)||!Array.isArray(s.history)||s.history.length>202)throw Error();
    const g=Fleet.create('ai',s.level,s.first);g.boards=s.boards;
    const rules=typeof module==='object'?require('./orders.js'):Orders;
    if(s.voyage?.pirate){
      rules.replay(g,s.voyage);
      if(JSON.stringify(g.history)!==JSON.stringify(s.history))throw Error();
    }else{
      if(s.voyage)g.voyage=rules.fresh(s.voyage.zone);
      for(const [who,k,t,n] of s.history){
      if(who!==g.turn)throw Error();
      const r=Fleet.resolve(g.boards[1-who],g.shots[1-who],k);
      if(!r||t!==r.t||n!==(r.ship?.length||0))throw Error();
      Fleet.apply(g,who,r);
      }
    }
    if(g.win!==-1)throw Error();
    if(gameID(s.battleId))g.battleId=s.battleId;
    if(uint(s.skySeed,4294967295))g.skySeed=s.skySeed;
    if(Number.isFinite(s.skyTime)&&s.skyTime>=0&&s.skyTime<1e9)g.skyTime=s.skyTime;
    return g;
  }
  function unpack(raw){
    const obj=JSON.parse(raw);
    if(obj?.format!=='corsairs-captain'||obj.version!==1||!valid(obj.captain))throw Error();
    const save=obj.save===null?null:restore(obj.save);
    if(save?.battleId&&obj.captain.history.some(r=>r.id===save.battleId))throw Error();
    return {captain:obj.captain,save};
  }
  function pack(captain,save){return JSON.stringify({format:'corsairs-captain',version:1,captain,save});}
  return {items,keys,medals,levels,valid,validLook,fresh,fit,result,rank,cleanName,pack,unpack};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=Captain;

