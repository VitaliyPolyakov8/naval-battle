'use strict';
// A fringing reef with a navigable channel through the middle. One combined
// mesh per island keeps the number of draw calls independent of leaf count.
Sea.lagoon=function(scene,fx){
  const T=THREE,U=Sea.U,TAU=2*Math.PI,V=T.Vector3;
  const land=new T.Group();scene.add(land);
  const coasts=Sea.coasts(land,fx),pod=Sea.wildlife(land,fx);
  const patches=[],terns=[],bells=[];
  const basalt=[0x4b4d65,0x535575,0x746779,0x697891],leaves=[0x238358,0x43a651,0x84cd4a,0x3eaf79,0xb7dc4c];
  const wood=0x844624,bark=0x512d28,gold=0xf5a239;
  function island(kind,seed){
    const R=Sea.rand(seed),B=new Sea.Ink(),place=new T.Group(),pick=a=>a[Math.floor(R()*a.length)];
    const rod=B.rod.bind(B),rock=B.rock.bind(B),box=B.box.bind(B),orb=B.orb.bind(B),poly=B.poly.bind(B);
    const tube=(p,q,r,c,r2=r)=>rod(c,p,q,r,r2,0,7);
    function flare(x,y,z,s,c){
      bells.push({place,point:new V(x,y,z),s,c});
    }
    function plateau(x,y,z,w,d,h,c,seed){
      const base=[],cap=[];
      for(let j=0;j<=26;j++){
        const a=j*TAU/26;
        const r=.97+.094*Math.sin(a*3+seed)+.056*Math.cos(a*7-seed);
        const point=(k,l)=>[x+w*k*r*Math.cos(a),l,z+d*k*r*Math.sin(a)];
        base.push(point(1.09,y-h),point(.91,y));
        cap.push(point(.91,y),point(0,y+.078));
      }
      B.ribbon(c,base,0,true);B.ribbon(c,cap,0,true);
    }
    function palm(x,y,z,h,lean,az){
      const cx=Math.cos(az),cz=Math.sin(az);
      const at=t=>[x+cx*lean*t*t,y+t*h,z+cz*lean*t*t];
      for(let i=0;i<8;i++){
        const w=h*(.049-.015*i/8);
        tube(at(i/8),at((i+1)/8),w,i%2?0xa4622b:0x754226,w*.78);
      }
      const [X,Y,Z]=at(1);
      for(let j=0;j<10;j++){
        const a=j*2.39+az,c=Math.cos(a),s=Math.sin(a);
        const size=h*(.46+.22*R()),rise=h*(.14+.15*R()),droop=h*(.19+.23*R())*(j<6?1:.5);
        const col=leaves[j%5],color=leaves[(j+1)%5];
        function tip(t,f=0){
          const d=size*t;
          return [X+c*d-s*f,Y+rise*Math.sin(t*2.49)-droop*t*t-.47*Math.abs(f),Z+s*d+c*f];
        }
        for(const sign of [-1,1]){
          const leaf=[];
          for(let i=0;i<=10;i++){
            const t=i*.1;
            const f=Math.sin(Math.PI*t)*size*(i%2?.162:.112)*sign;
            leaf.push(tip(t),tip(Math.min(1,t+Math.abs(f)*.72/size),f));
          }
          B.ribbon(sign<0?col:color,leaf,6.25,true);
        }
      }
      for(let j=0;j<3;j++)orb(j?0xc3782d:0x794221,[X+.22*Math.cos(j*2.13),Y-.18,Z+.22*Math.sin(j*2.13)],.18,.23,.18,0,6);
    }
    function bush(x,y,z,size){
      for(let j=0;j<5;j++){
        const a=j*2.415,l=size*(.35+R()*.38);
        rock(pick(leaves),[x+Math.cos(a)*l,y+.27*size+R()*.15,z+Math.sin(a)*l],.53*size,l,.55*size,0,[.4*R(),a,.29]);
      }
      if(R()<.5)for(let k=0;k<4;k++)rock(k%2?0xff6542:0xffba39,[x+(R()-.5)*size,y+size*.87,z+size*.44*R()],.132,.117,.127);
    }
    function pier(x,z,length){
      for(let j=0;j<=length;j++){
        const f=z+j*.435;
        box(j%3?0xb96e35:0xda9350,[x,.73,f],1.53+R()*.14,.151,.407,0,[0,.018*(R()-.5),0]);
        if(j%3===0)for(let s of [-1,1]){
          const u=x+.811*s;
          tube([u,-.64,f],[u,1.14,f],.097,bark);
          tube([u,1.06,f],[u,1.22,f],.123,0xe89a47);
          if(j)B.curl(0x653924,[[u,1.04,f-1.305],[u,.88,f-.65],[u,1.04,f]],.032,0,5,7);
        }
      }
      for(let i=0;i<3;i++){
        const p=[x+(i===1?.36:-.37),1.03,z+.52+i*.33];
        box(0x744024,p,.51,.51,.51);
        box(0xd58646,[p[0],1.3,p[2]],.47,.022,.47);
        box(gold,[p[0],1.335,p[2]],.55,.055,.067,0,[0,.79,0]);
      }
    }
    function hut(x,y,z,size,paint,roof){
      const P=(u,v,w)=>[x+size*u,y+size*v,z+size*w];
      box(paint,P(0,.69,0),2.18*size,1.49*size,1.9*size);
      for(const s of [-1,1]){
        poly(paint,[P(-1,1.4,s*.953),P(0,2.38,s*.953),P(1,1.4,s*.953)]);
        box(roof,P(.62*s,1.88,0),1.67*size,.19*size,2.57*size,0,[0,0,-s*.69]);
        for(let j=0;j<5;j++)rod(j%2?0xc93c2c:0xed733b,P(.025*s,2.53,-1.2+j*.59),P(1.33*s,1.45,-1.2+j*.59),.047*size);
        box(bark,P(.71*s,.81,.97),.45*size,.64*size,.08*size);
        box(0xffbf4b,P(.71*s,.81,1.02),.33*size,.49*size,.055*size,3);
        box(wood,P(.71*s,.81,1.06),.068*size,.55*size,.049*size);
        box(bark,P(1.07*s,.71,.98),.115*size,1.56*size,.114*size);
      }
      box(bark,P(0,.52,.977),.59*size,1.07*size,.06*size);
      box(0x7d4230,P(.54,2.12,-.63),.39*size,1.26*size,.38*size);
      box(0xfde5ad,P(.54,2.68,-.63),.52*size,.16*size,.5*size);
    }
    function colors(x,y,z,c){
      tube([x,y,z],[x,y+3.16,z],.056,bark);
      orb(gold,[x,y+3.19,z],.11,.115,.11,1,6);
      const cloth=[];
      for(let i=0;i<14;i++){
        const t=i/13,h=y+3.03-.23*t+.091*Math.sin(t*6.28);
        cloth.push([x+t*2.24,h-.82*(1-t*.84),z],[x+t*2.24,h,z]);
      }
      B.ribbon(c,cloth,7);
    }
    function lighthouse(){
      const X=-.97,Z=-.75;
      const row=(y,h,r,u,c,k=0)=>rod(c,[X,y,Z],[X,h,Z],r,u,k,14);
      row(1.01,1.72,1.77,1.69,0x666682);
      row(1.68,6.99,1.43,.87,0xffefca);
      row(2.07,2.97,1.43,1.342,0xdc2b28);
      row(4.09,4.96,1.213,1.12,0xe23729);
      row(6,6.81,1.03,.944,0xd73121);
      for(const y of [2.26,3.54,5.47]){
        box(0x192039,[X,y,Z+1.55-y*.096],.39,.68,.196);
        box(0xffad31,[X,y,Z+1.66-y*.096],.246,.51,.074,3);
      }
      row(6.76,7.05,1.05,1.45,0x38344a);
      row(7.05,7.21,1.49,1.49,0xefa737,1);
      row(7.21,8.52,.823,.796,0xffd24b,2);
      for(let i=0;i<12;i++){
        const a=TAU*i/12;
        const P=(r,h)=>[X+Math.cos(a)*r,h,Z+Math.sin(a)*r];
        tube(P(1.38,7.1),P(1.38,7.79),.048,0x242035);
        if(i%2===0)tube(P(.84,7.2),P(.84,8.79),.084,bark);
      }
      B.ring(0xffce65,[X,7.78,Z],1.39,.061,1,[1.57,0,0],16);
      row(8.44,8.68,1.13,1.18,0x292840);
      row(8.65,9.81,1.27,.064,0xe32a28);
      row(9.71,10.43,.077,.061,0x65382f);
      orb(gold,[X,10.41,Z],.16,.16,.16,1,7);
      flare(X,8.29,Z+1.23,3.85,0xffbf44);
    }
    function skull(){
      // Deep sockets, fractured brow ridge and a line of weathered teeth.
      const bone=0xffe6b0;
      rock(0xac947d,[.03,2.87,-.23],3.05,2.78,2.51);
      rock(bone,[0,3.46,.65],2.97,2.5,2.36);
      for(const s of [-1,1]){
        rock(0xffd7a1,[s*1.72,2.31,1.67],1.07,.91,.91);
        orb(0x302339,[s*1.04,3.48,2.53],.93,.89,.73,0,10);
        orb(0xff7034,[s*1.06,3.43,3.194],.21,.17,.116,2,7);
        tube([s*.22,4.12,2.99],[s*2.1,4.71,1.99],.32,bone,.21);
        flare(s*1.06,3.45,3.28,1.27,0xff4326);
      }
      rock(0x4e3034,[0,2.49,2.86],.38,.54,.24);
      box(0x2d233a,[0,1.71,2.23],3.25,.78,.62);
      for(let j=-2;j<3;j++)box(j%2?0xffd69a:bone,[j*.64,1.94+R()*.08,2.71-.076*j*j],.55,.74+R()*.32,.66,0,[0,0,.045*j]);
      colors(.37,5.41,.2,0x221834);
    }
    if(kind==='reef'){
      for(let j=0;j<7;j++){
        const x=(j-3)*1.14,r=.61+1.03*Math.sin(j*.52);
        rock(pick(basalt),[x,-.11,1.24*Math.sin(j*1.54)],r,r*(.87+.69*R()),r*.83,0,[R(),R(),R()]);
        if(j===3||j===5)bush(x,r*.84,1.24*Math.sin(j*1.54),.91);
      }
    }else{
      plateau(0,-.17,0,6.37,4.67,1.17,0xa37a48,seed);
      plateau(0,.39,0,6.12,4.55,.71,0xffdb82,seed);
      plateau(-.14,.91,-.41,5.14,3.73,.63,0xe9a954,seed);
      plateau(-.38,1.18,-.75,4.69,3.33,.43,0x64b344,seed);
      for(let j=0;j<26;j++){
        const a=j*TAU/26,r=.37+R()*.83;
        const x=Math.cos(a)*5.49,z=Math.sin(a)*4.27;
        if(j%4===0||z<-.5){
          rock(pick(basalt),[x,.15,z],r*1.16,r*1.02,r,0,[.56*R(),R(),R()*.41]);
          if(z<-1.72)rock(pick(leaves),[x*.88,r*.83,z*.88],r,.44,r);
        }else if(j%3===1){
          rock(0xffefab,[x,.49,z*.84],.22,.13,.23);
        }
      }
      for(let i=0;i<10;i++){
        const a=i/10*TAU;
        if(Math.sin(a)>.69)continue;
        bush(3.84*Math.cos(a),1.05,2.49*Math.sin(a)-.34,.66+.53*R());
      }
      if(kind==='light'){
        lighthouse();hut(1.73,1.13,.14,.94,0xffe5a2,0xbc3020);
        palm(-3.41,1.33,-.46,4.89,1.87,3.62);palm(3.43,1.02,.29,3.43,1.04,.47);
        pier(1.76,2.68,8);
      }else if(kind==='cove'){
        skull();palm(3.1,1.3,-1.18,4.24,1.71,.55);palm(-3,1.2,-1.1,4.72,1.21,3.3);
        palm(-3.86,.97,.74,2.68,1.24,2.9);
      }else if(kind==='port'){
        hut(-1.92,1.12,-.99,1.5,0xffd088,0xd53626);
        hut(1.39,1.11,.42,1.15,0x9cd8bd,0x983020);
        pier(-1.36,2.52,10);colors(3.66,1.07,1.37,0xf33521);
        palm(-4.14,.91,.09,4.01,1.42,3.11);palm(2.97,1.06,-1.21,5.76,1.35,.2);
      }else{
        palm(-1.26,1.17,-.41,5.38,2.06,3.46);
        palm(.76,1.19,-1.25,4.73,1.58,.13);
        palm(2.71,1.13,.34,3.2,1.02,.61);
        bush(-.61,1.21,-.37,1.27);
        box(0x6a2c20,[.21,1.42,2.14],1.77,.91,.97);
        box(0xffaa26,[.21,1.66,2.14],1.83,.14,1.04,1);
        for(let j of [-.43,.85])box(0xe9a442,[j,1.44,2.14],.13,.98,1.01,1);
        box(gold,[.21,1.5,2.66],.34,.31,.06,1);
      }
    }
    const mesh=B.mesh();place.add(mesh);land.add(place);patches.push(place);
  }
  ['light','cove','port','palms','palms','palms','reef','reef','reef','reef'].forEach((k,i)=>island(k,519+i*31));
  const cone=new T.CylinderGeometry(.13,1.58,13,28,1,true);
  cone.translate(0,-6.5,0);cone.rotateX(-Math.PI*.5);
  const beam=new T.Mesh(cone,new T.ShaderMaterial({
    uniforms:{mood:U.mood,front:U.front,dial:U.dial},transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    vertexShader:`
      varying float rangeFade;
      varying vec3 n,eye;
      void main(){
        vec4 v=modelViewMatrix*vec4(position,1.);
        n=normalMatrix*normal;eye=-v.xyz;
        rangeFade=uv.y;gl_Position=projectionMatrix*v;
      }`,
    fragmentShader:`
      uniform vec3 mood;
      uniform vec4 front,dial;
      varying float rangeFade;
      varying vec3 n,eye;
      void main(){
        float edge=smoothstep(.04,.79,dot(normalize(n),normalize(eye)));
        float power=max(.51*front.x,.14*mood.y+.62*dial.y)*edge*smoothstep(.0,.97,rangeFade);
        gl_FragColor=vec4(1.,.79,.41,power);
      }`
  }));
  patches[0].add(beam);
  beam.position.set(-.97,8.05,-.75);beam.rotation.set(.26,0,0,'YXZ');
  // Gulls bank and the two wings beat independently of the camera.
  for(let i=0;i<8;i++){
    const gull=new T.Group();
    for(let d of [-1,1]){
      const wing=new Sea.Ink();
      wing.poly(0xfff8e6,[[0,0,.26],[.56*d,.25,.08],[1.18*d,.04,-.24],[.61*d,.13,-.29],[0,0,-.08]]);
      wing.poly(0x30405a,[[1.18*d,.04,-.24],[.81*d,.16,-.07],[.86*d,.1,-.28]]);
      gull.add(wing.mesh());
    }
    land.add(gull);terns.push(gull);
  }
  function reset(){
    coasts.reset();pod.reset();
    for(const obj of patches)obj.visible=false;
    for(const bird of terns)bird.visible=false;
    for(const bank of U.banks.value)bank.set(0,0,0,0);
  }
  function put(index,p,scale,theta=0){
    const patch=U.zone.value?coasts.get(U.zone.value,index):patches[index];
    patch.visible=true;patch.scale.setScalar(scale);patch.position.copy(p);patch.rotation.y=theta;
    const r=(index<6?6.26:4.29)*scale;
    U.banks.value[index].set(p.x,p.z,r,theta);
  }
  function lights(){
    const t=U.time.value;
    coasts.animate();
    beam.visible=U.mood.value.x<.99||U.front.value.x>.12;
    beam.rotation.y=t*.66;
    for(const {place,point,s,c} of bells){
      if(!place.visible)continue;
      place.updateMatrix();
      const p=point.clone().applyMatrix4(place.matrix);
      const flash=.77+.23*Math.cos(t*2.7),d=place.scale.x*s*flash;
      fx.dot(p,d*2.42,c,.62+.24*U.mood.value.z,1);
      fx.dot(p,d*.87,0xffea97,.88,3);
    }
  }
  function flock(i,p,size,angle){
    const b=terns[i],t=U.time.value;
    if(U.front.value.z>.75)return;
    const panic=Math.max(0,1-(t-(Sea.fright??-10))/3.2);
    p.y+=panic*Math.min(4,17*(t-(Sea.fright??-10)));p.x+=panic*Math.sin(angle)*2;
    b.visible=true;b.position.copy(p);b.scale.setScalar(size);
    b.rotation.set(.07,angle,.24*Math.sin(t*.82+i*3.1));
    b.children.forEach((v,j)=>v.rotation.z=(j?1:-1)*(.11+.58*Math.sin(t*4.4+i*2.69+panic*27.)*Math.max(panic,Math.pow(.5+.5*Math.cos(t*.98+i),2))));
  }
  // Coordinates describe gutters beyond the playable cells. Tall structures
  // sit behind the fields. Short foreground palms have an extra margin when
  // looking across the deck at a low angle.
  const horizontal=[
    [-46.7,-30.8,1.01,.26],[53.06,-23.76,1.17,-.37],
    [-54.88,-5.72,1.01,1.31],[53.48,-4.16,1.12,-.97],
    [6.8,30.26,1.05,.55],[-33.12,32.61,.91,-2.23],
    [-29.78,-34,.74,-.37],[30.91,-34.9,.92,.44],[51.21,15.46,.84,.83],[-52.6,11.31,.74,1.87]
  ];
  const handset=[
    [-21,-55.14,.91,.26],[20.56,-55.21,1,-.42],
    [26.2,-28.6,.58,-1.12],[-27.2,21.36,.62,.53],
    [25.48,29.3,.57,1.6],[-26.65,-13.6,.57,.41],
    [-26.6,-33.3,.62,-.1],[24.93,2.72,.63,.94],[14.78,51,.62,0],[-14.45,51,.57,1.24]
  ];
  function chart(portrait,elevation,yaw,spread){
    const t=U.time.value,front=Math.max(0,1/Math.tan(elevation)-.76);
    (portrait?handset:horizontal).forEach(([x,z,r,a],i)=>{
      if(z>25&&i<6)z+=front*r*6.4;
      if(!portrait&&i===0)z+=1.17*(1-Math.min(1,front));
      if(!portrait&&i===1)x+=1.54*Math.max(0,elevation-1);
      if(Math.abs(x)>21&&Math.sign(x)===Math.sign(yaw))x+=Math.sign(x)*Math.abs(yaw)*r*(3.74+front*6.36);
      const p=new V(x,0,z);
      if(spread)spread(p);
      put(i,p,r,a);
    });
    lights();
    if(spread)return;
    pod.animate(false,portrait);
    for(let i=0;i<8;i++){
      const n=i%4,side=i<4?-1:1,theta=t*.23+n*.16+side;
      const x=portrait?side*(18.88+4.4*Math.cos(theta)):side*(31.1+17.1*Math.cos(theta));
      const z=portrait?side*4+10.2*Math.sin(theta): -29.42-3.78*Math.sin(theta);
      flock(i,new V(x,3.8+.41*Math.sin(t+n)+.69*n,z+1.41*(n%2)),portrait?.27:.45+.07*(i%3),theta);
    }
  }
  function sea(world,vertical){
    const theta=vertical?Math.PI*.5:0;
    put(0,world(-38,0,84),1.54,theta+2.6);
    put(1,world(35,0,88),1.98,theta-2.85);
    put(2,world(31,0,-28),1.43,theta-.84);
    put(3,world(-19,0,-29),1.17,theta+.63);
    put(4,world(48,0,53),1.33,theta-1.42);
    put(5,world(-47,0,14),1.1,theta+.89);
    put(6,world(-29,0,72),.83);
    put(7,world(26,0,78),.94);
    put(8,world(-32,0,-4),1.11);
    put(9,world(26,0,-19),.87);
    lights();
    for(let i=0;i<5;i++){
      const a=U.time.value*.32+i*.17;
      flock(i,world(14+13*Math.cos(a),8.52+.47*Math.sin(i+U.time.value*2),69+5.73*Math.sin(a)-i*1.12),.51,theta+a);
    }
  }
  return {reset,chart,sea};
};
