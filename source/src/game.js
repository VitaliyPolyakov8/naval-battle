'use strict';
const getStore=k=>{try{return JSON.parse(localStorage.getItem('corsairs.2.'+k))}catch{return null}};
const putStore=(k,v)=>{try{localStorage.setItem('corsairs.2.'+k,JSON.stringify(v));return true;}catch{return false;}};
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const pref={daylight:'auto',sky:'auto',lightning:!reduced,volume:72,lastVolume:72,low:false,quick:reduced,level:1,...getStore('pref')};
const lightNames={auto:'Авто',day:'День',sunset:'Закат',night:'Ночь',dawn:'Рассвет'};
if(!Object.hasOwn(lightNames,pref.daylight))pref.daylight='auto';
const skyNames={auto:'Авто',clear:'Ясно',rain:'Дождь',storm:'Шторм'};
if(!Object.hasOwn(skyNames,pref.sky))pref.sky='auto';
// Older builds wrote cinema:false on every visit, even with no interaction.
if(!pref.followVersion){
  pref.cinema=!pref.quick;pref.followVersion=1;
  if(pref.sound===false)pref.volume=0;
  delete pref.sound;
}
let saved=getStore('save'),stats=getStore('stats')||{wins:0,losses:0};
let page='home',g=null,seat=0,current=0,display=4,link=null,serial=0,task=null,toast=0;
let ready=false,otherReady=false,rematch=false,otherRematch=false,busy=false,pending=-1;
const dialog=$('dialog');
let scene;
let captain=getStore('captain');
if(!Captain.valid(captain))captain=Captain.fresh(stats);
let rivalLook=[1,3,1],battleBegan=0;
function dress(own=captain.look,other=rivalLook){
  Sea.U.livery.value.fromArray(own);
  Sea.U.opponent.value.fromArray(other);
}
function outfits(){
  if(g.mode==='local'&&seat===1)dress(rivalLook,captain.look);
  else dress();
}
function storeCaptain(){
  if(!putStore('captain',captain))notify('Браузер не сохранил профиль. Скачай копию из профиля капитана.');
  captainBar();
}
function elapsed(){
  return scene.climate?.seconds()??Math.max(0,(performance.now()-battleBegan)/1000);
}
function award(){
  report=Captain.result(captain,g,g.mode==='local'?0:seat,elapsed());
  storeCaptain();
}
dress();
function initStage(){
  try{
    scene=Sea.stage($('ocean'),sprites);
  }catch(e){
    console.warn('Режим без 3D',e.message);
    for(let n=1;n<=4;n++)sprites[n]='art/'+n+'.png';
    document.body.classList.add('still','ready');
    scene={set(){},size(){},economy(){}};
    $('weather').hidden=true;
  }
}
function applyPref(){
  putStore('pref',pref);
  scene.daylight?.choose(pref.daylight,timeLabel);
  refreshVolume();
  scene.economy(pref.low);
  scene.climate?.choose(pref.sky,pref.lightning,skyLabel);
}
function timeLabel(tag){
  const auto=pref.daylight==='auto';
  const icon={day:'sun',sunset:'dusk',night:'moon',dawn:'dawn'}[tag];
  setIcon('weather',icon,'Время суток · '+lightNames[tag]+(auto?' · Авто':'')+' · Сменить');
  $('weather').classList.toggle('automatic',auto);
  $('weather').dataset.phase=tag;
}
function timeMarkup(){
  const buttons=Object.entries(lightNames).map(([id,name])=>
    '<button data-w="'+id+'" aria-pressed="'+(pref.daylight===id)+'">'+name+'</button>');
  return '<div class="seg phases" role="group" aria-label="Время суток">'+buttons.join('')+'</div>';
}
function skyLabel(label){
  const text={fair:'Ясно',cloud:'Облачно',rain:'Дождь',storm:'Шторм'}[label];
  setIcon('skyButton',label,'Погода · '+text+(pref.sky==='auto'?' · Авто':''));
  $('skyButton').dataset.sky=label;
  $('skyButton').classList.toggle('automatic',pref.sky==='auto');
  $('forecast').querySelector('strong').textContent=text;
}
function skyMarkup(){
  const icons={auto:'breeze',clear:'sun',rain:'rain',storm:'storm'};
  const buttons=Object.entries(skyNames).map(([id,name])=>
    '<button data-sky="'+id+'" aria-pressed="'+(pref.sky===id)+'">'+badge(icons[id])+name+'</button>');
  return '<div class="climate"><div class="skyChoices" role="group" aria-label="Режим погоды">'+buttons.join('')+
    '</div><label>Вспышки молний<input class="flashes" type="checkbox" '+(pref.lightning?'checked':'')+'></label></div>';
}
function wireSky(root){
  function update(){
    document.querySelectorAll('.skyChoices button').forEach(b=>b.setAttribute('aria-pressed',String(pref.sky===b.dataset.sky)));
    document.querySelectorAll('.flashes').forEach(b=>b.checked=pref.lightning);
    scene.climate.choose(pref.sky,pref.lightning,skyLabel);putStore('pref',pref);
  }
  root.querySelectorAll('.skyChoices button').forEach(b=>b.onclick=()=>{
    pref.sky=b.dataset.sky;update();
    if(root===$('forecast'))forecast(false);
  });
  root.querySelector('.flashes').onchange=e=>{pref.lightning=e.target.checked;update();};
}
function forecast(open){
  $('forecast').hidden=!open;$('skyButton').setAttribute('aria-expanded',String(open));
  if(open)$('forecast').querySelector('[aria-pressed=true]').focus({preventScroll:true});
}
function volumeMarkup(id){
  return `<div class="volumeControl">
    <div><label for="${id}">Громкость звука</label><output for="${id}"></output></div>
    <div><button type="button" class="silence"></button>
      <input id="${id}" type="range" min="0" max="100" step="1" value="${pref.volume}">
    </div></div>`;
}
function refreshVolume(){
  const v=pref.volume;
  Bells.setVolume(v);
  setIcon('audio',v?'sound':'mute','Громкость звука · '+v+'%');
  document.querySelectorAll('.volumeControl').forEach(node=>{
    const range=node.querySelector('input'),mute=node.querySelector('button');
    range.value=String(v);range.style.setProperty('--level',v+'%');
    range.setAttribute('aria-valuetext',v+'%');node.querySelector('output').value=v+'%';
    mute.innerHTML=badge(v?'sound':'mute');
    mute.title=v?'Выключить звук':'Вернуть звук';
    mute.setAttribute('aria-label',mute.title);
  });
}
function setLoudness(value){
  pref.volume=value;
  if(value>0)pref.lastVolume=value;
  refreshVolume();Bells.enable();putStore('pref',pref);
}
function wireVolume(parent){
  const range=parent.querySelector('input[type=range]');
  range.oninput=()=>setLoudness(range.valueAsNumber);
  range.onchange=()=>{if(!busy)play('tap');};
  parent.querySelector('.silence').onclick=()=>setLoudness(pref.volume?0:pref.lastVolume);
  refreshVolume();
}
function mixer(open){
  $('mixer').hidden=!open;
  $('audio').setAttribute('aria-expanded',String(open));
  if(open)$('volume').focus({preventScroll:true});
}
function play(name){if(pref.volume)Bells.play(name);}
function later(ms,fn){
  const key=serial;
  return setTimeout(()=>{if(key===serial)fn();},ms);
}
function notify(text){
  clearTimeout(toast);$('notice').hidden=false;$('notice').textContent=text;
  toast=setTimeout(()=>$('notice').hidden=true,2600);
}
function modal(title,body,close=true,iconName=''){
  mixer(false);forecast(false);
  dialog.classList.remove('cover','results','ledger','shopConfirm');
  dialog.innerHTML=(close?'<button class="close" aria-label="Закрыть">×</button>':'')+(iconName?'<div class="sign">'+badge(iconName)+'</div>':'')+'<h2>'+title+'</h2>'+body;
  if(close)dialog.querySelector('.close').onclick=hide;
  dialog.dataset.lock=close?'':'yes';
  if(!dialog.open)dialog.showModal();
  dialog.scrollTop=0;
}
function hide(){
  if(task&&!task.open){task.close();task=null;}
  dialog.close();
  if(dialog.querySelector('.duelForm'))dialog.replaceChildren();
}
dialog.addEventListener('cancel',e=>{e.preventDefault();if(!dialog.dataset.lock)hide();});
dialog.addEventListener('click',e=>{
  if(e.target!==dialog||dialog.dataset.lock)return;
  const r=dialog.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)hide();
});
document.addEventListener('pointerdown',e=>{
  if(!e.target.closest('#audio,#mixer'))mixer(false);
  if(!e.target.closest('#skyButton,#forecast'))forecast(false);
  if(pref.volume)Bells.enable();
  if(e.target.closest('#audio,.volumeControl,#skipHint'))return;
  if(e.target.closest('button'))play('tap');
},true);
document.addEventListener('focusin',e=>{if(!e.target.closest('#audio,#mixer'))mixer(false);});
document.addEventListener('focusin',e=>{if(!e.target.closest('#skyButton,#forecast'))forecast(false);});
function pageTo(next,model=4){
  mixer(false);forecast(false);
  Voyage.reset();
  if(Sea.U)Sea.U.zone.value=next==='battle'?g?.voyage?.zone||0:0;
  page=next;document.body.dataset.page=page;
  document.body.classList.remove('in3d');
  if(next!=='battle'){stopVolley();Bells.cancel();}
  for(const s of ['home','dock','battle'])$(s).hidden=page!==s;
  for(const id of ['leave','mast'])$(id).hidden=page==='home';
  $('foot').hidden=page!=='battle';$('notice').hidden=true;
  $('still').style.setProperty('--model','url("'+sprites[model]+'")');
  scene.set(page,model,page==='home'?$('showpiece'):page==='dock'&&innerHeight<innerWidth?$('dock-window'):null);
}
function choose(n){
  display=(n+3)%4+1;
  $('modelName').textContent=Ships[display];$('modelSize').textContent=sizeName[display];
  pageTo('home',display);
}
function home(){
  endParade();report=null;closeYard();dress();captainBar();
  if(page==='battle'&&g?.mode==='ai'&&g.win<0)save();
  if(g?.mode==='local'&&g.thumbnailSeat===1)scene.refreshModels?.();
  serial++;hide();link?.close();link=null;messages.length=0;g=null;busy=false;pending=-1;resetLog();
  $('mine').replaceChildren();$('place').replaceChildren();$('enemy').replaceChildren();
  $('resume').hidden=!saved;$('solo').classList.toggle('primary',!saved);
  choose(4);
}
function help(){
  modal('Как играть',`<ol>
  <li>При расстановке открой «Карта и правила». В классике стреляют по одной клетке. В «Корсарах» у каждого игрока есть три одноразовых приёма. Выбери рисунок приёма внизу экрана и укажи цель. Направление залпа меняется кнопкой или клавишей R.</li>
  <li>Рядом с приказами есть кнопка реплик. Озвучку можно выключить в том же меню. Для неё нужен русский голос на устройстве.</li>
  <li>Расставь 10 кораблей по горизонтали или вертикали. Они не могут касаться даже углами.</li>
  <li>Перетащи корабль или выбери его и нажми на свободную клетку. Для поворота используй кнопку, клавишу R или правую кнопку мыши.</li>
  <li>В бою нажми на клетку в море. Кнопки «Карта», «Сверху» и «Мой флот» переключают ракурсы. Потяни мышью, чтобы повернуть карту. Колесо меняет масштаб. Попадание даёт ещё один выстрел. При промахе ход переходит сопернику.</li>
  <li>Камера следует за ядром до цели. Пробел или кнопка «Пропустить» вернёт тебя на карту. В настройках можно отключить «Камеру за ядром». Для регулировки громкости нажми на динамик.</li>
  <li>В режиме «Авто» погода меняется по ходу боя. Нажми на облако или открой настройки, чтобы выбрать погоду вручную. Волны и ветер не влияют на точность выстрелов.</li>
  <li>Победы приносят золото для верфи. Открой профиль в порту, чтобы посмотреть награды или перенести прогресс в другой браузер. На одном экране награды получает первый игрок.</li>
  <li>Крест означает попадание, белый кружок — промах. Мелкие точки отмечают клетки, где кораблей уже быть не может.</li>
  <li>Потопи весь флот соперника. На его поле 20 палуб — один галеон, два фрегата, три бригантины и четыре шлюпа.</li></ol><button id="got" class="bar primary">Понятно</button>`);
  $('got').onclick=hide;
}
function settings(){
  modal('Настройки',`${volumeMarkup('snd')}
    <label>Камера за ядром<input id="cinema" type="checkbox" ${pref.cinema?'checked':''}></label>
    <label>Быстрые ходы<input id="fast" type="checkbox" ${pref.quick?'checked':''}></label>
    <label>Снизить нагрузку на видеокарту<input id="eco" type="checkbox" ${pref.low?'checked':''}></label>
    ${scene.climate?'<h3 class="optionsTitle">Погода</h3>'+skyMarkup()+'<h3 class="optionsTitle">Время суток</h3>':''}
    ${scene.daylight?timeMarkup():''}
    <p class="note">Партии против компьютера</p><div class="rows"><div><b>${Number(stats.wins)}</b>Победы</div><div><b>${Number(stats.losses)}</b>Поражения</div></div>
    <button id="how" class="glass" style="width:100%">Правила игры</button>
    <button id="okay" class="bar primary">Готово</button>`);
  $('okay').onclick=hide;$('how').onclick=help;
  wireVolume(dialog);
  if(scene.climate)wireSky(dialog);
  if(!scene.combat){$('cinema').disabled=true;$('cinema').checked=false;$('cinema').parentElement.firstChild.data='Камера недоступна без 3D';}
  $('fast').onchange=()=>{pref.quick=$('fast').checked;if(pref.quick){pref.cinema=false;$('cinema').checked=false;}applyPref();};
  $('cinema').onchange=()=>{pref.cinema=$('cinema').checked;if(pref.cinema){pref.quick=false;$('fast').checked=false;}applyPref();};
  $('eco').onchange=()=>{pref.low=$('eco').checked;applyPref();};
  dialog.querySelectorAll('[data-w]').forEach(a=>a.onclick=()=>{
    pref.daylight=a.dataset.w;applyPref();
    dialog.querySelectorAll('[data-w]').forEach(b=>b.setAttribute('aria-pressed',String(b===a)));
  });
}
function askLeave(){
  if(g?.win>=0){home();return;}
  const canKeep=g.mode==='ai'&&page==='battle';
  modal('Вернуться в порт?',`<p>${canKeep?'Партия сохранится в этом браузере.':'Текущая партия завершится.'}</p><div class="pair"><button id="stay" class="glass">Остаться</button><button id="quit" class="glass">В порт</button></div>`);
  $('stay').onclick=hide;$('quit').onclick=home;
}
function begin(mode,first=0,role=0,previous=null){
  endParade();report=null;rivalLook=[1,3,1];
  serial++;hide();g=Fleet.create(mode,pref.level,first);seat=role;
  g.skySeed=Math.floor(Math.random()*4294967296);
  if(mode==='net'&&seat===1)g.boards.reverse();
  resetLog();current=0;ready=false;otherReady=false;rematch=false;otherRematch=false;
  busy=false;pending=-1;
  Voyage.begin(previous);setup();
}
const rival=()=>g.mode==='ai'?['Матрос','Капитан','Адмирал'][g.level]:g.mode==='net'?'Соперник':'Игрок '+(2-seat);
const myName=()=>g.mode==='local'?'Игрок '+(seat+1):'Ваш флот';
function setup(){
  outfits();
  if(g.mode==='local'&&g.thumbnailSeat!==seat){
    scene.refreshModels?.();g.thumbnailSeat=seat;
  }
  const ships=g.boards[seat],len=ships[current].length;
  pageTo('dock',len);Voyage.dock();
  $('heading').textContent='Расстановка флота';
  $('subtitle').textContent=g.mode==='local'?myName()+(seat?' · Гость':' · Капитан'):g.mode==='net'?(otherReady?'Соперник готов':'Дуэль с другом'):'Против компьютера';
  $('selected').textContent=Ships[len]+' · '+sizeName[len];
  $('guide').textContent='Перетащи корабль или выбери его и нажми на свободную клетку.';
  $('difficulty').hidden=g.mode!=='ai';$('spin').disabled=len===1;
  $('fight').innerHTML=badge('swords')+(g.mode==='local'&&seat===0?'Передать ход':g.mode==='net'?'Готов к бою':'В бой!');
  document.querySelectorAll('[data-level]').forEach((b,j)=>{
    b.classList.toggle('chosen',j===g.level);
    b.onclick=()=>{g.level=pref.level=j;putStore('pref',pref);setup();};
  });
  makeBoard('place',ships,g.shots[seat],{current});
  const field=$('place').querySelector('.field');
  let drag=null;
  function preview(e){
    if(!drag||drag.id!==e.pointerId)return;
    const k=cellAt(field,e);
    if(k===drag.k)return;
    drag.moved=true;drag.k=k;
    const a=ships[drag.i];
    const start=k-drag.offset*(Fleet.upright(a)?10:1);
    drag.to=Fleet.line(start,a.length,Fleet.upright(a));
    const valid=Fleet.fits(ships,drag.to,drag.i)&&k!==-1;
    drag.valid=valid;
    field.querySelectorAll('.square').forEach((c,j)=>{
      c.classList.toggle('ok',valid&&drag.to.includes(j));
      c.classList.toggle('bad',!valid&&k!==-1&&drag.to.includes(j));
    });
    field.querySelectorAll('.vessel')[drag.i].classList.add('dragging');
  }
  field.onpointerdown=e=>{
    if(e.button||drag||ready)return;
    const k=cellAt(field,e),i=ships.findIndex(a=>a.includes(k)),j=i<0?current:i;
    drag={id:e.pointerId,k,i:j,blank:i<0,offset:Math.max(0,ships[j].indexOf(k))};
    field.setPointerCapture(e.pointerId);
  };
  field.onpointermove=preview;
  field.onpointercancel=()=>{drag=null;setup();};
  field.onpointerup=e=>{
    if(!drag||drag.id!==e.pointerId)return;
    preview(e);
    const {i,k,blank,moved,to,valid}=drag;current=i;drag=null;
    let err=false;
    if(moved){
      if(valid)ships[i]=to;else err=k!==-1;
    }else if(blank){
      const a=ships[i],b=Fleet.line(k,a.length,Fleet.upright(a));
      if(Fleet.fits(ships,b,i))ships[i]=b;else err=true;
    }
    setup();play('tap');
    if(err)notify('Здесь тесно. Оставь одну клетку между кораблями.');
  };
  field.oncontextmenu=e=>{
    e.preventDefault();const k=cellAt(field,e),i=ships.findIndex(a=>a.includes(k));
    if(i>=0){current=i;rotateBoat();}
  };
}
function rotateBoat(){
  if(page!=='dock'||ready)return;
  const board=g.boards[seat],a=board[current],dir=!Fleet.upright(a);
  for(const pivot of a){
    const offset=a.indexOf(pivot),b=Fleet.line(pivot-(dir?10:1)*offset,a.length,dir);
    if(Fleet.fits(board,b,current)){board[current]=b;setup();return;}
  }
  setup();notify('Для поворота мало места. Сначала передвинь корабль.');
}
function handoff(next,cb,step){
  $('place').replaceChildren();$('mine').replaceChildren();$('enemy').replaceChildren();
  $('heading').textContent='';$('subtitle').textContent='';$('last').textContent='';
  pageTo('battle');$('foot').hidden=true;
  modal('Игрок '+(next+1),`<p>Передай устройство игроку ${next+1}. На экране появится ${step?'расстановка':'поле боя'}.</p><button class="bar primary" id="take">Я готов</button>`,false,'players');
  dialog.classList.add('cover');
  $('take').onclick=()=>{hide();seat=next;current=0;cb();};
}
function readyToFight(){
  if(page!=='dock'||ready||$('fight').disabled||!Fleet.valid(g.boards[seat]))return;
  if(g.mode==='local'){
    if(seat===0){handoff(1,setup,true);return;}
    if(g.first===0){handoff(0,startFight,false);return;}
  }
  if(g.mode==='net'){
    ready=true;
    if(!link.send({op:'ready',...Voyage.readyData(),look:captain.look,sky:seat===0?g.skySeed:undefined}))return;
    if(!otherReady){
      modal('Флот готов','<p>Ждём, пока соперник расставит корабли.</p><button class="bar" id="backHome">Выйти из дуэли</button>',false,'compass');
      $('backHome').onclick=home;return;
    }
  }
  startFight();
}
function save(){
  if(!g||g.mode!=='ai')return;
  g.skyTime=elapsed();
  saved=g.win<0?JSON.parse(JSON.stringify(g)):null;
  putStore('save',saved);
}
function startFight(){
  g.voyage??=Orders.fresh();
  report=null;outfits();
  if(!g.battleId)g.battleId=Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
  battleBegan=performance.now()-(Number(g.skyTime)||0)*1000;
  hide();pageTo('battle');$('place').replaceChildren();busy=false;
  if(!Number.isInteger(g.skySeed))g.skySeed=Math.floor(Math.random()*4294967296);
  scene.climate?.open(g.skySeed,Number.isFinite(g.skyTime)?Math.max(0,g.skyTime):0);
  save();play('ready');paint();auto();
}

function sunkName(n){return (n===2?'Потоплена ':'Потоплен ')+Ships[n].toLowerCase();}
function describe(entry){
  if(!entry)return '';
  const [who,k,t,n]=entry,from=who===seat?(g.mode==='local'?myName():'Вы'):rival();
  return from+' · '+Fleet.name(k)+' · '+(t===3?sunkName(n):t===2?'Попадание':'Мимо');
}
function isMyMove(){return page==='battle'&&g?.win===-1&&!busy&&pending===-1&&g.turn===seat;}
function aimAt(k){
  if(!isMyMove()||!Fleet.inside(k))return;
  if(g.voyage.pirate){Voyage.target(k);return;}
  const target=1-seat;
  if(g.shots[target][k]!==0){
    notify(g.shots[target][k]===-1?'Здесь корабля быть не может.':'Эта клетка уже обстреляна.');return;
  }
  if(g.mode==='net'){
    pending=k;
    $('enemy').querySelector('.field')?.classList.remove('aimable');
    $('subtitle').textContent='Цель принята · '+Fleet.name(k);
    link.send({op:'fire',k,turn:g.history.length});
    later(14000,()=>{if(pending===k&&g?.win===-1)notify('Ждём ответ соперника. Проверь соединение.');});
  }else shot(seat,Fleet.resolve(g.boards[target],g.shots[target],k));
}
function score(id,m,text){
  const node=$(id),left=Fleet.remaining(m);
  node.querySelector('strong').textContent=text;
  node.querySelector('div+b').textContent=left.length;
  node.querySelector('.fleetbar').innerHTML=Fleet.sizes.map(n=>{
    const i=left.indexOf(n);if(i>=0)left.splice(i,1);
    return '<div class="blocks '+(i<0?'gone':'')+'">'+'<b></b>'.repeat(n)+'</div>';
  }).join('');
}
function paint(){
  outfits();
  $('foot').hidden=false;
  const mine=seat,enemy=1-seat,myMove=g.turn===seat;
  $('heading').textContent=g.win!==-1?'Бой завершён':myMove?(g.mode==='local'?'Ход игрока '+(seat+1):'Ваш ход'):'Ход соперника';
  const last=g.history.at(-1),again=last&&last[0]===seat&&last[2]!==1&&g.turn===seat,chart=Voyage.chart();
  $('subtitle').textContent=g.win!==-1?'Итоги сражения':myMove?(again?'Попадание! Стреляй ещё':'Выбери цель на поле соперника'):g.mode==='ai'?'Противник целится…':'Ожидание выстрела…';
  $('last').textContent=describe(last)||'Первый залп';
  Voyage.hud();
  const recent=side=>side===enemy&&g.voyage.veil?.by===seat?undefined:g.history.findLast(e=>e[0]!==side)?.[1];
  if(scene.combat&&!document.body.classList.contains('still')){
    document.body.classList.add('in3d');
    score('ownScore',g.shots[mine],myName());score('rivalScore',chart,rival());
    if(g.win===-1)$('subtitle').textContent=myMove?(again?'Стреляй ещё':'Выбери клетку противника'):g.mode==='ai'?'Противник целится…':'В ожидании залпа…';
    scene.combat.sync({side:mine,effect:Voyage.effect,fog:[g.voyage.smoke[mine],g.voyage.smoke[enemy]],myTurn:myMove,own:g.boards[mine],marks:chart,damage:g.shots[mine],
      play:isMyMove(),recent:recent(enemy),defLast:recent(mine),trigger:aimAt,
      revealed:g.boards[enemy].filter(a=>chart[a[0]]===3||g.win!==-1)});
    return;
  }
  makeBoard('mine',g.boards[mine],g.shots[mine],{title:myName(),recent:recent(mine)});
  const revealed=g.boards[enemy].filter(a=>chart[a[0]]===3||g.win!==-1&&g.mode!=='local');
  makeBoard('enemy',revealed,chart,{title:rival(),recent:recent(enemy)});
  const field=$('enemy').querySelector('.field');
  field.classList.toggle('aimable',isMyMove());
  field.onpointermove=e=>{if(isMyMove()){const k=cellAt(field,e);highlight(field,chart[k]===0||Voyage.area()?k:-1);Voyage.preview(k);}};
  field.onpointerleave=()=>{highlight(field,-1);Voyage.preview(-1);};
  field.onclick=e=>{
    if(!isMyMove())return;
    const k=cellAt(field,e);
    if(k<0)return;
    aimAt(k);
  };
}
function auto(){
  if(g.win!==-1||g.mode!=='ai'||g.turn===seat)return;
  later(pref.quick?205:835,()=>{
    if(g.win!==-1||g.turn===seat||busy)return;
    if(dialog.open||document.hidden){auto();return;}
    if(g.voyage.pirate){Voyage.ai();return;}
    const k=Fleet.aim(g.shots[seat],g.level);
    shot(1-seat,Fleet.resolve(g.boards[seat],g.shots[seat],k));
  });
}
let volleyTimer=0,advance=null;
function stopVolley(){clearTimeout(volleyTimer);advance=null;}
function moment(ms,fun){
  const key=serial;
  advance=()=>{stopVolley();if(key===serial)fun();};
  volleyTimer=setTimeout(advance,ms);
}
function skipVolley(){
  if(!busy||!advance||!scene.combat?.live)return;
  Bells.cancel();
  advance?.();advance?.();
}
function shot(who,r,reply=false,order=null){
  if(busy||g.turn!==who||g.win!==-1||!r)return;
  forecast(false);
  busy=true;Voyage.hud();
  const hidden=order?.covered&&seat===who;
  const target=1-who,id=target===seat?'mine':'enemy';
  if(reply&&!link.send({op:'result',r,index:g.history.length+1}))return;
  const battle=scene.combat?.live?scene.combat:null;
  const lens=battle?.shoot(target===seat,r,pref.quick,pref.cinema,hidden?null:order);
  const delay=lens?.travel??(pref.quick?60:352);
  $('enemy').querySelector('.field')?.classList.remove('aimable');
  $('subtitle').textContent=order&&order.p!=='shot'?Orders.powers[order.p][0]:'Залп по '+Fleet.name(r.k)+'!';
  if(lens?.cinema){
    $('heading').textContent=order&&order.p!=='shot'?Orders.powers[order.p][0]:target===seat?'Залп соперника':'Ваш залп';
    $('subtitle').textContent='Цель · '+Fleet.name(r.k);
  }
  const scheduled=Bells.salvo(lens,r.t);
  if(!pref.quick&&!battle)launch(id,r.k,delay);
  moment(delay,()=>{
    if(order)Orders.apply(g,order);else Fleet.apply(g,who,r);
    if(g.win!==-1)award();
    save();
    if(g.win!==-1&&g.mode==='ai'){
      stats[g.win===seat?'wins':'losses']++;putStore('stats',stats);
    }
    paint();if(!scheduled)play(['','splash','hit','sunk'][r.t]);
    if(!pref.quick&&!battle)splash(id,r.k,r.t);
    const summary=hidden&&g.win===-1?'Залп в дыму':order?.rows.length>1?'Попаданий · '+order.rows.filter(x=>x.t>1).length:r.t===3?sunkName(r.ship.length)+'!':r.t===2?'Попадание!':'Мимо!';
    $('heading').textContent=summary;$('subtitle').textContent=Fleet.name(r.k)+' · '+(g.win!==-1?'Конец боя':g.turn===seat?'Ваш ход':g.mode==='local'?'Переход хода':'Ход соперника');
    moment(lens?.hold??(pref.quick?82:r.t===3?813:373),()=>{
      busy=false;battle?.resume();
      if(g.win!==-1){
        if(g.mode==='net'&&g.win===seat)link?.send({op:'map',board:g.boards[seat]});
        finish();pump();return;
      }
      if(g.mode==='local'&&g.turn!==seat){handoff(g.turn,paint,false);return;}
      paint();auto();pump();
    });
  });
}
function logBook(){
  const items=(g.voyage.pirate?g.voyage.moves:g.history).map((entry,i)=>`<div class="event"><em>${i+1}</em>${g.voyage.pirate?Voyage.description(entry,i):describe(entry)}</div>`).reverse().join('');
  modal('Судовой журнал','<div class="records">'+(items||'<p>Ещё не было ни одного залпа.</p>')+'</div>');
}
let endTimer=0,report=null;
function endParade(){
  if(!endTimer)return;
  clearTimeout(endTimer);endTimer=0;
  document.body.classList.remove('celebration');
  $('finale').hidden=true;Bells.cancel();scene.combat.resume();
}
function winnerTitle(){
  return g.mode==='local'?'Игрок '+(g.win+1)+' победил':g.win===seat?'Славная победа':'Поражение';
}
function finish(reprise=false){
  if(g.win===-1)return;
  hide();paint();
  if(!report)award();
  if(scene.combat?.live&&(reprise||(!pref.quick&&!reduced))){
    const other=seat!==g.win,marks=g.shots[g.win];
    // On the receiving side the last network message can still be in transit.
    // Use public surviving classes, never inferred locations.
    const flotilla=g.boards[g.win].length===10?g.boards[g.win].filter(a=>marks[a[0]]!==3).sort((a,b)=>b.length-a.length):
      Fleet.remaining(marks).map(n=>Array(n).fill(-1));
    scene.combat.salute(other?1:0,flotilla);
    document.body.classList.add('celebration');
    $('finale').hidden=false;$('fanfareTitle').textContent=winnerTitle();
    $('finalLine').textContent=other&&g.mode!=='local'?'Салют флоту соперника':'Победный залп';
    Bells.anthem(flotilla.length,other&&g.mode!=='local');
    endTimer=setTimeout(showResult,6500);
  }else{
    play(seat===g.win?'victory':'defeat');showResult();
  }
}
function showResult(){
  endParade();
  const sceneButton=scene.combat?.live?'<button id="rewatch" class="rewatch">'+badge('return')+'Посмотреть салют</button>':'';
  modal(winnerTitle(),resultView(report)+
    '<p id="returnInfo" class="note">'+(otherRematch?'Соперник предлагает реванш.':'')+'</p>'+
    '<button class="bar primary" id="again">Реванш</button><div class="pair"><button class="glass" id="inspect">Итоговые поля</button><button class="glass" id="toPort">В порт</button></div>'+sceneButton,false);
  dialog.classList.add('results');
  if($('rewatch'))$('rewatch').onclick=()=>finish(true);
  if(g.mode==='net'&&!link){$('again').disabled=true;$('returnInfo').textContent='Соперник вышел из дуэли.';}
  else if(rematch){$('again').disabled=true;$('returnInfo').textContent='Ждём решения соперника.';}
  $('again').onclick=()=>{
    if(g.mode==='net'){
      rematch=true;if(!link.send({op:'again'}))return;
      if(otherRematch)replay();
      else{$('returnInfo').textContent='Ждём решения соперника.';$('again').disabled=true;}
    }else begin(g.mode,1-g.first,0,g.voyage);
  };
  $('inspect').onclick=inspect;$('toPort').onclick=home;
}

function inspect(){
  hide();
  $('log').innerHTML='К итогам';$('log').onclick=()=>{resetLog();showResult();};
  if(scene.combat?.live){scene.combat.change('guns');return;}
  makeBoard('enemy',g.boards[1-seat],g.shots[1-seat],{title:rival()});
}
function resetLog(){$('log').innerHTML=badge('book')+'Журнал';$('log').onclick=logBook;}
function replay(){messages.length=0;begin('net',1-g.first,seat,g.voyage);}
const messages=[];
function pump(){
  while(!busy&&messages.length&&g?.mode==='net'){
    const msg=messages.shift();
    try{
      if(Voyage.receive(msg))continue;
      if(msg.op==='ready'&&page==='dock'){
        if(!Voyage.accept(msg))continue;
        if(Captain.validLook(msg.look))rivalLook=msg.look;
        if(seat===1&&Number.isInteger(msg.sky)&&msg.sky>=0&&msg.sky<=4294967295)g.skySeed=msg.sky;
        otherReady=true;if(ready)startFight();else $('subtitle').textContent='Соперник готов';
      }else if(msg.op==='fire'&&!g.voyage.pirate&&ready&&otherReady&&page==='battle'&&g.turn!==seat&&msg.turn===g.history.length&&g.win<0){
        const r=Fleet.resolve(g.boards[seat],g.shots[seat],msg.k);
        if(!r)throw Error();
        shot(1-seat,r,true);
      }else if(msg.op==='result'&&!g.voyage.pirate&&pending!==-1&&msg.index===g.history.length+1&&Fleet.confirmation(g.shots[1-seat],msg.r,pending)){
        pending=-1;shot(seat,msg.r);
      }else if(msg.op==='map'&&g.win===1-seat&&Fleet.valid(msg.board)){
        if(msg.board.flat().some(k=>g.shots[1-seat][k]===1||g.shots[1-seat][k]===-1))throw Error();
        g.boards[1-seat]=msg.board;paint();
      }else if(msg.op==='again'&&g.win!==-1){
        otherRematch=true;if(rematch)replay();
        else if($('returnInfo'))$('returnInfo').textContent='Соперник предлагает реванш.';
      }else throw Error();
    }catch{link.drop('Последовательность ходов нарушена. Начните новую партию.');}
  }
}
function connectDrop(reason){
  task=null;
  if(g?.mode==='net'&&g.win>=0){
    link=null;
    if($('again')){$('again').disabled=true;$('returnInfo').textContent='Соперник вышел из дуэли.';}
    else notify('Соперник вышел из дуэли.');
    return;
  }
  serial++;busy=false;stopVolley();Bells.cancel();scene.combat?.resume();
  modal('Связь прервана','<p>'+(reason||'Соперник вышел или соединение потеряно. Можно создать новую дуэль.')+'</p><button class="bar" id="cancelLink">В порт</button>',false,'globe');
  $('cancelLink').onclick=home;
}

function supportsDuel(){
  if(window.RTCPeerConnection)return true;
  modal('Дуэль недоступна','<p>Для прямой связи нужен браузер с поддержкой WebRTC. Попробуй Chrome или Edge.</p>');
  return false;
}
function bridgeInvite(fragment){
  if(task&&!task.open){task.close();task=null;}
  const host=fragment===undefined,legacy=!host&&fragment.startsWith('#cove=1.');
  const policy=legacy?'Эта ссылка работает только через itty-sockets. Для резервного канала попроси друга создать новую ссылку. Сервис видит IP и время обмена.':
    'Ходы шифруются в браузере. Для связи игра может обратиться к itty-sockets и ppng.io. Они видят IP и время обмена. Ключ в ссылке, отправляй её только другу.';
  const how=host?'Отправь другу одну ссылку и оставь эту вкладку открытой. Ждать ответный код не нужно.':'Друг пригласил тебя в дуэль. Оставь эту вкладку открытой до расстановки кораблей.';
  const share=host&&typeof navigator.share==='function'?'<button id="bridgeShare" class="sendInvite">'+badge('load')+'Поделиться</button>':'';
  modal('По одной ссылке','<div class="duelForm" id="bridgeForm"><p>'+how+'</p>'+
    '<div class="directNote"><strong>'+(legacy?'Старая ссылка':'Автоматический выбор связи')+'</strong><p>'+policy+'</p></div>'+
    '<button id="bridgeStart" class="bar primary" disabled>'+(host?'Создать ссылку':'Войти в дуэль')+'</button>'+
    (host?'<div id="bridgeOffer" hidden><input readonly id="bridgeLink" autocomplete="off" spellcheck="false" aria-label="Ссылка на дуэль">'+
    '<button class="bar primary" id="bridgeCopy">Скопировать ссылку</button><div class="inviteActions">'+share+'</div></div>':'')+
    '<div id="bridgePaths" hidden><span>Основной <b id="routeWS"></b></span>'+
    (legacy?'':'<span>Резервный HTTPS <b id="routeHTTP"></b></span>')+'</div>'+
    '<p role="status" id="bridgeStatus"></p><button id="bridgeBack" class="bar">Другие способы</button></div>',true,'globe');
  const status=$('bridgeStatus'),start=$('bridgeStart'),field=$('bridgeLink'),copy=$('bridgeCopy');
  const active=()=>dialog.open&&status.isConnected;
  $('bridgeBack').onclick=()=>{hide();invite();};
  if(!(window.WebSocket||!legacy&&window.fetch&&window.AbortController)||!globalThis.crypto?.subtle){
    status.textContent='Для этого способа нужен современный браузер. Открой игру по HTTPS в Chrome или Edge.';return;
  }
  let room;
  if(host)start.disabled=false;
  else SailBridge.room(fragment).then(v=>{
    if(active()){room=v;start.disabled=false;}
  }).catch(()=>{if(active())status.textContent='Ссылка повреждена. Попроси друга отправить её целиком.';});
  if(host){
    field.onclick=()=>field.select();
    copy.onclick=async()=>{
      const ok=await copyField(field);
      if(!active())return;
      copy.textContent=ok?'Ссылка скопирована':'Скопировать ссылку';
      if(!ok)status.textContent='Скопируй выделенный текст вручную.';
    };
    if($('bridgeShare'))$('bridgeShare').onclick=async()=>{
      try{await navigator.share({url:field.value});}
      catch(e){if(active()&&e.name!=='AbortError')status.textContent='Скопируй ссылку и отправь её вручную.';}
    };
  }
  function showPaths(peer){
    const labels={idle:'в резерве',testing:'проверка…',ok:'доступен',failed:'нет связи'};
    const show=(id,value)=>{
      const el=$(id);
      if(el){el.textContent=labels[value];el.dataset.state=value;}
    };
    $('bridgePaths').hidden=false;
    show('routeWS',peer.paths.ws);show('routeHTTP',peer.paths.https);
    if(navigator.onLine===false)status.textContent='Браузер в автономном режиме. Проверь интернет.';
    else if(peer.paths.ws==='failed'&&peer.paths.https==='failed')status.textContent='Оба канала недоступны на этом устройстве. Повторяем проверку…';
    else if(legacy&&peer.paths.ws==='failed')status.textContent='Основной канал недоступен. Попроси друга создать новую ссылку.';
    else if(peer.delayed&&!host)status.textContent='Создатель пока не ответил. Проверьте, что у него открыта вкладка с этой дуэлью.';
    else if(host)status.textContent='Ждём друга. Ему нужно открыть ссылку и нажать «Войти в дуэль».';
    else if(peer.paths.https==='testing'||peer.paths.https==='ok')status.textContent='Ищем создателя дуэли через резервный канал…';
    else status.textContent='Ищем создателя дуэли…';
  }
  start.onclick=async()=>{
    start.disabled=true;status.textContent='Проверяем связь…';
    try{if(host)room=await SailBridge.room();}
    catch{if(active()){status.textContent='Не удалось создать защищённую ссылку.';start.disabled=false;}return;}
    if(!active())return;
    messages.length=0;
    if(host){
      start.hidden=true;$('bridgeOffer').hidden=false;
      field.value=SailInvite.base()+'?v=14'+room.code;
      copy.textContent='Скопировать ссылку';
    }else start.textContent='Подключаемся…';
    const next=new SailBridge.Channel(room,host?0:1,()=>{
      if(task!==next||!active()){next.close();return;}
      link=next;task=null;begin('net',0,host?0:1);pump();
      notify(next.route==='https'?'Друг на связи через резервный HTTPS':'Друг на связи');
    },data=>{
      if(link!==next)return;
      if(messages.length>8)throw Error();
      messages.push(data);pump();
    },reason=>{
      if(link===next){connectDrop(reason);return;}
      if(task!==next||!active())return;
      task=null;start.disabled=start.hidden=false;
      start.textContent=host?'Создать новую ссылку':'Повторить вход';
      if(host){$('bridgeOffer').hidden=true;field.value='';}
      status.textContent=reason;
    },state=>{
      if(link===next){
        if(state==='retry')notify('Восстанавливаем связь с другом…');
        if(state==='back')notify(next.route==='https'?'Связь восстановлена через HTTPS':'Связь восстановлена');
        return;
      }
      if(task!==next||!active())return;
      if(state==='paths')showPaths(next);
    });
    task=next;next.start();
  };
}

function invite(){
  if(!window.RTCPeerConnection){bridgeInvite();$('bridgeBack').textContent='В порт';$('bridgeBack').onclick=hide;return;}
  const offline=location.protocol==='file:';
  modal('Дуэль с другом','<div class="duelMethods"><p>'+(offline?'В файле ответ можно вставить вручную. Для автоматического подключения <a class="duelHome" href="'+SailInvite.base()+'" target="_blank" rel="noopener noreferrer">открой игру на сайте</a>.':
    'Отправь другу приглашение. Он пришлёт ссылку в ответ. Открой её в этом же браузере, и игра подключится сама.')+'</p>'+
    '<div class="seg"><button id="internet" class="chosen">Интернет</button><button id="lan">Одна сеть Wi-Fi</button></div>'+
    '<p class="note" id="privacy"></p>'+
    '<button class="bar primary" id="host">Создать приглашение</button>'+
    '<button class="bar" id="join">Ввести приглашение</button>'+
    '<div class="directNote"><strong>Играете из разных сетей?</strong><p>Одна ссылка без ответного кода. Игра сама подберёт общий канал связи.</p>'+
    '<button class="bar" id="singleLink">По одной ссылке</button></div></div>',true,'globe');
  $('singleLink').onclick=()=>bridgeInvite();
  let local=false;
  function select(v){
    local=v;
    $('lan').classList.toggle('chosen',v);$('internet').classList.toggle('chosen',!v);
    $('privacy').textContent=v?'Если оба устройства в одной сети, подключение обойдётся без внешнего STUN-сервиса.':
      'Прямое соединение через WebRTC. Для поиска адреса используется STUN Google. Некоторые сети блокируют прямую связь.';
  }
  $('lan').onclick=()=>select(true);$('internet').onclick=()=>select(false);select(false);
  $('host').onclick=()=>exchange(true,local);
  $('join').onclick=()=>exchange(false,local);
}

async function copyField(source){
  try{await navigator.clipboard.writeText(source.value);return true;}
  catch{
    if(!source.isConnected)return false;
    source.focus();source.select();source.setSelectionRange(0,source.value.length);
    try{return document.execCommand('copy');}catch{return false;}
  }
}
function exchange(host,local,fragment=''){
  const output='<textarea id="code" aria-label="Ваш код" autocomplete="off" readonly spellcheck="false"></textarea>';
  const input='<textarea id="incoming" maxlength="55000" aria-label="Код друга" autocapitalize="off" autocomplete="off" spellcheck="false" placeholder="'+
    (host?'Вставь ответную ссылку или код SAIL2-…':'Вставь ссылку или код SAIL1-…')+'"></textarea>'+
    '<button id="confirmCode" class="bar primary">'+(host?'Подключиться':'Создать ответ')+'</button>';
  const share=typeof navigator.share==='function'?'<button class="sendInvite" id="shareInvite" disabled>'+badge('load')+'Поделиться</button>':'';
  const shareLink='<div id="inviteOutput"><input id="inviteLink" type="text" aria-label="'+(host?'Ссылка на дуэль':'Ответная ссылка')+'" readonly autocomplete="off" spellcheck="false" placeholder="Готовим ссылку…">'+
    '<div class="inviteActions"><button id="copyLink" class="bar primary" disabled>'+(host?'Скопировать ссылку':'Скопировать ответную ссылку')+'</button>'+share+'</div></div>';
  const manual='<details id="manual"><summary>Отправить код вручную</summary>'+output+'<button id="copy" class="bar" disabled>Скопировать код</button></details>';
  const safety='<p class="note privateInvite">В ссылках и кодах могут быть IP-адреса. Отправляй их только другу в личку.</p>';
  const step=(num,txt)=>'<div class="inviteStep"><span>'+num+'</span>'+txt+'</div>';
  const localName=()=>local?'Одна сеть Wi-Fi':'Интернет';
  const hostView=step(1,'Отправь приглашение другу')+shareLink+manual+
    '<div id="receive">'+step(2,'Открой ответную ссылку')+
    '<p class="note" id="howReply">Оставь эту вкладку открытой. Нажми на ссылку от друга в том же профиле браузера.</p>'+
    '<details id="pasteReply"><summary>Вставить ссылку или код</summary>'+input+'</details></div>';
  const guestView='<div id="enterOffer"'+(fragment?' hidden':'')+'><p>Вставь приглашение от друга.</p>'+input+'</div>'+
    '<div id="reply" hidden><p id="howReply">Отправь эту ссылку другу. Когда он её откроет, вы перейдёте к расстановке флота.</p>'+
    shareLink+manual+'<button id="startChecks" class="sendInvite">Друг уже ввёл ответ</button></div>';
  modal(host?'Приглашение':'Ответ другу',
    '<div class="duelForm"><div class="duelMode" id="duelMode">'+(fragment?'Приглашение на дуэль':localName())+'</div>'+
    (host?hostView:guestView)+'<p class="routeInfo" id="routeInfo" hidden></p><p id="status" role="status" aria-live="polite"></p>'+
    '<button class="bar primary" id="tryBridge" hidden>По одной ссылке</button>'+
    '<button class="bar" id="restartInvite" hidden>Создать заново</button>'+safety+'</div>');
  const status=$('status'),button=$('confirmCode'),area=$('incoming'),code=$('code');
  const copy=$('copy'),copyLink=$('copyLink'),field=$('inviteLink'),shareButton=$('shareInvite');
  const active=()=>dialog.open&&status.isConnected;
  let peer=null,accepting=false;
  function create(){
    task?.close();
    messages.length=0;
    const next=new Passage(local,()=>{
      if(task!==next||!active()){next.close();return;}
      link=next;task=null;begin('net',0,host?0:1);pump();
    },data=>{
      if(messages.length>5)throw Error();
      messages.push(data);if(next===link)pump();
    },reason=>{
      if(link===next)connectDrop(reason);
      else if(task===next&&active())trouble(next,reason);
    });
    next.onTrouble=()=>{if(task===next&&active()&&(!host||next.otherRoute))trouble(next);};
    peer=task=next;
    return next;
  }
  const release=()=>startGuest();
  if(!host)$('startChecks').onclick=()=>startGuest(true);
  $('tryBridge').onclick=()=>bridgeInvite();
  code.oncopy=field.oncopy=release;
  function sent(source){
    if(!active())return;
    if(!host)release();
    const btn=source===field?copyLink:copy;
    btn.textContent=source===field?'Ссылка скопирована':'Код скопирован';
    if(host&&source===code)$('pasteReply').open=true;
    status.textContent=host?'Ждём ответа друга…':'Ждём подключения друга. Оставь вкладку открытой.';
  }
  async function copyFrom(source){
    if(!source?.value)return;
    if(await copyField(source))sent(source);
    else if(active())status.textContent='Текст выделен. Скопируй его вручную.';
  }
  for(const el of [code,field])el.onclick=()=>el.select();
  copy.onclick=()=>copyFrom(code);
  copyLink.onclick=()=>copyFrom(field);
  if(shareButton)shareButton.onclick=async()=>{
    try{
      await navigator.share({url:field.value});
      if(active()){
        release();
        status.textContent=host?'Ждём ответа друга…':'Ждём подключения друга. Оставь вкладку открытой.';
      }
    }catch(e){if(active()&&e.name!=='AbortError')status.textContent='Нажми кнопку копирования и отправь сообщение вручную.';}
  };
  function error(e,viaLink=false){
    if(!active()||peer?.closed)return;
    if(!host){
      if(peer){peer.close();if(task===peer)task=null;peer=null;}
      $('enterOffer').hidden=false;
      $('duelMode').textContent=localName();
    }
    status.textContent=e.message==='noice'?'Нет сетевых адресов. Проверь подключение.':
      e.message==='unsupported'?'Браузер не умеет распаковать ссылку. Попроси друга отправить код '+(host?'SAIL2':'SAIL1')+' вручную.':
      e.message==='foreign'?'Это ответ на другое приглашение. Открой его в нужной вкладке или попроси друга ответить заново.':
      host&&viaLink?'Не удалось прочитать ответ. Попроси друга прислать ссылку целиком или код SAIL2.':
      viaLink?'Ссылка неполная или повреждена. Вставь её целиком или попроси друга прислать код SAIL1.':
      'Проверь, что код скопирован целиком и относится к этой дуэли.';
    button.disabled=host&&!code.value;
    if(host&&button.disabled)$('restartInvite').hidden=false;
  }
  function routeSummary(next){
    const labels={local:'локальный',external:'внешний',none:'нет'};
    if(!active()||!next?.ownRoute||local)return;
    $('routeInfo').hidden=false;
    $('routeInfo').textContent='Ваш адрес · '+labels[next.ownRoute]+(next.otherRoute?'     /     Друг · '+labels[next.otherRoute]:'');
  }
  function trouble(next,detail){
    if(peer!==next||!active()||next.open)return;
    routeSummary(next);
    const onlyLocal=!local&&next.ownRoute==='local'&&next.otherRoute==='local';
    const reason=onlyLocal?'Оба браузера нашли только локальные адреса. Они подходят для одной сети.':
      local?'Проверь, что оба устройства в одной сети Wi-Fi без изоляции клиентов.':
      next.ownRoute==='local'?'Браузер нашёл только локальный адрес. Попробуй другую сеть или отключи VPN.':
      next.otherRoute==='local'?'Браузер друга нашёл только локальный адрес. Прямое соединение может быть недоступно.':
      'Прямой канал не открылся. Такое бывает за двумя домашними роутерами.';
    const received=host&&next.otherRoute?'Ответный код принят. ':'';
    status.textContent=received+(detail||reason)+(local?'':' Для игры через разные сети один из вас может создать дуэль по одной ссылке.');
    $('restartInvite').hidden=false;$('tryBridge').hidden=local;
    if(next.closed){
      button.disabled=copy.disabled=copyLink.disabled=true;
      if(shareButton)shareButton.disabled=true;
      if($('startChecks'))$('startChecks').hidden=true;
    }
  }
  function timed(next){
    if(!active()||next.closed||next.open||next.waitTimer)return;
    next.waitTimer=setTimeout(()=>{
      if(task===next&&active()&&!next.open){
        if(!host&&next.pc.iceConnectionState==='connected')
          status.textContent='Есть прямой маршрут. Ждём, пока друг примет ответ. Оставь вкладку открытой.';
        else trouble(next);
      }
    },host?24000:32000);
  }
  function startGuest(now=false){
    if(host||!active()||!peer||peer.closed||peer.open)return;
    // Do not race the person carrying a code across two home networks.
    peer.releaseAddresses(now?0:8000);timed(peer);
    if(now){$('startChecks').hidden=true;status.textContent='Проверяем прямое подключение…';}
  }

  $('restartInvite').onclick=()=>{hide();exchange(host,local);};
  function showLink(url){
    field.value=url;copyLink.disabled=false;if(shareButton)shareButton.disabled=false;
  }
  function manualOnly(){
    $('inviteOutput').hidden=true;$('manual').open=true;
    $('manual').querySelector('summary').textContent=host?'Код приглашения':'Ответный код';
  }
  async function offer(){
    button.disabled=true;
    status.textContent='Ищем сетевые адреса…';
    try{
      const next=create(),value=await next.host();
      if(!active()||next.closed)return;
      code.value=value;routeSummary(next);
      try{
        const [url,id]=await Promise.all([SailInvite.create(value,local),SailInvite.route(value)]);
        if(!active()||next.closed)return;
        next.replyId=id;
        next.acceptReply=connect;
        next.replies=ReplyChannel.listen(id,async text=>{
          const state=await connect(text);
          if(state==='accepted')bringBackDuel(next,text.slice(-16));
          return state;
        });
        showLink(url);
        status.textContent='';
      }catch{
        if(!active()||next.closed)return;
        manualOnly();
        status.textContent='Создать ссылку не удалось. Отправь другу код вручную.';
      }
      if(!next.replies){
        $('receive').querySelector('.inviteStep').lastChild.textContent='Вставь ответ друга';
        $('howReply').textContent=location.protocol==='file:'?'Игра открыта с диска. Скопируй ответную ссылку из переписки и вставь её сюда.':
          'Связь между вкладками недоступна. Вставь сюда ответную ссылку или код друга.';
        $('pasteReply').open=true;
      }
      copy.disabled=button.disabled=false;
    }catch(e){error(e);}
  }
  async function answer(text){
    const viaLink=text.includes(SailInvite.prefix);
    button.disabled=true;
    status.textContent=viaLink?'Готовим ответную ссылку…':'Готовим ответный код…';
    try{
      let token=text;
      if(viaLink){
        const decoded=await SailInvite.read(text);
        if(!active())return;
        local=decoded.local;token=decoded.code;
        $('duelMode').textContent=localName();
      }
      Passage.read(token,true);
      const next=create(),value=await next.join(token,true);
      if(!active()||next.closed)return;
      code.value=value;copy.disabled=false;routeSummary(next);
      if(viaLink){
        try{
          const url=await SailInvite.reply(token,value);
          if(!active()||next.closed)return;
          showLink(url);
        }catch{ /* SAIL2 remains available without the URL codec. */ }
      }
      if(!active()||next.closed)return;
      if(!field.value){
        manualOnly();
        $('howReply').textContent='Отправь ответный код другу. Он вставит его в окне приглашения.';
      }
      $('enterOffer').hidden=true;$('reply').hidden=false;
      status.textContent='Оставь окно открытым до начала боя.';
      dialog.scrollTop=0;
    }catch(e){error(e,viaLink);}
  }
  async function connect(text){
    if(!active()||accepting||!peer||peer.closed||task!==peer||button.disabled)return;
    const viaLink=text.includes(SailInvite.replyPrefix);
    accepting=button.disabled=true;
    status.textContent='Проверяем ответ…';
    try{
      const answer=viaLink?await SailInvite.readReply(code.value,text):text;
      if(!active()||peer.closed||task!==peer)return;
      await peer.accept(answer);
      if(peer.closed)return;
      timed(peer);routeSummary(peer);
      if(active()){
        status.textContent='Ответ получен. Устанавливаем соединение…';
        $('pasteReply').open=false;
        area.value='';
      }
      return 'accepted';
    }catch(e){
      accepting=false;
      error(e,viaLink);
      return 'rejected';
    }
  }
  button.onclick=()=>{
    const text=area.value.trim();
    if(text.includes(SailBridge.prefix)){bridgeInvite(text.slice(text.indexOf(SailBridge.prefix)));return;}
    if(host)connect(text);else answer(text);
  };
  if(host)offer();
  else if(fragment)answer(fragment);
}

// Only the host that accepted this answer may request foreground focus.
// Keep a visible tab marker if the browser leaves the messenger in front.
function bringBackDuel(peer,receipt){
  const title=document.title,started=performance.now();
  const root=document.documentElement;
  root.dataset.returnReceipt=receipt;
  document.title='⚓ Дуэль · Красный корсар';
  let retry;
  function restore(){
    clearTimeout(retry);
    window.removeEventListener('pointerdown',restore,true);
    window.removeEventListener('keydown',restore,true);
    window.removeEventListener('pagehide',restore);
    if(root.dataset.returnReceipt===receipt){
      delete root.dataset.returnReceipt;
      document.title=title;
    }
    peer.clearReturn=null;
  }
  function request(){
    try{window.focus();}catch{ /* The browser decides which tab to activate. */ }
  }
  peer.clearReturn=restore;
  // Embedded browsers can report focus for multiple tabs at the same time.
  // Keep the marker until the user actually interacts with the game.
  window.addEventListener('pointerdown',restore,true);
  window.addEventListener('keydown',restore,true);
  window.addEventListener('pagehide',restore);
  // Closing a tab may briefly reactivate its opener. Retry once after the
  // acknowledgement, never after this page has been suspended in the background.
  retry=setTimeout(()=>{
    if(!peer.closed&&performance.now()-started<1200&&document.hidden)request();
  },180);
  request();
}

// Only a standalone answer page is disposable. A hash change in an existing
// game must never close it, even when it also delivers a valid reply.
const replyPage=location.hash.startsWith(SailInvite.replyPrefix);
// Check on entry, before a corrected link can add a same-document history
// entry. Some fresh tabs also have an initial blank page.
const closeAfterReply=replyPage&&window.top===window&&(
  history.length===1||(history.length===2&&!document.referrer&&
    !window.opener&&window.navigation?.currentEntry?.index===0));
function finishReply(receipt){
  document.title='Ответ передан · Красный корсар';
  // Some browser popups retain a reference to their opener. Never focus
  // the chat or another match. Most external messengers set noopener.
  try{
    const source=window.opener;
    if(window.top===window&&source&&!source.closed&&source.location.origin===location.origin&&
       source.document.documentElement.dataset.returnReceipt===receipt)source.focus();
  }catch{ /* Unrelated or cross-origin opener. */ }
  if(closeAfterReply){
    try{window.close();}catch{ /* Keep the fallback below. */ }
  }
  if(window.closed)return;
  modal('Ответ передан','<p role="status">Игра получила ответ. Если браузер не переключил тебя автоматически, выбери вкладку <strong>⚓ Дуэль</strong>.</p>'+
    '<p class="note">Эту страницу можно закрыть. Подключение уже идёт в игре.</p>',false,'check');
}
let delivery=0;
async function takeReply(fragment){
  const attempt=++delivery;
  if(replyPage){
    modal('Ответ друга','<p role="status">Ищем вкладку с приглашением…</p>',false,'compass');
  }
  let state,packet;
  try{
    packet=await SailInvite.envelope(fragment);
    if(attempt!==delivery)return;
    state=task?.replyId===packet.id&&task.acceptReply?
      await task.acceptReply(fragment):await ReplyChannel.deliver(fragment,packet);
  }catch{state='rejected';}
  if(attempt!==delivery||!state)return;
  if(!replyPage){
    const message=state==='accepted'?'Ответ передан в игру.':state==='missing'?'Вкладка с этим приглашением не найдена.':'Проверь ответную ссылку.';
    if(task?.acceptReply&&state==='missing'&&$('status'))$('status').textContent=message;
    else notify(message);
    return;
  }
  if(state==='accepted')return finishReply(packet.receipt);
  if(state==='rejected'){
    modal('Проверь ссылку','<p role="alert">Ответ повреждён или не подходит к приглашению. Попроси друга ещё раз отправить ссылку целиком или код SAIL2.</p>',false,'flag');
    return;
  }
  modal('Игра не найдена','<div class="duelForm"><p role="status">Открой ответ в том же браузере и профиле, где ты создал приглашение.</p>'+
    '<p class="note">Или скопируй ссылку и выбери «Вставить ссылку или код» в окне приглашения. Если ты закрыл игру или обновил страницу, создай новое приглашение.</p>'+
    '<input id="returnLink" aria-label="Ответная ссылка" readonly autocomplete="off" spellcheck="false">'+
    '<button class="bar primary" id="copyReturn">Скопировать ссылку</button>'+
    '<button class="bar" id="retryReturn">Найти вкладку ещё раз</button></div>',false,'anchor');
  const field=$('returnLink'),btn=$('copyReturn');
  field.value=SailInvite.base()+fragment;
  field.onclick=()=>field.select();
  btn.onclick=async()=>{btn.textContent=await copyField(field)?'Ссылка скопирована':'Скопируй выделенный текст';};
  $('retryReturn').onclick=()=>takeReply(fragment);
}
function takeInvite(){
  const fragment=location.hash;
  const reply=fragment.startsWith(SailInvite.replyPrefix);
  const bridge=fragment.startsWith(SailBridge.prefix);
  if(!reply&&!bridge&&!fragment.startsWith(SailInvite.prefix))return;
  if(replyPage&&!reply){location.reload();return;}
  try{history.replaceState(history.state,'',location.href.split('#')[0]);}catch{ /* file: can limit History access */ }
  if(reply)return takeReply(fragment);
  if(page!=='home'||task||link||dialog.open){
    notify('Открой приглашение в отдельной вкладке.');
    return;
  }
  if(!$('yard').hidden)closeYard();
  if(bridge){bridgeInvite(fragment);return;}
  if(supportsDuel())exchange(false,false,fragment);
}


$('solo').onclick=()=>{
  if(!saved){begin('ai');return;}
  modal('Новая партия?','<p>После начала боя предыдущая сохранённая партия будет заменена.</p><div class="pair"><button class="glass" id="old">Продолжить</button><button class="glass" id="fresh">Начать новую</button></div>');
  $('old').onclick=resume;$('fresh').onclick=()=>begin('ai');
};
function resume(){serial++;g=JSON.parse(JSON.stringify(saved));seat=0;pending=-1;startFight();}
$('resume').onclick=resume;
$('local').onclick=()=>begin('local');
$('online').onclick=invite;
$('fight').onclick=readyToFight;
$('spin').onclick=rotateBoat;
$('shuffle').onclick=()=>{if(!ready){g.boards[seat]=Fleet.deploy();setup();}};
$('prev').onclick=()=>choose(display-1);$('next').onclick=()=>choose(display+1);
$('leave').onclick=askLeave;
$('help').onclick=help;$('settings').onclick=settings;
$('weather').onclick=()=>{
  const order=['auto','sunset','night','dawn','day'];
  pref.daylight=order[(order.indexOf(pref.daylight)+1)%order.length];
  applyPref();notify(pref.daylight==='auto'?'Смена дня и ночи в бою включена':lightNames[pref.daylight]);
};
$('forecast').innerHTML='<div class="skyHead">Погода<strong></strong></div>'+skyMarkup()+'<p>В режиме «Авто» погода меняется во время боя.</p>';
$('skyButton').onclick=()=>forecast($('forecast').hidden);
$('mixer').innerHTML=volumeMarkup('volume');wireVolume($('mixer'));
$('audio').onclick=()=>{Bells.enable();mixer($('mixer').hidden);};
$('skipHint').onclick=skipVolley;
$('full').hidden=!document.fullscreenEnabled;
$('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}catch{notify('Полный экран недоступен.');}};
document.addEventListener('fullscreenchange',()=>setIcon('full',document.fullscreenElement?'exit':'full',document.fullscreenElement?'Свернуть':'На весь экран'));
window.addEventListener('keydown',e=>{
  if(dialog.open||e.altKey||e.ctrlKey||e.metaKey)return;
  if(endTimer){
    if(['Escape','Enter','Space'].includes(e.code)){e.preventDefault();showResult();}
    return;
  }
  if(!$('yard').hidden&&e.code==='Escape'){closeYard();return;}
  if(!$('forecast').hidden){
    if(e.code==='Escape'){forecast(false);$('skyButton').focus();return;}
    return;
  }
  if(!$('mixer').hidden){
    if(e.code==='Escape'){mixer(false);$('audio').focus();return;}
    if(e.code!=='Space'||!busy||e.target.closest('button'))return;
  }
  if(e.code==='Space'&&busy&&e.target.closest('#audio'))return;
  if(e.code==='Enter'||e.code==='Space')Bells.enable();
  if(page==='battle'&&Voyage.shortcut(e.code)){e.preventDefault();return;}
  if(e.code==='Escape'&&page!=='home')askLeave();
  if(e.code==='Space'&&page==='battle'&&busy){e.preventDefault();if(!e.repeat)skipVolley();}
  if(scene.combat?.live&&!busy){
    if(e.code==='Digit1')scene.combat.change('guns');
    if(e.code==='Digit2')scene.combat.change('top');
    if(e.code==='Digit3')scene.combat.change('fleet');
  }
  if(e.code==='KeyR'&&page==='dock')rotateBoat();
  if(page==='home'&&e.key==='ArrowRight')choose(display+1);
  if(page==='home'&&e.key==='ArrowLeft')choose(display-1);
});
addEventListener('resize',()=>{if(page==='dock')scene.set('dock',g.boards[seat][current].length,innerHeight<innerWidth?$('dock-window'):null);});
if(replyPage){
  document.body.classList.add('ready','replyPage');
  $('app').hidden=true;
}else{
  if(!saved||saved.mode!=='ai'||saved.win!==-1||!saved.boards?.every(Fleet.valid))saved=null;
  initStage();
  if(scene.climate)wireSky($('forecast'));else $('skyButton').hidden=true;
  // Keep image sources small during board updates, including in the portable file.
  for(let n=1;n<=4;n++){
    const src=sprites[n];
    if(src.startsWith('data:image/png;base64,')){
      const bytes=Uint8Array.from(atob(src.split(',')[1]),ch=>ch.charCodeAt(0));
      sprites[n]=URL.createObjectURL(new Blob([bytes],{type:'image/png'}));
    }
  }
  $('openProfile').onclick=()=>ledger();
  $('shipyard').onclick=openYard;$('exitYard').onclick=closeYard;
  $('showResult').onclick=showResult;
  applyPref();resetLog();home();
}
addEventListener('hashchange',takeInvite);
takeInvite();
