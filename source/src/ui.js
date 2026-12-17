'use strict';
const $=id=>document.getElementById(id);
const art={
  anchor:'M15 5a3 3 0 1 1-6 0 3 3 0 1 1 6 0ZM12 8v14M6 11h12M2 14q2 6 10 8 8-2 10-8m-19 4-1-4 4 1m12 0 4-1-1 4',
  crown:'M3 7l5 4 4-8 4 8 5-4-2 10H5ZM5 21h14',
  flag:'M5 22V2m1 1c6-4 9 5 15 0l-2 5 2 5c-6 5-9-4-15 0',
  coin:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM12 6l1.5 4.5L18 12l-4.5 1.5L12 18l-1.5-4.5L6 12l4.5-1.5Z',
  check:'M3 12l6 6L21 5',
  medal:'M5 2h5l4 8m5-8h-5l-4 8m8 6a6 6 0 1 1-12 0 6 6 0 1 1 12 0Z',
  save:'M12 2v13m-5-5 5 5 5-5M4 14v7h16v-7',
  load:'M12 16V3m-5 5 5-5 5 5M4 14v7h16v-7',
  edit:'M16 4l4 4M4 21l5-1L22 7l-5-5L4 15Z',
  left:'M15 5l-7 7 7 7',right:'M9 5l7 7-7 7',
  full:'M3 9V4h6M15 4h6v5M21 15v5h-6M9 20H3v-5',
  exit:'M8 3v5H3M16 3v5h5M21 16h-5v5M3 16h5v5',
  sound:'M4 9h3l5-4v14l-5-4H4zM16 8q4 4 0 8M18 5q7 7 0 14',
  mute:'M3 9h3l5-4v14l-5-4H3zM16 9l6 6M16 15l6-6',
  skip:'M3 5l8 7-8 7zm9 0 8 7-8 7z',
  book:'M12 7Q8 4 2 5v14q6-1 10 2 4-3 10-2V5q-6-1-10 2v14M5 9h3m8 0h3m-14 4h3m8 0h3',
  spin:'M3 11a9 9 0 1 1 3 8M3 4v7h7',
  shuffle:'M3 6h3c6 0 6 12 12 12h3m-4-4 4 4-4 4M3 18h3q2 0 4-3m4-6q2-3 4-3h3m-4-4 4 4-4 4',
  globe:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2c-6 4-6 16 0 20 6-4 6-16 0-20M4 6q8 4 16 0M4 18q8-4 16 0',
  players:'M13 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M2 21v-2a7 5 0 0 1 14 0v2M16 4q6 3.5 0 8m2 3q4 1 4 6',
  swords:'M4 18 2 16m0 6 5-5m-2-2 4 4M6 16l3-3m6-6 6-5v4l-6 6M8 11 3 6V2l14 14m-2 3 4-4m-2 2 5 5M3 3l14 14',
  sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M4.6 4.6l1.8 1.8m11 11 1.8 1.8M4.6 19.4l1.8-1.8m11-11 1.8-1.8',
  fair:'M5 19a4 4 0 1 1 1-8 5.2 5.2 0 0 1 10 1h1.7a3.5 3.5 0 0 1 0 7ZM11.5 7a4 4 0 0 1 7 4M15 1.6v1.5m6.3.8-1.1 1.2M21.5 9H23M9.3 3.4l1 1.1',
  cloud:'M6 19a4.5 4.5 0 1 1 .8-9 5.5 5.5 0 0 1 10.9 1 4 4 0 0 1 0 8Z',
  rain:'M5 15a4 4 0 1 1 1-8 5.5 5.5 0 0 1 10.7 1h1.6a3.6 3.6 0 0 1 .1 7M10 13l-2 4m6-4-2 4m4 0-2 4m-4-2-1 2m-3-2-1 2',
  storm:'M6 15a4 4 0 1 1 0-8 5.5 5.5 0 0 1 10.7 1h1.6a3.6 3.6 0 0 1 0 7M13 10l-5 7h4l-1 5 5-7h-4z',
  breeze:'M2 8h10a3 3 0 1 0-3-3M1 12h18a3 3 0 1 0-3-3M4 16h10a3 3 0 1 1-3 3',
  dawn:'M2 17h20M6 17a6 6 0 0 1 12 0M5 21h14M12 8V2m-3 3 3-3 3 3M3 9l2 2m14 0 2-2',
  dusk:'M2 16h20M6 16a6 6 0 0 1 12 0m-13 4h14M12 3v4M3 7l2 2m14 0 2-2',
  moon:'M21 14A9 9 0 0 1 10 3a9.3 9.3 0 1 0 11 11ZM17 3v6m-3-3h6',
  orbit:'M7 14c-11-2-3-9 5-9s16 7 5 9m-3-3-3 3 3 3m-3-3h6M9 5c1-5 5-4 6 0M8 10c0 14 8 15 8 7',
  settings:'M3 6h4m4 0h10M3 12h10m4 0h4M3 18h4m4 0h10M11 6a2 2 0 1 1-4 0 2 2 0 0 1 4 0m6 6a2 2 0 1 1-4 0 2 2 0 0 1 4 0m-6 6a2 2 0 1 1-4 0 2 2 0 0 1 4 0',
  return:'M4 11a8 8 0 1 1 3 8M4 4v7h7M11 9l4 3-4 3z',
  ship:'M2 14q10 3 20-1l-4 7H6zM5 12l6-9v9zM14 4v8h6zM12 3v11',
  target:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 1v6m0 10v6M1 12h6m10 0h6M14 12a2 2 0 1 1-4 0 2 2 0 0 1 4 0',
  cup:'M7 3h10v6c0 8-10 8-10 0zM7 5H3q0 7 5 7m9-7h4q0 7-5 7m-4 3v5m-5 1h10'
};
function icon(key){
  if(key==='coin')return '<svg viewBox="0 0 26 26" aria-hidden="true"><circle cx="13" cy="14" r="11.5" fill="#98521e"/><circle cx="13" cy="12" r="10.6" fill="#ffca4c" stroke="#ad6926" stroke-width="1.25"/><circle cx="13" cy="12" r="7.5" stroke="#be7020" fill="#ee9e25"/><path d="M13 4l2.2 5.8L21 12l-5.8 2.2L13 20l-2.2-5.8L5 12l5.8-2.2Z" fill="#fff5a8"/></svg>';
  const compass='<circle cx="12" cy="12" r="8" stroke-width=".58"/><circle cx="12" cy="12" r="7" stroke-width=".25"/><path stroke-width=".38" d="M5 5l7 4 7-4-4 7 4 7-7-4-7 4 4-7z"/><path stroke-width=".45" d="M12 .2 14 10 23.8 12 14 14 12 23.8 10 14 .2 12 10 10Z"/><path fill="currentColor" stroke="none" d="M12 .2V12L10 10ZM23.8 12H12L14 10ZM12 23.8V12L14 14ZM.2 12H12L10 14Z"/><circle cx="12" cy="12" r="1.5" stroke-width=".44" fill="#07213b"/>';
  return '<svg viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.76" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(key==='compass'?compass:'<path d="'+art[key]+'"/>')+'</svg>';
}
document.querySelectorAll('i[data-icon]').forEach(x=>x.innerHTML=icon(x.dataset.icon));
const Ships=['','Шлюп','Бригантина','Фрегат','Галеон'],sizeName=['','1 клетка','2 клетки','3 клетки','4 клетки'];
const sprites=[];
const badge=key=>'<i>'+icon(key)+'</i>';
const setIcon=(id,key,title)=>{$(id).innerHTML=badge(key);$(id).title=title;$(id).setAttribute('aria-label',title);};
function makeBoard(id,ships,m,opts={}){
  const root=$(id),left=Fleet.remaining(m),labels=['','miss','hit','dead'];
  let html=opts.title?`<div class="panelhead"><div class="left">${badge(id==='enemy'?'target':'ship')}${opts.title}</div><small>${left.length} из 10</small></div>`:'';
  html+='<div class="field"><div class="axes">';
  for(let i=0;i<10;i++)html+=`<span class="axis x" style="left:${i*10}%">${Fleet.letters[i]}</span><span class="axis y" style="top:${i*10}%">${i+1}</span>`;
  html+='</div><div class="grid">';
  for(let i=0;i<100;i++){
    const boat=ships.findIndex(a=>a.includes(i)),selected=boat===opts.current;
    html+=`<div class="square ${m[i]===0?'open':''} ${boat!==-1?'occupied':''} ${selected?'selected':''}" data-k="${i}" aria-label="${Fleet.name(i)}"></div>`;
  }
  html+='</div><div class="pieces">';
  ships.forEach((a,i)=>{
    const l=a.length,vert=Fleet.upright(a),x=Fleet.col(a[0])*10+(vert?5:l*5),y=Fleet.row(a[0])*10+(vert?l*5:5);
    html+=`<div class="vessel l${l} ${m[a[0]]===3?'sunk':''} ${i===opts.current?'selected':''}" data-i="${i}" style="width:${l*10}%;height:10%;left:${x}%;top:${y}%;transform:translate(-50%,-50%) rotate(${vert?90:0}deg)"><img draggable="false" alt="${Ships[l]}" src="${sprites[l]}"></div>`;
  });
  html+='</div><div class="marks">';
  m.forEach((t,k)=>{html+=`<span class="${t<0?'safe':labels[t]} ${opts.recent===k?'recent':''}"></span>`;});
  html+='</div></div>';
  if(opts.title){
    const alive=left.slice();
    html+='<div class="fleetbar" aria-hidden="true">';
    for(const n of Fleet.sizes){
      const ix=alive.indexOf(n);if(ix>=0)alive.splice(ix,1);
      html+='<div class="blocks '+(ix<0?'gone':'')+'">'+'<b></b>'.repeat(n)+'</div>';
    }
    html+='</div>';
  }
  root.innerHTML=html;
}
function cellAt(board,e){
  const box=board.getBoundingClientRect(),u=(e.clientX-box.x)/box.width,v=(e.clientY-box.y)/box.width;
  return u<0||u>=1||v<0||v>=1?-1:Math.floor(v*10)*10+Math.floor(u*10);
}
function highlight(board,k){
  for(const a of board.querySelectorAll('.sight,.on'))a.classList.remove('sight','on');
  if(k<0)return;
  board.querySelectorAll('.square')[k].classList.add('sight');
  board.querySelectorAll('.x')[Fleet.col(k)].classList.add('on');
  board.querySelectorAll('.y')[Fleet.row(k)].classList.add('on');
}
function animateFX(cls,from,to,frames,ms,delay=0){
  const a=document.createElement('div');a.className=cls;
  a.style.left=from+'px';a.style.top=to+'px';$('vfx').append(a);
  a.animate(frames,{duration:ms,fill:'both',delay}).finished.then(()=>a.remove());
}
function center(id,k){
  const q=$(id).querySelectorAll('.square')[k].getBoundingClientRect();return [q.x+q.width/2,q.y+q.height/2,q.width];
}
function launch(id,k,ms){
  const [x,y]=center(id,k),from=$(id==='mine'?'enemy':'mine').querySelector('.field').getBoundingClientRect();
  const dx=from.x+from.width/2-x,dy=from.y+from.height/2-y;
  const path=[];
  for(let i=0;i<=18;i++){
    const t=i/18;
    path.push({transform:`translate(${dx*(1-t)}px,${dy*(1-t)-Math.sin(Math.PI*t)*Math.min(127,innerHeight*.14)}px) scale(${.55+Math.sin(Math.PI*t)})`});
  }
  animateFX('ball',x-8,y-8,path,ms);
}
function splash(id,k,t){
  const [x,y,l]=center(id,k),fire=t>1?' fire':'',power=t===3?1.44:1;
  for(let j=0;j<2;j++)animateFX('burst'+fire,x,y,[{width:0,height:0,transform:'translate(-50%,-50%)',opacity:1},{width:l*power*1.94+'px',height:l*power*1.94+'px',transform:'translate(-50%,-50%)',opacity:0}],610,j*120);
  for(let j=0;j<19*power;j++){
    const dx=(Math.random()-.5)*l*2.19*power,dy=Math.random()*l*1.66*power;
    animateFX('drop'+fire,x-3,y-5,[{transform:'translate(0,0) scale(.5)'},{transform:`translate(${dx*.61}px,${-dy}px)`,opacity:1},{transform:`translate(${dx}px,${l*.6}px) scale(.33)`,opacity:0}],356+Math.random()*374);
  }
}
