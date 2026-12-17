'use strict';
const Sea = (() => {
  const T=THREE;
  const rand=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
  const U={
    zone:{value:0},
    marks:{value:null},blank:{value:null},livery:{value:new T.Vector3()},opponent:{value:new T.Vector3(1,3,1)},
    time:{value:0},travel:{value:0},speed:{value:3.3},swell:{value:1},show:{value:new T.Vector3(1,1,1)},
    mood:{value:new T.Vector3(1,0,0)},light:{value:new T.Vector3(.13,.25,-.9)},
    // Dawn tint, lamp power, moon visibility and sun visibility.
    dial:{value:new T.Vector4(0,0,0,1)},moon:{value:new T.Vector3(.2,.15,-.97)},
    // Cover, rain, storm surge, wind. Strike holds the sea contact and light.
    front:{value:new T.Vector4()},strike:{value:new T.Vector4()},windTime:{value:0},
    flash:{value:new T.Vector4(0,0,0,0)}, heading:{value:new T.Vector3()},
    vortex:{value:new T.Vector4()},banks:{value:Array.from({length:10},()=>new T.Vector4())},
    glimmers:{value:Array.from({length:4},()=>new T.Vector4())},
    tactical:{value:new T.Vector4()},fieldVP:{value:new T.Matrix4()},fieldShape:{value:new T.Vector4()},
    sight:{value:new T.Vector2(-5,-5)},buoys:{value:Array.from({length:20},()=>new T.Vector4())},
    fleet:{value:[new T.Vector3(0,0,1),new T.Vector3(-9.7,-30.88,.8),new T.Vector3(25,-4,.874)]}
  };
  const shared=`
    uniform vec3 mood,light,moon;
    uniform vec4 dial;
    uniform vec4 flash,fieldShape,front,strike;
    uniform float time,zone;
    vec3 palette(vec3 a,vec3 b,vec3 c){return a*mood.x+b*mood.y+c*mood.z;}
    vec3 rainLight(){return palette(vec3(.49,.69,.79),vec3(.79,.456,.463),vec3(.187,.279,.507))+dial.x*vec3(.03,.13,.189);}
    vec3 horizon(){
      vec3 clear=palette(vec3(.79,.951,.956),vec3(1.,.59,.231),vec3(.17,.295,.58))+dial.x*vec3(0.,.137,.278);
      return mix(clear,rainLight()+vec3(.18,.26,.38)*strike.w,front.x);
    }
    float sat(float a){return clamp(a,0.,1.);}
  `;
  function painted(cloth){
    return new T.ShaderMaterial({
      uniforms:{...U,cloth:{value:cloth},corsair:{value:0},burnt:{value:0},recoil:{value:new T.Vector3()},fray:{value:new T.Vector3()}},side:T.DoubleSide,
      vertexShader:`
        attribute vec3 pigment;
        attribute float surface;
        uniform vec3 recoil,fray,livery,opponent;
        uniform float corsair;
        uniform float time,windTime;
        uniform vec4 front;
        varying vec3 vPaint,vN,vP,vLocal;
        varying float vKind;
        varying vec2 st;
        void main(){
          vec3 pos=position,n=normal;
          float kind=surface;
          if(surface>=40.){
            float id=floor((surface-40.)/3.);
            float arm=mod(surface-40.,3.);
            float phase=time*(1.9+.08*id)+id*2.7;
            float duck=clamp(dot(recoil,vec3(1.38)),0.,1.);
            if(arm>.5){
              float swing=sin(phase*1.72+arm*2.)*(id<.5?.046:.49);
              vec2 v=pos.yz-vec2(uv.x+.96,uv.y);
              pos.yz+=mat2(cos(swing)-1.,sin(swing),-sin(swing),cos(swing)-1.)*v;
            }
            float h=max(0.,pos.y-uv.x);
            pos.x+=h*.082*sin(phase);
            pos.z+=h*.047*cos(phase*.67);
            pos.y-=h*(.031+.025*cos(phase*2.)+.23*duck);
            kind=0.;
          }else if(surface>=21.){
            float trim=mix(livery.z,opponent.z,corsair);
            if(abs(surface-20.-trim)>.1){gl_Position=vec4(0.,0.,2.,1.);return;}
            kind=surface==22.?5.:1.;
          }else if(surface>=10.){
            int barrel=int((surface-10.)*.5);
            pos.z-=recoil[barrel];pos.y-=.14*recoil[barrel];
            kind=mod(surface,2.);
          }else if(surface>7.5){
            float a=pos.x*2.7+pos.y*.91+time*2.3+windTime*4.6;
            float w=(sin(uv.y*3.141592)*.06+smoothstep(.72,1.,1.-uv.y)*.105)*(1.+front.w*1.52);
            pos.z+=front.w*sin(uv.y*3.14159)*.22;
            pos.z+=w*sin(a);
            pos.x+=w*.41*cos(a*.82);
            n.x-=w*.82*cos(a);
            float loose=fray.x*(1.-uv.y)*(1.-uv.y);
            float flap=time*6.+windTime*5.+uv.x*21.-uv.y*8.+fray.y*2.;
            pos.z+=loose*(.67*sin(flap)+.41*sin(a));
            pos.x+=loose*(.61+.43*cos(flap*.75));
            pos.y-=loose*(.47+.31*sin(uv.x*13.+time*4.8));
            n.x+=.51*loose*cos(flap);
          }else if(surface>6.5){
            float a=time*4.74+windTime*6.2-uv.x*10.4-uv.y;
            pos.z+=uv.x*(.25*sin(a)+.11*sin(a*1.72))*(1.+.84*front.w);
            pos.y+=uv.x*(.11*cos(a*.72)-.05);
            n.x+=.51*cos(a);
          }else if(surface>6.04){
            // Only the tips of the palm fronds bend in gusts.
            float bend=front.w*uv.x*uv.x*(.5+.24*sin(time*4.1+pos.z+pos.x*.42));
            pos.x+=bend;pos.y-=.46*bend;kind=0.;
          }
          vec4 p=modelMatrix*vec4(pos,1.);
          vPaint=pigment; vN=normalize(mat3(modelMatrix)*n); vP=p.xyz;
          vLocal=position;vKind=kind;st=uv;
          gl_Position=projectionMatrix*viewMatrix*p;
        }`,
      fragmentShader:shared+`
        uniform sampler2D cloth,marks,blank;
        uniform vec3 livery,opponent;
        uniform float corsair,burnt;
        #ifdef HULL_LIGHTS
          uniform vec4 rail[4];
          uniform float wick;
        #endif
        uniform vec3 fray;
        varying vec3 vPaint,vN,vP,vLocal;
        varying float vKind;
        varying vec2 st;
        float hash(vec2 p){return fract(sin(dot(p,vec2(72.57,16.37)))*4375.3);}
        void main(){
          if(cameraPosition.y<0.&&vP.y<-.09)discard;
          vec3 v=normalize(cameraPosition-vP);
          float d=distance(cameraPosition,vP);
          vec3 n=normalize(vN);
          if(!gl_FrontFacing)n=-n;
          vec3 l=normalize(vec3(-.69,.88,.36));
          float diffuse=dot(n,l);
          float rim=1.-abs(dot(v,n));
          vec3 base=vPaint;
          float kind=floor(vKind+.5);
          float shine=0.;
          float glow=0.;
          vec3 suit=mix(livery,opponent,corsair);
          if(kind>7.5){
            vec4 tex=kind>8.5&&suit.x>.5?texture2D(blank,st):texture2D(cloth,st);
            if(tex.a<.43)discard;
            base=tex.rgb;
            float pattern=suit.x;
            if(pattern>.5){
              vec3 dye=pattern<1.5?vec3(.11,.389,.828):pattern<2.5?vec3(.063,.649,.494):
                pattern<3.5?vec3(1.,.876,.623):pattern<4.5?vec3(.167,.157,.274):vec3(.674,.153,.517);
              float woven=.238+pow(tex.r,1.52)*.917;
              base=mix(dye* woven,tex.rgb,.48*step(.28,tex.g));
              float hem=min(min(st.x,1.-st.x),min(st.y,1.-st.y));
              float gold=1.-smoothstep(.004,.01,abs(hem-.048));
              base=mix(base,pattern==3.?vec3(.768,.164,.102):vec3(.975,.762,.373),gold*.96);
              if(kind>8.5){
                vec2 emblem=(st-.5)*1.32+.5;
                vec2 tile=vec2(mod(pattern,3.),1.-floor(pattern/3.));
                float crest=texture2D(marks,(tile+clamp(emblem,.005,.995))/vec2(3.,2.)).a;
                base=mix(base,pattern==3.?vec3(.791,.127,.056):vec3(1.,.913,.597),crest);
              }
            }
            glow=smoothstep(.57,.91,base.r)*smoothstep(.48,.73,base.g)*.43*mood.z;
            if(fray.x>.001){
              // Irregular punctures, split seams and dangling scorched strips.
              float cut=fray.x,seed=fray.y;
              vec2 p=st+vec2(.014*sin(st.y*36.+seed),.019*cos(st.x*30.+seed));
              float threads=hash(vec2(floor(p.x*53.),seed));
              float zig=.022*hash(floor(p*41.)+seed)+.012*threads;
              float hole=length((p-vec2(.49+.12*cos(seed),.49+.08*sin(seed)))*vec2(1.,.89))-.219*cut;
              hole=min(hole,length((p-vec2(.22,.74))*vec2(.84,1.34))-.104*cut);
              hole=min(hole,length((p-vec2(.84,.59))*vec2(.84,1.14))-.158*cut);
              float teeth=.07+.21*threads+.28*pow(abs(sin(p.x*15.+seed)),6.);
              float split=abs(fract(p.x*5.7+.17*sin(p.y*8.+seed))-.5);
              float slash=split*.146+.093*p.y-.062*cut;
              float edge=min(min(hole,p.y-teeth*cut),slash)-zig*cut;
              if(edge<0.)discard;
              float rag=(1.-smoothstep(.0,.034,edge))*smoothstep(.0,.32,cut);
              base=mix(base,vec3(.118,.05,.041),rag*.91);
              base+=vec3(1.,.37,.04)*fray.z*rag*(.56+.61*threads);
              glow=max(glow,rag*fray.z);
            }
            float fold=cos(st.x*49.+st.y*.82)+.52*cos(st.x*15.);
            diffuse=.31+.44*diffuse+fold*.074-.245*pow(st.x,3.);
            base*=1.-.112*smoothstep(.86,1.,st.y);
          }else if(kind==7.){
            float id=suit.y;
            vec2 q=abs(st-.5);
            if(id==1.)base=min(q.x,q.y)<.105?vec3(1.,.912,.651):vec3(.842,.104,.057);
            if(id==2.)base=fract(st.x*4.+st.y*.63)<.34?vec3(.89,1.,.88):vec3(.028,.673,.557);
            if(id==3.){
              if(st.x>.67+.65*q.y)discard;
              base=q.y>.29?vec3(1.,.767,.361):vec3(.063,.328,.724);
            }
            if(id==4.)base=q.y<.238?vec3(1.,.709,.081):vec3(.26,.061,.16);
            if(id==5.)base=abs(fract(st.x*3.)-.5)+q.y*.64<.231?vec3(.61,.991,1.):vec3(.282,.057,.562);
            glow=.26;
          }else if(kind==6.){
            float seam=fract(vLocal.z*4.);
            float width=fwidth(vLocal.z)*4.;
            base*=.926+.074*hash(floor(vec2(vLocal.x*.29,vLocal.z*4.)));
            base*=1.-.25*(1.-smoothstep(.025,.025+width,seam))*(1.-smoothstep(.14,.65,width));
          }else if(kind==5.){
            shine=step(.16,diffuse)*.19+step(.61,diffuse)*.34;
            glow=.67;
          }else if(kind==3.||kind==4.){
            // Reflective glass when unlit. Each cabin pane catches the light in turn.
            base=mix(vec3(.103,.211,.365),vec3(.546,.788,.879),sat(.63*n.z+.46*v.y));
            if(kind==4.)base=mix(base,vec3(.95,.628,.221),.42);
          }else if(kind==2.)glow=1.;
          else if(kind==1.){
            glow=.22*mood.z; shine=.19*smoothstep(.52,.56,diffuse)+.28*step(.79,diffuse)+.16*pow(rim,3.);
          }
          #ifdef HULL_LIGHTS
            if(suit.z>.5&&kind==1.){
              if(suit.z==1.)base=base.r*vec3(.584,.828,.99);
              if(suit.z==2.)base=base.r*vec3(.172,.911,.69);
              if(suit.z==3.)base=base.r*vec3(1.,.803,.282);
              if(suit.z==4.)base=base.r*vec3(1.,.66,.25);
            }
            if(kind==0.&&base.r>base.b*1.35){
              if(suit.z==1.)base=base.r*vec3(.26,.39,.61);
              if(suit.z==2.)base=base.r*vec3(.19,.382,.37);
              if(suit.z==4.)base=base.r*vec3(.647,.12,.215);
            }
          #endif
          float f=.27+.43*smoothstep(-.22,.025,diffuse)+.26*smoothstep(.41,.598,diffuse);
          f+=.14*(diffuse-.28);
          if(kind==3.)f=.83; if(kind==0. && base.r>base.b*1.4 && base.r<.75)base*=.94+.08*hash(floor(vec2(vLocal.x*2.,vLocal.y*35.)));
          vec3 dark=base*vec3(.55,.565,.746)+vec3(.028,.039,.096);
          vec3 lit=base*vec3(1.09,1.04,.955)+vec3(.025,.015,.006);
          vec3 c=mix(dark,lit,f);
          c+=shine*vec3(1.,.89,.57);
          c+=pow(rim,3.)*max(.0,n.y+.16)*vec3(.12,.12,.1);
          vec3 evening=c*vec3(.947,.65,.704)+vec3(.064,.013,.056)+f*vec3(.086,.042,.0);
          vec3 night=c*vec3(.361,.415,.714)+vec3(.046,.065,.152)+vec3(.16,.29,.45)*pow(rim,2.)*sat(n.y+.2);
          float rimLight=sat(-dot(v,light)+.16)*(.078+.922*pow(rim,3.));
          vec3 morning=c*vec3(.913,.79,.905)+vec3(.024,.043,.115)+f*vec3(.079,.031,.0);
          vec3 tint=mix(vec3(1.,.352,.058),vec3(.95,.643,.663),dial.x);
          night+=vec3(.058,.096,.15)*sat(dot(n,moon))*(.29+rim)*dial.z;
          c=palette(c,evening,night)+dial.x*(morning-evening);
          c+=mood.y*tint*(.46*rimLight+.136*sat(dot(n,light)))*(.69+.31*dial.w)*(1.-.78*front.x);
          if(front.x>0.){
            float wet=front.y*(.14+.86*smoothstep(.22,.96,n.y));
            vec3 cool=c*vec3(.59,.72,.90)+vec3(.022,.035,.086);
            c=mix(c,cool,front.x*(1.-.44*mood.z));
            c+=vec3(.14,.28,.40)*wet*(.21+.53*pow(rim,2.)+.82*shine);
            vec3 skyBolt=normalize(strike.xyz+vec3(0.,29.,0.)-vP);
            c+=vec3(.47,.67,1.)*strike.w*(.14+.46*max(dot(skyBolt,n),0.)+.34*rim*rim);
          }
          c=mix(c,min(vec3(1.3),base*(1.09+.16*mood.z)+vec3(.043)),glow);
          if(corsair>.5 && kind==2.)c=mix(c,vec3(.33,.93,1.),.86);
          if(corsair>.5 && kind<.5)c*=vec3(.62,.85,1.14);
          float lamps=dial.y;
          vec3 flame=mix(vec3(1.,.408,.065),vec3(.078,.74,1.),corsair);
          #ifdef HULL_LIGHTS
            lamps*=wick;
            if(lamps>.001){
              vec3 local=vec3(vLocal.xy,abs(vLocal.z));
              float bounce=0.;
              for(int i=0;i<4;i++){
                vec3 delta=local-rail[i].xyz;
                float reach=rail[i].w*5.45;
                bounce+=reach*reach/(.52+dot(delta,delta));
              }
              c+=flame*lamps*bounce*(.421+.061*sin(time*4.+vLocal.x));
            }
          #endif
          if(kind==3.||kind==4.){
            float lit=smoothstep(.15,.83,lamps+.149*sin(vLocal.x*2.7+vLocal.y*.7));
            float flutter=.915+.045*sin(time*3.86+vLocal.x*2.)+.038*sin(time*8.21+vLocal.z);
            vec3 amber=kind==4.?vec3(1.25,1.046,.564):vec3(1.23,.737,.2);
            c=mix(c,mix(amber,vec3(.318,1.04,1.24),corsair)*flutter,lit);
          }
          c+=vec3(1.,.51,.126)*flash.w*exp(-.099*dot(vP-flash.xyz,vP-flash.xyz))*(.47+.57*abs(dot(n,v)));
          if(burnt>.5){
            float ash=dot(c,vec3(.31,.53,.16));
            c=mix(c,vec3(.145,.097,.097)+ash*vec3(.48,.53,.62),.56);
            if(kind==2.)c=mix(c,vec3(.49,.217,.092),.7);
          }
          if(fieldShape.w>.5)d*=.22;
          c=mix(c,horizon()*.84,front.y*(1.-fieldShape.w)*smoothstep(30.,148.,d)*.74);
          float haze=smoothstep(68.,226.,d);
          c=mix(c,horizon(),(corsair>.5?.34:.81)*haze*(1.-.66*front.y));
          float edge=1.-smoothstep(65.,126.,d);
          gl_FragColor=vec4(c,edge);
        }`
    });
  }
  const metal=painted(null);
  const geos=new Map(), tint=new T.Color(),temp=new T.Vector3(),m=new T.Matrix4(),q=new T.Quaternion(),nm=new T.Matrix3();
  const V=T.Vector3, up=new V(0,1,0), identity=new T.Quaternion(),one=new V(1,1,1);
  const cache=(name,fn)=>{if(!geos.has(name))geos.set(name,fn());return geos.get(name);};
  class Ink {
    constructor(){this.p=[];this.n=[];this.c=[];this.k=[];this.uv=[];this.ix=[];}
    push(g,col,kind=0,p=[0,0,0],scale=one,rot=identity){
      const offset=this.p.length/3, a=g.attributes;
      tint.set(col).convertLinearToSRGB();
      m.compose(new V(...p),rot,scale);nm.getNormalMatrix(m);
      for(let i=0;i<a.position.count;i++){
        temp.fromBufferAttribute(a.position,i).applyMatrix4(m);
        this.p.push(temp.x,temp.y,temp.z);
        temp.fromBufferAttribute(a.normal,i).applyNormalMatrix(nm);
        this.n.push(temp.x,temp.y,temp.z);
        this.c.push(tint.r,tint.g,tint.b);
        this.k.push(kind);
        if(a.uv)this.uv.push(a.uv.getX(i),a.uv.getY(i));else this.uv.push(0,0);
      }
      if(g.index) for(const t of g.index.array)this.ix.push(offset+t);
      else for(let j=0;j<a.position.count;j++)this.ix.push(offset+j);
    }
    build(c,points,indices,k=0,uv=null,flat=false) {
      let g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3));
      g.setIndex(indices);
      if(uv)g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
      if(flat)g=g.toNonIndexed();
      g.computeVertexNormals();this.push(g,c,k);g.dispose();
    }
    ribbon(c,pts,k=0,flat=false){
      const f=[],uv=[];
      for(let j=0;j<pts.length;j+=2){
        if(j>0)f.push(j-2,j,j-1,j-1,j,j+1);
        uv.push(j/(pts.length-2),0,j/(pts.length-2),1);
      }
      this.build(c,pts,f,k,uv,flat);
    }
    poly(c,points,k=0) {
      const f=[];for(let i=1;i<points.length-1;i++)f.push(0,i,i+1);
      this.build(c,points,f,k);
    }
    box(c,p,l,h,w,k=0,angles=[0,0,0]){
      this.push(cache('box',()=>new T.BoxGeometry()),c,k,p,new V(l,h,w),q.setFromEuler(new T.Euler(...angles)));
    }
    orb(c,p,r,h=r,w=r,k=0,n=12){
      this.push(cache('b'+n,()=>new T.SphereGeometry(1,n,Math.ceil(n*.68))),c,k,p,new V(r,h,w));
    }
    rock(c,p,x,y,z,k=0,angles=[0,0,0]){
      this.push(cache('rock',()=>new T.DodecahedronGeometry(1)),c,k,p,new V(x,y,z),q.setFromEuler(new T.Euler(...angles)));
    }
    rod(c,p1,p2,r,r2=r,k=0,n=8){
      const end=new V(...p2),dir=end.sub(new V(...p1)),h=dir.length();
      if(h<.00001)return;
      const ratio=Number((r2/r).toFixed(3)),mid=p1.map((x,i)=>(p2[i]+x)/2);
      this.push(cache('tube'+n+'_'+ratio,()=>new T.CylinderGeometry(ratio,1,1,n)),c,k,mid,new V(r,h,r),q.setFromUnitVectors(up,dir.normalize()));
    }
    ring(c,p,r,s,k=0,angle=[0,0,0],n=24){
      const factor=Number((s/r).toFixed(3));
      this.push(cache('ring'+n+'_'+factor,()=>new T.TorusGeometry(1,factor,6,n)),c,k,p,new V(r,r,r),q.setFromEuler(new T.Euler(...angle)));
    }
    // Sweep a continuously tapered cross section along a hand-drawn curve.
    curl(c,points,r,k=0,n=7,segments=16){
      const curve=new T.CatmullRomCurve3(points.map(p=>new V(...p)));
      const g=new T.TubeGeometry(curve,segments,1,n,false);
      const a=g.attributes.position;
      for(let j=0;j<=segments;j++){
        const f=j/segments,center=curve.getPointAt(f);
        const t=Array.isArray(r)?f*(r.length-1):0,idx=Math.floor(t);
        const radius=Array.isArray(r)?T.MathUtils.lerp(r[idx],r[Math.min(idx+1,r.length-1)],t-idx):r;
        for(let i=0;i<=n;i++){
          const index=j*(n+1)+i;
          temp.fromBufferAttribute(a,index).sub(center).multiplyScalar(radius).add(center);
          a.setXYZ(index,temp.x,temp.y,temp.z);
        }
      }
      this.push(g,c,k);g.dispose();
    }
    gem(c,p,r,h,k=5){
      const top=[p[0],p[1]+h,p[2]],bot=[p[0],p[1]-h,p[2]];
      this.rod(c,bot,p,.002,r,k,6);this.rod(c,p,top,r,.002,k,6);
    }
    mesh(mat=metal) {
      const g=new T.BufferGeometry();
      for(const [name,arr,size] of [['position',this.p,3],['normal',this.n,3],['pigment',this.c,3],['surface',this.k,1],['uv',this.uv,2]])
        g.setAttribute(name,new T.Float32BufferAttribute(arr,size));
      g.setIndex(this.ix);
      return new T.Mesh(g,mat);
    }
  }
  return {U,uniforms:U,shared,rand,Ink,painted};
})();
