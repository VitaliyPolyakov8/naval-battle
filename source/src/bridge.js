'use strict';
// A separate, opt-in transport for networks that block peer-to-peer traffic.
// The relay sees a random channel and sealed envelopes. Neither the invitation
// fragment nor the key, profile, WebRTC details or debug logs are posted.
const SailBridge=(()=>{
  const prefix='#cove=',encoder=new TextEncoder(),decoder=new TextDecoder();
  const encode=bytes=>btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
  const decode=s=>Uint8Array.from(atob(s.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0));
  const random=n=>crypto.getRandomValues(new Uint8Array(n));
  const nonce=id=>typeof id==='string'&&/^[A-Za-z0-9_-]{22}$/.test(id);
  const hexOf=bytes=>Array.from(bytes,n=>n.toString(16).padStart(2,'0')).join('');
  async function room(fragment){
    let secret,protocol='2';
    if(fragment===undefined)secret=encode(random(32));
    else{
      const match=/^#cove=([12])\.([a-zA-Z0-9_-]{43})\.([0-9a-f]{16})$/.exec(fragment);
      if(!match)throw Error('invite');
      protocol=match[1];secret=match[2];
    }
    const version='corsairs/cove/'+protocol+'/';
    const derive=async name=>new Uint8Array(await crypto.subtle.digest('SHA-256',encoder.encode(version+name+'/'+secret)));
    const route=await derive('room'),hex=hexOf(route);
    const code=prefix+protocol+'.'+secret+'.'+hex.slice(0,16);
    if(fragment!==undefined&&code!==fragment)throw Error('invite');
    const master=await crypto.subtle.importKey('raw',decode(secret),'HKDF',false,['deriveKey']);
    const keys=await Promise.all([0,1].map(side=>crypto.subtle.deriveKey(
      {name:'HKDF',hash:'SHA-256',salt:route,info:encoder.encode(version+'seat/'+side)},
      master,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])));
    const aad=encoder.encode(version+hex);
    const cipher=iv=>({name:'AES-GCM',iv,additionalData:aad});
    return {
      // Old invitations only authorized itty. The two services never share a room name.
      code,channel:hex.slice(16),pipe:protocol==='2'?hexOf(await derive('https')):'',
      async seal(seat,message){
        const iv=random(12);
        const box=await crypto.subtle.encrypt(cipher(iv),keys[seat],encoder.encode(JSON.stringify(message)));
        return encode(new Uint8Array([...iv,...new Uint8Array(box)]));
      },
      async unpack(seat,text){
        if(typeof text!=='string'||text.length<40||text.length>6400||!/^[a-zA-Z0-9_-]+$/.test(text))throw Error('packet');
        const data=decode(text);
        const plain=await crypto.subtle.decrypt(cipher(data.subarray(0,12)),keys[1-seat],data.subarray(12));
        return JSON.parse(decoder.decode(plain));
      }
    };
  }
  // A Piping Server matches one POST with one GET, in either order. The
  // captain has a mailbox. Every guest listens at its own random address,
  // so a second guest cannot accidentally consume the first one's reply.
  const pipeURL='https://ppng.io/';
  class Pipe{
    constructor(base,seat,me,receive,report){
      this.base=base+'/';this.seat=seat;this.inbox=this.base+(seat?me:'host');
      this.receive=receive;this.report=report;this.pending=new Map();
      this.requests=new Set();this.closed=false;this.failures=0;
    }
    start(){
      this.report('testing');
      this.listen();
      // Prove both HTTP methods work in THIS browser, independently of
      // the other player. The test address is unrelated to the invitation.
      const id=encode(random(24)),echo=encode(random(12));
      Promise.all([this.request(id,undefined,9000),this.request(id,echo,9000)])
        .then(([answer])=>{if(!this.closed&&!this.seen)this.report(answer===echo?'ok':'failed');})
        .catch(()=>{if(!this.closed&&!this.seen)this.report('failed');});
    }
    async request(path,body,ms){
      const abort=new AbortController();this.requests.add(abort);
      const alarm=setTimeout(()=>abort.abort(),ms);
      try{
        const res=await fetch(pipeURL+path,{
          method:body===undefined?'GET':'POST',body,signal:abort.signal,cache:'no-store',
          mode:'cors',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error'
        });
        if(!res.ok||!res.body)throw Error('http');
        // A sender gets a short progress stream. Drain it before reusing
        // the path, and never accept an unbounded response from a relay.
        const reader=res.body.getReader();
        let size=0,value='';
        while(true){
          const chunk=await reader.read();
          if(chunk.done)return value;
          size+=chunk.value.byteLength;
          if(size>52000)throw Error('size');
          value+=decoder.decode(chunk.value);
        }
      }finally{clearTimeout(alarm);this.requests.delete(abort);abort.abort();}
    }
    async listen(){
      if(this.closed)return;
      const began=Date.now();
      let delay=0;
      try{
        const text=await this.request(this.inbox,undefined,50000);
        if(this.closed)return;
        this.failures=0;
        const batch=text.split('\n');
        if(batch.length<=8)for(const value of batch)this.receive(value,'https');
        if(!this.seen)delay=120;
      }catch{
        if(this.closed)return;
        // An idle mailbox can time out normally while the host is waiting.
        if(Date.now()-began<49000){
          delay=Math.min(8000,600*2**Math.min(this.failures++,4));
          if(this.failures>=3)this.report('failed');
        }
      }
      if(!this.closed)this.readTimer=setTimeout(()=>this.listen(),delay);
    }
    send(text,packet){
      if(this.closed)return;
      const target=this.seat?'host':packet.to;
      if(!this.seat&&!nonce(target))return;
      // Coalesce duplicate retries and ACKs while the previous POST finishes.
      const key=target+'/'+packet.type+'/'+packet.n;
      if(this.pending.size<48||this.pending.has(key))this.pending.set(key,{target,text});
      if(!this.writing)this.flush();
    }
    async flush(){
      if(this.closed||this.writing||!this.pending.size)return;
      this.writing=true;
      const target=this.pending.values().next().value.target;
      const batch=[];
      for(const [key,item] of this.pending){
        if(item.target!==target)continue;
        batch.push(item.text);this.pending.delete(key);
        if(batch.length===8)break;
      }
      let delay=0;
      try{await this.request(this.base+target,batch.join('\n'),10000);}
      catch{delay=450;} // The channel retries unacknowledged packets, in order.
      this.writing=false;
      if(!this.closed&&this.pending.size)this.writeTimer=setTimeout(()=>this.flush(),delay);
    }
    close(){
      this.closed=true;clearTimeout(this.readTimer);clearTimeout(this.writeTimer);
      this.pending.clear();
      for(const controller of this.requests)controller.abort();
    }
  }
  // One pair of tab nonces, sequence space and outbox for both transports.
  // Local connectivity is not evidence that the peer can reach the same service.
  class Channel{
    constructor(room,seat,onOpen,onMessage,onDrop,status){
      this.room=room;this.seat=seat;this.onOpen=onOpen;this.onMessage=onMessage;
      this.onDrop=onDrop;this.status=status;this.me=encode(random(16));
      this.outbound=Promise.resolve();this.inbound=Promise.resolve();this.buffer=new Map();
      this.open=false;this.closed=false;this.other='';this.sent=0;this.got=0;
      this.retries=0;this.lost=0;this.pending=0;this.route='';
      this.paths={ws:'testing',https:room.pipe?'idle':'off'};
    }
    path(name,value){
      if(this.closed||this.paths[name]===value)return;
      this.paths[name]=value;this.status('paths');
    }
    start(){
      if(this.closed||this.timer)return;
      this.started=Date.now();
      this.nextHello=0;this.nextPing=0;this.nextSend=0;
      this.timer=setInterval(()=>this.tick(),1000);
      this.connectWS();
      this.status('paths');
    }
    connectWS(){
      if(this.closed)return;
      let ws;
      const failed=()=>{
        if(this.closed||this.socket!==ws)return;
        clearTimeout(this.deadline);
        this.path('ws','failed');
        this.fallback();
        if(this.open&&this.route==='ws')this.recover();
        if(this.open&&this.route==='https'&&!this.lost)return;
        if(++this.retries<=4){
          this.retry=setTimeout(()=>{
            if(!this.open||this.route!=='https'||this.lost)this.connectWS();
          },Math.min(8000,this.retries*1600));
        }else if(!this.room.pipe&&!this.open)this.drop('Нет связи. Попроси друга создать новую ссылку с резервным каналом.');
      };
      this.socket=undefined;
      try{ws=this.socket=new WebSocket('wss://itty.ws/c/'+this.room.channel);}
      catch{failed();return;}
      this.deadline=setTimeout(()=>{if(ws.readyState!==1)ws.close();},8500);
      ws.onopen=()=>{
        if(this.closed||this.socket!==ws)return;
        clearTimeout(this.deadline);
        this.path('ws','ok');
        this.nextHello=0;
        if(this.open)this.post('ping',this.other,0,null,'ws');
        this.tick();
      };
      ws.onmessage=e=>{
        if(this.closed||this.socket!==ws||typeof e.data!=='string'||e.data.length>8600)return;
        try{this.incoming(JSON.parse(e.data)?.message,'ws');}catch{ /* Ignore invalid envelopes. */ }
      };
      ws.onclose=failed;
    }
    fallback(){
      if(this.closed||!this.room.pipe||this.pipe)return;
      this.pipe=new Pipe(this.room.pipe,this.seat,this.me,
        (text,via)=>this.incoming(text,via),value=>this.path('https',value));
      this.nextHello=0;this.nextPing=0;
      this.pipe.start();
    }
    incoming(value,via){
      if(this.closed||typeof value!=='string'||this.pending>=48)return;
      this.pending++;
      this.inbound=this.inbound.then(async()=>{
        if(this.closed)return;
        let msg;
        try{msg=await this.room.unpack(this.seat,value);}catch{return;}
        if(!this.closed)this.receive(msg,via);
      }).catch(()=>this.drop('Ошибка при получении хода.')).finally(()=>this.pending--);
    }
    post(type,to=this.other,n=0,data=null,via=this.route){
      if(this.closed)return;
      const packet={type,from:this.me,to,n,ack:this.got,data};
      this.outbound=this.outbound.then(async()=>{
        if(this.closed)return;
        if(via!=='https'&&this.socket?.readyState===1){
          const ws=this.socket,text=await this.room.seal(this.seat,packet);
          if(!this.closed&&ws.readyState===1)try{ws.send(JSON.stringify(text));}catch{ws.close();}
        }
        if(!this.closed&&via!=='ws'&&this.pipe){
          const text=await this.room.seal(this.seat,packet);
          if(!this.closed)this.pipe.send(text,packet);
        }
      }).catch(()=>this.drop('Не удалось зашифровать игровой пакет.'));
    }
    recover(){
      if(!this.lost){
        this.lost=Date.now();this.nextPing=this.nextSend=0;this.status('retry');
        if(this.route==='https'&&(!this.socket||this.socket.readyState>=2)){
          this.retries=0;clearTimeout(this.retry);this.connectWS();
        }
      }
      this.fallback();
    }
    tick(){
      if(this.closed)return;
      const now=Date.now(),elapsed=now-this.started;
      if(!this.open){
        // Even a connected host must listen for a guest without WebSockets.
        // An open but silent WebSocket gets the same treatment as a closed one.
        if(elapsed>=4000)this.fallback();
        if(this.seat&&now>=this.nextHello){
          this.post('knock','');this.nextHello=now+3500;
        }
        if(elapsed>18000&&!this.delayed){this.delayed=true;this.status('paths');}
        if(elapsed>22000&&this.paths.ws==='failed'&&this.paths.https==='failed'){
          this.drop('Оба канала недоступны. Проверь интернет или попробуй другую сеть.');return;
        }
        if(this.seat&&elapsed>55000)this.drop('Создатель не ответил. Убедитесь, что у него открыта эта дуэль, и повтори вход.');
        if(!this.seat&&elapsed>900000)this.drop('Срок ожидания истёк. Создай новую ссылку.');
        return;
      }
      if(now-this.lastSeen>90000){this.drop('Друг не отвечает. Откройте новую дуэль.');return;}
      if(now-this.lastAck>(this.route==='ws'?9000:23000)||this.buffer.size&&now-this.waiting>6500)this.recover();
      const via=this.lost?'':this.route;
      if(now>=this.nextPing){this.post('ping',this.other,0,null,via);this.nextPing=now+(via==='https'?10000:4000);}
      if(this.buffer.size&&now>=this.nextSend){
        for(const [id,data] of this.buffer)this.post('move',this.other,id,data,via);
        this.nextSend=now+3400;
      }
    }
    receive(m,via){
      if(!m||!nonce(m.from)||m.from===this.me)return;
      if(!this.seat&&m.type==='knock'&&m.to===''){
        this.post(this.other&&this.other!==m.from?'taken':'challenge',m.from,0,null,via);
        return;
      }
      if(m.to!==this.me)return;
      if(this.seat&&!this.open&&m.type==='taken'){
        this.drop('В этой дуэли уже два игрока. Попроси новое приглашение.');return;
      }
      if(this.other&&m.from!==this.other)return;
      if(this.seat&&m.type==='challenge'){
        this.other=m.from;this.post('ready',m.from,0,null,via);return;
      }
      if(!this.seat&&m.type==='ready'){
        this.other=m.from;this.post('welcome',m.from,0,null,via);
      }
      const now=Date.now();
      if(!this.open){
        if(!this.other||m.type!==(this.seat?'welcome':'ready'))return;
        this.open=true;this.route=via;this.lastSeen=this.lastAck=now;this.nextPing=now+(via==='https'?10000:4000);
        this.onOpen();if(this.closed)return;
      }
      if(m.from!==this.other)return;
      this.lastSeen=now;
      if(via==='https'&&this.pipe){this.pipe.seen=true;this.path('https','ok');}
      if(m.type==='bye'){this.drop('Соперник закрыл дуэль.');return;}
      if(Number.isSafeInteger(m.ack)&&m.ack>=0&&m.ack<=this.sent)
        for(const n of this.buffer.keys())if(n<=m.ack)this.buffer.delete(n);
      // A round trip, not just a local 'open', confirms a usable path.
      if(m.type==='ack'){
        this.lastAck=now;
        if(this.lost||via===this.route){
          this.route=via;
          if(via==='ws')this.retries=0;
          if(this.lost){this.lost=0;this.nextSend=0;this.waiting=now;this.status('back');}
        }
      }
      if(m.type==='ping')this.post('ack',this.other,0,null,via);
      if(m.type!=='move')return;
      // Cumulative ACK + bounded resend. Duplicates and reordered packets
      // cannot advance the game twice. Missing turns remain in the outbox.
      if(m.n===this.got+1&&m.data&&typeof m.data==='object'&&JSON.stringify(m.data).length<=2500){
        this.got++;this.onMessage(m.data);
      }
      this.post('ack',this.other,0,null,via);
    }
    send(data){
      if(!this.open||this.closed)return false;
      if(this.buffer.size>=32){this.drop('Соперник не подтверждает ходы.');return false;}
      const n=++this.sent;
      const snapshot=JSON.parse(JSON.stringify(data));
      if(!this.buffer.size){this.waiting=Date.now();this.nextSend=this.waiting+3400;}
      this.buffer.set(n,snapshot);this.post('move',this.other,n,snapshot,this.lost?'':this.route);return true;
    }
    drop(reason){
      if(this.closed)return;
      this.close(false);this.onDrop(reason);
    }
    close(sayBye=true){
      if(this.closed)return;
      this.closed=true;clearTimeout(this.retry);clearTimeout(this.deadline);clearInterval(this.timer);
      this.buffer.clear();this.pipe?.close();
      const ws=this.socket;
      if(sayBye&&this.open){
        this.room.seal(this.seat,{type:'bye',from:this.me,to:this.other}).then(text=>{
          if(this.route==='https'&&this.pipe)return this.pipe.request(this.pipe.base+(this.seat?'host':this.other),text,2500);
          if(ws?.readyState===1)ws.send(JSON.stringify(text));
        }).catch(()=>{}).finally(()=>ws?.close());
      }else ws?.close();
    }
  }
  return {prefix,room,Channel};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=SailBridge;

