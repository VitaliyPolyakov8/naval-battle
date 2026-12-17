'use strict';
Sea.sky=function(world) {
  const T=THREE,U=Sea.U,R=Sea.rand(8418);
  const c=document.createElement('canvas'),W=c.width=8192,H=c.height=986,ctx=c.getContext('2d');
  function oval(x,y,w,h,t){
    ctx.fillStyle=`rgb(${t},${t},${t})`;
    ctx.beginPath();ctx.ellipse(x,y,w,h,0,0,Math.PI*2);ctx.fill();
    if(x-w<0||x+w>W){
      ctx.beginPath();ctx.ellipse(x+(x-w<0?W:-W),y,w,h,0,0,Math.PI*2);ctx.fill();
    }
  }
  function cloud(x,y,size){
    const billows=[];
    for(let i=0;i<14;i++){
      const a=i/13*2-1;
      const t=(.36+Math.sin(i/13*Math.PI)*.68)*(.64+.36*R());
      const r=size*t*.38;
      billows.push([x+a*size*.915,y-r*(.27+R()*.38),r*(.94+.23*R()),r]);
    }
    for(const [a,b,r,h] of billows)oval(a,b,r,h,102);
    for(const [a,b,r,h] of billows)oval(a-r*.06,b-h*.16,r*.945,h*.861,216);
    for(const [a,b,r,h] of billows) {
      oval(a-r*.14,b-h*.24,r*.78,h*.75,251);
      if(R()>.63)oval(a+r*.54,b-h*.57,r*.23,h*.29,253);
    }
    for(let i=0;i<7;i++){
      let k=.12+R()*.21;
      oval(x+size*(R()-.5)*1.61,y+size*(.04+R()*.058),k*size,k*size*.42,142);
    }
    oval(x,y+size*.167,size*1.17,size*.07,157);
    oval(x-size*.17,y+size*.198,size*1.16,size*.036,222);
    for(let i=0;i<4;i++)oval(x+size*(R()-.5)*2.52,y+size*(.17+R()*.15),size*(.09+R()*.38),size*.012,228);
  }
  for(let i=0;i<87;i++)cloud(R()*W,H-R()*62,48+R()*136);
  for(let i=0;i<30;i++){
    const x=i*288-123;
    cloud(x,H-(93+R()*174),101+R()*193);
  }
  for(let i=0;i<26;i++){
    const x=R()*W;cloud(x,H-434-R()*347,119+R()*328);
  }
  for(let i=0;i<112;i++){
    const x=W*R(),y=H-R()*530;
    oval(x,y,17+98*R(),.7+R()*1.23,234);
  }
  const map=new T.CanvasTexture(c);map.wrapS=T.RepeatWrapping;
  // Tileable turbulence, painted in two layers at different wind speeds.
  const N=256,noise=new Uint8Array(N*N);
  const field=Float32Array.from({length:N*N},R);
  const ease=a=>a*a*(3-2*a);
  function value(x,y,n){
    const i=Math.floor(x),j=Math.floor(y),u=ease(x-i),v=ease(y-j);
    const a=field[j*N+i],b=field[j*N+(i+1)%n];
    const c=field[(j+1)%n*N+i],d=field[(j+1)%n*N+(i+1)%n];
    return (a+(b-a)*u)*(1-v)+(c+(d-c)*u)*v;
  }
  for(let i=0;i<N*N;i++){
    const x=(i%N)/N,y=Math.floor(i/N)/N;
    let f=0,amp=.48;
    for(let n=5;n<=160;n*=2){f+=amp*value(x*n,y*n,n);amp*=.53;}
    noise[i]=Math.min(255,Math.round(255*f));
  }
  const vapor=new T.DataTexture(noise,N,N,T.RedFormat);
  vapor.wrapS=vapor.wrapT=T.RepeatWrapping;
  vapor.magFilter=T.LinearFilter;vapor.minFilter=T.LinearMipmapLinearFilter;vapor.generateMipmaps=true;vapor.needsUpdate=true;
  const mat=new T.ShaderMaterial({
    uniforms:{...U,clouds:{value:map},stormMap:{value:vapor}},depthTest:false,depthWrite:false,side:T.BackSide,
    vertexShader:`
      varying vec3 vDir;
      void main(){
        vDir=position;
        gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
        gl_Position.z=gl_Position.w;
      }`,
    fragmentShader:Sea.shared+`
      uniform sampler2D clouds,stormMap;
      uniform float windTime;
      varying vec3 vDir;
      float hash(vec2 p){return fract(sin(dot(p,vec2(17.27,65.433)))*4194.13);}
      void main(){
        vec3 d=normalize(vDir);
        float y=max(.0,d.y),theta=atan(d.x,-d.z);
        vec2 st=vec2(.526+theta/6.283185+time*.00036,y*1.552);
        float sunset=mood.y-dial.x;
        vec3 skyTop=palette(vec3(.09,.484,.879),vec3(.236,.114,.463),vec3(.016,.022,.13));
        vec3 skyMid=palette(vec3(.193,.759,.97),vec3(.97,.294,.376),vec3(.064,.103,.344));
        skyTop+=dial.x*vec3(.008,.231,.277);
        skyMid+=dial.x*vec3(-.143,.223,.384);
        vec3 col=mix(horizon(),skyMid,smoothstep(.0,.168,y));
        col=mix(col,skyTop,smoothstep(.093,.405,y));
        float r=distance(light,d),luna=distance(moon,d);
        vec3 shine=mix(vec3(1.,.992,.74)-dial.x*vec3(.0,.343,.218),vec3(1.,.68,.209),sunset);
        float solar=dial.w*exp(-r*4.6);
        float silver=dial.z*exp(-luna*7.);
        col=mix(col,shine,solar*(.36+.44*mood.y));
        col+=vec3(.27,.174,.051)*(mood.y-.8*dial.x)*exp(-y*13.)*dial.w;
        col+=vec3(.07,.198,.343)*silver;
        // Avoid a stripe of the coarsest mip where atan wraps.
        vec2 dx=dFdx(st),dy=dFdy(st);
        dx.x-=floor(dx.x+.5);dy.x-=floor(dy.x+.5);
        vec4 m=textureGrad(clouds,st,dx,dy);
        float cloud=m.a*(.934-.295*mood.z)*smoothstep(-.012,.094,y)*(1.-smoothstep(.58,.75,y));
        if(mood.z>.001){
          vec2 uv=vec2(theta,asin(clamp(d.y,-1.,1.)))*vec2(123.82,124.);
          vec2 id=floor(uv);
          float seed=hash(id);
          vec2 q=fract(uv)-.24-.52*vec2(hash(id+9.),hash(id-43.));
          float blink=.73+.27*sin(time*(1.17+seed)+seed*218.);
          float z=1.-smoothstep(.013,.16,length(q));
          if(seed>.997){
            vec2 gl=abs(q);
            z+=1.-smoothstep(.083,.454,gl.x+gl.y+68.*gl.x*gl.y);
            z+=.27*exp(-dot(gl,gl)*11.);
          }
          vec3 stars=mix(vec3(.52,.81,1.),vec3(1.,.87,.63),hash(id+17.));
          col+=stars*step(.887,seed)*blink*z*mood.z*smoothstep(.0,.085,y);
          col+=mood.z*vec3(.138,.043,.219)*(.5+.5*sin(theta*7.+y*4.))*smoothstep(.0,.31,y);
        }
        // Light up the underside of the banks of painted clouds at golden hour.
        vec3 whites=palette(vec3(1.,.978,.911),vec3(1.,.577,.357),vec3(.201,.317,.624));
        vec3 blues=palette(vec3(.42,.724,.923),vec3(.576,.173,.389),vec3(.063,.086,.291));
        whites+=dial.x*vec3(.0,.218,.323);
        blues+=dial.x*vec3(.084,.204,.242);
        vec3 puffs=mix(blues,whites,smoothstep(.306,.992,m.r));
        float low=1.-smoothstep(.04,.31,y);
        float rimLit=mood.y*(.29+.71*low)*dial.w;
        puffs+=rimLit*vec3(.32,.147,.024)+silver*vec3(.075,.186,.244);
        float edgeLight=1.-smoothstep(.0,.016,abs(m.r-.871));
        puffs+=vec3(.396,.18,.04)*mood.y*edgeLight;
        puffs=mix(puffs,shine,solar*.69);
        col=mix(col,puffs,cloud*(1.-.56*solar-.43*silver));
        if(dial.w>.001){
          float disc=.025+.018*mood.y;
          float halo=exp(-abs(r-disc)*24.);
          col+=dial.w*shine*(.132*halo+.058*exp(-r*5.));
          // Horizontal streaks of gold break up the lower limb of the setting sun.
          float ray=texture2D(stormMap,vec2(.73*d.x+.37*d.z-time*.005,y*2.43)).r;
          col+=solar*shine*mood.y*.122*smoothstep(.43,.64,ray);
          vec3 face=mix(vec3(1.,.814,.36),vec3(1.,1.,.789),mood.y);
          col=mix(col,face,(1.-smoothstep(disc-.001,disc+.001,r))*dial.w);
          col+=shine*dial.w*.073*(1.-smoothstep(.00041,.0016,abs(r-disc*1.48)));
          float arc=atan(d.y-light.y,d.x-light.x);
          col+=solar*shine*pow(abs(cos(arc*6.)),32.)*(1.-smoothstep(disc,disc*2.38,r))*.23*smoothstep(disc,disc*1.06,r);
        }
        if(dial.z>.001){
          float radius=.0354;
          vec3 ice=vec3(.53,.812,1.);
          float halo=.33*exp(-abs(luna-radius)*39.)+.115*exp(-luna*10.);
          halo+=.095*(1.-smoothstep(.00019,.0012,abs(luna-.055)));
          col+=ice*dial.z*halo;
          vec3 tangent=normalize(cross(moon,vec3(0.,1.,0.)));
          vec2 uv=vec2(dot(tangent,d),dot(cross(tangent,moon),d))/radius;
          float crater=texture2D(stormMap,.45+.173*uv).r;
          float mottled=smoothstep(.49,.54,crater)+.41*smoothstep(.56,.59,crater);
          vec3 face=vec3(.91,.995,1.)-vec3(.154,.101,.042)*mottled;
          face+=.082*uv.y+.088*smoothstep(.84,1.,length(uv));
          col=mix(col,face,dial.z*(1.-smoothstep(radius-.00085,radius+.00085,luna)));
        }
        if(front.x>.001){
          float drift=.006*time+.014*windTime;
          vec2 uv=d.xz*(.52/(.39+y));
          float high=texture2D(stormMap,uv*.76-vec2(drift,.083)).r;
          vec2 layer=uv*1.61-vec2(drift*1.93,drift*.51)+.17*high;
          float low=texture2D(stormMap,layer).r;
          float edge=texture2D(stormMap,layer+d.xz*.031).r;
          float sheet=texture2D(stormMap,vec2(d.x*3.4+d.z*1.9-y*.53-drift*2.,y*.42+.25*d.z)).r;
          float bank=low*.72+high*.41+y*.33-.27*(1.-front.x);
          float belly=smoothstep(.494,.719,bank);
          float tuft=smoothstep(.57,.593,bank)+.53*smoothstep(.694,.714,bank);
          vec3 overcast=palette(vec3(.127,.204,.347),vec3(.286,.19,.365),vec3(.062,.066,.187));
          vec3 grey=mix(rainLight(),overcast,smoothstep(.01,.43,y+.42*(high-.31)));
          grey*=1.24-.38*belly-.22*tuft;
          float rim=smoothstep(.01,.135,low-edge)*smoothstep(.48,.57,bank)*(1.-belly);
          grey+=rim*vec3(.135,.208,.271);
          vec3 breakLight=palette(vec3(.562,.877,.972),vec3(1.,.621,.37),vec3(.326,.446,.719));
          grey+=breakLight*(1.-smoothstep(.34,.586,bank))*.31;
          float curtain=front.y*(1.-smoothstep(.0,.214,y))*smoothstep(.41,.69,sheet);
          grey=mix(grey,rainLight()*.69,curtain*.78);
          grey=mix(horizon(),grey,smoothstep(.002,.077,y));
          vec3 bolt=strike.xyz-cameraPosition;
          float spread=distance(d,normalize(bolt+vec3(0.,24.,0.)));
          float core=distance(d,normalize(bolt));
          grey+=vec3(.43,.58,.79)*strike.w*(.096+1.09*exp(-spread*3.17)+.76*exp(-core*9.));
          grey+=dial.x*vec3(.06,.069,.154)*(1.-belly);
          float gap=mood.y*(1.-front.z)*(.25+.58*solar)*(1.-smoothstep(.0,.234,y));
          col=mix(col,grey,front.x*(1.-gap));
        }
        if(zone==1.)col=mix(col,vec3(.058,.49,.39)+col*.27,.73*exp(-max(0.,y)*3.1));
        if(zone==2.)col=mix(col,col*vec3(1.22,.71,.64)+vec3(.34,.058,.018),.87*exp(-max(0.,y)*2.1));
        if(zone==3.){
          float az=atan(d.x,d.z),fold=.31+.119*sin(az*6.+time*.16)+.057*sin(az*14.-time*.23);
          float rays=.71+.18*sin(az*147.+time*.67)+.09*sin(az*322.+time*.18);
          float curtain=smoothstep(fold-.045,fold+.024,y)*exp(-max(y-fold,0.)*7.);
          col+=mix(vec3(.12,1.,.68),vec3(.48,.16,1.),smoothstep(fold,fold+.18,y))*curtain*rays*(.19+.83*mood.z)*(1.-front.x*.79);
        }
        if(zone==4.)col=mix(col,vec3(.58,.42,.49)+col*.13,.47*exp(-max(0.,y)*2.));
        if(zone==5.)col+=vec3(.14,.059,.02)*exp(-max(0.,y)*3.);
        gl_FragColor=vec4(col,0.);
      }
    `
  });
  const mesh=new T.Mesh(new T.SphereGeometry(160,64,32),mat);
  mesh.frustumCulled=false;mesh.renderOrder=-100;world.add(mesh);
};
