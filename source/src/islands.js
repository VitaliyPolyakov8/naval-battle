'use strict';
Sea.archipelago=function(world){
  const T=THREE,U=Sea.U,R=Sea.rand(9417),TAU=Math.PI*2;
  const needles=new Sea.Ink(),isles=[],wheels=[];
  const place=(theta,d,y)=>[-18.7+d*Math.sin(theta),y,35.9-d*Math.cos(theta)];
  const stone=0x526088,moss=0x288e71,leaves=0x65bd64,sand=0xffdb94,limestone=0xffefb4;
  // Stagger the skyline, leaving a gap for open sea and a second gap at sunset.
  for(let i=0;i<38;i++){
    const a=TAU*(i+.79*R())/38;
    if(a>.08&&a<.32||a>.41&&a<.57)continue;
    const d=194+41*R(),r=5+23*R(),h=5+26*R();
    for(let k=0;k<6;k++){
      const p=place(a+(k-3)*r/d*.47,d+R()*12,-2.);
      const hh=h*(1.-Math.abs(k-2.5)*.24)*(.54+R()*.61);
      needles.rock(k%2===0?0x235979:0x366291,p,r*.51,hh,r*.55,0,[.1*R(),R(),(R()-.5)*.32]);
    }
  }
  world.add(needles.mesh());
  const fallMat=new T.ShaderMaterial({
    uniforms:U,transparent:true,side:T.DoubleSide,depthWrite:false,
    vertexShader:`
      varying vec2 st;
      uniform float time;
      void main(){
        st=uv;vec3 p=position;p.x+=.22*sin(time*1.6+p.y*1.17)*(1.-uv.y);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:Sea.shared+`
      varying vec2 st;
      void main(){
        float glow=fract(st.x*3.+sin(st.y*13.+time*4.)*.17);
        float stream=sin(st.x*19.+st.y*7.+time*4.);
        vec3 a=palette(vec3(.29,.83,.94),vec3(.69,.61,.92),vec3(.054,.618,.816));
        vec3 c=mix(a,vec3(.81,1.,1.),smoothstep(.72,.86,glow));
        float bottom=.045+.085*stream;
        gl_FragColor=vec4(c,smoothstep(bottom,bottom+.44,st.y)*.86);
      }`
  });
  function isle(theta,d,y,scale,style){
    const group=new T.Group(),b=new Sea.Ink(),[x,,z]=place(theta,d,y);
    group.position.set(x,y,z);group.rotation.y=-theta;
    group.scale.setScalar(scale);world.add(group);isles.push([group,y]);
    // Fractured tapered base and a fringe of irregular green terraces.
    b.rod(0x4e5279,[-.72,-9,0],[0,.14,0],.4,5.1,0,9);
    for(let k=0;k<15;k++){
      const a=k*TAU/15.0,l=1.89+5.23*R(),x=Math.cos(a)*4.34,z=3.78*Math.sin(a);
      b.rod(k%2?stone:0x74507c,[x*.63,-l,z*.62],[x,-.15,z],.085,.84+R()*.92,0,6);
      b.rock(0x467c79,[x,-.33,z],1.6,.89,1.66);
      b.rock(k%2?moss:leaves,[x,.04,z],1.71,.79,1.33);
      if(k%2===0)b.curl(moss,[[x,.31,z],[1.16*x,-1.,z*1.13],[1.1*x,-2.36-R()*2.2,z*1.06]],[.16,.16,.012]);
      if(k%4===0)b.rock(0x596089,[x*1.34,-l*1.1,z*1.25],.57,.82,.59,0,[.18,.21,.4]);
    }
    b.rock(leaves,[0,.09,0],6.1,.98,4.1);
    for(let i=0;i<10;i++){
      const x=(R()-.5)*9.1,z=-R()*4.+(i%4===0?3.:0.);
      if(z>0&&Math.abs(x)<2)continue;
      const h=1.81+R()*3.26;
      b.rod(0x794657,[x,.41,z],[x,h*.67,z],.146,.126);
      if(i%3===0){
        b.rock(0x0d7670,[x,h*.54,z],1.09,1.26,1.);
        b.rock(leaves,[x-.31,h*.62+.48,z],.94,1.,.96);
      }else{
        b.rod(moss,[x,.99,z],[x,h+.45,z],.94,.04,0,6);
        b.rod(leaves,[x,h*.51,z],[x,h+.8,z],.63,.02,0,6);
      }
    }
    if(style===1||style===2){
      const windows=(x,h,z)=>{
        b.box(0x342753,[x,h,z],.7,1.36,.25);
        b.box(0xffcf5a,[x,h+.01,z+.14],.51,1.12,.1,3);
      };
      const roof=style===1?0xc9453d:0x3945ae;
      b.rod(sand,[0,.68,0],[0,6.12,0],2.01,1.32,0,12);
      b.rod(0xaa4049,[0,3.8,0],[0,4.26,0],1.76,1.71,0,12);
      b.rod(roof,[0,5.9,0],[0,9.21,0],2.1,.099,0,10);
      b.rod(stone,[0,9.,0],[0,10.62,0],.108,.085);
      b.poly(0xf8a02c,[[0,10.61,0],[2.67,10.23,0],[0,9.71,0]]);
      windows(.14,1.89,1.91);
      if(style===1){
        const wheel=new Sea.Ink();
        for(let i=0;i<4;i++){
          let a=i*TAU/4.;
          const at=(u,v)=>[u*Math.cos(a)-v*Math.sin(a),u*Math.sin(a)+v*Math.cos(a),0];
          wheel.rod(stone,at(.2,0),at(5.,0),.128,.104);
          wheel.poly(limestone,[at(1.33,0),at(4.97,0),at(4.97,1.16),at(1.33,.58)]);
        }
        wheel.orb(0x843d46,[0,0,.08],.53);
        const fan=wheel.mesh();fan.position.set(0,5.47,2.24);group.add(fan);wheels.push(fan);
      }else{
        for(let i of [-1,1]){
          b.box(limestone,[2.32*i,2.4,.51],1.84,4.26,1.72);
          b.rod(roof,[2.32*i,4.41,.51],[2.32*i,7.63,.51],1.61,.045,0,8);
          windows(2.32*i,2.83,1.42);
        }
      }
    }else{
      b.gem(0x88f8fa,[0,4.42,0],1.16,2.12);
      b.ring(sand,[0,4.42,0],2.47,.112,1,[.19,-.29,0]);
    }
    if(style>0){
      const waterfall=new T.Mesh(new T.PlaneGeometry(1.48,14,9,16),fallMat);
      waterfall.position.set(1.34,-6.8,4.7);group.add(waterfall);
    }
    group.add(b.mesh());
  }
  isle(-.011,147,17.4,.91,2);
  isle(.894,133,19.65,1.09,1);
  isle(.737,152,24.3,.56,0);
  isle(1.754,146,21.5,1.37,2);
  isle(2.774,143,17.4,1.32,1);
  isle(2.984,141,23.1,.64,0);
  isle(4.371,162,20.5,1.26,2);
  isle(5.36,134,17.1,1.11,1);
  // A small flock with hinged wings.
  const birds=[];
  for(let j=0;j<20;j++){
    const a=[.291,.612,1.54,2.84,4.79][Math.floor(j/4)]+(j%4)*.036;
    const p=place(a,84+R()*27,15.77+3.46*R());
    const bird=new T.Group();world.add(bird);
    for(let s of [-1,1]){
      const wing=new Sea.Ink();
      wing.poly(0x36325a,[[0,0,0],[s*.69,.51,0],[s*1.22,.31,0],[s*.66,.31,0]]);
      wing.poly(0xfff0ce,[[0,.03,.021],[s*.69,.56,.021],[s*1.22,.36,.021],[s*.66,.42,.021]]);
      bird.add(wing.mesh());
    }
    bird.scale.setScalar(.43+R()*.42);bird.rotation.y=-a;birds.push([bird,p]);
  }
  return time=>{
    wheels.forEach(m=>m.rotation.z=time*.38);
    isles.forEach(([obj,y],i)=>{obj.visible=!Sea.U.zone.value;obj.position.y=y+.47*Math.sin(time*.49+i*1.157);});
    birds.forEach(([m,p],i)=>{
      m.position.set(p[0]+Math.sin(.113*time+i)*3.11,p[1]+.92*Math.cos(time*.78+i),p[2]);
      m.children.forEach((v,j)=>v.rotation.z=(j===0?-1:1)*.34*Math.sin(time*3.86+i));
    });
  };
};
