'use strict';
// World-space artillery. Opaque fragments use the same depth buffer as hulls,
// the impact cloud and the foam rings are then blended over the spray.
Sea.artillery=function(parent){
  const T=THREE,U=Sea.U,rand=Sea.rand(9717),V=T.Vector3;
  const root=new T.Group();parent.add(root);
  const N=4800,geometry=new T.BufferGeometry(),params=[];
  for(const [name,n] of [['position',3],['pigment',3],['spark',4]]){
    const attr=new T.BufferAttribute(new Float32Array(N*n),n).setUsage(T.DynamicDrawUsage);
    params.push(attr);geometry.setAttribute(name,attr);
  }
  const [pos,color,spark]=params;
  const shader=new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{...U,viewScale:{value:1}},
    // The ink pass reads target alpha as a mask. Smoke and spray cover
    // the underlying outline in the same proportion as the underlying RGB.
    blending:T.CustomBlending,blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor,
    blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneMinusSrcAlphaFactor,
    vertexShader:`
      uniform float viewScale;
      attribute vec3 pigment;
      attribute vec4 spark;
      varying vec3 dye;
      varying vec3 data;
      void main(){
        vec4 mv=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*mv;
        gl_PointSize=clamp(spark.x*viewScale/max(1.,-mv.z),1.,448.);
        dye=pigment;data=spark.yzw;
      }`,
    fragmentShader:`
      varying vec3 dye,data;
      uniform float time;
      float hash(vec2 p){return fract(sin(dot(p,vec2(71.89,37.22)))*43754.52);}
      float n(vec2 p){
        vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
      }
      void main(){
        vec2 z=gl_PointCoord*2.-1.;
        float r=length(z),alpha=data.x;
        vec3 c=dye;
        if(data.y<.5){
          vec2 b=z*3.1+data.z*576.;
          float v=n(b+vec2(.1,time*.58))*.68+.32*n(b*2.7+time*.65);
          r+=.56*(v-.5);
          alpha*=1.-smoothstep(.38,1.,r);
          c*=.93+.26*v-.21*z.y;
        }else if(data.y<1.5){
          alpha*=(1.-smoothstep(.12,1.,r))*exp(-r*1.98);
          c+=vec3(.32,.33,.15)*(1.-smoothstep(.0,.5,r));
        }else if(data.y<2.5){
          alpha*=1.-smoothstep(.37,.95,r);c+=.23*(1.-r);
        }else if(data.y<3.5){
          alpha*=1.-smoothstep(.38,.96,abs(z.x)+abs(z.y)+abs(z.x*z.y)*8.);
        }else{
          float border=smoothstep(.57,.98,r);
          alpha*=1.-border;
          c+=.17*(1.-r)-.13*z.y+.34*(1.-smoothstep(.1,.45,length(z+vec2(.21,.32))));
        }
        if(alpha<.009)discard;
        gl_FragColor=vec4(c,alpha);
      }`
  });
  const points=new T.Points(geometry,shader);points.frustumCulled=false;root.add(points);
  points.onBeforeRender=(renderer,s,c)=>{shader.uniforms.viewScale.value=(renderer.getRenderTarget()?.height||renderer.domElement.height)*c.projectionMatrix.elements[5]*.5;};
  const chips=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),480);
  const drops=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial(),640);
  const flag=new T.BufferGeometry();
  flag.setAttribute('position',new T.Float32BufferAttribute([
    -.53,0,-.46, -.39,.24,.37, .1,-.09,.49, .04,.02,-.5,
    .65,.13,-.39,.31,-.02,.16,.51,.06,.37],3));
  flag.setIndex([0,1,2,2,3,0,3,2,5,5,4,3,2,6,5]);
  const tatters=new T.InstancedMesh(flag,new T.MeshBasicMaterial({side:T.DoubleSide}),100);
  const core=new T.ShaderMaterial({
    uniforms:{time:U.time},
    vertexShader:`varying vec3 dir,spin;
      void main(){dir=normalMatrix*normal;spin=normal;
      gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 dir,spin;
      uniform float time;
      void main(){vec3 n=normalize(dir);float facing=clamp(n.z,0.,1.);
        float s=sin(time*6.),k=cos(time*6.);
        vec3 uv=spin;uv.yz=mat2(s,k,-k,s)*uv.yz;
        float fleck=fract(sin(dot(floor(uv*31.),vec3(41.8,53.79,22.37)))*1545.23);
        float metal=pow(max(0.,dot(n,normalize(vec3(-.43,.68,.94)))),17.);
        vec3 c=mix(vec3(.06,.046,.09),vec3(.29,.343,.412),smoothstep(.0,.48,n.y));
        c+=vec3(.63,.62,.48)*metal+.065*fleck;
        c+=vec3(.053,.21,.23)*pow(max(0.,-n.y),3.);
        c+=vec3(1.,.51,.1)*pow(1.-facing,2.4);
        c*=1.-.19*(1.-smoothstep(.007,.032,abs(dot(uv,normalize(vec3(.6,.81,0.))))));
        gl_FragColor=vec4(c,1.);}`
  });
  const balls=new T.InstancedMesh(new T.SphereGeometry(1,48,32),core,8);
  const rings=new T.InstancedMesh(new T.RingGeometry(.87,1,80),new T.MeshBasicMaterial({side:T.DoubleSide,transparent:true,opacity:.73,depthWrite:false}),16);
  const batches=[chips,drops,balls,rings,tatters];
  for(const obj of batches){
    root.add(obj);obj.frustumCulled=false;obj.instanceMatrix.setUsage(T.DynamicDrawUsage);
  }
  const particles=Array.from({length:400},(_,i)=>[rand()*6.28318,rand(),rand(),rand(),rand(),rand()]);
  const dummy=new T.Object3D(),tint=new T.Color(),up=new V(0,1,0),vel=new V();
  let count=0,time=0;
  function put(mesh,p,w,h,d,c,rot){
    if(mesh.count>=mesh.instanceMatrix.count)return;
    const i=mesh.count++;
    dummy.position.copy(p);dummy.scale.set(w,h,d);
    if(rot?.isVector3)dummy.quaternion.setFromUnitVectors(up,rot.normalize());
    else dummy.rotation.set(...(rot||[0,0,0]));
    dummy.updateMatrix();
    mesh.setMatrixAt(i,dummy.matrix);
    mesh.setColorAt(i,tint.set(c).convertLinearToSRGB());
  }
  function dot(p,r,c,a,k=2,j=0){
    if(count>=N||a<.006||r<.001)return;
    pos.setXYZ(count,p.x,p.y,p.z);
    tint.set(c).convertLinearToSRGB();
    color.setXYZ(count,tint.r,tint.g,tint.b);
    spark.setXYZW(count++,r,Math.min(1,a),k,j);
  }
  function flash(p,power){
    const v=U.flash.value;if(power>v.w)v.set(p.x,p.y,p.z,power);
    dot(p,7.8*power,0xff842a,.72,1);
    dot(p,3.8*power,0xffd933,.94,1);
  }
  function rise(p,q,s,a,l=0){
    const [angle,x,y,z,w]=particles[q];
    const d=(.18+x*.82)*s*(.34+a*.77);
    const drift=U.front.value.w*a*a*s;
    return new V(p.x+Math.cos(angle)*d+a*l+3.45*drift,p.y+(.16+a)*s*(.53+y),p.z+Math.sin(angle)*d+.87*drift);
  }
  function fire(p,s,seed,smoke=1){
    const phase=time+seed*.37;
    for(let i=0;i<13;i++){
      const a=(phase*.46+i*.077+particles[i][3]*.16)%1;
      const q=rise(p,i,s*.69,a,s*.9);
      q.y+=s*(.98+2.38*a);
      dot(q,s*(1.12+2.1*a),a<.19?0x3b2425:0x393847,(1-a)*.69*smoke,0,i+.1);
    }
    const flicker=.88+.16*Math.sin(phase*17);
    dot(p,4.23*s*flicker,0xff6623,.91,1);
    for(let i=0;i<30;i++){
      const a=(phase*1.29+i*.23+particles[i][3])%1;
      const q=rise(p,i,s*.47,a,s*.24);
      q.y+=s*a*(.64+.56*particles[i][2]);
      dot(q,s*(1.-a*.68),a<.32?0xffef76:a<.61?0xff9419:0xe93811,.94*(1.-a*a),0,i+.3);
      if(i<11){
        q.y+=s*(.52+1.24*a);q.x+=s*.51*Math.sin(phase*4+i);
        dot(q,.084*s,0xffdf67,1.-a);
      }
    }
  }
  function ring(p,r,color){
    put(rings,p,r,r,1,color,[-Math.PI/2,0,0]);
  }
  function fountain(p,t,s=1,ripples=true){
    if(t<0||t>1.92)return;
    const fade=Math.min(1,Math.max(0,1.64-t));
    if(ripples)for(let j=0;j<3;j++){
      const r=(.68+3.99*t)*s*(1.-j*.27);
      ring(new V(p.x,p.y+.13+Math.sin(t*7+j)*.069,p.z),r,j===0?0x8bf8ff:0xf1fffc);
    }
    // Break the jets into foam beads along short sections of the same
    // ballistic curve. Rounded spray blends back into the water without
    // putting a heavy ink outline around every tiny droplet.
    for(let i=0;i<208;i++){
      const [a,x,y,z,w,u]=particles[i];
      const life=t-u*.082;
      if(life<0)continue;
      const speed=.49+7.13*x,v=6.9+10.14*z-3.1*x;
      const h=v*life-13.84*life*life;
      if(h<0)continue;
      const dx=Math.cos(a)*speed*s,dz=Math.sin(a)*speed*s;
      const jet=i<32;
      const size=s*(jet?.26+.22*w:.052+.117*w);
      const steps=jet?10:3;
      for(let j=steps-1;j>=0;j--){
        const frac=j/steps,l=life-j*(jet?.016:.0042)*(.6+y);
        if(l<0)continue;
        const q=new V(p.x+dx*l+U.front.value.w*l*l*s*1.84,p.y+s*l*(v-13.84*l),p.z+dz*l);
        const scatter=fade*(1-frac*.86)*(jet?Math.max(.09,1-t*1.24):1);
        if(jet)dot(q,size*(1.35+frac),0x6ae9fc,scatter*.65,0,i+j);
        dot(q,size*(1-frac*.44),j===0||i%3?0xe9ffff:0x7adffa,scatter,4);
        if(j===0&&i%7===0)dot(q,size*2.7,0xd8ffff,scatter*.94,3);
      }
    }
    for(let i=0;i<59;i++){
      const [a,x,y,z,w]=particles[i];
      const dt=t-x*.142;
      if(dt<=0)continue;
      const h=(8.68+y*4.52)*dt-12.47*dt*dt;
      if(h<-.42)continue;
      const radius=.37+dt*(z*2.51+.31);
      const q=new V(p.x+s*radius*Math.cos(a),p.y+h*s,p.z+s*radius*Math.sin(a));
      dot(q,(.83+w*1.17)*s,i%2?0xcffaff:0x63dff6,fade*.83,0,i);
    }
  }
  function powder(p,dir,t,s){
    if(t<0||t>1.25)return;
    const u=Math.max(0,1-t*3.37),q=p.clone().addScaledVector(dir,.48*s);
    if(u>0){
      flash(q,s*1.28*u);
      dot(q,s*1.6*u,0xffed96,1,0,1);dot(q,s*5.42*u,0xffdf87,1,3);
      for(let i=0;i<30;i++){
        const [a,x,y,z]=particles[i];
        const d=(.5+t*9)*x*s;
        const tip=q.clone().addScaledVector(dir,s*(.42+1.5*x+11.8*t*y));
        tip.x+=d*Math.cos(a);tip.z+=d*Math.sin(a);tip.y+=d*(z-.5);
        dot(tip,(.062+.119*y)*s,i%3?0xffb539:0xfffa9f,u);
        if(i<11)dot(tip,(.68+.72*z)*s,x>.5?0xff6a13:0xffce44,u*u,0,i);
      }
    }
    for(let i=0;i<17;i++){
      const [a,x,y,z]=particles[i];
      const offset=rise(p,i,1.09*s,t,.88*s).addScaledVector(dir,s*(.42+.4*x+3.8*Math.sqrt(t)*y));
      dot(offset,(.9+2.14*t)*s,t<.064?0xffbe61:i%2?0xe6d4ba:0xa99c92,.74*(1.-t*.8),0,i);
      if(t<.31)dot(offset.addScaledVector(dir,z*t*13*s),.153*s,0xffc731,1-t*3);
    }
  }
  function burst(p,t,s){
    if(t<0||t>2.42)return;
    const fade=Math.max(0,1-t*.58);
    if(t<.76)flash(p,2.1*s*(1.-t/.76));
    for(let j=0;j<45;j++){
      const [a,x,y,z]=particles[j];
      const r=s*(.31+2.8*x*Math.sqrt(t));
      const q=new V(p.x+r*Math.cos(a)+s*t,p.y+s*(.41+4.83*y*t),p.z+r*Math.sin(a));
      dot(q,s*(1.58+2.3*z+t),t<.12+x*.38?0xff7714:j%2?0x372d38:0x68423a,.89*fade,0,j*.9);
    }
    for(let j=0;j<32;j++){
      const [a,x,y,z]=particles[j];
      const v=rise(p,j,1.33*s,2.51*t,1.33*s);
      dot(v,s*(1.2+1.45*z),y<.45?0xff4711:0xffbe28,Math.max(0,.98-1.42*t),0,j);
    }
    for(let i=0;i<169;i++){
      const [a,x,y,z,w]=particles[i];
      const r=(2.2+x*12)*t,dy=(3.1+12*y)*t-9.83*t*t;
      const q=new V(p.x+s*r*Math.cos(a),p.y+dy*s,p.z+s*r*Math.sin(a));
      if(q.y<0)continue;
      if(i<60)put(chips,q,s*(.13+.59*w),s*.132,s*.12,i%3?0x5d271c:0xed8d36,[a*t*3,t*17,a+t*9]);
      else{
        const dir=vel.set(r*Math.cos(a),dy-9.83*t*t,r*Math.sin(a));
        put(drops,q,s*.057,s*(.115+.437*z),s*.047,i%2?0xffe252:0xff691a,dir);
        dot(q,s*.63,0xff8821,.86,1);
      }
    }
  }
  function ball(at,t,s,follow=false){
    if(t<0||t>1)return;
    for(let j=24;j>=0;j--){
      const u=t-j*(follow?.0034:.004);
      if(u<0)continue;
      const q=at(u);
      if(follow){
        const [a,x,y,z]=particles[j],fade=1.-j/25;
        q.x+=j*.018*Math.cos(a);q.y+=j*.014*(x-.57);
        dot(q,(.14+.022*j)*s,j<10?0xffa724:0xff6922,fade*.56,1);
        if(j>2){
          const swirl=time*13+a;
          q.x+=.22*Math.cos(swirl);q.y+=.22*Math.sin(swirl);
          dot(q,(.023+.026*y)*s,j<10?0xffed8a:0xff9638,fade);
          dot(q,(.28+.012*j)*s,0xff8024,.34*fade,1);
        }
      }else{
        dot(q,(.16+.021*j)*s,j>9?0xff9623:0xffd562,1.-j/25,1);
        if(j%2===0)dot(q,.077*s,0xfff3b1,1.-j/25);
      }
    }
    const p=at(t);
    dot(p,1.12*s,0xff9a27,.91,1);
    put(balls,p,.193*s,.193*s,.193*s,0x23152a);
  }
  function shatter(boat,slot,n,t,s,red,sink){
    if(t<.11||t>2.71)return;
    const rig=boat.userData.rig,j=Math.floor((slot+.5)*rig.length/n);
    for(let k=0;k<rig.length;k++){
      if(!sink&&k!==j)continue;
      const {x,root,h}=rig[k],dt=t-.13-(j===k?0:.33+.145*Math.abs(j-k));
      if(dt<=0)continue;
      const origin=new V(x,root,0).applyMatrix4(boat.matrixWorld);
      for(let i=0;i<33;i++){
        const [a,r,y,z,w,v]=particles[121+k*39+i],d=dt-w*.17;
        if(d<=0)continue;
        const rag=i<12;
        const run=rag?(1-Math.exp(-1.6*d))*(1.71+3.06*r):d*(1.9+r*5.4);
        const p=origin.clone();
        p.x+=s*(Math.cos(a)*run+(rag?d:0));
        p.z+=s*Math.sin(a)*run;
        p.y+=s*(rag?((h-root)*(.25+.55*z)+4.8*y*d-3.98*d*d+.29*Math.sin(d*8+a)):(1+7.61*z)*d-8.94*d*d);
        if(p.y<0)continue;
        if(rag){
          const l=s*(.31+.46*v);
          put(tatters,p,l,.56*l,.68*l,i===1?0xffdda0:red?(i%2?0xa32020:0xf83e22):(i%2?0x314197:0x107ad6),[d*5+a,d*4,d*6+y]);
        }else put(chips,p,(.24+.64*v)*s,.065*s,.055*s,i%2?0xf9bd76:0x7d3b1b,[d*13+a,d*7,d*15+y]);
      }
    }
  }
  function founder(p,axis,t,s,sgn,red){
    U.vortex.value.set(p.x,p.z,t,s);
    if(t<.85)return;
    // The bow hits first. The last geyser follows the lifted stern.
    for(let j=0;j<4;j++){
      const q=p.clone().add(axis(sgn*(4.32-3*j)*s,0,(j%2?1:-1)*1.32*s));
      q.y=Sea.height(q.x,q.z)+.04;
      fountain(q,(t-[1.25,1.94,2.63,3.18][j])*1.12,[.71,.92,.78,1.03][j]*s,false);
    }
    for(let i=0;i<228;i++){
      const [a,x,y,z,w,v]=particles[i];
      const life=t-1.11-x*1.83;
      if(life<=0)continue;
      const rad=s*(1.13+4.71*w+life*(.61+v*.85));
      const b=a+life*(.29+.17*v),q=p.clone().add(axis(Math.cos(b)*rad,0,Math.sin(b)*rad*.79));
      q.y=Sea.height(q.x,q.z)+.105;
      if(i<32){
        const roll=.19*Math.cos(time*2.7+a),tilt=.12*Math.sin(time*1.9+y*7);
        if(i%5===0)put(tatters,q,.79*s,.22*s,.66*s,red?0xaf261d:0x3046a3,[roll,b,tilt]);
        else put(chips,q,s*(.42+.97*y),.12*s,.22*s,i%2?0x7f3a1c:0xda8742,[roll,b,tilt]);
      }else{
        const u=(life*(1.04+v)+z)%1;
        q.y+=s*(.12+u*(1-u)*(.57+y*.84));
        dot(q,s*(.092+.321*w),i%3?0xe5fffe:0x96edff,(1-u)*.93,4);
        if(i%3===0)dot(q,s*.63,0xecffff,(1-u)*.59,3);
      }
    }
  }
  function clear(){
    time=U.time.value;count=0;
    U.flash.value.w=0;
    U.vortex.value.w=0;
    for(const obj of batches)obj.count=0;
  }
  function flush(){
    for(const a of params)a.needsUpdate=true;
    geometry.setDrawRange(0,count);
    for(const obj of batches){
      obj.visible=obj.count>0;
      if(obj.visible){obj.instanceMatrix.needsUpdate=true;obj.instanceColor.needsUpdate=true;}
    }
  }
  return {clear,flush,ball,burst,fire,fountain,powder,ring,dot,root,shatter,founder};
};
