'use strict';
// Manual SDP signalling. Only the two players exchange game messages.
// No name or room directory. STUN is optional and is never called for local play.
// Both directions travel in URL fragments. The public checksum catches
// truncation. An answer is additionally bound to the exact original offer.
const SailInvite=(()=>{
  const prefix='#duel=',replyPrefix='#reply=',home='https://vitaliypolyakov8.github.io/naval-battle/';
  // Never send the local file path, a previous fragment or a query string.
  const base=()=>location.protocol==='https:'&&location.hostname.endsWith('.github.io')?
    location.origin+location.pathname:home;
  const toBytes=str=>Uint8Array.from(str,c=>c.charCodeAt(0));
  const bin=bytes=>String.fromCharCode(...bytes);
  const encode=bytes=>btoa(bin(bytes)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
  const decode=txt=>toBytes(atob(txt.replace(/-/g,'+').replace(/_/g,'/')));
  const utf8=str=>new TextEncoder().encode(str);
  const digest=str=>crypto.subtle.digest('SHA-256',utf8(str));
  async function check(txt,size=8){
    return Array.from(new Uint8Array(await digest(txt),0,size),n=>n.toString(16).padStart(2,'0')).join('');
  }
  async function transform(bytes,stream){
    const reader=new Blob([bytes]).stream().pipeThrough(stream).getReader();
    const result=new Uint8Array(37500);
    let used=0;
    for(;;){
      const {value,done}=await reader.read();
      if(done)break;
      if(used+value.length>result.length){await reader.cancel();throw Error('size');}
      result.set(value,used);used+=value.length;
    }
    return result.subarray(0,used);
  }
  async function pack(code,offer){
    const sdp=toBytes(Passage.read(code,offer).sdp);
    let bytes=sdp;
    if(typeof CompressionStream==='function'){
      try{
        const zipped=await transform(sdp,new CompressionStream('deflate'));
        if(zipped.length<sdp.length)bytes=zipped;
      }catch{ /* The plain variant works on older browsers. */ }
    }
    return {format:bytes===sdp?'r':'z',bytes};
  }
  async function unpack(data,format,offer){
    if(format==='z'){
      if(typeof DecompressionStream!=='function')throw Error('unsupported');
      data=await transform(data,new DecompressionStream('deflate'));
    }
    const code=(offer?'SAIL1-':'SAIL2-')+btoa(bin(data));
    Passage.read(code,offer);
    return code;
  }
  async function create(code,local){
    const {format,bytes}=await pack(code,true);
    const tag='1'+(local?'l':'i')+format+'.'+encode(bytes);
    return base()+prefix+tag+'.'+await check(tag);
  }
  async function read(text){
    if(text.length>55000)throw Error('size');
    const match=/^(?:https?:\/\/[^#\s]+)?#duel=(1([il])([rz])\.([A-Za-z0-9_-]{1,50000}))\.([0-9a-f]{16})$/.exec(text.trim());
    if(!match||!globalThis.crypto?.subtle||await check(match[1])!==match[5])throw Error('fragment');
    return {code:await unpack(decode(match[4]),match[3],true),local:match[2]==='l'};
  }
  // Offers contain fresh random ICE credentials. Derive separate values for
  // routing and encryption. Anyone with the invitation can answer it.
  const route=offer=>check('corsairs/route/1/'+Passage.read(offer,true).sdp,16);
  async function key(offer){
    const bytes=await digest('corsairs/answer/1/'+Passage.read(offer,true).sdp);
    return crypto.subtle.importKey('raw',bytes,'AES-GCM',false,['encrypt','decrypt']);
  }
  const cipher=(iv,header)=>({name:'AES-GCM',iv,additionalData:utf8(header)});
  async function reply(offer,answer){
    const {format,bytes}=await pack(answer,false);
    const header='1'+format+'.'+await route(offer);
    const iv=crypto.getRandomValues(new Uint8Array(12));
    const sealed=await crypto.subtle.encrypt(cipher(iv,header),await key(offer),bytes);
    const data=new Uint8Array(12+sealed.byteLength);
    data.set(iv);data.set(new Uint8Array(sealed),12);
    const tag=header+'.'+encode(data);
    return base()+replyPrefix+tag+'.'+await check(tag);
  }
  async function envelope(text){
    if(typeof text!=='string'||text.length>55000)throw Error('size');
    const m=/^(?:https?:\/\/[^#\s]+)?#reply=((1([rz])\.([0-9a-f]{32}))\.([A-Za-z0-9_-]{40,50100}))\.([0-9a-f]{16})$/.exec(text.trim());
    if(!m||!globalThis.crypto?.subtle||await check(m[1])!==m[6])throw Error('fragment');
    return {header:m[2],format:m[3],id:m[4],payload:m[5],receipt:m[6]};
  }
  async function readReply(offer,text){
    const packet=await envelope(text);
    if(packet.id!==await route(offer))throw Error('foreign');
    const bytes=decode(packet.payload);
    const raw=await crypto.subtle.decrypt(cipher(bytes.subarray(0,12),packet.header),await key(offer),bytes.subarray(12));
    return unpack(new Uint8Array(raw),packet.format,false);
  }
  return {prefix,replyPrefix,base,create,read,route,reply,envelope,readReply};
})();

// One short-lived browser channel per pending invitation. No storage, polling
// service or second peer connection. Only acknowledge after WebRTC accepts.
const ReplyChannel=(()=>{
  function open(id){
    if(location.origin!==new URL(SailInvite.base()).origin)return null;
    try{return new BroadcastChannel('naval-battle/reply/1/'+id);}catch{return null;}
  }
  function listen(id,accept){
    const channel=open(id);
    if(!channel)return null;
    channel.onmessage=async({data})=>{
      if(typeof data!=='string'||data.length>55000||!data.startsWith(SailInvite.replyPrefix))return;
      const state=await accept(data);
      if(!state)return;
      try{channel.postMessage({receipt:data.slice(-16),state});}catch{ /* cancelled while verifying */ }
      if(state==='accepted')channel.close();
    };
    return channel;
  }
  function deliver(fragment,packet){
    const channel=open(packet.id);
    if(!channel)return Promise.resolve('missing');
    return new Promise(resolve=>{
      function finish(state){clearTimeout(timer);channel.close();resolve(state);}
      const timer=setTimeout(()=>finish('missing'),3500);
      channel.onmessage=({data})=>{
        if(data?.receipt===packet.receipt&&['accepted','rejected'].includes(data.state))finish(data.state);
      };
      try{channel.postMessage(fragment);}catch{finish('missing');}
    });
  }
  return {listen,deliver};
})();

class Passage {
  constructor(local,onOpen,onMessage,onDrop){
    this.local=local;
    const urls=['stun:stun.l.google.com:19302','stun:stun1.l.google.com:19302'];
    this.pc=new RTCPeerConnection({iceServers:local?[]:[{urls}]});
    this.onOpen=onOpen;this.onMessage=onMessage;this.onDrop=onDrop;
    this.pc.ondatachannel=e=>this.wire(e.channel);
    this.pc.onconnectionstatechange=()=>{
      if(this.closed||this.pc.connectionState!=='failed')return;
      // A caller can still be carrying the reply between browsers. In
      // particular Chromium can report failed while ICE is disconnected.
      if(this.open)this.drop();
      else this.onTrouble?.();
    };
    this.pc.oniceconnectionstatechange=()=>{
      if(this.closed)return;
      if(this.flush&&['checking','connected','completed'].includes(this.pc.iceConnectionState))this.flush();
      if(this.pc.iceConnectionState==='failed'&&!this.open)this.onTrouble?.();
    };
  }
  wire(ch){
    this.channel=ch;
    ch.onopen=()=>{
      if(this.closed||this.open||ch.readyState!=='open')return;
      this.stopReplies();this.clearTimers();this.open=true;this.onOpen();
    };
    if(ch.readyState==='open')queueMicrotask(ch.onopen);
    ch.onmessage=e=>{
      if(this.closed)return;
      try{
        if(typeof e.data!=='string'||e.data.length>2500)throw Error();
        const msg=JSON.parse(e.data);if(!msg||typeof msg!=='object')throw Error();
        this.onMessage(msg);
      }catch{this.drop('Получен некорректный ход. Партия прервана.');}
    };
    ch.onclose=()=>this.drop();
    ch.onerror=()=>this.drop();
  }
  send(data){
    if(this.closed||this.channel?.readyState!=='open'){this.drop();return false;}
    try{this.channel.send(JSON.stringify(data));return true;}catch{this.drop();return false;}
  }
  static routeInfo(sdp){
    // UI sees only coarse capability flags. Never persist addresses or SDP.
    let outside=false,any=false;
    for(const line of sdp.split(/\r?\n/)){
      if(!/^a=candidate:/i.test(line))continue;
      const fields=line.trim().split(/\s+/),ip=fields[4]||'';
      any=true;
      if(fields[7]==='relay'){outside=true;continue;}
      if(/^[23][a-f0-9]{3}:/i.test(ip))outside=true;
      if(!/^(?:\d{1,3}\.){3}\d{1,3}$/.test(ip))continue;
      const [a,b]=ip.split('.').map(Number);
      if(a===0||a===10||a===127||a>=224||a===169&&b===254||a===192&&b===168||
        a===172&&b>=16&&b<=31||a===100&&b>=64&&b<=127)continue;
      outside=true;
    }
    return !any?'none':outside?'external':'local';
  }
  static read(text,offer){
    const src=text.replace(/\s/g,'');
    if(!src.startsWith(offer?'SAIL1-':'SAIL2-')||src.length>50000)throw Error('code');
    const sdp=atob(src.slice(6));
    const media=sdp.match(/^m=.*$/gmi);
    if(!/^v=0\r?\n/.test(sdp)||media?.length!==1||!/^m=application .*\bSCTP\b/i.test(media[0])||
      !/^a=ice-ufrag:/m.test(sdp)||!/^a=ice-pwd:/m.test(sdp)||!/^a=fingerprint:/m.test(sdp)||
      !/^a=candidate:/m.test(sdp)||sdp.includes('\0'))throw Error('code');
    return {type:offer?'offer':'answer',sdp};
  }
  async prepare(desc){
    const pc=this.pc;
    await pc.setLocalDescription(desc);
    if(pc.iceGatheringState!=='complete'){
      await new Promise(resolve=>{
        const complete=()=>{clearTimeout(timer);pc.onicegatheringstatechange=null;resolve();};
        const timer=setTimeout(complete,this.local?5200:10500);
        pc.onicegatheringstatechange=()=>{if(pc.iceGatheringState==='complete')complete();};
      });
    }
    if(this.closed)throw Error('closed');
    const sdp=pc.localDescription.sdp;
    this.ownRoute=Passage.routeInfo(sdp);
    if(this.ownRoute==='none')throw Error('noice');
    return (desc.type==='offer'?'SAIL1-':'SAIL2-')+btoa(sdp);
  }
  async host(){this.wire(this.pc.createDataChannel('corsairs'));return this.prepare(await this.pc.createOffer());}
  async join(text,waitForCopy=true){
    const offer=Passage.read(text,true);
    this.otherRoute=Passage.routeInfo(offer.sdp);
    if(waitForCopy){
      // Prepare the reply on page load. Hold remote addresses until the user
      // copies/shares it, so a link preview cannot initiate checks to a host.
      const lines=offer.sdp.split(/\r\n|\r|\n/).map(s=>s.trim()).filter(Boolean);
      this.addresses=lines.filter(s=>/^a=candidate:/i.test(s)).map(s=>s.slice(2));
      if(!this.addresses.length||this.addresses.length>128)throw Error('code');
      offer.sdp=lines.filter(s=>!/^a=(candidate:|end-of-candidates|remote-candidates:)/i.test(s))
        .map(s=>s.startsWith('c=')?'c=IN IP4 0.0.0.0':s.replace(/^m=application \d+ /,'m=application 9 '))
        .join('\r\n')+'\r\n';
    }
    await this.pc.setRemoteDescription(offer);
    return this.prepare(await this.pc.createAnswer());
  }
  releaseAddresses(delay=0){
    if(this.closed||this.open)return;
    if(this.flush){if(!delay)return this.flush();return;}
    if(!this.addresses)return;
    const list=this.addresses;
    this.addresses=null;
    // Keep this receiver available while the host pastes the reply. A check
    // from the host wakes it immediately, even during the short grace period.
    this.flush=async()=>{
      clearTimeout(this.releaseTimer);this.flush=null;
      if(this.closed||this.open)return;
      const results=await Promise.allSettled(list.map(candidate=>this.pc.addIceCandidate({candidate,sdpMLineIndex:0})));
      if(!this.closed&&results.every(r=>r.status==='rejected'))this.drop('Ссылка повреждена. Попроси новое приглашение.');
    };
    if(!delay||this.local||this.pc.iceConnectionState!=='new')return this.flush();
    this.releaseTimer=setTimeout(this.flush,delay);
  }
  async accept(text){
    const answer=Passage.read(text,false);
    await this.pc.setRemoteDescription(answer);
    this.otherRoute=Passage.routeInfo(answer.sdp);
  }
  clearTimers(){
    clearTimeout(this.releaseTimer);clearTimeout(this.waitTimer);
    this.flush=null;this.onTrouble=null;this.addresses=null;
  }
  stopReplies(){
    this.replies?.close();this.replies=null;this.acceptReply=null;
  }
  drop(reason){
    if(this.closed)return;
    this.close();this.onDrop(reason);
  }
  close(){
    if(this.closed)return;
    this.closed=true;this.stopReplies();this.clearReturn?.();this.clearTimers();
    this.channel?.close();this.pc.close();
  }
}
if(typeof module!=='undefined'&&module.exports)module.exports={SailInvite,Passage,ReplyChannel};
