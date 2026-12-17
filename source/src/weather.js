'use strict';
// A single timeline for cloud cover, squalls and the time of each strike.
// It advances independently of turns, graphics quality and skipped shots.
Sea.forecast=function(seed,seconds,mode,out){
  const step=(a,b,t)=>{const u=Math.max(0,Math.min(1,(t-a)/(b-a)));return u*u*(3-2*u);};
  const fixed=mode==='storm';
  const period=89+seed%22;
  const cycle=Math.floor(seconds/period),t=seconds-cycle*period;
  const r=Sea.rand(Math.imul(seed+32,99991)^Math.imul(cycle+27,1234567));
  const lead=cycle===0?5+3*r():6+12*r(),peak=lead+11+r()*3,end=peak+16+r()*10;
  const shower=Math.min(period-17,end+17+7*r());
  const patch=step(shower-5,shower+3,t)*(1-step(shower+7,Math.min(period-1,shower+16),t));
  const rise=(a,b,c,d)=>step(lead+a,peak+b,t)*(1-step(end+c,end+d,t));
  let cover=rise(-1,-3,3,14),rain=rise(3,0,2,10),storm=rise(6,3,-1,7);
  let wind=rise(0,1,1,12);
  if(mode==='auto'){
    cover=Math.max(cover,patch*.68);rain=Math.max(rain,patch*.56);wind=Math.max(wind,patch*.54);
  }else if(mode==='rain'){cover=.76;rain=.76;storm=0;wind=.51;}
  else if(fixed)cover=rain=storm=wind=1;
  else cover=rain=storm=wind=0;
  const gust=.864+.096*Math.sin(1.48*seconds)+.064*Math.sin(.63*seconds+seed%167);
  out.set(cover,rain*(.6+.4*gust),storm,wind*gust);
  if(storm<.26)return null;
  let at=peak-.37+r()*.89;
  // The held storm uses a continuous clock across cycle boundaries.
  if(fixed){
    const index=Math.floor((seconds+1)/6.7);
    const dice=Sea.rand(Math.imul(index+318,1171463)^seed);
    at=index*6.7+2.47+dice()*1.23;
    const age=seconds-at;
    return age>=0&&age<1.12?{id:index+1,age,seed:Math.floor(dice()*4294967295)}:null;
  }
  for(let i=0;at<end+1.6;i++){
    const age=t-at;
    if(age>=0&&age<1.12)return {id:cycle*32+i+1,age,seed:Math.floor(r()*4294967295)};
    at+=4.68+r()*3.84;
  }
  return null;
};

Sea.weather=function(cam){
  const T=THREE,U=Sea.U,V=T.Vector3;
  const vapor=new T.Scene(),startMix=new T.Vector4(),next=new T.Vector4();
  const rain=Sea.rainField(),arc=Sea.fork();
  vapor.add(rain,arc);
  const position=new V(),right=new V(),fwd=new V(),along=new V();
  let seed=187165,epoch=null,mode='auto',flash=true,lastStrike=-1;
  let switchTime=-1e9,active=null,lastLabel='',notify=()=>{},lastSound=-1000;
  const seconds=()=>epoch===null?0:Math.max(0,(performance.now()-epoch)/1000);
  function open(id,age){
    seed=id>>>0;epoch=performance.now()-1000*age;lastStrike=-1;
    if(mode==='auto')switchTime=-1e9;
  }
  function stop(){
    if(epoch===null)return;
    epoch=null;lastStrike=-1;active=null;U.strike.value.w=0;
    if(mode==='auto'){U.front.value.set(0,0,0,0);switchTime=-1e9;}
    Bells.air(0,0,true);
  }
  function choose(name,flashes,callback){
    notify=callback;flash=flashes;
    if(name!==mode){
      mode=name;startMix.copy(U.front.value);switchTime=performance.now();lastStrike=-1;
      if(name==='clear')Bells.air(0,0,true);
    }
    lastLabel='';
  }
  function update(stamp,dt){
    const elapsed=Math.max(0,(stamp-switchTime)*.001);
    const age=mode==='auto'?seconds():elapsed;
    active=Sea.forecast(mode==='auto'?seed:187165,age,mode,next);
    const x=Math.min(1,elapsed/(mode==='clear'?1.65:2.95));
    const front=U.front.value.lerpVectors(startMix,next,x*x*(3-2*x));
    U.windTime.value+=dt*front.w;
    const label=front.z>.42?'storm':front.y>.1?'rain':front.x>.12?'cloud':'fair';
    if(lastLabel!==label){lastLabel=label;notify(label);}
    if(stamp-lastSound>92){
      lastSound=stamp;Bells.air(front.y,front.w);
    }
  }
  // Choose water outside the play area on the chart, or a distant patch of
  // open sea to one side of the sight line when the horizon is in view.
  function strike(sceneScale,chart){
    const random=Sea.rand(active.seed);
    const side=random()>.5?1:-1;
    const h=Math.tan(cam.fov*Math.PI/360);
    right.setFromMatrixColumn(cam.matrixWorld,0);right.y=0;right.normalize();
    cam.getWorldDirection(fwd);fwd.y=0;fwd.normalize();
    const top=chart||cam.position.y>sceneScale*.56;
    if(top){
      const xy=chart?.904:.62;
      for(let j=0;j<6;j++){
        position.set(side*xy,.47-random()*.89,.41).unproject(cam).sub(cam.position);
        position.multiplyScalar(-cam.position.y/Math.min(-.001,position.y)).add(cam.position);
        if(!U.banks.value.some(b=>b.z>.1&&Math.hypot(position.x-b.x,position.z-b.y)<b.z*1.12))break;
      }
    }else{
      const distance=79+random()*21;
      const offset=side*(.54+.23*random())+cam.projectionMatrix.elements[8];
      position.copy(cam.position).addScaledVector(fwd,distance).addScaledVector(right,offset*distance*h*cam.aspect);
    }
    position.y=Sea.height(position.x,position.z)+.27;
    const height=top?Math.max(16,sceneScale*h*1.85):65;
    arc.make(position,right,fwd,height,active.seed,top);
    if(!document.hidden)Bells.thunder(side*(.33+.36*random()),.44+.94*random(),.82+.18*random());
  }
  function draw(renderer,range,dt,low){
    const front=U.front.value,light=U.strike.value;
    const chart=U.fieldShape.value.w>.3;
    light.w=0;arc.visible=false;
    if(active&&front.z>.24){
      if(lastStrike!==active.id){
        lastStrike=active.id;strike(range,chart);
      }
      const a=active.age;
      const power=(1-Math.exp(-a*47))*Math.exp(-a*3.42)*Math.min(1,front.z*1.35);
      light.set(position.x,position.y,position.z,flash?power:0);
      arc.visible=flash&&a<.98;
      arc.material.uniforms.beamPower.value=flash?Math.min(1,power*2.37):0;
    }
    rain.visible=front.y>.012;
    if(!rain.visible)return;
    along.set(.47+.25*front.w,-1,.19).applyQuaternion(cam.quaternion.clone().invert());
    const m=rain.material.uniforms;
    const slant=chart?.46+.32*front.w:along.x*.78+.35;
    m.fall.value.set(slant,-1).normalize();
    m.drift.value.addScaledVector(m.fall.value,dt*(1.15+.66*front.w));
    m.viewport.value.set(renderer.domElement.width,renderer.domElement.height);
    m.distanceScale.value=Math.max(2,range);
    const count=Math.floor((low?1410:2190)*Math.min(1.35,cam.aspect*.63)*(.35+.65*front.y));
    rain.geometry.instanceCount=count;
  }
  return {vapor,update,draw,open,stop,choose,seconds};
};


// Instanced streaks throughout the camera frustum. The projection preserves
// the depth test, so the far rain vanishes behind the sails and the hull.
Sea.rainField=function(){
  const T=THREE,U=Sea.U,r=Sea.rand(82915);
  const geom=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1,1));
  geom.setAttribute('dice',new T.InstancedBufferAttribute(Float32Array.from({length:3000*4},r),4));
  const mat=new T.ShaderMaterial({
    uniforms:{...U,fall:{value:new T.Vector2()},drift:{value:new T.Vector2()},
      viewport:{value:new T.Vector2()},distanceScale:{value:1}},
    transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    blending:T.CustomBlending,blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor,
    blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,
    vertexShader:`
      attribute vec4 dice;
      uniform vec2 fall,drift,viewport;
      uniform float distanceScale;
      uniform vec4 front,fieldShape;
      varying vec2 st;
      varying float strength;
      void main(){
        float z=dice.z*dice.z;
        float speed=(.56+1.12*z)*(.81+.34*dice.w);
        float aspect=viewport.x/viewport.y;
        vec2 center=(fract(dice.xy+speed*drift/vec2(aspect,1.))-.5)*2.22;
        vec2 dir=normalize(fall+vec2(.093*(dice.x-.5),0.));
        vec2 perpendicular=vec2(-dir.y,dir.x);
        float w=max(1.6,viewport.y*.00143)*(.88+z*.97);
        float len=(.012+.033*z)*(.58+dice.w*.62)*(.73+.38*front.w);
        vec2 o=(dir*len*viewport.y*position.y+perpendicular*w*position.x)*2./viewport;
        float d=distanceScale*(.13+1.38*(1.-dice.z));
        gl_Position=projectionMatrix*vec4(0.,0.,-d,1.);
        gl_Position.xy=(center+o)*gl_Position.w;
        st=uv;
        strength=(.24+.39*z)*(.57+.43*dice.w)*front.y*(1.-.19*fieldShape.w);
      }`,
    fragmentShader:`
      varying vec2 st;
      varying float strength;
      uniform vec4 strike;
      void main(){
        float tail=smoothstep(.0,.69,st.y)*(1.-smoothstep(.72,1.,st.y));
        float a=(1.-abs(st.x*2.-1.))*tail;
        gl_FragColor=vec4(vec3(.71,.889,1.)+strike.w*.24,strength*a);
      }`
  });
  const drops=new T.Mesh(geom,mat);drops.frustumCulled=false;drops.renderOrder=10;
  return drops;
};
// A branched discharge is built once, then stays fixed in world coordinates
// through the flash. A tapered strip provides both the ionised core and halo.
Sea.fork=function(){
  const T=THREE,U=Sea.U,V=T.Vector3;
  const g=new T.BufferGeometry(),cap=384;
  const buf=(name,n)=>{
    const a=new T.BufferAttribute(new Float32Array(6*cap*n),n).setUsage(T.DynamicDrawUsage);
    g.setAttribute(name,a);return a;
  };
  const pos=buf('position',3),to=buf('end',3),tag=buf('tag',3);
  const m=new T.ShaderMaterial({
    uniforms:{...U,beamPower:{value:0},resolution:{value:new T.Vector2(1000,600)}},
    transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    blending:T.CustomBlending,blendSrc:T.SrcAlphaFactor,blendDst:T.OneFactor,
    blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,
    vertexShader:`
      attribute vec3 end,tag;
      uniform vec2 resolution;
      varying vec2 strip;
      void main(){
        vec4 a=projectionMatrix*viewMatrix*vec4(position,1.);
        vec4 b=projectionMatrix*viewMatrix*vec4(end,1.);
        vec2 d=(b.xy/max(.01,b.w)-a.xy/max(.01,a.w))*resolution;
        d/=max(.01,length(d));
        vec2 n=vec2(-d.y,d.x);
        float w=clamp(resolution.y*.020,7.,38.)*tag.z;
        gl_Position=mix(a,b,tag.x);
        gl_Position.xy+=2.*gl_Position.w*(n*tag.y*w+d*(tag.x-.5)*1.5)/resolution;
        strip=tag.yz;
      }`,
    fragmentShader:`
      uniform float beamPower;
      varying vec2 strip;
      void main(){
        float u=abs(strip.x);
        float core=(1.-smoothstep(.021,.11,u));
        vec3 glow=vec3(.20,.46,1.)*exp(-u*4.8)*.77;
        vec3 heat=vec3(.89,.99,1.)*core;
        gl_FragColor=vec4(glow+heat,beamPower*min(1.,strip.y*1.35));
      }`
  });
  const mesh=new T.Mesh(g,m);mesh.frustumCulled=false;
  mesh.onBeforeRender=r=>m.uniforms.resolution.value.set(r.domElement.width,r.domElement.height);
  mesh.make=(foot,right,fwd,length,seed,top)=>{
    let used=0;const rand=Sea.rand(seed^6247129);
    function wire(a,b,width){
      if(used>=cap*6)return;
      for(let j=0;j<6;j++){
        pos.setXYZ(used,a.x,a.y,a.z);
        to.setXYZ(used,b.x,b.y,b.z);
        tag.setXYZ(used,j===1||j===2||j===4?1:0,j===2||j===4||j===5?1:-1,width);
        used++;
      }
    }
    function fork(from,tip,power,detail){
      let chain=[from,tip];
      for(let k=0;k<detail;k++){
        const pieces=[from];
        for(let i=1;i<chain.length;i++){
          const a=chain[i-1],b=chain[i],len=a.distanceTo(b);
          const mid=a.clone().lerp(b,.39+.22*rand());
          mid.addScaledVector(right,(rand()-.5)*len*(k===0?.34:.53));
          mid.addScaledVector(fwd,(rand()-.5)*len*.27);
          pieces.push(mid,b);
        }
        chain=pieces;
      }
      for(let k=1;k<chain.length;k++){
        const u=k/chain.length;
        wire(chain[k-1],chain[k],power*(detail===6?1.12-u*.35:1.04-u*.83));
      }
      if(detail<=3)return;
      const n=detail===6?8:2;
      for(let j=0;j<n;j++){
        const k=1+Math.floor((chain.length-3)*(.06+.86*rand()));
        const span=from.distanceTo(tip)*(.085+.23*rand());
        const p=chain[k],b=p.clone().addScaledVector(right,span*(rand()<.5?-1:1)*(.46+rand()));
        b.y=Math.max(.41,b.y-span*(.61+rand()*.83));b.addScaledVector(fwd,(rand()-.5)*span);
        fork(p,b,power*(.43+.32*rand()),detail===6?4:3);
      }
    }
    const p=new V().copy(foot).addScaledVector(right,(rand()-.5)*length*.41);
    p.y+=length;
    p.addScaledVector(fwd,top?.72*length:0);
    fork(p,foot,1,6);
    pos.needsUpdate=to.needsUpdate=tag.needsUpdate=true;
    g.setDrawRange(0,used);
  };
  return mesh;
};

