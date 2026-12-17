'use strict';
// A whole day takes 108 seconds of battle time. The saved weather clock is
// independent of frame rate, quality settings, salvos and manual overrides.
Sea.daylight=function(){
  const U=Sea.U,cycle=108,fixed={day:12,sunset:48,night:72,dawn:92};
  const sat=x=>Math.min(1,Math.max(0,x));
  const step=(a,b,t)=>{const u=sat((t-a)/(b-a));return u*u*(3-2*u);};
  const weights=new THREE.Vector3(),dial=new THREE.Vector4();
  const solar=new THREE.Vector3(),lunar=new THREE.Vector3();
  function direction(out,az,h){
    const c=Math.cos(h);
    out.set(c*Math.sin(az),Math.sin(h),-c*Math.cos(az));
  }
  let mode='auto',label='',notify=()=>{},transition=1;
  function choose(name,callback){
    notify=callback;
    if(name!==mode){mode=name;transition=0;}
    label='';
  }
  function update(seconds,dt){
    const t=mode==='auto'?seconds%cycle:fixed[mode];
    const night=step(51,64,t)-step(79,91,t);
    const dusk=step(26,46,t)*(1-step(51,64,t));
    const dawn=step(79,91,t)*(1-step(93,107,t));
    const lamps=step(47,57,t)-step(86,97,t);
    const moon=step(54,63,t)-step(80,89,t);
    // The sun travels east to west, crossing below the horizon at twilight.
    const h=.335-.47*(step(27,64,t)-step(83,105,t));
    const az=.262+.784*(1-step(101,151,t+cycle)+step(61,79,t)-step(101,151,t));
    direction(solar,az,h);
    direction(lunar,.23+.09*(step(52,90,t)-step(91,106,t)),-.074+.18*(step(54,68,t)-step(76,90,t)));
    weights.set(1-night-dusk-dawn,dusk+dawn,night);
    dial.set(dawn,lamps,moon,step(-.134,.009,h));
    const tag=t<35||t>=102?'day':t<59?'sunset':t<84?'night':'dawn';
    if(label!==tag){label=tag;notify(tag);}
    // Ease manual changes only. The natural cycle remains a pure function of time.
    transition=Math.min(1,transition+dt);
    const f=transition>=1?1:1-Math.exp(-dt*5);
    U.mood.value.lerp(weights,f);U.dial.value.lerp(dial,f);
    U.light.value.lerp(solar,f).normalize();U.moon.value.lerp(lunar,f).normalize();
  }
  return {choose,update};
};

// A private material also isolates recoil and the extinguishing lamps of a
// sinking hull. The port and starboard lights are symmetrical in hull space.
Sea.hullPaint=function(boat,side){
  const mat=Sea.painted(null);
  mat.defines={HULL_LIGHTS:1};
  const rail=boat.userData.lanterns.filter(p=>p[2]>0).map(p=>new THREE.Vector4(...p));
  while(rail.length<4)rail.push(new THREE.Vector4(0,0,0,0));
  mat.uniforms.rail={value:rail};
  mat.uniforms.wick={value:1};
  mat.uniforms.corsair.value=side;
  return mat;
};

// One additive pass for the active fleet. The depth test hides far-side
// lanterns behind sails and cabins. Alpha is reserved for the ink outlines.
Sea.lanterns=function(){
  const T=THREE,U=Sea.U,layer=new T.Scene(),v=new T.Vector3();
  const g=new T.BufferGeometry(),capacity=24*8;
  const attr=name=>{
    const a=new T.BufferAttribute(new Float32Array(3*capacity),3).setUsage(T.DynamicDrawUsage);
    g.setAttribute(name,a);return a;
  };
  const pos=attr('position'),power=attr('power');
  const mat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.CustomBlending,
    blendSrc:T.SrcAlphaFactor,blendDst:T.OneFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,
    uniforms:{...U,scale:{value:1}},
    vertexShader:Sea.shared+`
      attribute vec3 power;
      uniform float scale;
      varying vec3 tint;
      varying float strength;
      void main(){
        vec4 mv=modelViewMatrix*vec4(position,1.);
        mv.xyz-=normalize(mv.xyz)*power.x*1.52;
        gl_Position=projectionMatrix*mv;
        float flicker=.932+.045*sin(time*4.8+position.x)+.023*sin(time*9.41+position.z);
        float size=power.x*scale/max(.1,-mv.z);
        float far=1.-smoothstep(74.,151.,-mv.z*(1.-fieldShape.w));
        strength=power.y*flicker*far;
        gl_PointSize=clamp(size*17.,mix(9.,19.,fieldShape.w),216.);
        tint=mix(vec3(1.,.418,.063),vec3(.044,.751,1.),power.z);
      }`,
    fragmentShader:`
      varying vec3 tint;
      varying float strength;
      void main(){
        vec2 p=abs(gl_PointCoord-.5)*2.;
        float d2=dot(p,p);
        float star=1.-smoothstep(.15,.83,p.x+p.y+69.*p.x*p.y);
        vec3 halo=tint*(.29*exp(-4.3*d2)+.55*exp(-22.*d2));
        vec3 core=mix(tint,vec3(1.),.56)*(.97*exp(-131.*d2)+.38*star);
        gl_FragColor=vec4(halo+core,strength);
      }`
  });
  const points=new T.Points(g,mat);points.frustumCulled=false;layer.add(points);
  points.onBeforeRender=(renderer,scene,cam)=>{
    mat.uniforms.scale.value=renderer.getRenderTarget().height*cam.projectionMatrix.elements[5]*.5;
  };
  function collect(boats,cam){
    let count=0,best=.014;
    const streaks=U.glimmers.value;
    streaks[0].w=0;
    if(U.dial.value.y>.003)for(const boat of boats){
      if(!boat.visible||!boat.userData.lanterns)continue;
      const paint=boat.children.at(-1).material.uniforms;
      if(paint.wick.value<=0)continue;
      const scale=boat.scale.x;
      // Only resolve individual paths on the water near the main subject.
      const sizeOnScreen=scale/cam.position.distanceTo(boat.position);
      let side=0,j=0;
      if(U.fieldShape.value.w<.5&&sizeOnScreen>best){
        v.setFromMatrixColumn(boat.matrixWorld,2);
        side=v.dot(cam.position)>v.dot(boat.position)?1:-1;
        best=sizeOnScreen;
        for(const q of streaks)q.w=0;
      }
      for(const [x,y,z,size] of boat.userData.lanterns){
        v.set(x,y,z).applyMatrix4(boat.matrixWorld);
        const intensity=U.dial.value.y*paint.wick.value;
        const level=T.MathUtils.smoothstep(intensity+.149*Math.sin(x*2.7+y*.7),.15,.83);
        if(!level||v.y<0)continue;
        if(z*side>0)streaks[j++].set(v.x,v.z,v.y,level*size*4.3*(paint.corsair.value?-1:1));
        pos.setXYZ(count,v.x,v.y,v.z);
        power.setXYZ(count++,size*scale,level,paint.corsair.value);
      }
    }
    g.setDrawRange(0,count);
    if(count)pos.needsUpdate=power.needsUpdate=true;
    return count>0;
  }
  return {collect,layer};
};
