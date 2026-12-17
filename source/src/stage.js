'use strict';
Sea.stage=function(canvas,models){
  const T=THREE,U=Sea.U;
  const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'high-performance'});
  if(!gl)throw new Error('WebGL 2');
  const r=new T.WebGLRenderer({canvas,context:gl,alpha:true});
  r.setClearColor(0,0);
  Sea.makeMarks();U.blank.value=Sea.silk(false,217);
  const ships=[1,2,3,4].map(Sea.corsair);
  const still=new T.Scene(),lens=new T.OrthographicCamera(-10.2,10.2,7.14,-7.14,.1,100);
  // Orthographic miniatures, with a steeper overhead view for longer hulls.
  function thumbnails(){
  ships.forEach((ship,i)=>{
    const v=ship.clone();v.visible=true;
    const a=[.56,.86,1.14,1.29][i];
    lens.position.set(-[18,6,2,0][i],48*Math.sin(a),48*Math.cos(a));lens.lookAt(0,0,0);lens.updateMatrixWorld();
    v.scale.y=[1,1,.86,.75][i];
    const bounds=new T.Box3(),pt=new T.Vector3();
    for(const obj of v.children){
      const attr=obj.geometry.attributes.position;
      for(let j=0;j<attr.count;j++){
        pt.fromBufferAttribute(attr,j);
        pt.y*=v.scale.y;
        bounds.expandByPoint(pt.applyMatrix4(lens.matrixWorldInverse));
      }
    }
    lens.left=bounds.min.x-.18;lens.right=bounds.max.x+.18;
    lens.bottom=bounds.min.y-.22;lens.top=bounds.max.y+.24;lens.updateProjectionMatrix();
    r.setSize(150*(i+1),150,false);still.add(v);r.render(still,lens);
    models[i+1]=canvas.toDataURL('image/png');still.remove(v);v.scale.y=1;
  });
  }
  thumbnails();
  const scene=new T.Scene(),actors=new T.Scene(),keel=new T.Group();
  const visitors=Sea.wildlife(actors);
  actors.add(keel);keel.add(...ships);
  Sea.sky(scene);
  const scenery=Sea.archipelago(scene);
  const high=!matchMedia('(pointer:coarse)').matches;
  const cam=new T.PerspectiveCamera(36.8,1,.21,1900);
  const mirror=new T.PerspectiveCamera(),ref=new T.Matrix4(),point=new T.Vector3(),look=new T.Vector3();
  const waterView=new T.WebGLRenderTarget(1,1,{depthBuffer:true,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});
  const frame=new T.WebGLRenderTarget(1,1,{depthBuffer:true,depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType),samples:high?4:0});
  const water=Sea.makeWater(waterView.texture,ref,high);scene.add(water);
  const spray=Sea.effects(actors,[keel]),finish=Sea.finish(r,frame);
  const target=new T.Vector3(),combat=Sea.theater(cam,target,ships,canvas);
  const climate=Sea.weather(cam);
  const daylight=Sea.daylight(),lamps=Sea.lanterns();
  const choose=(n)=>ships.forEach((b,i)=>b.visible=i===n-1);
  let page='home',active=4,dirty=true,last=0,slow=false,closed=false;
  let yaw=.521,pitch=.10,az=yaw,el=pitch,zoom=1,span=1,focus=null,drag=null;
  function reset(){az=.521;el=.10;zoom=1;}
  function resize(){
    const w=innerWidth,h=innerHeight;
    const d=Math.min(devicePixelRatio,Math.sqrt((slow?940000:high?3200000:1500000)/(w*h)));
    r.setSize(Math.round(w*d),Math.round(h*d),false);
    frame.setSize(canvas.width,canvas.height);waterView.setSize(Math.ceil(canvas.width*.56),Math.ceil(canvas.height*.56));
    const rect=focus?.getBoundingClientRect();
    const cx=rect?rect.x+rect.width/2:w*.67,cy=rect?rect.y+rect.height/2:h*.48;
    cam.aspect=w/h;
    cam.fov=w<h?54:36.8;
    span=rect?Math.max(h*16.98/rect.height,h*20.55/rect.width):19.8;
    if(page==='battle'){
      combat.resize();
      cam.clearViewOffset();cam.fov=52;
      cam.updateProjectionMatrix();
    }else cam.setViewOffset(w,h,w/2-cx,h/2-cy,w,h);
    dirty=false;
  }
  function draw(stamp){
    if(closed)return;
    const map=page==='battle',war=map&&combat.live;
    if(!dirty&&stamp-last<(slow?32:map&&!war?29:12)){requestAnimationFrame(draw);return;}
    if(dirty)resize();
    const dt=last?Math.min(.066,(stamp-last)*.001):.016;last=stamp;
    const f=1-Math.exp(-dt*7);
    climate.update(stamp,dt);
    U.time.value+=dt;if(!war)U.speed.value=map?.21:3.37;
    U.travel.value+=dt*(U.speed.value+U.front.value.w*1.04);
    daylight.update(climate.seconds(),dt);
    const t=U.time.value;
    yaw+=(az-yaw)*f;pitch+=(el-pitch)*f;
    const angle=yaw+.034*Math.sin(t*.214);
    const distance=span/(2*Math.tan(cam.fov*Math.PI/360))*zoom,rad=distance*Math.cos(pitch);
    if(war){
      const range=combat.draw();
      cam.getWorldDirection(look);scenery(t);water.fit(cam,look,range);
    }else if(map){
      cam.position.set(-2.2,18.3,17.4);target.set(0,0,0);
    }else{
      target.set(-1.41,active===4?5.71:active===3?5.08:active===2?4.13:3.24,0);
      cam.position.set(-Math.sin(angle)*rad,distance*Math.sin(pitch),Math.cos(angle)*rad).add(target);
      cam.position.y=Math.max(2.4,cam.position.y);
    }
    if(!war){
    cam.lookAt(target);cam.updateMatrixWorld();cam.getWorldDirection(look);
    const fore=Sea.height(-4,0),aft=Sea.height(4,0);
    keel.position.y+=((fore+aft+Sea.height(0,0))*.29+.046*Math.cos(t*1.57)-keel.position.y)*f*.47;
    keel.rotation.z+=((aft-fore)*.093+.017*Math.sin(t*1.12)-keel.rotation.z)*f*.47;
    keel.rotation.x+=((Sea.height(0,-2)-Sea.height(0,2))*.129+.039*Math.sin(t*1.31)-keel.rotation.x)*f*.47;
    visitors.reset();if(page==='home')visitors.animate(true);
    scenery(t);spray();
    water.fit(cam,look,map?25:distance);
    }
    if(!map||war){
      climate.draw(r,cam.position.distanceTo(target),dt,slow||!high);
      if(!war){
      const o=cam.view,un=water.material.uniforms;
      un.grid.value.z*=(1+Math.abs(o.offsetX/innerWidth)*2.12);
      if(o.offsetY<0)un.rangeGrid.value.x-=Math.abs(o.offsetY/innerHeight)*distance*1.79;
      if(o.offsetY>0)un.rangeGrid.value.y+=distance*.71;
      }
      const flotilla=war?combat.fleet:actors;
      if(!war)keel.updateMatrixWorld(true);
      const lit=lamps.collect(war?combat.fleet.children:ships,cam);
      mirror.copy(cam);mirror.position.y=-cam.position.y;
      mirror.up.set(0,-1,0);point.copy(target);point.y=-point.y;
      mirror.lookAt(point);mirror.updateMatrixWorld();
      ref.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse);
      r.setRenderTarget(waterView);r.render(flotilla,mirror);
      if(lit){r.autoClear=false;r.render(lamps.layer,mirror);r.autoClear=true;}
      r.setRenderTarget(frame);r.render(scene,cam);r.autoClear=false;
      r.render(flotilla,cam);
      if(lit)r.render(lamps.layer,cam);
      if(war)r.render(combat.effects,cam);
      if(U.front.value.y>.012||U.strike.value.w>0)r.render(climate.vapor,cam);
      r.autoClear=true;finish();
    }else{
      U.glimmers.value[0].w=0;
      r.setRenderTarget(null);r.render(scene,cam);
    }
    if(!document.body.classList.contains('ready'))document.body.classList.add('ready');
    requestAnimationFrame(draw);
  }
  function set(p,n=4,el){
    if(p!=='battle')climate.stop();
    if(p!==page)reset();
    combat.sync(null);U.fieldShape.value.set(0,0,0,0);
    U.fleet.value[0].set(0,0,1);
    page=p==='dock'&&!el?'battle':p;active=n;focus=el;choose(n);
    const map=page==='battle';
    U.show.value.set(map?0:1,0,0);U.swell.value=map?.66:1;
    if(map){ref.makeScale(0,0,0);ref.elements[15]=-1;}
    dirty=true;
  }
  canvas.addEventListener('pointerdown',e=>{
    if(page==='battle'||e.button)return;
    canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,az,el];
  });
  canvas.addEventListener('pointermove',e=>{
    if(!drag)return;
    az=drag[2]+(e.clientX-drag[0])*.009;
    el=T.MathUtils.clamp(drag[3]+(e.clientY-drag[1])*.007,-.06,1.26);
  });
  canvas.addEventListener('lostpointercapture',()=>drag=null);
  canvas.addEventListener('dblclick',reset);
  canvas.addEventListener('wheel',e=>{
    if(page==='home')zoom=T.MathUtils.clamp(zoom*Math.exp(e.deltaY*.001),.64,1.35);
  });
  addEventListener('resize',()=>dirty=true);
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();closed=true;document.body.classList.add('still');});
  canvas.addEventListener('webglcontextrestored',()=>location.reload());
  set('home',4,document.querySelector('#showpiece'));requestAnimationFrame(draw);
  return {set,reset,combat,climate,daylight,refreshModels(){
    const mood=U.mood.value.clone(),weather=U.front.value.clone(),dial=U.dial.value.clone();
    U.front.value.set(0,0,0,0);U.mood.value.set(1,0,0);U.dial.value.set(0,0,0,1);
    r.setRenderTarget(null);thumbnails();dirty=true;
    U.mood.value.copy(mood);U.front.value.copy(weather);U.dial.value.copy(dial);
  },size(){dirty=true;},economy(v){slow=v;dirty=true;}};
};
