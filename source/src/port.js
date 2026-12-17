'use strict';
// A cut lettering block, two waves and a little woodcut of the captain.
function printPort(){
  const ink='#143348',red='#aa2c22';
  const O='M29 2Q57 0 57 34Q57 71 29 71Q1 73 1 36Q1 3 29 2M29 12Q18 11 19 36Q19 63 29 61Q40 61 39 36Q40 12 29 12';
  const J='M0 3H25V9L20 11V44L40 10L35 9V3H60V10L56 11V62L61 64V70H35V64L40 62V29L20 62L25 64V70H0V64L4 62V11L0 9ZM11-12L23-15Q26-5 30-7Q36-6 38-15L49-12Q45-1 30-1Q15-1 11-12';
  const top=[
    'M0 70V64L6 62V12L1 10V3H25L34 36L45 3H68V10L63 12V62L68 64V70H40V64L46 62V26L32 71H27L15 26V62L20 64V70Z',
    O,'M0 3H29Q55 3 54 25Q54 50 21 47V62L29 64V70H0V64L5 62V11L0 10ZM21 12V37Q38 39 37 25Q37 11 21 12',
    'M51 4L50 27H43Q41 11 32 12Q19 11 20 37Q20 61 32 60Q40 60 45 45L53 48Q50 72 29 71Q1 72 1 36Q2 3 30 2Q39 2 44 6L46 3Z',
    'M0 70V64L5 62V11L0 9V3H26V9L21 11V31L26 30L34 11L31 9V3H54V9L48 11L36 31Q43 33 46 41L54 61L59 64V70H37L28 45Q26 40 21 41V62L26 64V70Z',
    O,J];
  const bot=['M0 3H51V23H45L40 13H21V29Q57 25 56 50Q56 70 29 70H0V64L5 62V11L0 10ZM21 38V61Q39 63 39 50Q39 37 21 38',O,J];
  const glyph=(d,x,y,r,s=1)=>'<path fill-rule="evenodd" transform="translate('+x+' '+y+') rotate('+r+' 29 34) scale('+s+')" d="'+d+'"/>';
  const type=top.map((d,i)=>glyph(d,[4,76,138,196,254,315,378][i],[28,19,14,12,14,19,28][i],(i-3)*2.8)).join('')+
    bot.map((d,i)=>glyph(d,[91,177,262][i],[100,99,114][i],(i-1)*3,1.37)).join('');
  const waves='<path d="M0 128q18-20 41-9t34 4q-12 17-38 8t-37-3m9 15q16-10 34-2t35-3q-10 19-30 14t-39-9m18 13q18 5 31 4t22-9q-5 16-21 17t-32-12" />';
  $('wordmark').innerHTML='<svg viewBox="0 0 445 218" aria-hidden="true"><g fill="#e1ae61" transform="translate(0 3)">'+type+'</g><g fill="'+ink+'">'+type+'</g><g fill="'+red+'">'+waves+'<g transform="translate(445) scale(-1 1)">'+waves+'</g></g></svg>';
  $('portrait').innerHTML=`<svg viewBox="0 0 100 100" aria-hidden="true">
    <circle cx="50" cy="50" r="48" stroke="#1b3642" stroke-width="2.5" fill="#dda451"/>
    <circle cx="50" cy="50" r="44" stroke="#ffeca3" stroke-width="1.5" fill="#edbe67"/>
    <g stroke="#192e3d" stroke-linejoin="round" stroke-width="2.5">
    <path d="M12 78l6-20-4-9 24-19 38 3 7 28-5 11 8 8Q46 114 12 78" fill="#162d40"/>
    <path d="M25 42l11-12 37 3 1 18 5 10-7 12-28 4-9-13c-11 0-15-13-6-14l5 2-1-12Z" fill="#f3bf80"/>
    <path d="M37 54l5 9 12-4 5 3 9-2 7 6-2 13-9 6-4 7-16-9-9-18Z" fill="#5a3329"/>
    <path d="M47 69l19 2q-10 12-19-2Z" fill="#ffe5ab"/>
    <path d="M35 41l35 9m-29-2 12-1-2 8q-8 5-10-7Z" stroke-width="3" fill="#162d40"/>
    <path d="M63 48l6-1m-4 4 2 3m-7-2 4 8-7 1" stroke-width="2.8" fill="none"/>
    <path d="M24 43L12 69l15-9 7-20 40 3-1-14-42-5Z" fill="#c63724"/>
    <path d="M10 26q14 6 22-4Q42-2 64 12q14 14 25 8l-9 17q-33-10-57 3Z" fill="#163245"/>
    <path d="M13 27l12 9q28-10 54-3l7-10" fill="none" stroke="#e8aa47" stroke-width="3"/>
    <path d="M46 20l11 9m-10 0 11-10" stroke="#fff1cd" stroke-width="3"/>
    <path d="M29 56q-6 10 5 9" stroke="#ffe081" fill="none" stroke-width="3"/></g></svg>`;
  const winds=Array.from({length:16},(_,i)=>
    '<path transform="rotate('+22.5*i+')" d="M0 0V-356M0-12L-7-21L0-'+(i%4?i%2?34:49:67)+'Z"/>').join('');
  const map=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 520 812" preserveAspectRatio="none">
    <g fill="none" stroke="#92542e" stroke-width="1.1">
    <g transform="translate(506 650) rotate(-13)" opacity=".58"><circle r="55"/><circle r="59"/><circle r="63" stroke-dasharray="1 4"/>
    <circle r="70"/>${winds}</g>
    <g opacity=".46"><path fill="#d2a856" fill-opacity=".29" d="M-5 5L99-6 71 15 68 23 48 32 52 47 43 50 42 57 23 64 10 92-4 86ZM-3 241l23-18 17 2 4 21-23 13-7 32-19 8M449-6l14 19 24 6 18 42-1 16 24 35V-5M-4 801l47-47 21 3 62 53 24 6M-1 718l25-5-3-18-28-16"/>
    <path d="M2 102L20 98 28 72 65 46 65 31 79 30 88 16 118-2M-2 245q16-49 43-22t-19 45l-20 47M420-6l21 24 40 14 14 30-2 20 24 39M-4 787l44-44 34 8 72 57M-4 735l42-26-12-19-30-13"/></g>
    <path stroke-width="2.4" stroke-dasharray="7 7" opacity=".71" d="M10 422Q81 501 27 633T165 765T340 786q48-26 82 2M91 18Q155 85 290 47T470 102T491 258Q433 365 484 390"/>
    <path stroke="#b53f21" stroke-width="4" d="M409 774l25 23m-24 0 25-23M471 378l23 24m-23 0 26-23"/>
    </g></svg>`;
  document.documentElement.style.setProperty('--chart','url("data:image/svg+xml,'+encodeURIComponent(map)+'")');
  // A small repeating tooth for the paper and irregular ink coverage.
  const c=document.createElement('canvas'),n=256,ctx=c.getContext('2d'),rng=Sea.rand(984);
  c.width=c.height=n;
  const data=ctx.createImageData(n,n);
  for(let i=0;i<data.data.length;i+=4){
    const v=rng();
    data.data.set([94,49,11,v<.008?43:Math.floor(v*v*19)],i);
  }
  ctx.putImageData(data,0,0);
  for(let i=0;i<165;i++){
    const x=rng()*n,y=rng()*n;ctx.strokeStyle='rgba(87,45,18,.068)';ctx.lineWidth=.68;
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+rng()*5,y+rng()*2);ctx.stroke();
  }
  document.documentElement.style.setProperty('--grain','url('+c.toDataURL()+')');
}
printPort();
function captainBar(){
  const r=Captain.rank(captain.xp);
  $('captainName').textContent=captain.name;$('balance').textContent=captain.gold.toLocaleString('ru');
  $('captainRank').textContent=r.name+' · Ур. '+r.level;
}
const duration=s=>Math.floor(s/60)+' мин '+String(s%60).padStart(2,'0')+' с';
const percent=(h,n)=>n?Number((h*100/n).toFixed(1)).toLocaleString('ru')+'%':'—';
const battleLabel=r=>r.mode==='net'?'Дуэль с другом':r.mode==='local'?'На одном экране':'Против компьютера · '+Captain.levels[r.level];
const earnedLine=ids=>ids.map(id=>Captain.medals.find(m=>m[0]===id)[1]).join(' · ');
function resultView(r){
  const level=Captain.rank(r.from+r.xp),up=level.level>Captain.rank(r.from).level;
  const side=r.mode==='local'?['Игрок 1','Игрок 2']:['Вы',r.mode==='ai'?Captain.levels[r.level]:'Друг'];
  const numbers=(s,enemy)=>[s.shots,s.hits,percent(s.hits,s.shots),s.sunk,enemy.sunk,s.streak];
  const a=numbers(r.us,r.them),b=numbers(r.them,r.us);
  const rows=['Выстрелы','Попадания','Точность','Потоплено','Потери','Серия попаданий'].map((n,i)=>
    '<tr><td>'+n+'</td><td>'+a[i]+'</td><td>'+b[i]+'</td></tr>').join('');
  return `<div class="summary"><div class="caption">${badge('compass')}${duration(r.seconds)}</div>
    <table><thead><tr><th>Итоги боя</th><th>${side[0]}</th><th>${side[1]}</th></tr></thead><tbody>${rows}</tbody></table>
    ${r.mode==='local'?'<small>Награды первого игрока</small>':''}
    <div class="loot"><b>${badge('coin')}+${r.gold}</b><b>${badge('medal')}+${r.xp} опыта</b></div>
    <div class="rankLine">${up?'Новый уровень! ':''}${level.name} · Ур. ${level.level}<span>${level.progress} / 300</span></div>
    <div class="xp"><div style="width:${level.progress/3}%"></div></div>
    ${r.badges.length?'<p class="unlocked">'+badge('cup')+earnedLine(r.badges)+'</p>':''}</div>`;
}
function tabs(names,active){
  return names.map((s,i)=>'<button data-tab="'+i+'" aria-pressed="'+(i===active)+'">'+s+'</button>').join('');
}
function ledger(tab=0){
  const c=captain,rank=Captain.rank(c.xp);
  const nav='<div class="tabs">'+tabs(['Капитан','Награды','История'],tab)+'</div>';
  let body='';
  if(!tab){
    body=`<div class="bio">
    <div class="portrait">${$('portrait').innerHTML}</div>
    <div class="nameBox"><button id="rename">${c.name}${badge('edit')}</button>
      <div class="rankLine">${rank.name} · Ур. ${rank.level}<span>${rank.progress} / 300</span></div>
      <div class="xp"><div style="width:${rank.progress/3}%"></div></div></div></div>
      <div class="loot"><b>${badge('coin')}${c.gold}</b><b>${badge('medal')}${c.xp} опыта</b></div>
      <div class="career">
        ${[['Победы',c.won],['Поражения',c.lost],['Точность',percent(c.hits,c.shots)],['Потоплено кораблей',c.sunk],['Лучшая серия попаданий',c.streak]].map(([k,v])=>'<div>'+k+'<b>'+v+'</b></div>').join('')}
      </div>
      <p class="note">${c.legacy?'Учтены прежние победы и поражения. ':''}Золото даётся за победу, опыт — за каждый завершённый бой. На одном экране прогресс получает игрок 1.</p>
      <div class="transfer"><h3>Перенос сохранения</h3>
      <p class="note">Профиль и бой с компьютером хранятся в этом браузере. Скачай файл перед сменой устройства или переходом на сайт.</p>
      <div class="pair"><button class="glass" id="exportGame">${badge('save')}Скачать</button>
      <button class="glass" id="importGame">${badge('load')}Загрузить</button></div>
      <input id="saveFile" type="file" accept=".json,application/json" hidden>
      <p id="fileStatus" role="status"></p></div>`;
  }else if(tab===1){
    body='<p class="note">Открыто '+c.badges.length+' из '+Captain.medals.length+'</p><div class="medals">'+Captain.medals.map(([key,title,desc,ic])=>
      '<div class="'+(c.badges.includes(key)?'earned':'')+'">'+badge(ic)+'<div><b>'+title+'</b><small>'+desc+'</small></div>'+(c.badges.includes(key)?badge('check'):'')+'</div>').join('')+'</div>';
  }else{
    body='<div class="history">'+c.history.map((r,i)=>{
      const date=new Date(r.when).toLocaleDateString('ru',{day:'numeric',month:'short',year:'2-digit'});
      return `<button data-report="${i}"><span class="${r.win?'won':''}">${r.mode==='local'?'Игрок '+(r.win?1:2):r.win?'Победа':'Поражение'}</span><div>${battleLabel(r)}<small>${date} · ${duration(r.seconds)}</small></div>${badge('right')}</button>`;
    }).join('')+'</div>'+(c.history.length?'<p class="note">В журнале хранятся последние 100 боёв.</p>':'<p class="emptyLog">Здесь появятся итоги первого сражения.</p>');
  }
  modal('Судовая книга',nav+body);dialog.classList.add('ledger');
  dialog.querySelectorAll('[data-tab]').forEach((el,i)=>el.onclick=()=>ledger(i));
  dialog.querySelectorAll('[data-report]').forEach((el,i)=>el.onclick=()=>{
    const r=c.history[i];
    modal(r.mode==='local'?'Победа игрока '+(r.win?1:2):r.win?'Победа':'Поражение',
      '<p class="stampDate">'+battleLabel(r)+' · '+new Date(r.when).toLocaleDateString('ru')+'</p>'+
      resultView(r)+'<button class="bar" id="returnLog">К истории</button>');
    dialog.classList.add('results');$('returnLog').onclick=()=>ledger(2);
  });
  if(tab)return;
  $('rename').onclick=()=>{
    modal('Имя капитана','<form id="naming"><input maxlength="20" id="alias" aria-label="Имя капитана" required autocomplete="off"><p class="note">До 20 букв или цифр. Имя останется на этом устройстве.</p><button class="bar primary">Сохранить</button></form>');
    dialog.classList.add('ledger');$('alias').value=captain.name;$('alias').focus();$('alias').select();
    $('naming').onsubmit=e=>{
      e.preventDefault();const n=Captain.cleanName($('alias').value);
      if(!n){$('alias').focus();return;}
      captain.name=n;storeCaptain();ledger();
    };
  };
  $('exportGame').onclick=()=>{
    const blob=new Blob([Captain.pack(captain,saved)],{type:'application/json'});
    const url=URL.createObjectURL(blob),a=document.createElement('a');
    a.href=url;a.download='Corsairs-'+new Date().toISOString().slice(0,10)+'.json';
    a.click();setTimeout(()=>URL.revokeObjectURL(url),20000);
  };
  $('importGame').onclick=()=>$('saveFile').click();
  $('saveFile').onchange=readCaptain;
}
async function readCaptain(e){
  const input=e.target,file=input.files[0];if(!file)return;
  try{
    if(file.size>512000)throw Error();
    const next=Captain.unpack(await file.text());
    if(!input.isConnected||!dialog.open)return;
    const c=next.captain;
    modal('Загрузить сохранение?',`<p><b>${c.name}</b> · Ур. ${Captain.rank(c.xp).level} · ${c.gold} золота</p>
      <p>Текущий профиль и сохранённый бой будут заменены. ${next.save?'В файле есть незаконченная партия.':'В файле нет незаконченной партии.'}</p>
      <div class="pair"><button id="decline" class="glass">Отмена</button><button id="replaceSave" class="glass">Загрузить</button></div><p id="fileStatus"></p>`);
    dialog.classList.add('ledger');
    $('decline').onclick=()=>ledger();
    $('replaceSave').onclick=()=>{
      if(!putStore('captain',c)||!putStore('save',next.save)){
        putStore('captain',captain);putStore('save',saved);
        $('fileStatus').textContent='Браузер не смог сохранить данные. Проверь доступ к хранилищу.';return;
      }
      captain=c;saved=next.save;
      stats={wins:c.soloWon,losses:c.soloLost};
      putStore('stats',stats);
      dress();scene.refreshModels?.();home();notify('Сохранение загружено');
    };
  }catch{
    if(input.isConnected){$('fileStatus').textContent='Файл не подходит или повреждён. Загрузи сохранение «Красного корсара» в формате JSON.';input.value='';}
  }
}
let department=0,sample=0;
function closeYard(){
  $('yard').hidden=true;$('portDeck').hidden=false;document.body.classList.remove('fitting');
  dress();
}
function openYard(){
  $('yard').hidden=false;$('portDeck').hidden=true;document.body.classList.add('fitting');
  showDepartment(0);
}
function showDepartment(i){
  department=i;sample=captain.look[i];
  $('departments').innerHTML=tabs(['Паруса','Флаги','Украшения'],i);
  $('departments').querySelectorAll('button').forEach((b,j)=>b.onclick=e=>{
    showDepartment(j);
    if(!e.detail)$('departments').children[j].focus({preventScroll:true});
  });
  preview(sample);
}
function swatch(j,i,color){
  if(j===0)return '<svg class="swatch" viewBox="0 0 100 100"><path d="M5 5Q15 45 4 95L50 84 96 95Q85 38 95 5Z" fill="'+color+'"/><path fill-rule="evenodd" transform="translate(12 9) scale(.76)" fill="'+(i===3?'#ac271c':'#fff1c3')+'" d="'+Heraldry[i]+'"/></svg>';
  if(j===1)return '<svg class="swatch" viewBox="0 0 100 100"><path stroke="#45301e" stroke-width="5" d="M9 2V98"/><path d="M12 9H94L'+(i===3?'64 39 94':'88 34 94')+' 73H12Z" fill="'+color+'"/><path stroke-width="10" stroke="#ffe8b7" fill="none" d="'+['','M12 41H89M41 10V73','M18 72l18-62m2 62 18-62M60 72l18-62','M13 18H83M13 64H83','M12 26H89m-77 30h77','M24 42l8-8 8 8-8 8zm31 0 8-8 8 8-8 8z'][i]+'"/></svg>';
  return '<i class="swatch" style="color:'+color+'">'+icon(['anchor','dawn','compass','breeze','crown'][i])+'</i>';
}
function preview(i){
  sample=i;
  const j=department,key=Captain.keys[j],list=Captain.items[key],owns=n=>captain.owned[key].includes(n);
  const suit=captain.look.slice();suit[j]=i;dress(suit);
  $('wares').innerHTML=list.map(([name,price,col],n)=>
    '<button data-item="'+n+'" aria-pressed="'+(n===i)+'">'+swatch(j,n,col)+'<span>'+name+'</span>'+
    (n===captain.look[j]?badge('check'):owns(n)?'<small>Куплено</small>':'<small>'+price+badge('coin')+'</small>')+'</button>').join('');
  $('wares').querySelectorAll('button').forEach((el,n)=>el.onclick=e=>{
    preview(n);
    if(!e.detail)$('wares').children[n].focus({preventScroll:true});
  });
  const price=list[i][1],selected=captain.look[j]===i,short=!owns(i)&&price>captain.gold;
  $('buy').disabled=short||selected;
  $('buy').innerHTML=selected?'Уже на кораблях':owns(i)?'Установить на флот':'Купить за '+price+badge('coin');
  $('quote').textContent=short?'Не хватает '+(price-captain.gold)+' золота. Побеждай в боях.':
    !scene.combat?'Для объёмной примерки нужен WebGL 2.':'Оформление применяется ко всему флоту.';
  $('buy').onclick=()=>{
    function commit(){
      hide();
      const unlocked=Captain.fit(captain,j,i);
      if(!unlocked)return;
      storeCaptain();dress();scene.refreshModels?.();preview(i);
      if(unlocked.length)notify('Награда «'+earnedLine(unlocked)+'»');
      play('ready');
    }
    if(owns(i)){commit();return;}
    modal('Подтвердить покупку',`<p>«${list[i][0]}» за ${price} золота</p><p class="note">Останется ${captain.gold-price}. Покупка сразу появится на всех кораблях.</p>
      <div class="pair"><button id="noBuy" class="glass">Отмена</button><button id="confirmBuy" class="glass">Купить</button></div>`);
    dialog.classList.add('shopConfirm');
    $('noBuy').onclick=hide;$('confirmBuy').onclick=commit;
  };
}
$('openLog').onclick=()=>ledger(2);
