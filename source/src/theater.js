'use strict';
Sea.theater=function(camera,target,models,canvas){
  const T=THREE,U=Sea.U,V=T.Vector3,lerp=T.MathUtils.lerp,clamp=T.MathUtils.clamp;
  const smooth=x=>(x=clamp(x,0,1),x*x*(3-2*x));
  const fleet=new T.Scene(),effects=new T.Scene(),fx=Sea.artillery(effects);
  const lagoon=Sea.lagoon(fleet,fx),specials=Sea.specials(fleet,fx);
  const hats=new Map(),templates=[models,models.map(ship=>{
    const twin=ship.clone();
    twin.traverse(part=>{
      if(!part.isMesh)return;
      const mat=part.material;
      if(!hats.has(mat)){
        const pirate=Sea.painted(mat.uniforms.cloth.value);pirate.uniforms.corsair.value=1;hats.set(mat,pirate);
      }
      part.material=hats.get(mat);
    });
    return twin;
  })];
  const pool=new Map(),cam=camera,axis=document.getElementById('bearings'),hud=document.getElementById('rangeUI');
  const label=document.getElementById('lock'),indicator=document.getElementById('cursor');
  const pickRay=new T.Raycaster();
  const inv=new T.Matrix4(),signs=[-1,1],shift=new V(),offset=new V();
  const cell=4.14,ashes=new Map(),placed=[[],[]],frames=[];
  let view='guns',state=null,action=null,t=0,k=-1,ready=false,focus=-1;
  let an=0,elev=1,zoom=1,drag=null,spin=0,tilt=0,portrait=false;
  const badges=[document.getElementById('ownScore'),document.getElementById('rivalScore')];
  const axes=[],marks=[];
  for(let side=0;side<2;side++){
    axes[side]=Array.from({length:20},(_,i)=>{
      const a=document.createElement('span');a.textContent=i<10?Fleet.letters[i]:String(i-9);
      axis.append(a);return a;
    });
    marks[side]=Array.from({length:100},(_,j)=>{
      const a=document.createElement('div');a.dataset.sector=j;a.dataset.board=side;axis.append(a);return a;
    });
  }
  // Floats with a brass cap and a coloured lens mark each corner of the ranges.
  for(let side=0;side<2;side++){
    const b=new Sea.Ink(),up=y=>[0,y,0];
    b.rod(0x372b28,up(-.71),up(.29),.215,.428);
    b.rod(0xd58a35,up(.22),up(.41),.492,.483,1);
    b.rod(0x39263a,up(.38),up(.92),.367,.229);
    b.orb(side?0x98f6ff:0xff9f44,up(1.034),.298,.327,.298,2);
    b.rod(0xffc664,up(1.29),up(1.59),.34,.014,1);
    const lamp=b.mesh();
    for(let i=0;i<4;i++){const m=lamp.clone();fleet.add(m);frames.push(m);}
  }
  function worldPoint(side,x,y){
    return new V((x-5)*cell,0,(y-5)*cell).addScaledVector(shift,side?1:-1);
  }
  function centerOf(side,j){return worldPoint(side,Fleet.col(j)+.5,Fleet.row(j)+.5);}
  function chartCam(){
    portrait=cam.aspect<=1;
    const a=cam.aspect;
    const high=view==='top';
    const elevation=clamp((portrait?(high?1.532:1.168):(high?1.523:.947))+tilt,.47,1.539);
    shift.set(portrait?0:cell*5.87,0,portrait?cell*5.986:0);
    const across=5*cell+shift.x,deep=5*cell+shift.z;
    const d=portrait?209:135;
    const gap=d-deep*Math.cos(elevation);
    const ysize=deep*Math.sin(elevation)/(portrait?.735:.619);
    const xsize=across/(a*(portrait?.84:.859));
    const fov=2*Math.atan(Math.max(xsize,ysize)*zoom/gap)*180/Math.PI;
    const eye=new V(-Math.sin(spin)*Math.cos(elevation),Math.sin(elevation),Math.cos(spin)*Math.cos(elevation));
    const point=new V(0,0,portrait?-.32:-1.62).add(offset);
    setCam(eye.multiplyScalar(d).add(point),point,fov);
    elev=elevation;
    // Keep the DOM type and the pointer ray on the same intersections as the water shader.
    for(let s=0;s<2;s++){
      for(let j=0;j<100;j++){
        const [x,y]=project(centerOf(s,j));
        place(marks[s][j],x,y);
      }
      for(let i=0;i<10;i++){
        place(axes[s][i],...project(worldPoint(s,i+.5,-.415)));
        place(axes[s][i+10],...project(worldPoint(s,-.407,i+.5)));
      }
      const [x,baseY]=project(worldPoint(s,5,portrait?-1.03:-.93));
      const edgeY=Math.min(...[.5,9.5].map(x=>project(worldPoint(s,x,-.415))[1]));
      const y=Math.min(baseY,edgeY-(portrait?.028:.019));
      badges[s].style.visibility=y<.113||x<.094||x>.906?'hidden':'';
      place(badges[s],x,y);
    }
    const p0=project(worldPoint(1,5,5)),p1=project(worldPoint(1,6,5)),p2=project(worldPoint(1,5,6));
    const dl=pt=>Math.hypot((pt[0]-p0[0])*innerWidth,(pt[1]-p0[1])*innerHeight);
    const diam=Math.min(dl(p1),dl(p2));
    axis.style.setProperty('--diameter',clamp(diam,16,130)+'px');
    ready=true;
  }
  function coordinate(e,s=1){
    const u0=e.clientX/innerWidth,v0=e.clientY/innerHeight;
    let p=locate(u0,v0);
    for(let i=0;i<(U.front.value.w>.3?4:2);i++)p=locate(u0,v0,Sea.height(p.x,p.z));
    p.addScaledVector(shift,s?-1:1);
    const u=Math.floor(p.x/cell+5),v=Math.floor(p.z/cell+5);
    return u>=0&&u<10&&v>=0&&v<10?v*10+u:-1;
  }
  function aim(next){
    const actual=state?.play&&view!=='fleet'&&!action&&(state.marks[next]===0||Voyage.area())?next:-1;
    if(k===actual)return;
    k=actual;Voyage.preview(k);
    const hot=k>=0;
    U.sight.value.set(hot?k%10+.5:-5,hot?Math.floor(k/10)+.5:-5);
    axes[1].forEach((a,i)=>a.classList.toggle('aim',hot&&(i===k%10||i===10+Math.floor(k/10))));
    indicator.hidden=!hot;label.hidden=!hot;
    canvas.classList.toggle('aim',hot);
    if(hot){
      const [x,y]=project(centerOf(1,k));
      label.textContent=Fleet.name(k);place(indicator,x,y);place(label,x,y);
    }
  }
  function fillMarks(){
    if(!state)return;
    for(let s=0;s<2;s++){
      const m=s?state.marks:state.damage;
      marks[s].forEach((b,j)=>{
        b.className='pin '+(m[j]<0?'barred':['','white','hot','wreck'][m[j]])+((s?state.recent:state.defLast)===j?' new':'');
      });
    }
  }

  function place(a,x,y){a.style.left=(x*100)+'%';a.style.top=(y*100)+'%';}
  function locate(x,y,h=0){
    const v=new V(x*2-1,1-y*2,.4).applyMatrix4(inv).sub(cam.position);
    return v.multiplyScalar((h-cam.position.y)/v.y).add(cam.position);
  }
  function project(v){
    const p=v.clone().project(cam);
    return [(p.x+1)*.5,(1-p.y)*.5];
  }
  function setCam(eye,point,fov){
    cam.fov=fov;cam.position.copy(eye);target.copy(point);cam.lookAt(target);
    cam.updateProjectionMatrix();cam.updateMatrixWorld();
    U.fieldVP.value.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);
    inv.copy(U.fieldVP.value).invert();
  }
  function hull(id,side,len,p,angle,scale,shadow=-1,opts={}){
    const name=side+'-'+len+'-'+id;
    let b=pool.get(name);
    if(!b){
      b=templates[side][len-1].clone();b.rotation.order='YXZ';
      b.children.at(-1).material=Sea.hullPaint(b,side);
      pool.set(name,b);fleet.add(b);
    }
    b.children.at(-1).material.uniforms.wick.value=opts.wick??1;
    b.visible=true;
    const c=Math.cos(angle),s=Math.sin(angle),z=5*scale;
    const level=(x,d)=>Sea.height(p.x+x*c+d*s,p.z-x*s+d*c);
    const fore=level(-z,0),aft=level(z,0),roll=level(0,scale*1.76)-level(0,-scale*1.76);
    const scaleY=opts.ht||1;
    b.scale.set(scale,scale*scaleY,scale*(opts.beam||1)*(opts.flip?-1:1));
    b.position.set(p.x,(fore+aft+level(0,0)*2)*.24+(opts.drop||0)+.051*Math.cos(1.6*t+p.x),p.z);
    const wind=U.front.value.w,limit=.108+.154*wind;
    const wave=clamp((aft-fore)*.089/scale,-limit,limit);
    // Sample the beam as well as the keel. A sloop tracks a short wave more
    // closely than a galleon, whose long keel bridges adjacent crests.
    const heel=lerp(-.123*roll,-.81*Math.atan2(roll,3.52*scale),wind);
    b.rotation.set((opts.roll||0)+(.047+.038*wind)*Math.sin(t*1.49+p.x)+heel,angle,wave+.013*Math.sin(t*1.7+p.z)+(opts.pitch||0),'YXZ');
    b.updateMatrixWorld();
    if(shadow>=0){
      U.fleet.value[shadow].set(p.x,p.z,scale);
      U.heading.value.setComponent(shadow,angle);
      U.show.value.setComponent(shadow,1);
    }
    return b;
  }
  function local(boat,x,y,z){return new V(x,y,z).applyMatrix4(boat.matrixWorld);}
  function burning(boat,hits,size){
    hits.forEach((v,i)=>{
      if(!v||i%2===1&&hits[i-1])return;
      const x=(i+.5)/hits.length*11-5.5;
      fx.fire(local(boat,x,2.54,1.41),size,i+2);
    });
  }
  function wake(boat,s){
    for(let i=0;i<100;i++){
      const u=(t*1.41+i*.38)%1,x=-6.66+(i*.649%1)*5.14;
      const z=2.23*Math.pow(Math.sin(Math.PI*(x+6.78)/13.6),.61);
      const q=local(boat,x+u*1.7,0,(z+.32+u*(.57+i%9*.128))*(i%2?1:-1));
      q.y=Sea.height(q.x,q.z)+s*(.12+Math.sin(u*Math.PI)*(.23+.093*(i%8)));
      fx.dot(q,s*(.064+.134*(i*.122%1)),0xeeffff,1.-u);
    }
    const wind=U.front.value.w;
    if(wind<.27||s<.08)return;
    const bow=local(boat,-5.7,.32,0);
    const pressure=smooth(.41+(Sea.height(bow.x,bow.z)-bow.y)/Math.max(s,.15));
    for(let i=0;i<116;i++){
      const u=(t*(1.15+.043*(i%13))+i*.38197)%1;
      const reach=(.46+.56*(i*.5157%1))*s;
      const side=i%2?1:-1;
      const p=local(boat,-6.14+u*2.7+.61*Math.sin(i),0,side*(1.1+u*1.87));
      p.x+=u*u*1.53*wind*s;
      p.y=Sea.height(p.x,p.z)+.058+4*u*(1-u)*(.19+1.52*pressure)*reach;
      fx.dot(p,(.055+.16*(i%7)/6)*s,0xd3f7ff,wind*(1-u)*(.22+.78*pressure),4);
    }
  }

  function aimLine(a,b){
    for(let i=0;i<44;i++){
      const u=(i+.016+(t*3.4%1))/44;
      const v=a.clone().lerp(b,u);v.y+=4*u*(1-u)*Math.min(18,6+a.distanceTo(b)*.132);
      const s=.076*cam.position.distanceTo(v)/135.;
      fx.dot(v,s*3,i%4===0?0xffbe41:0xfff9ba,.95);
      fx.dot(v,s*9,0xffd351,.57,1);
    }
  }
  function chartHull(a,side){
    const n=a.length,vert=Fleet.upright(a),scale=cell*n/20.43;
    const p=centerOf(side,a[0]).lerp(centerOf(side,a.at(-1)),.5);
    p.x+=vert?0:1.51*scale;p.z+=(vert?1.51*scale:0)+.17*scale;
    return {p,scale,angle:vert?-Math.PI/2:0,
      height:[0,1.61,1.09,.923,.785][n],beam:[0,1.91,1.376,1.09,.942][n]};
  }
  function battleModel(a,i,side,dive){
    const n=a.length,vert=Fleet.upright(a);
    const m=side?state.marks:state.damage;
    const dead=m[a[0]]===3;
    const shot=action&&!dive&&action.enemy===!side&&a.includes(action.result.k);
    const age=shot?clockShot()-action.flight:8;
    const sinking=dead?smooth(age/.815):0;
    const rock=shot&&age>0?.25*Math.sin(age*15)*Math.exp(-age*3.5):0;
    const {p,scale,angle,height,beam}=chartHull(a,side);
    if(dive)dive.spread(p);
    const sign=side?1:-1;
    const b=hull('chart'+side+i+(dead?'wreck':''),side,n,p,angle,scale,-1,{
      ht:height,beam,flip:vert,wick:dead?0:1,roll:sign*(.49*sinking+rock),drop:-1.61*sinking*scale,
      pitch:-.16*sinking+.19*rock
    });
    if(dead&&!b.userData.broken){
      for(const part of b.children){
        const src=part.material;
        if(part===b.children.at(-1)){src.uniforms.burnt.value=1;continue;}
        if(!ashes.has(src)){
          const mat=Sea.painted(src.uniforms.cloth.value);
          mat.uniforms.burnt.value=1;mat.uniforms.corsair.value=side;ashes.set(src,mat);
        }
        part.material=ashes.get(src);
      }
      b.userData.broken=true;
    }
    Sea.damageRig(b,a.map(x=>m[x]>=2),shot?a.indexOf(action.result.k):-1,age,dead,true);
    placed[side][i]=b;
    const size=2.24*scale*beam;
    U.buoys.value[side*10+i].set(p.x,p.z,5.63*scale,(vert?-1:1)*size);
    if(!dead){
      for(let j=0;j<n;j++)if(m[a[j]]===2)fx.fire(local(b,(j+.5-n*.5)*16.42/n,3.98,1.35),1.18+.23*scale,j,.79);
    }else{
      const hot=side?state.recent:state.defLast;
      const q=local(b,2.78,4.52,1.05);
      q.y+=.21;
      if(a.includes(hot)&&age<1.4)fx.fire(q,(.69+scale*.71)*(1-smooth(age/1.4)),i,.72);
    }
    return b;
  }
  function clockShot(){return Math.max(0,(performance.now()-action.start)*.001)*action.rate;}
  function ballistics(from,to,u){
    const p=from.clone().lerp(to,u);
    p.y+=4*u*(1-u)*Math.min(18,6+from.distanceTo(to)*.132);
    return p;
  }
  function muzzle(b,to,j){
    const right=local(b,0,0,1).sub(b.position).dot(to.clone().sub(b.position))>0?1:-1;
    return local(b,j*1.1,2.075,right*2.52);
  }
  function volley(leader){
    const a=action,s=a.result,side=a.enemy?0:1,hit=centerOf(side,s.k);
    const age=clockShot(),u=age-a.flight;
    hit.y=Sea.height(hit.x,hit.z)+(s.t===1?.06:.88);
    for(let j=-1;j<=1;j++){
      // Opponent salvos enter from a bank of fog outside the chart, never
      // from the coordinates of an undiscovered vessel.
      const source=a.enemy?
        (portrait?new V(j*1.7,4.52,51.25):new V(52.5,4.52,j*1.7)):
        muzzle(leader,hit,j);
      const row=a.order?.rows[j+1];
      const end=row?centerOf(side,row.k):hit.clone();
      end.y=hit.y;end.x+=.6*j;end.z+=.31*j;
      const start=.046*(j+1);
      const q=(age-start)/(a.flight-start+.023*(j+1));
      if(!a.enemy&&age<.67)fx.powder(source,hit.clone().sub(source).normalize(),age-start,.92);
      if(q>0&&q<1)fx.ball(v=>ballistics(source,end,v),q,2.5);
    }
    if(a.order?.p==='beast')specials.kraken(hit,u*1.7,.58);
    if(u<0)return;
    for(const row of a.order?.rows||[])if(row.k!==s.k){
      const p=centerOf(side,row.k);p.y=Sea.height(p.x,p.z)+.4;
      if(row.t>1)fx.burst(p,u*1.68,.7);else fx.fountain(p,u*1.64,.74);
    }
    if(s.t===1){fx.fountain(hit,u*1.62,.87);return;}
    fx.burst(hit,u*1.73,.65);
    fx.fountain(hit.clone().add(new V(1,-.72,.52)),u*1.66,.47);
    if(s.t===3)for(let i=0;i<s.ship.length;i++){
      const v=centerOf(side,s.ship[i]);v.y=Sea.height(v.x,v.z)+.91;
      fx.burst(v,u*1.64-.166*i,.51);
      fx.fountain(v,u*1.62-.413-.134*i,.52);
    }
  }
  function targeting(dive=null){
    if(!ready&&!dive)chartCam();
    const grid=dive?dive.grid:1;
    U.fieldShape.value.set(shift.x,shift.z,cell,grid);
    U.tactical.value.set(0,0,grid,1);U.swell.value=.735;U.speed.value=.29;
    lagoon.chart(portrait,elev,spin,dive?.spread);
    for(let i=0;i<8;i++){
      const obj=frames[i],p=worldPoint(i>>2,i&1?10:0,i&2?10:0);
      if(dive)dive.spread(p);
      obj.visible=true;obj.position.set(p.x,Sea.height(p.x,p.z)+.033,p.z);
      obj.rotation.z=.093*Math.sin(t*1.8+i);
      fx.dot(new V(p.x,obj.position.y+1.05,p.z),2.29,i>3?0x61dfff:0xff923a,.63,1);
    }
    for(const v of U.buoys.value)v.set(0,0,0,0);
    const groups=[state.own,state.revealed];
    for(let s=0;s<2;s++){
      placed[s].length=0;
      groups[s].forEach((a,i)=>{if(s||i!==dive?.index)battleModel(a,i,s,dive);});
    }
    for(let j=0;j<100;j++)if(state.marks[j]===2){
      const p=centerOf(1,j);if(dive)dive.spread(p);
      p.y=Sea.height(p.x,p.z)+.15;fx.fire(p,1.21,j,.65);
    }
    if(dive)return;
    specials.chart(state,centerOf);
    const lead=state.own.findIndex(a=>state.damage[a[0]]!==3);
    const attacker=placed[0][Math.max(lead,0)];
    if(action)volley(attacker);
    else if(k>=0){
      const end=centerOf(1,k);
      aimLine(muzzle(attacker,end,0),end);
    }
  }
  function gridPose(a){
    return new V((Fleet.col(a[0])+Fleet.col(a.at(-1))-9)*2.09,0,(Fleet.row(a[0])+Fleet.row(a.at(-1))-9)*2.09);
  }
  function fleetView(){
    const phone=cam.aspect<=1,s=focus>=0?state.own[focus]:null;
    // In the inspector frame the lit side of a north/south ship as well.
    // Leave the formation and coordinates on the playing chart untouched.
    const rotated=s&&Fleet.upright(s);
    const anchor=s?gridPose(s):null,at=new V(),length=s?.length||0;
    at.y=s?1.24+length*1.03:1.55;
    const d=(s?12+length*4.04:63.8)*zoom*(phone?1.03/Math.max(.4,cam.aspect):1);
    const tilt=elev+(s?.04*Math.sin(t*.62):0);
    const eye=new V(-Math.sin(an)*Math.cos(tilt),Math.sin(tilt),Math.cos(an)*Math.cos(tilt)).multiplyScalar(d).add(at);
    setCam(eye,at,s?40:48);
    U.tactical.value.w=1;U.speed.value=.25;U.swell.value=.65;
    const spacing=s?Math.max(28,d/zoom):0;
    const islands=1.39+spacing*.048;
    lagoon.sea((x,y,z)=>new V(islands*x,y,z*islands),false);
    for(let i=0;i<10;i++){
      const a=state.own[i],n=a.length,p=gridPose(a),scale=.22*n+.033;
      const vert=Fleet.upright(a);
      let angle=vert?-Math.PI/2:0;
      if(s){
        // Keep nearby sails out of the lens when circling the selected hull.
        p.sub(anchor);
        if(i!==focus)p.setLength(p.length()+spacing);
        if(rotated){p.set(p.z,0,-p.x);angle+=Math.PI/2;}
      }
      const wreck=state.damage[a[0]]===3;
      const boat=hull('fleet'+i,0,n,p,angle,scale,-1,
        wreck?{wick:0,roll:.69,drop:-2.34*scale,pitch:.16}:{});
      if(i===focus&&!wreck&&U.front.value.y>.1)wake(boat,scale);
      Sea.damageRig(boat,a.map(x=>state.damage[x]>=2),-1,10,wreck);
      if(!wreck)burning(boat,a.map(x=>state.damage[x]===2),scale*.88);
      U.buoys.value[i].set(p.x,p.z,5.72*scale,(angle?-1:1)*scale*2.18);
    }
    const last=state.defLast;
    if(last!=null&&!s){
      const p=gridPose([last]);p.y=Sea.height(p.x,p.z)+.128;
      fx.ring(p,1.45+.35*Math.sin(t*2.6),0xffcf6d);
    }
  }

  // Timings are shared by the camera, powder flashes, sound and the game clock.
  // The middle gun is the one followed all the way to the water or planking.
  const ignition=[1.01,1.143,1.274],flightTime=1.72;
  const impactAt=ignition[1]+flightTime;
  function prepareCloseup(a,best){
    const from=a.enemy?{p:new V(0,0,-18),angle:0,scale:1,height:1,beam:1}:chartHull(best,0);
    const vertical=!!from.angle;
    const axis=(x,y,z)=>vertical?new V(z,y,x):new V(x,y,z);
    const world=(x,y,z)=>axis(x,y,z).add(from.p);
    const relative=cam.position.clone().sub(target);
    const entry=a.enemy?{point:world(0,4.6,0),range:38,yaw:-.31,pitch:.44,fov:48}:
      {point:target.clone(),range:relative.length(),yaw:Math.atan2(relative.x,relative.z),
       pitch:Math.asin(relative.y/relative.length()),fov:cam.fov};
    // An attacker is chosen exclusively from our chart. The reverse angle is
    // staged in open sea. It never uses an unrevealed enemy coordinate.
    Object.assign(a,{from,axis,world,vertical,entry,index:state.own.indexOf(best),starts:[],
      holes:a.enemy?[]:best.map(k=>state.damage[k]===2)});
  }
  function cinema(){
    const a=action,{from,axis,world,vertical,entry,enemy,gun,result:res}=a;
    const age=clockShot(),time=age-impactAt,launch=age-ignition[1];
    const miss=res.t===1,sinks=res.t===3,sx=vertical?1:-1;
    const narrow=clamp((1.36-cam.aspect)/.92,0,1);
    const depth=1+.64*narrow;
    const enter=smooth(age/.73),real=smooth((age-.19)/.49);
    if(!enemy&&age<.67){
      // Push in from the actual chart camera. The fleet separates as the
      // tactical scale gives way to full-size rigging and hulls.
      const factor=1+34*Math.pow(smooth((age-.23)/.44),3);
      targeting({index:a.index,grid:1-smooth(age/.34),
        spread:p=>p.sub(from.p).multiplyScalar(factor).add(from.p)});
    }else lagoon.sea(world,vertical);
    const now=Math.max(0,launch);
    const kick=ignition.map(t0=>{
      const dt=age-t0;
      return dt<=0?0:Math.min(1,dt*22)*Math.exp(-dt*5.4);
    });
    const roll=kick.reduce((v,r)=>v+r,0)*.055;
    U.speed.value=lerp(.29,1.97,real);U.swell.value=lerp(.735,.88,real);
    const size=lerp(from.scale,1,real);
    const gunship=hull('gun',enemy?1:0,gun,from.p,from.angle,size,0,{
      ht:lerp(from.height,1,real),beam:lerp(from.beam,1,real),flip:vertical,
      roll:vertical?roll:-roll
    });
    const paint=gunship.children.at(-1).material;
    paint.uniforms.recoil.value.fromArray(kick).multiplyScalar(.49);
    if(!enemy)Sea.damageRig(gunship,a.holes,-1,10,false,real<.37);
    if(a.holes.some(Boolean))burning(gunship,a.holes,size*.74);
    if(real>.4&&launch<.6)wake(gunship,size);
    const n=a.defender.length,scale=1+(n-4)*.078;
    const range=58,at=world(a.hitX,0,range);
    const list=sinks?smooth((time-.36)/2.24):0;
    const drop=sinks?Math.pow(smooth((time-1.42)/2.74),1.25):0;
    const plunge=sinks?smooth((time-.94)/2.76):0;
    const punch=time<=0?0:Math.exp(-time*4.33)*Math.sin(time*14);
    const hitY=(1.68+.187*n)*scale;
    const hit=world(0,miss?.06:hitY,range-(miss?0:2.27*scale));
    if(miss)hit.y+=Sea.height(hit.x,hit.z);
    let boat=null;
    if(age>.67){
      if(!miss){
        const heel=.8*list+.37*drop+.076*Math.sin(time*5)*list;
        const pitch=(a.hitX<0?1:-1)*(.58*list+.23*plunge);
        boat=hull('prey',enemy?0:1,n,at,from.angle+Math.PI+.2*list,scale,1,
          {flip:true,roll:(vertical?1:-1)*(heel+punch*.15),drop:-(list*.92+drop*12.7)*scale,pitch:pitch+punch*.074});
        // Follow the moving planks until contact. Leave the burst at the
        // contact point instead of dragging it down with the sinking hull.
        if(!a.contact){
          const plank=local(boat,a.hitX/scale,hitY/scale,vertical?2.27:-2.27);
          hit.lerp(plank,smooth((launch-.62)/.91));
          hit.y=Math.max(hit.y,Sea.height(hit.x,hit.z)+.36);
          if(time>=0)a.contact=hit.clone();
        }else hit.copy(a.contact);
        if(sinks)boat.children.at(-1).material.uniforms.wick.value=1-smooth((time-.64)/1.86);
        Sea.damageRig(boat,a.wounds,a.strike,time,sinks);
        if(drop<.46&&a.oldHoles.some(Boolean))burning(boat,a.oldHoles,scale*(.79-.69*list));
        if(drop<.36)wake(boat,scale*(1-2*drop));
        if(drop>.37)U.show.value.y=0;
        if(drop>.95)boat.visible=false;
      }
      // Distant sail silhouettes are scenery, independent of both formations.
      hull('distant',enemy?0:1,3,world(-24,0,range+29),from.angle+2.63,.772,2);
      hull('distantB',enemy?0:1,2,world(33,0,range+9),from.angle+3.45,.76);
    }
    const port=i=>local(gunship,...gunship.userData.ports[i]);
    let ball=port(1);
    for(let i=0;i<3;i++){
      const dt=age-ignition[i];
      if(dt<0)continue;
      // Do not sample the rocking hull again once the projectile is airborne.
      const start=a.starts[i]??(a.starts[i]=port(i).add(axis(0,.067*kick[i],.49*kick[i])));
      const finish=hit.clone().add(axis((i-1)*(miss?2.12:1.55),0,i===2?.37:0));
      if(miss)finish.y=Sea.height(finish.x,finish.z)+.06;
      const span=impactAt-ignition[i]+Math.abs(i-1)*.067;
      const q=clamp(dt/span,0,1),speed=.36+.106*(i-1),u=q*(speed+(1-speed)*q);
      const arc=4.45+(i-1)*.65;
      const path=f=>{
        const p=start.clone().lerp(finish,f);
        p.y+=4*f*(1-f)*arc;
        return p;
      };
      if(i===1)ball=path(u);
      if(a.order?.p==='fire'&&dt<span)fx.fire(path(u),.36,i,.47);
      if(dt<1.12)fx.powder(start,path(.01).sub(start).normalize(),dt,.89);
      if(dt<span)fx.ball(path,u,i===1?.79+.64*smooth(dt/.52):.81,i===1);
      if(miss&&dt>=span)fx.fountain(finish,dt-span,i===1?1.32:.78);
    }
    // A logarithmic dolly keeps the ship centred even from a rotated or
    // magnified map. Ease down to just over the water, level with the guns.
    const eye=new V(),aimed=new V();
    let fov=0;
    if(launch<=0){
      const pan=smooth((age-.43)/(ignition[1]-.43));
      const close=ball.clone().add(axis(sx*5.82*depth,.56,5.86*depth));
      const sight=ball.clone().add(axis(0,.57,0));
      const wide=world(sx*11.21*depth,4.6,14.92*depth);
      const center=world(-.74,4.64,1.39);
      center.y+=gunship.position.y*.67;
      wide.y+=gunship.position.y*.51;
      const finish=wide.lerp(close,pan),focus=center.lerp(sight,pan);
      const delta=finish.sub(focus);
      const yaw=lerp(entry.yaw,Math.atan2(delta.x,delta.z),enter);
      const pitch=lerp(entry.pitch,Math.asin(delta.y/delta.length()),enter);
      const d=Math.exp(lerp(Math.log(entry.range),Math.log(delta.length()),enter));
      aimed.copy(entry.point).lerp(focus,smooth(age/.605));
      eye.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)).multiplyScalar(d).add(aimed);
      fov=lerp(entry.fov,45+12*narrow,enter);
    }else{
      // Orbit the same projectile in a continuous arc from the gun side
      // into a trailing camera. Widen only as the impact fills the frame.
      const turn=smooth(now/.654),out=smooth((now-1.23)/.65);
      const radius=lerp(8.26*depth,3.98+Math.min(.38,now*.24),turn);
      const angle=lerp(.782,2.973,turn)-.104*Math.sin(now*3.86)*turn;
      const glide=clamp(time,0,4.52),pull=1-Math.exp(-glide*2.7);
      const offset=axis(sx*radius*Math.sin(angle),lerp(.56,1.29,turn),radius*Math.cos(angle));
      const far=axis(sx*((miss?3.5:5.11)+3.42*pull+6.1*plunge)*depth,
        (miss?3.2:2.32)+1.88*pull+.32*glide+7.61*plunge,-((miss?10.3:12.45)+(miss?2.54:6.62)*pull-5.22*plunge)*depth);
      eye.copy(ball).add(offset.lerp(far,out));
      aimed.copy(ball).add(axis(0,lerp(.57,.426,turn),0));
      const point=hit.clone().lerp(at,miss?0:.64+.36*pull);
      point.y=miss?2.24+.32*hit.y:Math.max(.14,scale*(3.74+1.16*pull-2.2*list-2.46*plunge)+
        (boat.position.y+list*.92*scale+drop*12.7*scale)*.73*(1.-plunge));
      aimed.lerp(point,out);
      fov=lerp(45+12*narrow,55+narrow*11,turn)-out*(12-3*narrow);
    }
    const shake=roll*.93+(time<0?0:(miss?.083:.245)*Math.exp(-time*5.74));
    eye.x+=shake*Math.sin(age*122);eye.y+=shake*Math.sin(91*age);
    eye.y=Math.max(eye.y,.83+Sea.height(eye.x,eye.z));
    setCam(eye,aimed,fov);
    if(a.order?.p==='beast')specials.kraken(hit,time,scale);
    if(time>=0&&!miss){
      fx.burst(hit,time,.95*scale);
      fx.shatter(boat,a.strike,n,time,scale,enemy,sinks);
      for(const d of signs){
        const splash=world(d*2.7,.1,range-2.42*scale);
        splash.y+=Sea.height(splash.x,splash.z);
        fx.fountain(splash,time-.034,.59,false);
      }
      if(time>.092&&drop<.41){
        const fire=local(boat,a.hitX,2.69,vertical?1.89:-1.89);
        if(fire.y>0)fx.fire(fire,scale*(1-2.34*drop)*1.48,7);
      }
      if(sinks){
        fx.burst(world(a.hitX+3.1*scale,2.14,range-1.31),time-.32,.78);
        fx.burst(world(a.hitX-3.72*scale,1.78,range+.46),time-.69,.89);
        fx.founder(at,axis,time,scale,a.hitX<0?1:-1,enemy);
      }
    }
  }
  function hudView(){
    const show=!!state&&!action?.cinema;
    hud.hidden=!state;
    axis.hidden=!show||view==='fleet';
    document.body.classList.toggle('volley',!!action?.cinema);
    document.body.classList.toggle('onMap',!!(show&&view!=='fleet'));
    const solo=focus>=0;
    if(view==='fleet')badges.forEach(node=>node.style.visibility='');
    document.getElementById('broad').hidden=!show;
    document.getElementById('shipInfo').hidden=!show||view!=='fleet';
    document.getElementById('watchFleet').classList.toggle('active',view==='fleet');
    document.getElementById('lookDown').classList.toggle('active',view==='top');
    document.getElementById('byGuns').classList.toggle('active',view==='guns');
    document.getElementById('forward').hidden=view!=='fleet'||!solo;
    document.getElementById('backOne').hidden=view!=='fleet'||!solo;
    if(state&&view==='fleet'){
      const a=state.own[focus];
      const note=solo?Ships[a.length]+' · '+Fleet.name(a[0])+(a.length>1?'–'+Fleet.name(a.at(-1)):''):'Ваш флот';
      document.getElementById('fleetName').textContent=note;
      document.getElementById('fleetHint').textContent=solo?'Крути мышью · Двойной щелчок для обзора':'Нажми на корабль, чтобы рассмотреть его';
    }
    canvas.classList.toggle('looking',view==='fleet');
  }
  function change(mode,idx=-1){
    if(!state||action)return;
    drag=null;
    view=mode;focus=idx;aim(-1);ready=false;zoom=1;
    spin=tilt=0;offset.set(0,0,0);
    if(view==='fleet'){
      an=idx<0?.141:.57;
      elev=idx<0?1.141:.129;
    }
    hudView();
  }
  function select(e){
    if(!state||action||view!=='fleet')return;
    if(focus>=0){change('fleet');return;}
    pickRay.setFromCamera(new T.Vector2(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2),cam);
    const possible=[];
    for(const boat of pool.values())if(boat.visible)possible.push(boat);
    const hit=pickRay.intersectObjects(possible,true)[0];
    if(hit){
      const i=state.own.findIndex((a,j)=>pool.get('0-'+a.length+'-fleet'+j)===hit.object.parent);
      if(i>=0)change('fleet',i);
    }
  }
  const touches=new Map();
  let pinching=false,pinch=0;
  const gap=()=>{const [a,b]=[...touches.values()];return Math.max(4,Math.hypot(a[0]-b[0],a[1]-b[1]));};
  function magnify(x,y,mult){
    const prev=zoom;
    zoom=clamp(zoom*mult,.48,1.53);
    if(view!=='fleet'){
      const point=locate(x/innerWidth,y/innerHeight);
      if(zoom<1)offset.lerp(point,1.-zoom/prev);
      if(zoom>=1)offset.set(0,0,0);
      aim(-1);ready=false;
    }
  }
  canvas.addEventListener('pointermove',e=>{
    if(!state||action)return;
    if(touches.has(e.pointerId))touches.set(e.pointerId,[e.clientX,e.clientY]);
    if(pinching){
      if(touches.size>=2){
        const [a,b]=[...touches.values()],next=gap();
        magnify((a[0]+b[0])*.5,(a[1]+b[1])*.5,pinch/next);pinch=next;
      }
      return;
    }
    if(view==='fleet'&&drag){
      const d=e.clientX-drag[0],h=e.clientY-drag[1];
      if(Math.hypot(d,h)>5)drag[4]=true;
      an=drag[2]+d*.008;elev=clamp(drag[3]+h*.006,.063,1.553);
    }else if(drag){
      const dx=e.clientX-drag[0],dy=e.clientY-drag[1];
      if(Math.hypot(dx,dy)>6)drag[4]=true;
      if(drag[4]){
        aim(-1);
        spin=clamp(drag[5]+dx/innerWidth*1.6,-.64,.64);
        tilt=clamp(drag[6]+dy/innerHeight*1.65,-.62,.65);
        ready=false;
      }
    }else if(ready&&view!=='fleet')aim(coordinate(e));
  });
  canvas.addEventListener('pointerleave',()=>aim(-1));
  canvas.addEventListener('pointerdown',e=>{
    if(!state||action||e.button!==0)return;
    canvas.setPointerCapture(e.pointerId);
    if(e.pointerType==='touch'){
      touches.set(e.pointerId,[e.clientX,e.clientY]);
      if(touches.size>=2){pinching=true;pinch=gap();drag=null;aim(-1);return;}
    }
    drag=[e.clientX,e.clientY,an,elev,false,spin,tilt];
  });
  canvas.addEventListener('lostpointercapture',e=>{
    drag=null;touches.delete(e.pointerId);if(!touches.size)pinching=false;
  });
  canvas.addEventListener('pointerup',e=>{
    if(!state||action||!drag||e.button!==0)return;
    if(view==='fleet'){if(!drag[4])select(e);}
    else if(ready&&state.play&&!drag[4]){
      const cell=coordinate(e);
      if(cell>=0){aim(-1);state.trigger(cell);}
    }
    drag=null;
  });
  canvas.addEventListener('wheel',e=>{
    if(!state||action)return;
    magnify(e.clientX,e.clientY,Math.exp(e.deltaY*.001));
  });
  canvas.addEventListener('dblclick',()=>{if(state&&!action)change(view);});
  function sync(info){
    const was=state;
    state=info;
    if(!was||!info||!info.play)aim(-1);
    if(!state){
      drag=null;action=null;touches.clear();pinching=false;ready=false;
      U.sight.value.set(-5,-5);U.tactical.value.set(0,1,0,0);
      U.heading.value.set(0,0,0);U.flash.value.w=0;U.fieldShape.value.set(0,0,0,0);
      U.vortex.value.w=0;
      U.banks.value.forEach(v=>v.set(0,0,0,0));
      hudView();return;
    }
    if(!action&&(!was||was.side!==info.side)){
      change('guns');
    }
    fillMarks();hudView();
  }
  function shoot(incoming,r,quick,closeups,order=null){
    Sea.fright=U.time.value;
    const s=state;
    const ship=incoming?s.own.find(a=>a.includes(r.k)):r.ship;
    const defender=ship||[0,1,2];
    const hitX=ship?(defender.indexOf(r.k)-(defender.length-1)*.5)*2.1:0;
    const best=s.own.filter(a=>s.damage[a[0]]!==3).sort((a,b)=>b.length-a.length)[0];
    const rate=quick?7.8:1,cinema=!!closeups&&!quick;
    if(view==='fleet')change('guns');
    if(!ready)chartCam();
    drag=null;
    action={order,start:performance.now(),enemy:incoming,result:r,data:s,defender,gun:incoming?Math.max(...Fleet.remaining(s.marks),1):best?.length||1,hitX,rate,cinema,flight:.684};
    if(cinema){
      prepareCloseup(action,best);
      const damage=incoming?s.damage:s.marks;
      action.strike=ship?defender.indexOf(r.k):1;
      // Take a snapshot before the rule engine changes all the cells to 'sunk'.
      // Hidden targets use only the neighbours the shooter already knows.
      action.oldHoles=ship?ship.map(x=>damage[x]===2):
        [(r.k%10>0&&damage[r.k-1]===2)||damage[r.k-10]===2,false,(r.k%10<9&&damage[r.k+1]===2)||damage[r.k+10]===2];
      action.wounds=action.oldHoles.slice();action.wounds[action.strike]=true;
    }
    ready=false;aim(-1);hudView();
    if(!cinema)return {travel:684/rate,hold:(r.t===3?1810:r.t===2?1190:638)/rate};
    return {cinema:true,ignition,flightTime,travel:impactAt*1000,hold:r.t===3?4520:r.t===2?1910:1090};
  }
  // A separate staging area for the surviving fleet, outside the two charts.
  function salute(side,ships){
    action={parade:true,start:performance.now(),side,ships};drag=null;hudView();
  }
  function procession(){
    const {side,ships,start}=action;
    const age=(performance.now()-start)/1000,u=smooth(age/6.4);
    const marks=side?state.marks:state.damage;
    U.speed.value=3.1;U.swell.value=.77;
    const focal=ships[0].length;
    const yaw=.992-u*1.094,tilt=.302-.224*Math.sin(Math.PI*u);
    const at=new V(-1,4.14+.26*focal,0);
    const d=(34+4*(1-u)-8*Math.sin(Math.PI*u))*Math.max(1,1.12/cam.aspect);
    const eye=new V(-Math.sin(yaw)*Math.cos(tilt),Math.sin(tilt),Math.cos(yaw)*Math.cos(tilt));
    setCam(eye.multiplyScalar(d).add(at),at,42);
    lagoon.sea((x,y,z)=>new V(1.69*x,y,1.65*z),false);
    U.tactical.value.w=1;
    for(let i=0;i<ships.length;i++){
      const a=ships[i],n=a.length,row=Math.ceil(i/2),sign=i%2?-1:1;
      const p=new V(i?7+sign*(14+row*4):0,0,i?-row*11-6:0);
      const scale=i?.52+n*.092:1+.042*(4-n);
      const b=hull('parade'+i,side,n,p,i?-.13*sign:0,scale,i<3?i:-1);
      const wounds=a.map(k=>marks[k]===2);
      Sea.damageRig(b,wounds);
      U.buoys.value[i].set(p.x,p.z,5.75*scale,2.1*scale);
      for(let j=0;j<3;j++){
        const dt=age-(1.26+.26*j+.47*i);
        const recoil=b.children.at(-1).material.uniforms.recoil.value;
        recoil.setComponent(j,dt>0?.36*Math.min(1,dt*22)*Math.exp(-dt*5):0);
        if(dt>0&&dt<1.23){
          const muzzle=local(b,...b.userData.ports[j]);
          const dir=muzzle.clone().sub(local(b,b.userData.ports[j][0],1,0)).normalize();
          fx.powder(muzzle,dir,dt,scale*.88);
        }
      }
    }
    // Festive shells, trails and falling embers in the same scene as the ships.
    const spark=new V();
    for(let j=0;j<5;j++){
      const ageShot=age-2.03-j*.692;
      if(ageShot<0||ageShot>2.42)continue;
      const x=[-4,32,-18,23,-23][j],y=11+j%2*2.7,z=-28-j*2;
      const c=[0xffbd36,0x68ffff,0xff661e,0xffda73,0xffb837][j];
      const elapsed=ageShot-.57;
      if(elapsed<0){
        for(let i=0;i<16;i++)fx.dot(spark.set(x,y*(ageShot/.57)-i*.24,z),.38,c,1-i/16,1);
        continue;
      }
      fx.dot(spark.set(x,y,z),13,c,1-elapsed*3,1);
      for(let i=1;i<=88;i++){
        const a=i*2.4,h=1-i/44,r=Math.sqrt(1-h*h);
        for(let k=0;k<4;k++){
          const v=Math.max(0,elapsed-.046*k),d=(1-Math.exp(-1.83*v))*(6.15+1.91*Math.sin(i*9.));
          spark.set(x+d*r*Math.cos(a)+v*.42,y+d*h-3.63*v*v,z+d*r*Math.sin(a));
          fx.dot(spark,k?.21:.58,i%3?c:0xfff8bd,(1-smooth((v-.59)/1.16))*(1-k*.19),k?2:3);
        }
      }
    }
  }
  function resume(){
    action=null;ready=false;
    hudView();
  }
  function draw(){
    t=U.time.value;fx.clear();lagoon.reset();specials.clear();
    for(const b of pool.values())b.visible=false;
    U.show.value.set(0,0,0);
    U.tactical.value.set(0,1,0,0);
    U.fieldShape.value.set(0,0,0,0);
    for(const obj of frames)obj.visible=false;
    for(const bu of U.buoys.value)bu.set(0,0,0,0);
    if(action?.parade)procession();
    else if(action?.cinema)cinema();
    else if(state){
      if(view==='fleet')fleetView();
      else targeting();
    }
    fx.flush();
    return cam.position.distanceTo(target);
  }
  document.getElementById('lookDown').onclick=()=>change('top');
  document.getElementById('watchFleet').onclick=()=>change('fleet');
  document.getElementById('byGuns').onclick=()=>change('guns');
  document.getElementById('backOne').onclick=()=>change('fleet',(focus+9)%10);
  document.getElementById('forward').onclick=()=>change('fleet',(focus+1)%10);
  return {fleet,effects,draw,sync,shoot,resume,salute,change,resize(){ready=false;},get live(){return !!state;},get view(){return view;}};
};
