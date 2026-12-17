'use strict';
// UI for an expedition. Local preferences never travel across the data channel.
const Voyage=(()=>{
  const {charts,powers,names}=Orders;
  let effect=null,revision=0,waiting=null,armed='',vertical=false,lastK=-1,menu='',lastOut=0,lastIn=0,timer,localSignal;
  const paths={
    fire:'M18 2Q7 7 11 15L6 12Q0 22 14 26Q8 21 17 15Q16 22 19 26Q29 19 21 10L19 15Q15 9 18 2Z',
    line:'M3 9L10 3V7H25V11H10V15ZM25 19L18 25V21H3V17H18V13Z',
    scout:'M16 17Q12 21 6 25L9 16L4 18Q6 10 13 9Q14 2 19 4Q25 4 25 12L20 9Q22 15 16 17ZM17 7A1.3 1.3 0 1 0 19.6 7A1.3 1.3 0 1 0 17 7Z',
    fix:'M3 22L16 9L13 6L17 2L26 11L22 15L19 12L7 25ZM5 4L11 7L13 11L10 14L6 11ZM17 15L25 22L22 25L14 18Z',
    beast:'M3 23Q8 27 9 16C-3 1 31 1 19 16Q20 27 25 23Q20 31 16 18L14 26L12 18Q8 30 3 23ZM9 11L12 14L12 11ZM16 11L16 14L19 11ZM1 12Q2 19 7 15Q2 23 1 12ZM27 12Q26 19 21 15Q26 23 27 12Z',
    smoke:'M5 18C-2 17 0 9 7 10C7 1 20 1 20 9C28 6 30 19 22 18ZM3 20H18V22H3ZM11 24H24V26H11Z',
    hail:'M2 4H26V20H12L5 26V20H2ZM6 10V14H9V10ZM12 10V14H15V10ZM18 10V14H21V10Z'
  };
  const emblem=p=>'<svg aria-hidden="true" viewBox="0 0 28 28"><path fill="currentColor" fill-rule="evenodd" d="'+paths[p]+'"/></svg>';
  // Miniature sea charts. Silhouettes remain legible on a phone.
  function miniature(i){
    const [sky,light,back,sea,fore]=[
      ['428ac9','ffe4a3','538898','16b9b8','134934'],['17334f','9affbb','376370','16635b','091f2c'],
      ['70284a','ffca75','a54237','64273c','311d32'],['455daf','bcffe7','8ab2ee','358ab7','e6fffe'],
      ['675b76','ffe6a5','967069','3b566c','262335'],['48548b','ffd079','c45f47','217392','302845']
    ][i];
    const scene=[
      '<path d="M0 49Q32 47 62 60H0Z" fill="#ffe2a5"/><path d="M18 51Q24 29 44 19L39 17Q20 26 12 51M40 19Q37 2 18 8L33 16Q14 8 9 26L34 19Q20 22 27 35L41 20L61 29Q59 17 45 16L61 12Q48 3 40 19"/>',
      '<path d="M20 39L72 44L68 50L28 50ZM46 41V8H48V44M26 41V18H28V42M66 41V23H67V45"/><path fill="#94efb5" d="M35 14L55 16Q52 26 60 35L37 29Q32 24 35 14M18 23L32 20L34 35L19 36ZM60 24L73 28L76 39L62 36Z"/>',
      '<path d="M-5 53L40 13H57L99 52Z"/><path fill="#ff712e" d="M38 13H57L69 29L54 21L61 47L44 21L21 33Z"/><path fill="#ffd367" d="M42 14L52 17L45 4L43 11L34 5ZM50 12L60 3L56 13Z"/>',
      '<path d="M5 52L24 25L32 28L49 7L66 32L74 21L91 50Z"/><path fill="#61c9f8" d="M49 7L53 44L66 32ZM24 25L23 45L33 51ZM74 21L70 51L91 50Z"/>',
      '<path d="M13 25L33 36L59 42L88 39L79 51L39 51L25 46ZM29 41L37 8L40 8L32 44ZM50 44L68 20L70 21L55 46ZM24 12L51 18L50 20L23 15ZM71 47L89 30L91 31L74 49Z"/>',
      '<path d="M0 53V28H8V24H13V28H19V12H23V16H28V12H33V16H38V12H42V35H60V21L69 12L78 21V41L97 46V51Z"/><path fill="#ffcc57" d="M25 25H28V32H25ZM33 25H36V32H33ZM65 24H68V29H65ZM71 24H74V29H71ZM0 40H10V42H0ZM30 12V2L49 6Z"/>'
    ][i];
    return '<svg viewBox="0 0 144 64" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="cs'+i+'" x2="0" y2="1"><stop stop-color="#'+sky+'"/><stop offset="1" stop-color="#'+light+'"/></linearGradient></defs><path fill="url(#cs'+i+')" d="M0 0H144V45H0Z"/><circle cx="106" cy="27" r="13" fill="#'+light+'"/><path fill="#'+back+'" d="M0 47V21L15 32L45 22L71 38L83 31L114 42L144 23V50Z"/><path fill="#'+sea+'" d="M0 42H144V64H0Z"/><path fill="#'+light+'" opacity=".65" d="M92 44H126L96 46L117 48L89 50L113 47L89 47L107 45ZM80 55H121L103 57L112 60Z"/><g fill="#'+fore+'">'+scene+'</g></svg>';
  }
  const announce=()=>link.send({op:'course',rev:revision,zone:g.voyage.zone,pirate:g.voyage.pirate});
  function begin(previous){
    reset();lastIn=lastOut=0;localSignal=null;waiting=null;
    g.voyage=Orders.fresh(previous?.zone??pref.zone,previous?.pirate);
    if(Orders.validKit(pref.kit))g.voyage.kits[seat]=pref.kit.slice();
    if(previous)g.voyage.kits=previous.kits.map(a=>a.slice());
    revision=g.mode==='net'&&seat===1?-1:0;
    if(g.mode==='net'&&seat===0)announce();
  }
  function dock(){
    const v=g.voyage;
    $('fight').disabled=revision<0;
    $('course').disabled=revision<0;
    $('course').innerHTML=revision<0?'Получаем карту…':miniature(v.zone)+'<span><small>Карта и правила</small>'+charts[v.zone]+' · '+(v.pirate?'Корсары':'Классика')+'</span><b>›</b>';
    $('course').onclick=choose;
  }
  function choose(){
    if(page!=='dock'||ready||revision<0)return;
    const v=g.voyage,locked=seat===1;
    let zone=v.zone,pirate=v.pirate,kit=v.kits[seat].slice();
    modal('Карта и правила','<div id="atlas"><div class="seaCards">'+charts.map((c,i)=>'<button data-sea="'+i+'" '+(locked?'disabled':'')+'>'+miniature(i)+'<span>'+c+'</span></button>').join('')+
      '</div><div class="seg"><button id="classic" '+(locked?'disabled':'')+'>Классика</button><button id="pirates" '+(locked?'disabled':'')+'>Корсары</button></div><p id="planInfo"></p><div id="powers">'+
      names.map(p=>'<button data-power="'+p+'">'+emblem(p)+'<span><b>'+powers[p][0]+'</b>'+powers[p][1]+'</span></button>').join('')+
      '</div><button class="bar primary" id="setCourse">Подтвердить</button></div>');
    function show(){
      const toggle=(b,on)=>b.setAttribute('aria-pressed',String(on));
      for(const b of document.querySelectorAll('[data-sea]'))toggle(b,+b.dataset.sea===zone);
      $('classic').classList.toggle('chosen',!pirate);$('pirates').classList.toggle('chosen',pirate);
      $('planInfo').textContent=(locked?'Карту и режим выбрал первый игрок. ':'')+(pirate?'Выбери три приёма на бой. Каждый можно применить один раз.':'Попадание даёт ещё один выстрел. Потопи все десять кораблей.');
      $('powers').hidden=!pirate;
      for(const b of document.querySelectorAll('[data-power]'))toggle(b,kit.includes(b.dataset.power));
      $('setCourse').disabled=pirate&&!Orders.validKit(kit);
      $('setCourse').textContent=pirate?'Принять · '+kit.length+' из 3':'Принять';
    }
    $('atlas').onclick=e=>{
      const b=e.target.closest('button');if(!b||b.disabled)return;
      if(b.dataset.sea&&!locked)zone=+b.dataset.sea;
      else if(!locked&&['classic','pirates'].includes(b.id))pirate=b.id==='pirates';
      else if(b.dataset.power){
        const p=b.dataset.power;
        if(kit.includes(p))kit=kit.filter(x=>x!==p);
        else{if(kit.length===3)kit.shift();kit.push(p);}
      }else if(b.id==='setCourse'){
        const changed=v.zone!==zone||v.pirate!==pirate;
        v.zone=zone;v.pirate=pirate;
        if(pirate)v.kits[seat]=kit;
        if(!locked)pref.zone=zone;
        if(pirate&&g.mode!=='local')pref.kit=kit;
        putStore('pref',pref);
        if(changed&&g.mode==='net'&&!locked){otherReady=false;revision++;announce();}
        hide();setup();return;
      }
      show();
    };
    show();
  }
  const readyData=()=>({rev:revision,kit:g.voyage.pirate?g.voyage.kits[seat]:undefined});
  function accept(msg){
    if(msg.rev!==revision)return false;
    if(g.voyage.pirate){
      if(!Orders.validKit(msg.kit))throw Error();
      g.voyage.kits[1-seat]=msg.kit.slice();
    }
    return true;
  }
  const signals=[
    ['На абордаж!',0],['Тысяча чертей!',1],['Вот это выстрел!',2],['Мимо, капитан!',3],
    ['Попутного ветра!',4],['Сдавайся, сухопутный!',5],['Йо-хо-хо!',6],['Славный бой!',7]
  ];
  function face(i){
    const mouths=['M14 24Q20 22 25 24L22 30H17Z','M14 28Q20 22 26 28','M18 27a2.6 3.4 0 1 0 5 0a2.6 3.4 0 1 0 -5 0','M14 26Q20 30 26 23','M15 25Q20 29 25 25','M15 27L25 25','M14 24H26Q20 36 14 24Z','M15 25H25Q20 32 15 25Z'];
    return '<svg viewBox="0 0 40 40" aria-hidden="true"><g stroke="#231920" stroke-linecap="round" stroke-width="2"><path fill="#62362a" d="M6 17L10 31L19 37L24 34L33 29L35 13L16 6Z"/><path fill="#ffc083" d="M8 14V23Q19 37 31 23V13Z"/><path fill="'+(i%2?'#209d9c':'#e04c2c')+'" d="M7 15Q8 1 19 3Q32 2 33 14L39 20L34 24L32 15Q19 12 7 15Z"/><path d="M10 14L26 20L32 15M21 16Q24 28 30 16Z" fill="#231920"/><path d="'+(i===3||i===6?'M12 20Q15 16 17 20':'M15 18V20')+'M13 15L17 '+(i===1||i===5?17:15)+'" fill="none"/><path d="'+mouths[i]+'" fill="#fff3ca" stroke-width="1.6"/></g></svg>';
  }
  function speak(by,i){
    const node=$('captainSpeak'),line=signals[i][0];
    node.hidden=false;node.innerHTML=face(i)+'<span><small>'+(by===seat?'Вы':rival())+'</small>'+line+'</span>';
    clearTimeout(timer);timer=setTimeout(()=>node.hidden=true,3100);
    if(pref.volume&&pref.voice!==false&&window.speechSynthesis){
      const voice=speechSynthesis.getVoices().find(v=>v.localService&&/^ru/i.test(v.lang));
      if(voice){
        const lineAudio=new SpeechSynthesisUtterance(line);
        lineAudio.voice=voice;lineAudio.lang=voice.lang;lineAudio.volume=pref.volume/100;
        lineAudio.pitch=by===seat?.85:.68;lineAudio.rate=.98;
        speechSynthesis.cancel();speechSynthesis.speak(lineAudio);
      }
    }
  }
  function signal(i){
    if(Date.now()-lastOut<1500){notify('Дай капитану договорить');return;}
    lastOut=Date.now();menu='';hud();speak(seat,i);
    if(g.mode==='net')link.send({op:'hail',i});
    else if(g.mode==='local')localSignal={by:seat,i};
    else later(2200,()=>{if(page==='battle'&&g?.win<0)speak(1-seat,[6,3,7,1,4,0,6,7][i]);});
  }
  function reset(){
    effect=null;armed=menu='';vertical=false;preview(-1);
    window.speechSynthesis?.cancel();
    $('commands').hidden=$('captainSpeak').hidden=true;
    document.body.classList.remove('special');
    clearTimeout(timer);
  }
  function preview(k){
    lastK=k;
    document.querySelectorAll('.sectorLight').forEach(n=>n.classList.remove('sectorLight'));
    if(k<0||!area())return;
    const field=$('enemy').querySelector('.field');
    for(const n of Orders.cells(armed,k,vertical)){
      const pin=document.querySelector('[data-board="1"][data-sector="'+n+'"]')||field?.querySelector('[data-k="'+n+'"]');
      pin?.classList.add('sectorLight');
    }
  }
  const area=()=>armed==='scout'||armed==='line';
  function shortcut(code){
    if(armed==='line'&&code==='KeyR'){vertical=!vertical;hud();preview(lastK);return true;}
    if((armed||menu)&&code==='Escape'){armed=menu='';preview(-1);hud();return true;}
  }
  const title=p=>p==='shot'?'Выстрел':powers[p][0];
  function description(m,i){
    if(!m)return 'Первый залп';
    const name=m.by===seat?(g.mode==='local'?myName():'Вы'):rival();
    let result=m.p==='fix'?Fleet.name(m.k):m.p==='scout'?(m.by===seat?Fleet.name(m.k)+(m.found?' · Есть цель':' · Целей нет'):''):m.rows.map(r=>Fleet.name(r.k)+' '+['','мимо','ранен','потоплен'][r.t]).join(', ');
    if(m.by===seat&&g.voyage.veil?.index===i)result='Результат скрыт дымом';
    return name+' · '+title(m.p)+(result?' · '+result:'');
  }
  function chart(){
    const veil=g.voyage.veil;
    return veil?.by===seat?veil.before:g.shots[1-seat];
  }
  function hud(){
    const box=$('commands'),v=g.voyage;
    box.hidden=page!=='battle'||g.win!==-1||busy;
    document.body.classList.toggle('special',v.pirate);
    if(v.pirate)$('last').textContent=description(v.moves.at(-1),v.moves.length-1);
    if(box.hidden)return;
    box.classList.toggle('aimOrder',['line','scout','fire'].includes(armed));
    if(localSignal&&localSignal.by!==seat){speak(localSignal.by,localSignal.i);localSignal=null;}
    const active=isMyMove();
    let above='';
    if(!active)armed='';
    if(armed){
      above='<div class="orderInfo"><b>'+title(armed)+'</b><span>'+powers[armed][1]+'</span>';
      if(armed==='line')above+='<button data-act="rotate">'+(vertical?'↕ Вертикаль':'↔ Горизонталь')+' · R</button>';
      if(armed==='fix')above+='<div>'+g.shots[seat].map((t,k)=>t===2?'<button data-fix="'+k+'">'+Fleet.name(k)+'</button>':'').join('')+'</div>';
      if(armed==='beast'||armed==='smoke')above+='<button data-act="cast">Применить</button>';
      above+='<button data-act="close" aria-label="Отменить">×</button></div>';
    }else if(menu)above='<div class="signals">'+signals.map(([s,i])=>'<button data-hail="'+i+'">'+face(i)+s+'</button>').join('')+
      '<button data-act="voice">Озвучка · '+(pref.voice===false?'выкл':'вкл')+'</button><button data-act="close">Закрыть</button></div>';
    else if(v.smoke[seat]||v.smoke[1-seat])above='<small class="fogLabel">'+(v.smoke[seat]?'Наш флот в дыму':'Враг под дымовой завесой')+'</small>';
    box.innerHTML=above+(v.pirate?v.kits[seat].map(p=>'<button data-act="'+p+'" title="'+title(p)+' · '+powers[p][1]+'" aria-label="'+title(p)+'" aria-pressed="'+(armed===p)+'" '+(!active||!Orders.can(v,seat,p)?'disabled':'')+' class="'+(v.used[seat].includes(p)?'spent':'')+'">'+emblem(p)+'</button>').join(''):'')+
      '<button data-act="hail" title="Реплики капитана" aria-label="Реплики капитана">'+emblem('hail')+'</button>';
    box.onclick=e=>{
      const b=e.target.closest('button');if(!b||b.disabled)return;
      const {act,hail,fix}=b.dataset;
      if(hail!==undefined){signal(+hail);return;}
      if(act==='voice'){pref.voice=pref.voice===false;putStore('pref',pref);if(!pref.voice)window.speechSynthesis?.cancel();}
      else if(act==='hail'){menu=menu?'':'hail';armed='';}
      else if(act==='rotate')vertical=!vertical;
      else if(fix!==undefined||act==='cast'){target(+fix||0,true);return;}
      else if(Orders.known(act)&&active){
        menu='';
        if(act==='fix'&&!g.shots[seat].includes(2)){notify('Для ремонта нужен раненый корабль');return;}
        armed=armed!==act?act:'';
      }else menu=armed='';
      preview(lastK);hud();
    };
  }
  function target(k,confirm=false){
    if(!isMyMove())return;
    if(!confirm&&['fix','beast','smoke'].includes(armed)){notify('Подтверди приказ внизу экрана');return;}
    const cmd={p:armed||'shot',k,vertical},m=g.shots[1-seat];
    if(['fire','shot','line'].includes(cmd.p)&&Orders.cells(cmd.p,k,vertical).every(x=>m[x]!==0)){
      notify('Выбери необстрелянную клетку');return;
    }
    armed=menu='';preview(-1);
    if(g.mode==='net'){
      pending=k;waiting=cmd;hud();$('subtitle').textContent='Приказ отправлен';
      link.send({op:'order',cmd,seq:g.voyage.moves.length});
      later(14000,()=>{if(waiting===cmd)notify('Ждём ответ соперника. Проверь соединение.');});
    }else perform(Orders.plan(g,seat,cmd));
  }
  function perform(move){
    armed=menu='';
    if(move.rows.length){
      const cover=move.by===seat&&move.covered;
      const main=cover?{k:move.k,t:1}:move.rows.reduce((a,b)=>a.t>=b.t?a:b);
      shot(move.by,main,false,move);
      return;
    }
    if(move.p==='fix'||move.p==='scout'&&move.by===seat)
      effect={p:move.p,k:move.k,side:move.p==='scout'?1:Number(move.by!==seat),start:performance.now()};
    Orders.apply(g,move);save();paint();play('ready');
    const desc=description(move,g.voyage.moves.length-1);
    if(g.mode==='local'){
      if(move.p==='scout'){
        modal('Донесение разведчика','<p>Квадрат у '+Fleet.name(move.k)+'. '+(move.found?'Есть целая палуба!':'Целых палуб нет.')+'</p><button class="bar primary" id="passReport">Скрыть и передать ход</button>',false);
        $('passReport').onclick=()=>handoff(g.turn,paint,false);
      }else handoff(g.turn,paint,false);
      return;
    }
    notify(desc);auto();
  }
  function ai(){perform(Orders.plan(g,1,Orders.bot(g)));}
  function receive(msg){
    const v=g.voyage;
    if(msg.op==='course'&&seat===1&&page==='dock'){
      if(!Orders.zone(msg.zone)||typeof msg.pirate!=='boolean'||msg.rev!==revision+1)throw Error();
      const reopen=dialog.open&&!!$('atlas'),changed=revision>=0;
      v.zone=msg.zone;v.pirate=msg.pirate;revision=msg.rev;
      if(ready){ready=false;hide();}
      otherReady=false;setup();
      if(reopen)choose();
      if(changed)notify('Капитан изменил условия боя');
      return true;
    }
    if(msg.op==='hail'){
      if(page==='battle'&&g.win<0&&Number.isInteger(msg.i)&&signals[msg.i]&&Date.now()-lastIn>=1400){
        lastIn=Date.now();speak(1-seat,msg.i);
      }
      return true;
    }
    if(!v.pirate||!ready||!otherReady||page!=='battle'||msg.seq!==v.moves.length)return false;
    if(msg.op==='order'&&g.turn!==seat){
      const move=Orders.plan(g,1-seat,msg.cmd);
      if(link.send({op:'report',seq:msg.seq,rows:move.rows,found:move.found}))perform(move);
      return true;
    }
    if(msg.op==='report'&&pending>=0&&waiting&&g.turn===seat){
      const move=Orders.plan(g,seat,waiting,msg);
      pending=-1;waiting=null;perform(move);return true;
    }
    return false;
  }
  return {get effect(){return effect;},begin,dock,readyData,accept,reset,chart,hud,description,shortcut,target,ai,receive,preview,area};
})();

