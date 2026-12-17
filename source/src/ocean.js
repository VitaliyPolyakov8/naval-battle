'use strict';
// Spatial wave field shared by the bows, spray, and the water grid.
Sea.U.waves={value:[
  [.42,16.3,.199],[-.65,10.6,.138],[1.28,7.4,.087],
  [.57,5.27,.057],[-.22,3.54,.034],[1.68,2.1,.022],[2.5,1.53,.014],
  [.66,27.8,.87],[-.57,19.1,.48],[1.73,12.9,.26]
].map(([a,k,h])=>new THREE.Vector4(Math.cos(a),Math.sin(a),6.2831853/k,h))};
// The same deep-water dispersion and amplitudes drive the mesh, the ships
// and pointer picking. Long swells are compressed at tactical scale.
Sea.waveGain=function(){
  const u=Sea.U,v=u.front.value;
  return (.77*v.z+.31*v.w)*(1-.68*u.fieldShape.value.w);
};
Sea.height=function(x,z){
  const u=Sea.U;let y=0;
  const gain=Sea.waveGain();
  x-=u.travel.value;
  for(let i=0;i<(gain>0?10:7);i++){
    const w=u.waves.value[i];
    y+=(i<7?1:gain)*w.w*Math.sin((x*w.x+z*w.y)*w.z-Math.sqrt(9.81*w.z)*u.time.value+i*2.15);
  }
  return y*u.swell.value;
};
Sea.cells=function(){
  // Periodic distances to the two closest seeds make a tile of bubble edges.
  const T=THREE,N=512,n=13,R=Sea.rand(115),seeds=[],img=new Uint8Array(N*N*4);
  for(let j=0;j<n*n;j++)seeds.push([.05+R()*.9,.05+R()*.9,R()]);
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){
    const u=x*n/N,v=y*n/N,i=Math.floor(u),j=Math.floor(v);
    let a=8,b=9,h=0;
    for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){
      const s=seeds[((j+dz+n)%n)*n+(i+dx+n)%n];
      const d=(s[0]+i+dx-u)**2+(s[1]+j+dz-v)**2;
      if(d<a){b=a;a=d;h=s[2];}else if(d<b)b=d;
    }
    const p=(y*N+x)*4;
    img[p]=Math.min(255,(Math.sqrt(b)-Math.sqrt(a))*425);
    img[p+1]=Math.min(255,Math.sqrt(a)*255);img[p+2]=h*255;img[p+3]=R()*255;
  }
  const tex=new T.DataTexture(img,N,N,T.RGBAFormat,T.UnsignedByteType);
  tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=true;
  tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=4;tex.needsUpdate=true;
  return tex;
};
Sea.makeWater=function(texture,reflectMatrix,high){
  const T=THREE,U=Sea.U;
  const shared=Sea.shared+`
    uniform vec3 fleet[3],show,heading;
    uniform vec4 tactical,buoys[20],vortex,banks[10],glimmers[4];
    uniform vec2 sight;
    uniform mat4 fieldVP;
    vec2 localXZ(vec2 p,float h){
      float a=cos(h),b=sin(h);
      return vec2(p.x*a-p.y*b,p.x*b+p.y*a);
    }
    uniform float swell,speed,travel;
    float sq(float x){return x*x;}
    varying vec3 vWorld;
    varying vec2 vSlope,vUV;
    varying float vHeight;
  `;
  const m=new T.ShaderMaterial({
    side:T.DoubleSide,
    uniforms:{...U,cell:{value:Sea.cells()},reflection:{value:texture},refM:{value:reflectMatrix},
      grid:{value:new T.Vector4()},rangeGrid:{value:new T.Vector3()},ahead:{value:new T.Vector2()}},
    vertexShader:shared+`
      uniform vec4 grid,waves[10];
      uniform vec3 rangeGrid;
      uniform vec2 ahead;
      float shock(vec2 p){
        float x=p.x+6.85;
        float z=abs(p.y)-.377*x-.62;
        float k=1.+.065*x;
        return .25*exp(-abs(x)*.080-sq(z/max(.17,k)))*smoothstep(-1.,1.,x);
      }
      void main(){
        float d=mix(rangeGrid.x,rangeGrid.y,pow(min(1.,uv.y*1.25),1.28));
        d+=rangeGrid.z*(exp2(8.*max(0.,uv.y-.8)*5.)-1.);
        float w=(d*grid.x+cameraPosition.y*grid.y)*grid.z+grid.w;
        vec2 p=cameraPosition.xz+d*ahead+(uv.x*2.-1.)*w*vec2(-ahead.y,ahead.x);
        vec2 u=p-vec2(travel,0.);
        vec3 delta=vec3(0.);
        vec2 grad=vec2(0.);
        float gain=(.77*front.z+.31*front.w)*(1.-.68*fieldShape.w);
        for(int i=0;i<10;i++){
          vec4 k=waves[i];
          if(i>=7)k.w*=gain;
          float phase=dot(k.xy,u)*k.z-sqrt(9.81*k.z)*time+float(i)*2.15;
          vec2 horizontal=k.xy*k.w*cos(phase);
          if(i<7)delta.xz+=horizontal*(1.1-.84*front.w);
          delta.y+=k.w*sin(phase);
          grad+=horizontal*k.z;
        }
        p+=delta.xz*swell;
        float y=delta.y*swell;
        vHeight=y;
        for(int i=0;i<3;i++){
          if(show[i]<.5)continue;
          vec3 b=fleet[i];
          vec2 q=localXZ(p-b.xy,heading[i])/b.z;
          float a=shock(q);
          float power=min(1.46,speed*.322);
          y+=b.z*a*power;
          grad+=power*(vec2(shock(q+vec2(.082,0.)),shock(q+vec2(0.,.082)))-a)/.082;
        }
        if(vortex.w>.01){
          float age=vortex.z;
          vec2 offset=(p-vortex.xy)/vortex.w;
          float r=length(offset);
          float swell=smoothstep(1.37,2.7,age)*(1.-smoothstep(3.21,4.72,age));
          float f=r-2.95*max(0.,age-1.42);
          y+=swell*vortex.w*(.59*exp(-f*f*.38)-.77*exp(-r*r*.073));
          grad+=swell*(.13*r*exp(-r*r*.073)-.45*f*exp(-f*f*.38))*offset/max(.01,r);
        }
        vWorld=vec3(p.x,y,p.y);
        vUV=u;vSlope=grad*swell;
        gl_Position=projectionMatrix*viewMatrix*vec4(vWorld,1.);
      }
    `,
    fragmentShader:shared+`
      uniform mat4 refM;
      uniform sampler2D reflection,cell;
      float noise(vec2 p){
        vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        return textureLod(cell,(i+f+.5)/512.,0.).a;
      }
      vec3 cells(vec2 p){return texture2D(cell,p/13.).rgb;}
      float band(float a,float b,float x){
        float s=max(.001,fwidth(x)*.62);
        return smoothstep(a-s,b+s,x);
      }
      float crossStar(vec2 p,float s){
        vec2 q=abs(p);
        return 1.-smoothstep(.56,1.,(q.x+q.y+q.x*q.y*8.)/s);
      }
      void main(){
        vec3 v=cameraPosition-vWorld;float dist=length(v);v/=dist;
        vec2 p=vWorld.xz;
        vec2 u=vUV;
        vec2 flow=vec2(time*.22,time*.13);
        float a=noise(u*.48+flow);
        float b=noise(u*.81-flow.yx);
        vec2 bend=vec2(a,b)-.5;
        float lace=noise(u*2.1+flow+bend);
        vec3 bubble=cells(u*vec2(1.62,2.42)+bend*1.81+flow*.52);
        vec3 tile=cells(u*vec2(.266,.46)+bend*.48+flow*.08);
        float deep=noise(u*.074+flow*.12);
        vec2 g=vSlope+(bend*.123+(lace-.5)*.043)*(1.+front.w*.68);
        vec3 n=normalize(vec3(-g.x,1.,-g.y));
        float angle=clamp(dot(n,v),.0,1.);
        float facing=dot(n,normalize(vec3(-.69,.75,.48)));
        float ridges=dot(g,vec2(-.89,.52));
        float crest=vHeight*(.97-.51*front.z)+ridges*(.98-.38*front.z)+.25*(a-.5)+.12*(b-.5);
        // Flat bands with a wet-brush gradient between them.
        vec3 dark=palette(vec3(.026,.265,.558),vec3(.205,.106,.342),vec3(.019,.037,.164));
        vec3 mid=palette(vec3(.026,.624,.791),vec3(.438,.239,.485),vec3(.04,.144,.364));
        vec3 bright=palette(vec3(.107,.89,.813),vec3(.845,.386,.455),vec3(.054,.377,.618));
        vec3 tips=palette(vec3(.522,.997,.889),vec3(1.,.772,.442),vec3(.24,.87,1.));
        dark+=dial.x*vec3(-.115,.066,.059);
        mid+=dial.x*vec3(-.228,.173,.153);
        bright+=dial.x*vec3(-.318,.275,.286);
        tips+=dial.x*vec3(.0,.078,.297);
        float veil=front.x*(1.-.29*mood.z);
        dark=mix(dark,vec3(.024,.068,.181),veil);
        mid=mix(mid,vec3(.021,.235,.391),veil);
        bright=mix(bright,vec3(.042,.576,.658),veil);
        tips=mix(tips,vec3(.35,.825,.881),veil);
        float broad=sat((deep-.11)*.98+.37*v.y);
        float surf=sat(.24+broad*.57+crest*.69-.33*g.y);
        vec3 col=mix(dark,mid,.29*band(.32,.43,surf)+.71*smoothstep(.04,.77,surf));
        col=mix(col,bright,.26*band(.654,.707,surf)+.48*smoothstep(.46,1.08,surf));
        float rim=1.-angle;
        vec3 farTint=palette(vec3(.154,.6,.837),vec3(1.,.454,.254),vec3(.15,.193,.426))+dial.x*vec3(-.069,.18,.38);
        farTint=mix(farTint,rainLight()*.63,front.x);
        col=mix(col,farTint,.67*pow(rim,3.));
        col=mix(col,tips,.51*band(.91,.958,surf));
        float net=(1.-band(.029,.092,tile.r))*band(.52,.67,a+.24*crest);
        float tiny=band(.725,.765,b+.161*lace+.15*tile.b);
        col+=tips*(.147*net+.042*tiny)*smoothstep(.05,.4,v.y);
        // Fringing shoals, submerged shelves and two moving lips of surf.
        float shoal=0.,breaker=0.;
        for(int i=0;i<10;i++){
          vec4 island=banks[i];
          vec2 offset=p-island.xy;
          if(island.z<.01 || dot(offset,offset)>island.z*island.z*6.25)continue;
          vec2 q=localXZ(offset,island.w);
          float r=length(q*vec2(1.,1.32))/island.z;
          float shelf=r+.28*(deep-.53)+.13*(b-.48)+.09*(lace-.5);
          shoal=max(shoal,1.-smoothstep(.92,1.93,shelf));
          float wave=shelf-.05*sin(time*1.41+r*6.+a);
          float edge=1.-smoothstep(.018,.099,abs(wave-1.026));
          float back=1.-smoothstep(.018,.064,abs(wave-1.26-.043*sin(time*2.7+a)));
          breaker=max(breaker,sat((edge+.62*back)*(.61+lace+bubble.g-.97*bubble.r)));
        }
        col=mix(col,mix(bright,tips,.51+.37*tile.b),.76*shoal);
        col+=tips*shoal*.18*net;
        col=mix(col,palette(vec3(.92,.995,1.),vec3(1.,.88,.75),vec3(.47,.956,1.)),breaker);
        if(vortex.w>.01){
          float age=vortex.z;
          vec2 q=(p-vortex.xy)/vortex.w;
          float r=length(q)+.71*(a-.5)+.28*(lace-.5);
          float theta=atan(q.y,q.x);
          float spin=.45*sin(5.*theta+r*1.52-3.1*age+2.7*a)+.31*sin(9.*theta+2.42*r-4.*age+b*3.);
          float life=smoothstep(1.42,3.1,age)*(1.-smoothstep(3.48,4.92,age));
          float line=r-3.26*(age-1.25)+spin*.56;
          float whitewater=exp(-line*line*.48)+.51*exp(-sq((line+2.04)*1.31));
          float foam=(1.-smoothstep(2.24,8.52,r))*sat(spin+.42+b*.87-.71*tile.r)*smoothstep(.55,2.52,r);
          float churn=sat(life*(whitewater*.62+foam*.85)*(.53+.56*lace-.47*bubble.r));
          col=mix(col,dark,life*exp(-r*.26));
          col=mix(col,tips,churn*.83);
          col=mix(col,palette(vec3(.83,.96,1.),vec3(1.,.839,.72),vec3(.48,.97,.99)),smoothstep(.54,.89,churn+.13*bubble.b)*.87);
        }
        // Hull shadows and a broken wake in the frame of each vessel.
        float shadow=0.,foam=0.,wash=0.,under=0.;
        vec3 wakeColor=vec3(0.);
        for(int i=0;i<3;i++){
          if(show[i]<.5)continue;
          vec3 data=fleet[i];vec2 q=localXZ(p-data.xy,heading[i])/data.z;
          float z=abs(q.y),x=q.x+6.78;
          float side=z-(.32+1.79*pow(max(.0,sin(3.14159*sat(x/13.36))),.68));
          float edge=max(side,abs(q.x)-6.65);
          float power=smoothstep(.001,3.54,speed);
          float scatter=.68*(a-.5)+.52*(lace-.5)+.6*(b-.5);
          float lead=smoothstep(-1.06,1.07,x);
          float cap=smoothstep(-.31,.2,x);
          float cut=z-.42*x-.53+scatter*(1.4+.081*max(0.,x));
          float surge=exp(-sq(cut/(.68+.053*max(.0,x)))-.082*abs(x))*lead;
          float seam=exp(-max(.0,edge+scatter)*1.57)*smoothstep(-1.52,-.72,edge);
          float back=max(0.,q.x-5.77);
          float aft=exp(-sq((q.y+scatter*1.72)/(1.74+.163*back))-.061*back)*smoothstep(3.,7.14,q.x);
          float trail=exp(-sq((z-2.-back*.24+scatter*1.6)/1.01)-back*.084)*smoothstep(3.,7.,q.x);
          float freshet=(seam*(.68+.54*power)+(1.09*surge+.72*aft+.63*trail)*power)*lead;
          foam=max(foam,freshet);
          float diffuse=sat(.61*freshet+.78*(aft+surge+.52*trail)*power);
          wash=max(wash,diffuse);
          vec3 glow=i==0?vec3(.28,1.,.959):i==1?vec3(.403,1.,.611):vec3(.795,.537,1.);
          wakeColor+=diffuse*glow;
          float shade=exp(-max(.0,edge)*.739);
          shadow=max(shadow,shade);
          under=max(under,exp(-sq(q.x/8.1)-sq((q.y+1.)/3.11)));
        }
        if(tactical.w>0.5){
          for(int i=0;i<20;i++){
            vec4 unit=buoys[i];
            if(unit.z<=.01)continue;
            vec2 rel=p-unit.xy;
            if(unit.w<0.) rel=rel.yx;
            float edge=length(vec2(max(0.,abs(rel.x)-unit.z),rel.y)) - abs(unit.w);
            under=max(under,exp(-sq((rel.x-.59)/(unit.z+.85))-sq((rel.y+.52)/(abs(unit.w)+.32))));
            shadow=max(shadow,exp(-max(0.,edge)*1.45));
            foam=max(foam,.84*exp(-abs(edge+(.5-a)*.52)*1.96));
          }
        }
        col=mix(col,dark,.72*max(shadow,under));
        vec4 mpos=refM*vec4(p.x,0.,p.y,1.);
        vec2 base=mpos.xy/max(.01,mpos.w)*.5+.5;
        vec2 perturb=(mat3(viewMatrix)*vec3(g.x,0.,g.y)).xy;
        vec2 ripple=vec2(perturb.x*.091+bend.x*.024,(g.x+g.y)*.035+bend.y*.019+vHeight*.023);
        vec2 uv=base+ripple*.83;
        vec4 ref=textureLod(reflection,clamp(uv,.001,.999),1.41);
        float reflected=ref.a*float(all(lessThan(abs(uv-.5),vec2(.5))))*step(0.,mpos.w);
        vec3 ghost=mix(dark,ref.rgb,.62);
        col=mix(col,ghost,(.19+.49*rim)*reflected);
        // Add reflected lamplight, including the halo beyond the hull's alpha mask.
        vec3 ember=max(vec3(.0),ref.rgb-vec3(.69,.44,.53)*ref.a);
        col+=ember*dial.y*step(.0,mpos.w)*(.36+.51*rim)*(.52+.83*lace);
        col+=wakeColor*(.112+.17*mood.z)*(.8+.34*b);
        // The reflection becomes a ladder of flat, warm brush strokes.
        vec3 spark=palette(vec3(1.,1.,.864),vec3(1.,.893,.534),vec3(.694,.93,1.))+vec3(0.,.039,.271)*dial.x;
        vec3 source=mix(light,moon,dial.z/max(.001,dial.w+dial.z));
        vec3 l=normalize(source+v);
        float along=max(0.,dot(normalize(v.xz),-normalize(source.xz)));
        float strength=(1.-.6*fieldShape.w)*(dial.w+dial.z)*(1.-.84*reflected)*(1.-front.x);
        float sunMask=pow(along,110.)*strength;
        float line=dot(n,l);
        float spec=band(.937,.953,line)*.45+band(.981,.989,line)*.64;
        float stroke=band(.71,.74,.58*lace+.54*noise(u*vec2(.81,3.1)+flow));
        float alt=smoothstep(.04,.25,source.y);
        float glitter=sat((spec+.37*stroke+.085)*sunMask);
        vec3 fire=mix(vec3(1.,.552,.129),vec3(1.,.624,.569),dial.x);
        vec3 glowColor=mix(fire,vec3(.34,.627,1.),dial.z);
        float rift=dot(g,vec2(-.49,.72))*.34+.32*a+.34*lace+.21*b;
        float belt=pow(along,42.)*(1.-.78*alt+.17*dial.z)*strength;
        float path=band(.48,.57,rift)+.41*stroke;
        float eve=mood.y+dial.z;
        col=mix(col,glowColor,sat(belt*eve*(.54*path+.18)));
        col=mix(col,spark,sat(glitter+path*eve*sunMask*.64));
        float dab=band(.763,.819,.57*b+.4*lace+.24*crest+.19*tile.b);
        col=mix(col,mix(tips,spark,.56),dab*.71*(1.-.78*front.x));
        // Open cells behind the leading edge and a crisp white lip.
        float mask=foam+.24*(b-.5)+.39*(lace-.5);
        float holes=band(.04,.11,bubble.r)*band(.41,.6,bubble.b);
        float white=sat(band(.45,.55,mask-.56*holes)*.84+.37*band(.88,1.14,mask));
        float fringe=(1.-band(.059,.127,bubble.r))*band(.069,.27,mask);
        white=max(white,.79*fringe);
        float lip=crest+.11*lace+front.w*(.14*bubble.g+.18*lace-.162-.095*bubble.r);
        white=max(white,band(.571,.627,lip)*(.43+.56*band(.34,.55,a)));
        float spume=front.w*band(.35,.58,lip)*(.24+.76*(1.-band(.034,.12,bubble.r)));
        white=max(white,spume*(1.-.32*fieldShape.w));
        vec3 foamLight=palette(vec3(.956,1.,.941),vec3(1.,.866,.779),vec3(.594,.963,1.));
        foamLight=mix(foamLight,vec3(.692,.897,.98),.69*front.x);
        col=mix(col,tips,sat(.21*wash+.28*band(.203,.31,mask)));
        col=mix(col,foamLight,white);
        if(glimmers[0].w!=0.){
          // Project each near rail lamp onto the water, stretching its reflection
          // toward the hull. Wave normals break the light into short dashes.
          for(int i=0;i<4;i++){
            vec4 pin=glimmers[i];
            if(pin.w==0.)continue;
            vec2 eye=cameraPosition.xz-pin.xy;
            float radius=length(eye);
            eye/=max(.01,radius);
            float reach=pin.z*radius/(cameraPosition.y+pin.z);
            vec2 q=p-pin.xy;
            float u=dot(q,eye)/max(.4,reach);
            float across=dot(q,vec2(-eye.y,eye.x))+.88*g.x+.59*(b-.5);
            float flick=band(.51,.694,.46*lace+.38*a+.39*g.y+.26*stroke);
            float dash=exp(-sq(across/(.32+.31*max(0.,u)+.28*b)))*smoothstep(.0,.41,u)*(1.-smoothstep(.81,1.58,u));
            vec3 tint=pin.w>0.?vec3(1.,.452,.064):vec3(.12,.75,1.);
            col+=tint*abs(pin.w)*dash*(.087+.91*flick+.43*stroke);
          }
        }
        // Four-pointed sparkles, anchored to the water rather than the camera.
        vec2 j=(vWorld.xz-vec2(travel*.77,0.))*vec2(.46,.51);
        vec2 cellId=floor(j);
        float k=noise(cellId);
        vec2 center=fract(j)-.26-.48*vec2(k,noise(cellId+9.));
        float twinkle=smoothstep(.67,.987,sin(k*247.+time*(1.3+1.55*k)))*(1.-front.x);
        vec2 glint=vec2(dot(center,vec2(.907,.42)),dot(center,vec2(-.42,.907)));
        glint.y*=.31+.46*sat(v.y);
        float star=crossStar(glint,.089)*twinkle*step(.62,k)*sat(2.2-dist*.034);
        col=mix(col,spark,star);
        col+=spark*twinkle*.085*exp(-length(glint)*11.);
        if(front.y>.001){
          // A sheet of short-lived rings sits on the displaced surface.
          vec2 rainCoord=p*mix(1.16,.47,fieldShape.w);
          vec2 block=floor(rainCoord);
          float seed=noise(block+93.);
          float age=fract(time*(1.63+seed*1.75)+seed*62.);
          vec2 point=fract(rainCoord)-.26-.48*vec2(seed,noise(block-11.));
          float radius=length(point),width=max(.017,fwidth(radius)*.76);
          float ring=1.-smoothstep(.0,width,abs(radius-.02-.208*age));
          float plip=1.-smoothstep(.01,.08+width,radius);
          float amount=(ring*.68+plip*(1.-smoothstep(.01,.21,age)))*(1.-age);
          col+=vec3(.36,.72,.92)*front.y*amount*(.47+.53*seed)*(1.-.59*fieldShape.w)*
            (1.-smoothstep(45.,95.,dist*(1.-fieldShape.w)));
        }
        float haze=smoothstep(52.-front.y*6.,287.-front.y*154.,dist*mix(1.,.17,fieldShape.w));
        col=mix(col,horizon()*mix(.893,1.,front.x),(.86+.14*front.x)*haze);
        if(strike.w>.001){
          vec2 ray=strike.xz-cameraPosition.xz;
          float along=clamp(dot(p-cameraPosition.xz,ray)/max(1.,dot(ray,ray)),.0,1.);
          float d=distance(p,cameraPosition.xz+ray*along);
          float glimmer=exp(-d*(.43+.58*along))*smoothstep(.15,.82,along)*(.11+stroke+.56*b);
          float shine=exp(-distance(p,strike.xz)*.214)*1.41;
          col+=strike.w*vec3(.53,.79,1.)*(glimmer+shine+.13+.19*sat(crest));
        }
        // The map looks nearly straight down. Carry the changing horizon light
        // across the outer shallows without washing out shot marks or grid lines.
        if(fieldShape.w>.001){
          float west=dot(p,vec2(-.014,-.011))+.38;
          float east=dot(p,vec2(.014,-.011))+.38;
          float ray=mix(west,east,dial.x)+.18*(deep-.5)+.095*(a-.5);
          float glaze=fieldShape.w*mood.y*(1.-.76*front.x)*smoothstep(.19,1.27,ray);
          col=mix(col,fire,glaze*(.49+.26*stroke));
          col+=glaze*(.12+.6*path)*spark*(.26+.57*stroke);
        }
        // Keep whitecaps neutral while tinting the shallows of each chart.
        float pigment=1.-smoothstep(.61,.97,min(col.r,col.g));
        if(zone==1.)col=mix(col,vec3(col.r*.57,col.g*.86+col.b*.12,col.b*.64)+.054*vec3(.23,1.,.72)*sin(p.x*.3+a*5.+time*.27),pigment);
        if(zone==2.)col=mix(col,vec3(.38*col.b+.53*col.r,.56*col.g,.67*col.b)+vec3(.32,.058,.018)*smoothstep(.54,.91,stroke)*(.61+.39*sin(p.x*.27+p.y*.47)),pigment);
        if(zone==3.)col=mix(col,vec3(.22*col.b+.95*col.r,.90*col.g+.07*col.b,1.08*col.b),pigment);
        if(zone==4.)col=mix(col,vec3(.38*col.b+col.r*.34,.68*col.g,.75*col.b+.18*col.r),pigment);
        if(zone==5.)col=mix(col,vec3(col.r+col.g*.15,col.g*.92,col.b*.92),pigment);
        // Two 10 x 10 navigation charts laid on the moving surface in world space.
        if(tactical.z>.001){
          vec2 shift=fieldShape.xy;
          bool enemy=dot(p,shift)>0.;
          vec2 uv=(p-(enemy?shift:-shift))/fieldShape.z+5.;
          vec2 g=abs(uv-5.);
          vec2 px=max(vec2(.001),fwidth(p)/fieldShape.z);
          float edge=max((g.x-5.)/px.x,(g.y-5.)/px.y);
          vec2 line=abs(fract(uv+.5)-.5)/px;
          vec2 to=abs(uv-(enemy?sight:vec2(-7.)));
          float inScope=1.-smoothstep(-2.,.0,edge);
          float ink=1.-smoothstep(.26,1.27,min(line.x,line.y));
          float tick=1.-smoothstep(1.05,2.1,length(line));
          vec3 gauge=palette(vec3(.66,.993,1.),vec3(.96,.899,1.),vec3(.31,.906,1.));
          vec3 gold=vec3(1.,.83,.412);
          float detail=1.-smoothstep(.28,.58,max(to.x,to.y));
          float locked=step(-.5,sight.x);
          float fit=1.-smoothstep(.32,.54,min(to.x,to.y));
          vec3 ocean=mix(col*vec3(.45,.617,.77),enemy?vec3(.018,.19,.342):vec3(.009,.289,.378),.39);
          ocean=mix(ocean,col,sat(.78*shadow+.36*white+.169*mood.y));
          ocean*=1.-.21*mood.z;
          float core=1.-smoothstep(.425,.49,max(to.x,to.y));
          ocean+=core*vec3(.23,.12,.02);
          ocean=mix(ocean,gauge,fit*.119*locked);
          ocean=mix(ocean,gold,detail*.36);
          vec3 region=mix(col,ocean,inScope);
          region=mix(region,gauge,(ink*.417+tick*.51)*inScope);
          float rim=1.-smoothstep(.1,1.85,abs(edge));
          float corner=step(4.52,min(g.x,g.y));
          float dash=step(.51,fract((uv.x+uv.y)*2.));
          region=mix(region,mix(gauge,gold,.58+.42*corner),rim*(.57+.24*dash+.16*corner));
          region+=vec3(.45,.85,1.)*exp(-abs(edge)*.19)*.132;
          col=mix(col,region,tactical.z);
        }
        col+=vec3(1.,.52,.092)*flash.w*exp(-distance(p,flash.xz)*.27)*(.5+b);
        gl_FragColor=vec4(col,0.);
      }
    `
  });
  const mesh=new T.Mesh(new T.PlaneGeometry(1,1,high?422:247,high?337:181),m);
  mesh.frustumCulled=false;mesh.renderOrder=1;
  mesh.fit=(cam,look,d)=>{
    const u=m.uniforms,h=cam.position.y,c=Math.hypot(look.x,look.z),s=-look.y,k=Math.tan(cam.fov*Math.PI/360);
    const close=h*(c-s*k)/(s+c*k);
    const near=Math.max(-h-1.,close-3.1-Math.max(0,close)*.31);
    const far=s>c*k?Math.min(h*(c+s*k)/(s-c*k)*1.14+8,d*2.6):d*1.99+11;
    u.ahead.value.set(look.x,look.z).normalize();
    u.grid.value.set(c,s,k*cam.aspect*1.05,3);
    u.rangeGrid.value.set(near,far,5.);
  };
  return mesh;
};
