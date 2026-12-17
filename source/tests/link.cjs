'use strict';
const assert=require('node:assert/strict');
const {SailInvite,Passage,ReplyChannel}=require('../src/link.js');
const {createHash}=require('node:crypto');
const root='https://vitaliypolyakov8.github.io/naval-battle/';
global.location=new URL('file:///test/game.html?mode=demo#old');
const sdp=['v=0','o=- 123 2 IN IP4 127.0.0.1','s=-','t=0 0',
  'm=application 9 UDP/DTLS/SCTP webrtc-datachannel','c=IN IP4 0.0.0.0',
  'a=ice-ufrag:example','a=ice-pwd:exampleexampleexampleexample',
  'a=fingerprint:sha-256 '+Array(32).fill('DC').join(':'),'a=mid:0','a=sctp-port:5000',
  'a=candidate:99 1 udp 2122260223 host.local 46001 typ host',''].join('\r\n');
const offer='SAIL1-'+btoa(sdp);
const otherOffer='SAIL1-'+btoa(sdp.replace('host.local','elsewhere.local'));
const answer='SAIL2-'+btoa(sdp.replace('host.local','guest.local'));
(async()=>{
  for(const local of [false,true]){
    const url=await SailInvite.create(offer,local);
    assert(url.startsWith(root+'#duel=1'+(local?'l':'i')+'z.'));
    assert.equal(new URL(url).search,'');
    assert.match(new URL(url).hash,/^#duel=[a-zA-Z0-9._-]+$/);
    assert.deepEqual(await SailInvite.read(url),{code:offer,local});
    assert.deepEqual(await SailInvite.read(new URL(url).hash),{code:offer,local});
    for(const bad of [url.slice(0,-2),url.slice(0,-19),url.replace('1'+(local?'l':'i')+'z','1'+(local?'i':'l')+'z'),url+'!',url.replace('duel','test'),'#duel=','https://invalid/#duel=1iz.x.bad']){
      await assert.rejects(SailInvite.read(bad));
    }
  }
  assert.throws(()=>Passage.read('SAIL2-'+btoa(sdp),true));
  assert.throws(()=>Passage.read('SAIL1-'+btoa(sdp+'m=audio 9 UDP/TLS/RTP/SAVPF 0\r\n'),true));
  assert.throws(()=>Passage.read('SAIL1-'+btoa(sdp.replace('a=candidate','a=nocandidate')),true));
  assert.throws(()=>Passage.read('SAIL1-'+btoa('v=0\r\nm=application \r\n'),true));
  assert.deepEqual(Passage.read('SAIL2-'+btoa(sdp),false),{type:'answer',sdp});
  const response=await SailInvite.reply(offer,answer);
  const fragment=new URL(response).hash,packet=await SailInvite.envelope(fragment);
  assert(response.startsWith(root+'#reply=1z.'));
  assert.equal(new URL(response).search,'');
  assert.match(fragment,/^#reply=[a-zA-Z0-9._-]+$/);
  assert.equal(packet.id,await SailInvite.route(offer));
  assert.notEqual(await SailInvite.reply(offer,answer),response);
  assert.equal(await SailInvite.readReply(offer,response),answer);
  assert.equal(await SailInvite.readReply(offer,fragment),answer);
  await assert.rejects(SailInvite.readReply(otherOffer,response),/foreign/);
  await assert.rejects(SailInvite.reply(offer,offer));
  await assert.rejects(SailInvite.read(fragment));
  for(const bad of [response.slice(0,-3),fragment+'!',fragment.replace('1z.','1r.'),'#reply=','#reply='+'x'.repeat(55000),await SailInvite.create(offer,false)]){
    await assert.rejects(SailInvite.envelope(bad));
  }
  // Even a recalculated outer checksum cannot rebind the answer to another host.
  const forged=fragment.slice(7,-17).replace(packet.id,await SailInvite.route(otherOffer));
  const altered='#reply='+forged+'.'+createHash('sha256').update(forged).digest('hex').slice(0,16);
  assert.equal((await SailInvite.envelope(altered)).id,await SailInvite.route(otherOffer));
  await assert.rejects(SailInvite.readReply(otherOffer,altered),{name:'OperationError'});
  assert.equal(ReplyChannel.listen(packet.id,()=>{}),null);
  assert.equal(await ReplyChannel.deliver(fragment,packet),'missing');
  const cs=global.CompressionStream;
  global.CompressionStream=undefined;
  global.location=new URL('https://another.github.io/test/?query=123#mode=test');
  const raw=await SailInvite.create(offer,false);
  assert(raw.startsWith('https://another.github.io/test/#duel=1ir.'));
  assert.deepEqual(await SailInvite.read(raw),{code:offer,local:false});
  const rawReply=await SailInvite.reply(offer,answer);
  assert(rawReply.startsWith('https://another.github.io/test/#reply=1r.'));
  assert.equal(await SailInvite.readReply(offer,rawReply),answer);
  global.CompressionStream=cs;
  let accepted=0,unrelated=0;
  const receiver=ReplyChannel.listen(packet.id,async data=>{
    if(await SailInvite.readReply(offer,data)===answer)accepted++;
    return 'accepted';
  });
  const unrelatedReceiver=ReplyChannel.listen(await SailInvite.route(otherOffer),async()=>{unrelated++;return 'rejected';});
  try{
    assert.equal(await ReplyChannel.deliver(fragment,packet),'accepted');
    assert.equal(accepted,1);assert.equal(unrelated,0);
  }finally{receiver.close();unrelatedReceiver.close();}
  console.log('Invite and reply URLs, matching tabs, Wi-Fi, manual fallback, malformed and misdirected answers OK');
})().catch(err=>{console.error(err);process.exit(1);});
