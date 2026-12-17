'use strict';
// Entirely offline. Model broadcast WebSockets and one POST per waiting GET.
const assert=require('node:assert/strict');
const Bridge=require('../src/bridge.js');
const {Passage}=require('../src/link.js');
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const packets=[];
const wait=async condition=>{
  for(let i=0;i<200;i++){if(condition())return;await delay(5);}
  throw Error('Timed out waiting for an event');
};
const original=global.WebSocket,originalFetch=global.fetch;
const sockets=new Set();
class Loopback{
  constructor(url){
    this.url=url;this.readyState=0;sockets.add(this);
    queueMicrotask(()=>{if(this.readyState===0){this.readyState=1;this.onopen();}});
  }
  send(data){
    packets.push(data);
    if(this.discard){this.discard=false;return;}
    for(const ws of sockets)if(ws!==this&&ws.url===this.url&&ws.readyState===1){
      const packet={data:JSON.stringify({message:JSON.parse(data)})};
      queueMicrotask(()=>ws.onmessage(packet));
      if(this.duplicate)queueMicrotask(()=>ws.onmessage(packet));
    }
  }
  close(){this.readyState=3;sockets.delete(this);this.onclose?.();}
}
const slots=new Map(),requests=[];
function mail(url,options){
  requests.push({url,options});
  return new Promise((resolve,reject)=>{
    const item={options,resolve};
    const prev=slots.get(url);
    if(prev&&prev.options.method===options.method){resolve(new Response('busy',{status:409}));return;}
    if(!prev){
      slots.set(url,item);
      options.signal.addEventListener('abort',()=>{
        if(slots.get(url)===item){slots.delete(url);reject(Error('aborted'));}
      },{once:true});
      return;
    }
    slots.delete(url);
    const [post,get]=options.method==='POST'?[item,prev]:[prev,item];
    post.resolve(new Response('sent'));get.resolve(new Response(post.options.body));
  });
}
class Blocked{
  constructor(){throw Error('offline');}
}
async function alternate(mode){
  const h=await Bridge.room(),g=await Bridge.room(h.code);
  const open=[],drops=[],messages=[];
  const attach=(r,s)=>new Bridge.Channel(r,s,()=>open.push(s),m=>messages.push(m),e=>drops.push(e),()=>{});
  const host=attach(h,0),guest=attach(g,1);
  requests.length=0;
  assert.notEqual(h.channel,h.pipe);assert.equal(g.pipe,h.pipe);
  try{
    global.WebSocket=mode==='host'||mode==='both'?Blocked:Loopback;
    host.start();
    global.WebSocket=mode==='guest'||mode==='both'?Blocked:Loopback;
    guest.start();
    // Let both clients believe their sockets are healthy even when the
    // first service silently loses every message.
    if(mode==='silent'){
      for(const ws of sockets)ws.send=()=>{};
    }
    if(mode==='switch'){
      await wait(()=>host.open&&guest.open);
      assert.equal(host.route,'ws');assert.equal(requests.length,0);
      guest.socket.close();guest.send({op:'ready'});
      host.lastAck-=10000;
    }else{
      host.started-=5000;guest.started-=5000;
    }
    host.tick();guest.tick();
    await wait(()=>host.open&&guest.open&&host.route==='https'&&guest.route==='https');
    assert.deepEqual(open,[0,1]);assert.deepEqual(drops,[]);
    if(mode==='switch')await wait(()=>guest.buffer.size===0&&messages.length===1);
    const turn={op:'fire',k:49};
    host.send(turn);host.nextSend=0;host.tick();
    await wait(()=>host.buffer.size===0&&messages.length>0);
    guest.send({op:'result',hit:true});
    await wait(()=>guest.buffer.size===0);
    assert.deepEqual(messages,[...(mode==='switch'?[{op:'ready'}]:[]),turn,{op:'result',hit:true}]);
    for(const {url,options} of requests){
      assert(url.startsWith('https://ppng.io/'));
      assert.equal(options.credentials,'omit');assert.equal(options.referrerPolicy,'no-referrer');
      assert.equal(options.cache,'no-store');
      const raw=url+(options.body||'');
      for(const value of [h.code.split('.')[1],h.channel,'"op"','#cove='])assert(!raw.includes(value));
    }
  }finally{host.close(false);guest.close(false);global.WebSocket=Loopback;}
  assert.equal(slots.size,0);
}
(async()=>{
  global.WebSocket=Loopback;global.fetch=mail;
  const h=await Bridge.room(),g=await Bridge.room(h.code),wrong=await Bridge.room();
  assert.equal(h.channel,g.channel);assert.notEqual(h.channel,wrong.channel);
  assert(!h.channel.includes(h.code.split('.')[1]));
  await assert.rejects(Bridge.room(h.code.slice(0,-1)));
  await assert.rejects(Bridge.room(h.code+'#'));
  const msg={op:'fire',k:31},text=await h.seal(0,msg);
  assert.notEqual(await h.seal(0,msg),text);
  assert.deepEqual(await g.unpack(1,text),msg);
  await assert.rejects(h.unpack(0,text));
  await assert.rejects(wrong.unpack(1,text));
  await assert.rejects(g.unpack(1,(text[0]==='Q'?'Z':'Q')+text.slice(1)));
  const active=[],received=[],drops=[];
  const attach=(room,seat)=>new Bridge.Channel(room,seat,()=>active.push(seat),m=>received.push(m),s=>drops.push(s),()=>{});
  const a=attach(h,0),b=attach(g,1),extra=attach(g,1);
  try{
    a.start();b.start();
    await wait(()=>a.open&&b.open);
    assert.deepEqual(active,[0,1]);
    a.socket.discard=true;
    a.send(msg);a.send({op:'hail',i:2});
    await a.outbound;await b.inbound;
    assert.equal(received.length,0);
    a.socket.duplicate=true;a.nextSend=0;a.tick();
    await wait(()=>a.buffer.size===0);
    assert.deepEqual(received,[msg,{op:'hail',i:2}]);
    extra.start();await wait(()=>extra.closed);
    assert.equal(drops.length,1);assert(!b.closed&&!a.closed);
    a.socket.onmessage({data:'{broken'});
    a.socket.onmessage({data:JSON.stringify({message:'x'.repeat(90)})});
    b.send({op:'result',r:{k:31,t:1}});
    await wait(()=>received.length===3&&b.buffer.size===0);
    for(const packet of packets){
      assert(!packet.includes(h.code.split('.')[1]));
      assert(!packet.includes('"op"'));assert(!packet.includes('SAIL1-'));
    }
    const candidate=ip=>'a=candidate:1 1 udp 10 '+ip+' 51234 typ host';
    assert.equal(Passage.routeInfo(''),'none');
    for(const ip of ['host.local','127.0.0.1','10.1.1.1','100.64.1.2','192.168.3.8','172.31.0.1','fd00::5'])
      assert.equal(Passage.routeInfo(candidate(ip)),'local');
    assert.equal(Passage.routeInfo(candidate('2001:db8::1')),'external');
    console.log('Relay handshake, lost packet, reordering, duplicates, third guest, tampering and route diagnostics OK');
  }finally{for(const peer of [a,b,extra])peer.close(false);}
  for(const mode of ['guest','host','both','silent','switch'])await alternate(mode);
  drops.length=0;
  global.WebSocket=Blocked;global.fetch=async()=>{throw Error('unavailable');};
  const guest=new Bridge.Channel(g,1,assert.fail,assert.fail,e=>drops.push(e),()=>{});
  try{
    guest.start();await wait(()=>guest.paths.https==='failed');
    guest.started-=23000;guest.tick();
    assert.equal(drops.length,1);assert.match(drops[0],/Оба канала/);
    assert.equal(guest.closed,true);
  }finally{guest.close(false);}
  console.log('Blocked guest, blocked host, both blocked, silent sockets, live failover, privacy, cleanup and outage diagnostics OK');
})().catch(err=>{console.error(err.stack.split('\n').slice(0,4).join('\n'));process.exitCode=1;})
  .finally(()=>{global.WebSocket=original;global.fetch=originalFetch;});

