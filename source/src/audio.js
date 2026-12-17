'use strict';
// A single local Web Audio mix. The control affects loops, tails and any
// sources already scheduled on the audio thread, including a shell in flight.
const Bells=(()=>{
  let ctx,bus,buffer,volume=72,shot=null;
  const random=(a,b)=>a+(b-a)*Math.random();
  const level=()=>Math.pow(volume/100,1.52);
  const airLayers=[];
  let skyBus;
  function enable(){
    if(!volume)return;
    try{
      if(!ctx){
        ctx=new AudioContext({latencyHint:'interactive'});
        bus=ctx.createGain();bus.gain.value=level();
        const comp=ctx.createDynamicsCompressor();
        comp.threshold.value=-11;comp.knee.value=9;comp.ratio.value=5;
        comp.attack.value=.002;comp.release.value=.21;
        const limit=ctx.createWaveShaper();
        limit.curve=Float32Array.from({length:2049},(_,i)=>Math.tanh((i/1024-1)*1.37)*.965);
        bus.connect(comp).connect(limit).connect(ctx.destination);
        buffer=ctx.createBuffer(1,ctx.sampleRate*6,ctx.sampleRate);
        const data=buffer.getChannelData(0);
        for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
        for(const side of [-1,1])surf(side);
        skyBus=ctx.createGain();skyBus.connect(bus);
      }
      if(ctx.state==='suspended')ctx.resume().catch(()=>{});
    }catch{}
  }
  function setVolume(v){
    volume=Math.max(0,Math.min(100,v));
    if(bus)bus.gain.setTargetAtTime(level(),ctx.currentTime,.014);
  }
  function stereo(node,pan,end,t,len){
    const p=ctx.createStereoPanner();
    p.pan.setValueAtTime(pan,t);
    if(end!==pan)p.pan.linearRampToValueAtTime(end,t+len);
    return node.connect(p);
  }
  function surf(side){
    const gain=ctx.createGain(),f=ctx.createBiquadFilter(),wave=ctx.createBufferSource();
    wave.buffer=buffer;wave.loop=true;wave.playbackRate.value=side<0?.94:1.04;
    f.type='lowpass';f.frequency.value=690;gain.gain.value=.068;
    const tide=ctx.createOscillator(),breath=ctx.createGain(),wind=ctx.createGain();
    tide.frequency.value=side<0?.114:.152;breath.gain.value=.028;wind.gain.value=319;
    tide.connect(breath).connect(gain.gain);tide.connect(wind).connect(f.frequency);
    stereo(wave.connect(f).connect(gain),side*.72,side*.72,0,0).connect(bus);
    tide.start();wave.start(0,side<0?0:3);
  }
  // Each side gets its own rain bed, a low sea roar and a resonant gust.
  // Use one looping buffer so that no sources are created per raindrop.
  function atmosphere(){
    for(const s of [-1,1]){
      for(let i=0;i<3;i++){
        const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),amp=ctx.createGain();
        src.buffer=buffer;src.loop=true;src.playbackRate.value=.87+.051*i+.08*s;
        filter.type=i===1?'lowpass':'bandpass';
        filter.frequency.value=[5300,352,487][i];filter.Q.value=[.52,.62,3.8][i];
        amp.gain.value=0;
        stereo(src.connect(filter).connect(amp),s*.72,s*.72,0,0).connect(bus);
        src.start(0,random(0,5));
        airLayers.push({i,s,filter,amp});
      }
    }
  }
  function air(rain,wind,reset=false){
    if(!ctx||!bus)return;
    if(reset){
      const old=skyBus;
      old.gain.setTargetAtTime(0,ctx.currentTime,.065);
      setTimeout(()=>old.disconnect(),420);
      skyBus=ctx.createGain();skyBus.connect(bus);
    }
    if(!airLayers.length){
      if(rain+wind<.015||!volume)return;
      atmosphere();
    }
    const t=ctx.currentTime;
    for(const {i,s,filter,amp} of airLayers){
      const surge=.91+.105*Math.sin(t*1.76+s)+.069*Math.sin(t*3.1-s);
      const value=i===0?.077*rain:i===1?.26*wind:.147*wind*wind;
      amp.gain.setTargetAtTime(surge*value,t,reset?.051:.19);
      if(i===2)filter.frequency.setTargetAtTime(258+wind*217+82*Math.sin(t*1.66+s),t,.24);
    }
  }
  function thunder(pan,delay,power){
    if(!ctx||!skyBus||!volume)return;
    const t=ctx.currentTime+delay;
    layer(skyBus,t,.224,.37*power,'highpass',510,1700,pan,.009,.21);
    layer(skyBus,t,.81,1.22*power,'lowpass',1808,185,pan,.016,.32);
    layer(skyBus,t+.04,1.67,1.38*power,'lowpass',445,74,pan,.065,.37,.71,pan*.5);
    for(let i=0;i<7;i++){
      const p=pan*Math.cos(i*1.95),at=t+.18+i*.322+random(0,.15);
      const f=random(152,318),k=power*(1.12-.104*i);
      layer(skyBus,at,2.52,k*1.37,'lowpass',f,47,p,.125,.51,.88,-p);
      layer(skyBus,at+.08,1.94,k*.86,'bandpass',f*.65,43,-p,.172,.51,1.62,p);
    }
  }
  // The amplitude and pitch curves are independent. Using different noise
  // offsets on every strike keeps the three guns from phasing together.
  function layer(out,t,len,peak,kind,f,h,pan=0,attack=.004,sustain=.13,q=.7,end=pan){
    const osc=kind==='sine'||kind==='triangle';
    const src=osc?ctx.createOscillator():ctx.createBufferSource();
    const env=ctx.createGain(),tone=osc?src:ctx.createBiquadFilter();
    tone.type=kind;
    if(!osc){
      src.buffer=buffer;tone.Q.value=q;
      src.connect(tone);
    }
    const freq=tone.frequency;
    freq.setValueAtTime(f,t);freq.exponentialRampToValueAtTime(h,t+len*.9);
    const g=env.gain;
    g.setValueAtTime(0,t);
    g.linearRampToValueAtTime(peak,t+attack);
    g.exponentialRampToValueAtTime(peak*.36,t+Math.max(attack+.001,len*sustain));
    g.exponentialRampToValueAtTime(.00001,t+len);
    stereo(tone.connect(env),pan,end,t,len).connect(out);
    if(osc)src.start(t);else src.start(t,random(0,6-len-.05));
    src.stop(t+len+.01);
    return src;
  }
  function boom(out,t,power,pan){
    const tune=random(.90,1.08);
    // Muzzle crack, chest tone, low powder roar, the first echo off the water.
    layer(out,t,.152,.72*power,'highpass',990,5200,pan,.001,.12);
    layer(out,t,.097,.69*power,'lowpass',8200,490,pan,.001,.21);
    layer(out,t,.28,.46*power,'sine',148*tune,37,pan,.005,.35);
    layer(out,t+.018,.59,.45*power,'sine',71*tune,29,pan*.5,.014,.39);
    layer(out,t+.005,.75,2*power,'lowpass',1640,145,pan,.005,.37);
    layer(out,t+.02,1.36,2.18*power,'lowpass',350,64,-pan,.04,.48);
    layer(out,t+.166,.98,.79*power,'lowpass',860,126,-pan,.021,.28);
  }
  function splinters(out,t,n){
    for(let i=0;i<n;i++){
      const when=t+.014+Math.pow(Math.random(),1.7)*.67;
      const x=random(-.84,.84),len=random(.053,.21),pitch=random(370,2300);
      layer(out,when,len,.46,'bandpass',pitch*2.7,pitch,x,.001,.29,1.6);
      if(i%3===0)layer(out,when,len*1.14,.082,'triangle',pitch*.42,pitch*.23,x,.002,.21);
    }
  }
  function water(out,t,power){
    layer(out,t,.33,.23*power,'sine',141,47,0,.009,.29);
    layer(out,t,.73,1.14*power,'lowpass',1540,170,0,.012,.34);
    layer(out,t,.57,.86*power,'bandpass',415,2900,-.17,.047,.55,.74,.34);
    for(const side of [-1,1]){
      layer(out,t+.03,1.1,.38*power,'bandpass',6100,1000,side*.22,.05,.41,1.12,side*.75);
      layer(out,t+.33,1.24,.27*power,'lowpass',4210,620,side*.75,.204,.54,1,side*.26);
      for(let j=0;j<5;j++){
        const delay=random(.16,.85);
        layer(out,t+delay,random(.17,.37),.29*power,'bandpass',random(1100,4100),680,side*Math.random(),.026,.38,1.7);
      }
    }
    for(let i=0;i<16;i++){
      const tone=random(360,1680);
      layer(out,t+random(.11,1.04),random(.059,.127),.054*power,'sine',tone*.71,1.42*tone,random(-.79,.79),.004,.34);
    }
  }
  function timber(out,t,pan){
    // A stressed spar creaks before the fibres let go. Short, uneven cracks
    // follow it across the stereo field as the yard and lines come down.
    for(let i=0;i<9;i++){
      const start=t+.018*i+.0013*i*i,f=371-i*21+random(-13,15);
      layer(out,start,.116,.048,'triangle',f,f*.83,pan,.003,.34);
      layer(out,start,.103,.31,'bandpass',f*4,f*2,pan,.003,.36,4.7);
    }
    layer(out,t+.23,.49,.59,'bandpass',6150,974,pan,.011,.59,1.51,-pan);
    layer(out,t+.325,.21,.71,'highpass',1710,4100,pan,.001,.12);
    layer(out,t+.325,.41,.38,'triangle',216,65,pan,.003,.22);
    for(let i=0;i<12;i++){
      const f=random(172,485);
      layer(out,t+.33+Math.pow(Math.random(),2)*.34,.167,.68,'bandpass',f*4.2,f,pan*random(.51,1.34),.001,.23,1.61);
    }
  }
  function impact(out,t,sink,long=false){
    boom(out,t,.78,.08);
    layer(out,t,.24,.52,'triangle',187,48,0,.001,.29);
    layer(out,t,.45,1.12,'bandpass',2500,380,0,.002,.34);
    splinters(out,t,14);
    layer(out,t+.11,1.4,.33,'bandpass',3300,570,.23,.069,.48);
    if(long)timber(out,t+.129,-.31);
    if(!sink)return;
    boom(out,t+.32,.53,-.42);boom(out,t+.69,.63,.38);
    layer(out,t+.47,1.35,.96,'bandpass',570,77,.26,.23,.59,2.8,-.4);
    for(let i=0;i<7;i++){
      const f=197-13*i;
      layer(out,t+.59+i*.066,.46,.093,'triangle',f,f*.63,-.26,.063,.41);
    }
    splinters(out,t+.591,9);water(out,t+1.24,.62);
    if(!long)return;
    timber(out,t+.74,.46);
    layer(out,t+1.13,2.4,.78,'lowpass',478,119,.17,.48,.62);
    for(const f of [86,133,173]){
      layer(out,t+1.21,1.81,.086,'triangle',f,f*.44,-.13,.37,.57);
    }
    layer(out,t+1.81,2.23,.56,'bandpass',2832,311,-.54,.48,.71,.64,.59);
    water(out,t+2.42,.52);
    water(out,t+3.16,.65);
    for(let i=0;i<21;i++){
      const f=random(137,531);
      layer(out,t+random(2.77,4.37),random(.095,.21),.074,'sine',f,f*1.82,random(-.5,.5),.008,.41);
    }
  }
  function fly(out,t,len){
    // Wide air rush, a narrower whistling resonance and a sharp change of
    // pitch as the camera moves from the barrel to the lee of the shot.
    const start=t+.126,span=len-.126;
    for(const side of [-1,1]){
      layer(out,start,span,.34,'bandpass',290,1380,.23*side,.61,.90,.63,.79*side);
      layer(out,start+.26,span-.26,.43,'bandpass',1720,439,.58*side,.47,.86,7,.12*side);
    }
    const whistle=layer(out,start+.18,span-.18,.064,'sine',1290,349,.26,.48,.84,1,-.28);
    layer(out,start+.19,span-.19,.28,'bandpass',2420,800,-.44,.45,.84,15,.31);
    const wobble=ctx.createOscillator(),amount=ctx.createGain();
    wobble.frequency.value=17;amount.gain.value=23;
    wobble.connect(amount).connect(whistle.frequency);
    wobble.start(start);wobble.stop(t+len);
    layer(out,t+len-.31,.31,.65,'lowpass',510,3780,.31,.227,.86,.94,-.21);
  }
  function cancel(){
    if(!shot)return;
    const group=shot;shot=null;
    const t=ctx.currentTime;
    group.gain.setValueAtTime(1,t);group.gain.linearRampToValueAtTime(0,t+.022);
    setTimeout(()=>group.disconnect(),120);
  }
  function salvo(lens,result){
    if(!ctx||!bus)return;
    cancel();
    const t=ctx.currentTime,group=shot=ctx.createGain();
    group.connect(bus);
    if(!lens?.cinema){boom(group,t,.75,0);return;}
    const {ignition,flightTime}=lens;
    layer(group,t,.71,.29,'bandpass',1130,193,-.51,.27,.68,.74,.32);
    layer(group,t+.51,.26,.39,'lowpass',1430,272,.07);
    layer(group,t+.608,.13,.47,'bandpass',3540,921,-.24,.001,.23,1.4);
    for(const f of [652,994,1483,2254])layer(group,t+.611,.31,.019,'sine',f,f-.8,-.25,.002,.29);
    layer(group,t+.74,.31,.086,'highpass',3420,6500,-.18,.198,.84);
    ignition.forEach((when,i)=>boom(group,t+when,i===1?1:.71,(i-1)*.34));
    fly(group,t+ignition[1],flightTime);
    const at=t+lens.travel/1000;
    if(result===1)water(group,at,1);else impact(group,at,result===3,true);
    return true;
  }
  function anthem(count,defeat=false){
    if(!ctx||!bus||!volume)return;
    cancel();
    const out=shot=ctx.createGain(),t=ctx.currentTime;
    out.connect(bus);
    // Both sides hear the same guns. The losing side gets a quieter minor cadence.
    const melody=defeat?[[0,7,3],[3,5,3],[6,3,4],[10,2,4],[14,-2,4],[18,0,8]]:
      [[0,0,2],[2,4,1],[3,7,3],[6,9,1],[7,7,1],[8,12,4],[12,11,2],[14,9,1],[15,7,2],[17,9,1],[18,11,2],[20,12,7]];
    if(defeat)out.gain.value=.72;
    for(const [beat,key,len] of melody){
      const f=293.665*2**(key/12),at=t+beat*.231;
      for(const pan of [-.42,.42]){
        layer(out,at,.34+.21*len,.071,'triangle',f,f+pan*1.75,pan,.042,.46);
        layer(out,at,.35+.23*len,.048,'sine',f*.5,f*.5+pan,pan,.061,.55);
      }
    }
    const bass=defeat?[0,0,-2,-2,-4,-5,0,0]:[0,0,5,7,0,5,7,0];
    for(const [i,n] of bass.entries()){
      const at=t+i*.693,f=73.416*2**(n/12);
      layer(out,at,1.29,.155,'triangle',f,f,-.14,.097,.44);
      layer(out,at,.67,.199,'sine',107,43,.12);
    }
    for(let j=0;j<3;j++)boom(out,t+1.26+.26*j,.45,(j-1)*.39);
    for(let i=1;i<Math.min(7,count);i++)boom(out,t+1.26+.47*i,.18,i%2?-.68:.68);
    for(let i=0;i<5;i++){
      const at=t+2.6+.692*i;
      layer(out,at,.42,.3,'lowpass',814,115,i%2?.55:-.55);
      layer(out,at+.07,.75,.084,'bandpass',5400,1800,i%2?.42:-.42,.047,.55);
    }
  }
  function play(k){
    if(!ctx||!bus||!volume)return;
    const t=ctx.currentTime;
    const note=(f,h,z,len,when=0,type='sine')=>layer(bus,t+when,len,z,type,f,h,0,.012,.16);
    if(k==='tap'){note(504,327,.103,.123);note(158,114,.111,.116);}
    if(k==='ready')[294,440,587].forEach((a,i)=>note(a,a,.137,.74,i*.079,'triangle'));
    if(k==='splash')water(shot||bus,t,1);
    if(k==='hit'||k==='sunk')impact(shot||bus,t,k==='sunk');
    if(k==='victory'||k==='defeat'){
      (k==='victory'?[293,370,440,587,740,880]:[329,293,246,196,165]).forEach((a,i)=>{
        note(a,a,.17,1.15,i*.153,'triangle');note(a/2,a/2,.132,1.33,i*.153);
      });
    }
  }
  return {play,enable,anthem,salvo,cancel,setVolume,air,thunder};
})();
