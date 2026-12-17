'use strict';
// A separate, opt-in transport for networks that block peer-to-peer traffic.
// The relay sees a random channel and sealed envelopes. Neither the invitation
// fragment nor the key, profile, WebRTC details or debug logs are posted.
const SailBridge=(()=>{
  const prefix='#cove=',version='corsairs/cove/1/',encoder=new TextEncoder(),decoder=new TextDecoder();
  const encode=bytes=>btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
  const decode=s=>Uint8Array.from(atob(s.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0));
  const random=n=>crypto.getRandomValues(new Uint8Array(n));
  const nonce=id=>typeof id==='string'&&/^[A-Za-z0-9_-]{22}$/.test(id);
  async function room(fragment){
    let secret;
    if(fragment===undefined)secret=encode(random(32));
    else{
      const match=/^#cove=1\.([a-zA-Z0-9_-]{43})\.([0-9a-f]{16})$/.exec(fragment);
      if(!match)throw Error('invite');
      secret=match[1];
    }
    const route=new Uint8Array(await crypto.subtle.digest('SHA-256',encoder.encode(version+'room/'+secret)));
    const hex=Array.from(route,n=>n.toString(16).padStart(2,'0')).join('');
    const code=prefix+'1.'+secret+'.'+hex.slice(0,16);
    if(fragment!==undefined&&code!==fragment)throw Error('invite');
    const master=await crypto.subtle.importKey('raw',decode(secret),'HKDF',false,['deriveKey']);
    const keys=await Promise.all([0,1].map(side=>crypto.subtle.deriveKey(
      {name:'HKDF',hash:'SHA-256',salt:route,info:encoder.encode(version+'seat/'+side)},
      master,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])));
    const aad=encoder.encode(version+hex);
    const cipher=iv=>({name:'AES-GCM',iv,additionalData:aad});
    return {
      code,channel:hex.slice(16),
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
  // An authenticated challenge binds this particular pair of tabs. A fresh
  // tab gets a fresh nonce, even if a friend opens an old invitation.
  class Channel{
    constructor(room,seat,onOpen,onMessage,onDrop,status){
      this.room=room;this.seat=seat;this.onOpen=onOpen;this.onMessage=onMessage;
      this.onDrop=onDrop;this.status=status;this.me=encode(random(16));
      this.outbound=Promise.resolve();this.inbound=Promise.resolve();this.buffer=new Map();
      this.open=false;this.closed=false;this.other='';this.sent=0;this.got=0;
      this.retries=0;this.lost=0;this.pending=0;
    }
    start(){
      if(this.closed)return;
      this.nextHello=0;this.nextPing=0;this.nextSend=0;
      let ws;
      try{ws=this.socket=new WebSocket('wss://itty.ws/c/'+this.room.channel);}
      catch{this.drop('Ретранслятор недоступен. Проверь подключение.');return;}
      this.deadline=setTimeout(()=>{if(ws.readyState!==1)ws.close();},11000);
      ws.onopen=()=>{
        if(this.closed||this.socket!==ws)return;
        clearTimeout(this.deadline);
        this.status(this.open?'sync':'online');
        if(this.open)this.post('ping');
        this.tick();
        this.timer=setInterval(()=>this.tick(),1500);
      };
      ws.onmessage=e=>{
        if(this.closed||this.socket!==ws||typeof e.data!=='string'||e.data.length>8600||this.pending>=48)return;
        let value;
        try{value=JSON.parse(e.data)?.message;}catch{return;}
        if(typeof value!=='string')return;
        this.pending++;
        this.inbound=this.inbound.then(async()=>{
          if(this.closed||this.socket!==ws)return;
          let msg;
          try{msg=await this.room.unpack(this.seat,value);}catch{return;}
          if(!this.closed&&this.socket===ws)this.receive(msg);
        }).catch(()=>this.drop('Ошибка при получении хода.')).finally(()=>this.pending--);
      };
      ws.onclose=()=>{
        if(this.closed||this.socket!==ws)return;
        clearTimeout(this.deadline);clearInterval(this.timer);
        if(!this.lost)this.lost=Date.now();
        if(++this.retries>4||Date.now()-this.lost>55000){
          this.drop('Нет связи с ретранслятором. Проверь сеть и создай новое приглашение.');return;
        }
        this.status('retry');
        this.retry=setTimeout(()=>this.start(),Math.min(8000,this.retries*1600));
      };
    }
    post(type,to=this.other,n=0,data=null){
      if(this.closed||this.socket?.readyState!==1)return;
      const ws=this.socket;
      const packet={type,from:this.me,to,n,ack:this.got,data};
      this.outbound=this.outbound.then(async()=>{
        if(this.closed||this.socket!==ws||ws.readyState!==1)return;
        const text=await this.room.seal(this.seat,packet);
        if(!this.closed&&this.socket===ws&&ws.readyState===1)ws.send(JSON.stringify(text));
      }).catch(()=>{if(!this.closed&&this.socket===ws)ws.close();});
    }
    tick(){
      const now=Date.now();
      if(this.closed||this.socket?.readyState!==1)return;
      if(!this.open){
        if(this.seat&&now>=this.nextHello){
          this.post('knock','');this.nextHello=now+2700;
        }
        return;
      }
      if(now-this.lastSeen>90000){this.drop('Друг не отвечает. Откройте новую дуэль.');return;}
      if(now>=this.nextPing){this.post('ping');this.nextPing=now+12000;}
      if(this.buffer.size&&now>=this.nextSend){
        for(const [id,data] of this.buffer)this.post('move',this.other,id,data);
        this.nextSend=now+3200;
      }
    }
    receive(m){
      if(!m||!nonce(m.from)||m.from===this.me)return;
      if(!this.seat&&m.type==='knock'&&m.to===''){
        this.post(this.other&&this.other!==m.from?'taken':'challenge',m.from);
        return;
      }
      if(m.to!==this.me)return;
      if(this.seat&&!this.open&&m.type==='taken'){
        this.drop('В этой дуэли уже два игрока. Попроси новое приглашение.');return;
      }
      if(this.other&&m.from!==this.other)return;
      if(this.seat&&m.type==='challenge'){
        this.other=m.from;this.post('ready');return;
      }
      if(!this.seat&&m.type==='ready'){
        this.other=m.from;this.post('welcome');
      }
      if(!this.open){
        if(!this.other||m.type!==(this.seat?'welcome':'ready'))return;
        this.open=true;this.lastSeen=Date.now();this.nextPing=this.lastSeen+11000;
        this.onOpen();if(this.closed)return;
      }
      if(m.from!==this.other)return;
      this.lastSeen=Date.now();
      if(this.lost){this.status('back');this.lost=0;this.retries=0;}
      if(m.type==='bye'){this.drop('Соперник закрыл дуэль.');return;}
      if(Number.isSafeInteger(m.ack)&&m.ack>=0&&m.ack<=this.sent)
        for(const n of this.buffer.keys())if(n<=m.ack)this.buffer.delete(n);
      if(m.type==='ping')this.post('ack');
      if(m.type!=='move')return;
      // Cumulative ACK + bounded resend. Duplicates and reordered packets
      // cannot advance the game twice. Missing turns remain in the outbox.
      if(m.n===this.got+1&&m.data&&typeof m.data==='object'&&JSON.stringify(m.data).length<=2500){
        this.got++;this.onMessage(m.data);
      }
      this.post('ack');
    }
    send(data){
      if(!this.open||this.closed)return false;
      if(this.buffer.size>=32){this.drop('Соперник не подтверждает ходы.');return false;}
      const n=++this.sent;
      const snapshot=JSON.parse(JSON.stringify(data));
      if(!this.buffer.size)this.nextSend=Date.now()+3200;
      this.buffer.set(n,snapshot);this.post('move',this.other,n,snapshot);return true;
    }
    drop(reason){
      if(this.closed)return;
      this.close(false);this.onDrop(reason);
    }
    close(sayBye=true){
      if(this.closed)return;
      this.closed=true;clearTimeout(this.retry);clearTimeout(this.deadline);clearInterval(this.timer);
      this.buffer.clear();
      const ws=this.socket;
      if(!ws)return;
      if(sayBye&&this.open&&ws.readyState===1){
        this.room.seal(this.seat,{type:'bye',from:this.me,to:this.other}).then(text=>{
          if(ws.readyState===1)ws.send(JSON.stringify(text));
        }).catch(()=>{}).finally(()=>ws.close());
      }else ws.close();
    }
  }
  return {prefix,room,Channel};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=SailBridge;

