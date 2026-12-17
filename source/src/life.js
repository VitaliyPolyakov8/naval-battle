'use strict';
// Rig a small deck watch into the existing hull batch. The last two attributes
// are the floor and shoulder pivots, so the boots stay planted in rough seas.
Sea.hands=function(b,n,floor,beam){
  const skin=[0xffbf74,0xd37f44,0x965132],navy=0x17203b,scarlet=0xe42f1c,boot=0x432124,gold=0xffbb39;
  const posts=[[-3.72,1],[1.56,1],[-1.85,-1],[3.32,-1],[-.83,1],[-4.7,-1]];
  posts.slice(0,n+2).forEach(([x,dir],i)=>{
    const y=floor+.1+Math.pow(Math.abs(x)/6.7,3.4),z=dir*beam*(i===5?1.05:1.27),c=skin[i%3];
    const v=(a,h,d=0)=>[x+a,y+h,z+dir*d],id=40+3*i,start=b.k.length;
    const shirt=[0x275782,0xeee7c5,0xa43023,0x27958b][i%4];
    for(const s of [-1,1]){
      b.rod(navy,v(.1*s,.54),v(.17*s,.12),.113,.088,id,6);
      b.box(boot,v(.17*s,.082,.03),.184,.154,.28,id);
    }
    b.rod(shirt,v(0,.45),v(0,1.02),.194,.266,id,8);
    b.rod(boot,v(0,.52),v(0,.62),.223,.233,id);
    b.box(gold,v(0,.57,.225),.115,.09,.04,id);
    b.orb(c,v(0,1.23),.202,.239,.21,id,8);
    b.orb(boot,v(0,1.21,-.087),.209,.208,.185,id,7);
    for(const s of [-1,1])b.box(navy,v(s*.08,1.26,.19),.04,.046,.048,id);
    if(i===1){
      b.rod(navy,v(0,1.38),v(0,1.63),.317,.198,id,6);
      b.rod(gold,v(0,1.39),v(0,1.425),.346,.336,id,6);
      b.orb(boot,v(0,1.1,.09),.204,.166,.146,id,7);
    }else{
      b.orb(scarlet,v(0,1.403),.225,.133,.233,id,8);
      b.box(scarlet,v(.18,1.35,-.2),.36,.1,.077,id,[0,.6*dir,-.33]);
    }
    for(const s of [-1,1]){
      const arm=id+(s===1?2:1),reach=i===0||i===4&&s===1;
      const elbow=v(.31*s,.76,.156),hand=v(.18*s,reach?1.17:.81,reach?.36:.35);
      b.rod(shirt,v(.182*s,.957),elbow,.121,.092,arm,6);
      b.rod(c,elbow,hand,.083,.068,arm,6);b.orb(c,hand,.089,.092,.089,arm,6);
      if(i===0&&s===1){
        b.rod(boot,v(.08,1.243,.2),v(.07,1.26,.72),.066,.084,arm,7);
        b.rod(gold,v(.07,1.26,.7),v(.07,1.27,.85),.091,.103,arm,7);
      }
    }
    for(let j=start;j<b.k.length;j++){b.uv[j*2]=y;b.uv[j*2+1]=z;}
  });
};
Sea.wildlife=function(parent,fx){
  const T=THREE,U=Sea.U;
  function animal(whale){
    const b=new Sea.Ink(),blue=whale?0x203354:0x36688b,grey=whale?0x50687c:0x89b3bd;
    const body=whale?[[-2.25,.04,0],[-1.75,.65,.02],[-.84,.77,.1],[.3,.61,.09],[1.6,.26,0],[2.25,.12,.08]]:
      [[-1.6,.058,0],[-1.28,.086,.02],[-1.11,.26,.09],[-.69,.351,.13],[0,.32,.11],[.83,.17,.028],[1.39,.07,-.04]];
    for(let j=0;j<12;j++){
      const pts=[];
      for(const [x,r,h] of body)for(let k=j;k<=j+1;k++)pts.push([x,h+r*Math.cos(k*Math.PI/6),r*.92*Math.sin(k*Math.PI/6)]);
      b.ribbon(j>=4&&j<=7?0xe5f2e7:j===3||j===8?grey:blue,pts);
    }
    const [tail,,dy]=body.at(-1),s=whale?1.82:1;
    b.poly(blue,[[-.27,.34*s,0],[.31,.73*s,0],[.27,.43*s,0],[.58,.22*s,0]]);
    for(const side of [-1,1]){
      b.poly(blue,[[tail-.33,.02,0],[tail+.18,dy+.09,s*side*.54],[tail+.26,dy,side*.11],[tail+.18,dy,0]]);
      b.poly(blue,[[-.71,.04,.17*s*side],[-.02,-.31*s,.77*s*side],[-.31,-.08,.24*s*side]]);
      b.orb(0x12182c,whale?[-1.49,.12,.641*side]:[-1.01,.16,.265*side],.046,.044,.042,0,6);
    }
    const mesh=b.mesh();parent.add(mesh);mesh.visible=false;return mesh;
  }
  const pod=[animal(false),animal(false),animal(true)],p=new T.Vector3();
  function reset(){for(const b of pod)b.visible=false;}
  function animate(home=false,portrait=false){
    const t=U.time.value;
    pod.forEach((b,i)=>{
      const whale=i===2;
      if(whale&&home)return;
      const scale=home?.8:whale?1.81:1.09;
      const phase=(t+(whale?7:2)-i*.33)%(whale?29:13),u=phase/(whale?10:7);
      b.visible=u<=1;if(!b.visible)return;
      let x=home?5-u*16:whale?26-u*44:19-u*38,z=home?4.7+i*1.35:whale?-26.7:23.4+1.67*i;
      if(portrait){z=x;x=whale?22.18:-21-i*1.9;}
      const arc=Math.sin(phase*3.1),fade=Math.min(1,u*7,(1-u)*7);
      const h=whale?-.33+.3*Math.sin(u*3.14):-1.22+2.35*arc;
      b.position.set(x,Sea.height(x,z)+scale*(h-2.5*(1-fade)),z);
      b.scale.setScalar(scale);b.rotation.order='YXZ';
      b.rotation.y=portrait?-1.5708:0;b.rotation.z=whale?-.12*Math.cos(3.14*u):-Math.cos(3.1*phase)*.86;
      if(!fx)return;
      if(whale&&u>.34&&u<.72)for(let j=0;j<52;j++){
        const w=(phase*1.02+j/52)%1,spread=w*w*1.85;
        p.copy(b.position);p.y+=1.36+13*w*(1-w);p.x+=spread*Math.sin(j*12.7)-(portrait?0:2);p.z+=spread*Math.cos(j*12.7)-(portrait?2:0);
        fx.dot(p,.22,0xddffff,.8*Math.sin((u-.34)*8.26)*(1-w),4);
      }
      if(!whale&&Math.abs(h)<.65)for(let j=0;j<16;j++){
        p.copy(b.position);p.x+=Math.cos(j*11)*.9;p.y=Sea.height(x,z)+Math.sin(j*43)**2*.67;p.z+=Math.sin(j*11)*.9;
        fx.dot(p,.15,0xeaffff,.78*(1-Math.abs(h)/.65));
      }
    });
  }
  return {animate,reset};
};

// Short-lived models are reused for every order. Their positions derive only
// from public targets and the current camera, never from unspotted hulls.
Sea.specials=function(parent,fx){
  const T=THREE,U=Sea.U,dot=new T.Vector3(),arms=[],bird=new T.Group();
  parent.add(bird);
  const red=0xf54b22,teal=0x1870a1,amber=0xffcf4d;
  const body=new Sea.Ink();
  body.orb(red,[0,0,0],.54,.56,.96);
  body.orb(red,[0,.36,-.65],.49,.48,.48);
  body.rod(amber,[0,.3,-1],[0,.01,-1.47],.26,.051);
  for(const s of [-1,1]){
    body.orb(0xffeed1,[s*.35,.43,-.83],.136,.23,.198);
    body.orb(0x18202d,[s*.46,.46,-.9],.068);
    body.poly(teal,[[0,0,.4],[s*.38,.09,.38],[s*.32,.12,2.52]]);
    const w=new Sea.Ink();
    w.poly(red,[[0,0,0],[s*1.35,.24,-.41],[s*2,.24,.14],[s*.47,0,.68]]);
    for(let i=0;i<5;i++)w.poly(i%2?teal:amber,[[s*(.55+i*.26),.07,0],[s*(1+i*.26),.25,-.17],[s*(1.15+i*.36),.12,.87-i*.1]]);
    bird.add(w.mesh());
  }
  bird.add(body.mesh());
  const arm=new Sea.Ink();
  for(let i=0;i<18;i++){
    const at=i=>[1.26*Math.sin(i*.27)+.113*i, i*.47+Math.sin(.21*i)*1.13,0];
    const radius=i=>.76-i*.039;
    arm.rod(i<7?0x492151:0x822360,at(i),at(i+1),radius(i),radius(i+1),0,9);
    const [x,y,z]=at(i);
    for(const s of [-1,1])arm.orb(0xff9892,[x+s*radius(i)*.34,y,z+radius(i)*.82],.18*radius(i),.18*radius(i),.23*radius(i),0,6);
  }
  const template=arm.mesh();
  for(let i=0;i<5;i++){const o=template.clone();parent.add(o);arms.push(o);}
  function clear(){bird.visible=false;for(const arm of arms)arm.visible=false;}
  function kraken(p,age,scale){
    const t=Math.max(0,age+.38);
    if(t<=0||t>=2.36)return;
    arms.forEach((obj,i)=>{
      const a=i*2.514+.38,show=Math.min(1,Math.max(0,(t-i*.045)*2.77),Math.max(0,(2.21+i*.034-t)*1.43));
      obj.visible=show>.01;
      obj.position.copy(p);obj.position.y=0;
      obj.position.x+=scale*4*Math.cos(a);obj.position.z+=scale*4*Math.sin(a);
      obj.position.y=Sea.height(obj.position.x,obj.position.z)-1.9*scale;
      obj.scale.set(scale,scale*show*(1+.19*Math.sin(i*7)),scale);
      obj.rotation.order='YXZ';obj.rotation.set(.16*Math.sin(i+3*t),-a+Math.PI*.61,.29*Math.cos(i+t*4),'YXZ');
      dot.copy(obj.position);dot.y+=1.87*scale;fx.fountain(dot,t-i*.046,.46*scale);
    });
  }
  function chart(state,center){
    const t=U.time.value;
    for(const side of [0,1])if(state.fog?.[side]){
      for(let j=0;j<68;j++){
        const point=center(side,j*37%100);
        point.x+=Math.cos(t*.56+j*.24)*1.43;point.y=1.27+.92*Math.sin(j+t*.88);
        fx.dot(point,7.36,0xcacdd7,.38+.13*Math.cos(j+t),0,j*.72);
      }
    }
    const a=state.effect;if(!a)return;
    const age=(performance.now()-a.start)*.001;
    if(age<0||age>2.65)return;
    const p=center(a.side,a.k);
    if(a.p==='scout'){
      const phase=age*3.1,d=5.1+Math.max(0,age-1.42)*15;
      bird.visible=true;bird.position.copy(p);bird.position.x+=d*Math.cos(phase);bird.position.z+=d*Math.sin(phase);
      bird.position.y=5.3+.38*Math.cos(phase*3);bird.rotation.y=Math.PI-phase;
      bird.children[0].rotation.z=Math.sin(age*15)*.71;bird.children[1].rotation.z=-bird.children[0].rotation.z;
      bird.scale.setScalar(Math.min(1,(2.65-age)*3));
      p.y=.42;fx.ring(p,5.8,0xffdb56);
    }else if(a.p==='fix'){
      p.y=.52;fx.ring(p,1.93,0x71ffe4);
      for(let i=0;i<34;i++){
        const u=(i*.213+age*.88)%1;
        dot.copy(p);dot.y+=3*u;dot.x+=1.12*Math.sin(i*3.1);dot.z+=1.12*Math.cos(i*3.1);
        fx.dot(dot,.48,0x5fffc9,(1-u)*(1-age/2.65),1);
      }
    }
  }
  return {clear,chart,kraken};
};


