'use strict';
Sea.effects=function(fleet,boats){
  const T=THREE,U=Sea.U,R=Sea.rand(116);
  function points(group,values,vs,fs,glowing){
    const g=new T.BufferGeometry(),seeds=[];
    for(let i=0;i<values.length;i++)seeds.push(R(),R(),R(),R());
    g.setAttribute('position',new T.Float32BufferAttribute(values.flat(),3));
    g.setAttribute('seed',new T.Float32BufferAttribute(seeds,4));
    const m=new T.ShaderMaterial({
      uniforms:{...U,scale:{value:1}},
      transparent:true,blending:glowing?T.AdditiveBlending:T.NormalBlending,depthWrite:false,
      vertexShader:Sea.shared+`
        attribute vec4 seed;
        uniform float scale,speed,travel,swell;
        varying float opacity;
        varying vec3 colorInk;
      `+vs,fragmentShader:`
        varying float opacity;
        varying vec3 colorInk;
      `+fs
    });
    const obj=new T.Points(g,m);obj.frustumCulled=false;obj.raycast=()=>{};
    obj.onBeforeRender=(renderer,scene,cam)=>{m.uniforms.scale.value=renderer.getRenderTarget().height*cam.projectionMatrix.elements[5]*.5;};
    group.add(obj);
  }
  for(let i=0;i<1;i++){
    const a=boats[i];
    const p=[];
    for(let j=0;j<24;j++)p.push([(R()-.5)*16,R()*11.3+1.93,(R()-.5)*6.3]);
    points(a,p,`
      void main(){
        vec3 u=position;
        u.y+=sin(.73*time+seed.x*101.)*.81;
        u.x+=cos(.57*time+seed.z*90.)*.92;
        vec4 mv=modelViewMatrix*vec4(u,1.);
        gl_Position=projectionMatrix*mv;
        float twinkle=smoothstep(.35,1.,cos(time*(1.+seed.z)+seed.y*276.));
        gl_PointSize=clamp(scale*(.13+.48*seed.w)*twinkle/max(.5,-mv.z),1.,43.);
        opacity=twinkle*(.62+.36*mood.z);
        colorInk=seed.y>.4?vec3(1.,.79,.215):vec3(.13,.96,1.);
      }`,`
      void main(){
        vec2 q=abs(gl_PointCoord-.5)*2.;
        float star=1.-smoothstep(.66,1.,q.x+q.y+q.x*q.y*13.);
        gl_FragColor=vec4(colorInk,opacity*(star+.19*exp(-length(q)*3.)));
      }`,true);
    const drops=[];
    for(let j=0;j<346;j++)drops.push([R(),R(),j%2?1:-1]);
    const q=U.fleet.value[i];
    const group=new T.Group();fleet.add(group);
    group.position.set(q.x,0,q.y);group.scale.setScalar(q.z);
    group.userData.boat=i;
    points(group,drops,`
      uniform vec4 waves[10];
      void main(){
        float x=.08+position.x*position.x*7.2;
        float a=fract(time*(1.15+.93*seed.y)+position.y);
        float power=smoothstep(.01,3.12,speed);
        float launch=sin(3.14159*a);
        float w=2.14*pow(max(0.,sin(3.14159*x/13.36)),.66);
        vec3 p=vec3(x-6.78+speed*a*.38,0.,(w+.19+a*seed.x*1.19)*position.z);
        vec3 u=(modelMatrix*vec4(p,1.)).xyz;
        for(int j=0;j<10;j++){
          vec4 k=waves[j];
          if(j>=7)k.w*=.77*front.z+.31*front.w;
          float phase=dot(k.xy,u.xz-vec2(travel,0.))*k.z-sqrt(9.81*k.z)*time+float(j)*2.15;
          u.y+=k.w*sin(phase)*swell;
        }
        u.y+=launch*(.21+seed.w*seed.w*.84)*power*exp(-x*.22)+.102-.22*a*a;
        vec4 mv=viewMatrix*vec4(u,1.);
        gl_Position=projectionMatrix*mv;
        gl_PointSize=clamp(scale*(.038+.133*seed.z)*(.5+launch)/max(.5,-mv.z),1.,32.);
        opacity=power*smoothstep(.02,.23,a)*(1.-smoothstep(.55,1.,a));
        colorInk=palette(vec3(.99,1.,.96),vec3(1.,.89,.688),vec3(.41,.961,1.));
      }`,`
      void main(){
        vec2 d=gl_PointCoord-.5;
        float v=length(d*vec2(1.11,.94));
        gl_FragColor=vec4(colorInk,opacity*(1.-smoothstep(.31,.5,v)));
      }`,false);
  }
  return ()=>{
    for(const obj of fleet.children){
      if(obj.userData.boat!==undefined)obj.visible=boats[obj.userData.boat].visible;
    }
  };
};
