'use strict';
// Entirely offline. The mock sees only what would cross the WebSocket.
const assert=require('node:assert/strict');
const Bridge=require('../src/bridge.js');
const {Passage}=require('../src/link.js');
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const packets=[];
const wait=async condition=>{
  for(let i=0;i<200;i++){if(condition())return;await delay(5);}
  throw Error('Timed out waiting for an event');
};
const original=global.WebSocket;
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
(async()=>{
  global.WebSocket=Loopback;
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
  }finally{for(const peer of [a,b,extra])peer.close(false);global.WebSocket=original;}
})().catch(err=>{console.error(err.message.split('\n')[0]);process.exitCode=1;});

