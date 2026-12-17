'use strict';
// A separate set of batched, seeded islands per chart. Build the first time a
// chart is played. A single archipelago is shared by the map and shot cameras.
Sea.coasts=function(land,fx){
  const U=Sea.U,TAU=Math.PI*2,cache=new Map(),tmp=new THREE.Vector3();
  function island(zone,id){
    const b=new Sea.Ink(),r=Sea.rand(902+zone*371+id*197),major=id<6,glow=[];
    const pick=a=>a[Math.floor(r()*a.length)],stone=[0x43435d,0x354158,0x706376,0x635366];
    const wood=0x613626,rust=0xa05830,brass=0xe39943,ice=[0x448ecc,0x66cced,0x3576bc,0x9fe5fa];
    const ring=(a,d,y=0)=>[Math.cos(a)*d,y,Math.sin(a)*d];
    const lamp=(p,c,size)=>glow.push({p:new THREE.Vector3(...p),c,size});
    const mast=(x,y,z,h,d,shade)=>{
      const v=(a,k,w=0)=>[x+a+k*d,y+k,z+w];
      b.rod(wood,v(0,0),v(0,h),.17,.085);
      b.rod(rust,v(-2,h*.75),v(2,h*.75),.092,.069);
      b.rod(0x302032,v(0,h*.9),v(-1.8,0,.8),.025);
      b.rod(0x35223b,v(0,h*.9),v(1.7,0,-.8),.025);
      if(shade)for(let j=0;j<9;j++){
        const a=-1.85+j*.41,lo=h*(.22+.2*r()),k=h*.74;
        b.poly(shade,[v(a,k),v(a+.42,k),v(a+.42,lo,.47),v(a+.16,lo-.58,.54),v(a,lo,.47)]);
      }
      b.poly(zone===1?0x43f4aa:0xcc3830,[v(0,h),v(1.83,h-.72),v(0,h-.98)],7);
    };
    function icePeak(x,z,w,h){
      const offset=(r()-.5)*w;
      for(let j=0;j<7;j++){
        const v=(n,t,rad)=>[x+Math.cos(n*TAU/7)*w*rad+offset*t,t*h,z+Math.sin(n*TAU/7)*w*.95*rad];
        const high=n=>v(n,.66+.11*Math.cos(n*TAU/7),.48);
        b.poly(pick(ice),[v(j,-.16,1),v(j+1,-.16,1),high(j+1),high(j)]);
        b.poly(j%2?0xd4faff:0xf2ffff,[high(j),high(j+1),v(j+1,1,.15),v(j,1,.15)]);
        b.poly(0xf6ffff,[v(j,1,.15),v(j+1,1,.15),v(j,1,0)]);
      }
    }
    function crater(){
      const h=(major?6.6:2.55)*(1+r()*.4);
      const profile=[[-1,5.9],[.23*h,4.4],[.65*h,2.38],[h,1.52],[.87*h,.92]];
      function v(j,l,out=0){
        const [y,d]=profile[l],a=j*TAU/14;
        return ring(a,d+out+.14*Math.sin(a*4+l),y+.24*Math.cos(a*4));
      }
      for(let j=0;j<14;j++){
        for(let l=0;l<4;l++)b.poly(l===3?0xee3a11:pick(stone),[v(j,l),v(j+1,l),v(j+1,l+1),v(j,l+1)],l===3?2:0);
        if(j%3===0){
          const pts=[3,2,1,0].map(l=>v(j+.29*Math.sin(l*2),l,.14));
          for(let k=0;k<3;k++){
            b.rod(0xf63109,pts[k],pts[k+1],.27,.19,2,5);
            b.rod(0xffb72d,pts[k].map((n,i)=>i===1?n+.18:n),pts[k+1].map((n,i)=>i===1?n+.17:n),.14,.074,2,5);
          }
          lamp(pts[2],0xff4312,1.22);
        }
      }
      b.orb(0xff7c19,[0,h-.22,0],1.46,.32,1.46,2);
      lamp([0,h,0],0xff4a0a,4.7);
      return h;
    }
    function fort(x,z,h){
      b.rod(0xcbb197,[x,.42,z],[x,h,z],1.55,1.18,0,10);
      b.rod(0x704638,[x,h-.31,z],[x,h+.07,z],1.38,1.44,0,10);
      for(let j=0;j<10;j++){
        const a=j*TAU/10,[u,,w]=ring(a,1.19);
        b.box(0xefe1c2,[x+u,h+.32,z+w],.42,.61,.41,0,[0,-a,0]);
        if(j%2===0)b.box(0x442833,[x+u*1.14,h-1.11,z+w*1.14],.13,.53,.27,0,[0,-a,0]);
      }
      b.rod(wood,[x,h,z],[x,h+2.56,z],.086);
      b.ribbon(0xb22625,[[x,h+2.6,z],[x,h+1.5,z],[x+2.11,h+2.43,z],[x+1.84,h+1.34,z]],7);
    }
    function inn(x,z,H,roof){
      const y=1.01+H;
      b.box(0xffdd9d,[x,1.01+H*.5,z],1.78,H,1.66);
      b.box(wood,[x,y-H*.5,z+.845],.42,H*.81,.095);
      for(let s of [-1,1]){
        b.box(roof,[x+s*.59,y+.34,z],1.54,.21,2.16,0,[0,0,-s*.59]);
        for(let q of [-1,1]){
          b.box(wood,[x+s*.74,y-H*.5,z+q*.846],.102,H,.077);
          b.box(0xffad33,[x+s*.472,y-.54,z+q*.845],.319,.5,.046,3);
        }
      }
      b.box(0x684433,[x+.57,y+.77,z-.39],.27,1.37,.316);
      lamp([x+.43,y-.46,z+.94],0xffb82b,.52);
    }
    for(let i=0;i<24;i++){
      const a=i/24*TAU,d=2.61+3.46*r(),w=.53+1.19*r();
      const p=ring(a,d,-.29);
      b.rock(zone===3?pick(ice):pick(stone),p,w,w*(zone===4?1.91:1.04),w*.9,0,[r(),a,0]);
      if(zone===3)b.rock(0xd8fdff,[p[0],w*.45,p[2]],w*.87,w*.39,w*.9);
    }
    let peak=0;
    const spire=(x,z,h,w,color)=>{
      b.rod(color,[x,-.3,z],[x+.23,h,z-.14],w,w*.67,0,6);
      b.rod(color,[x+.23,h,z-.14],[x+.45,h+w*.83,z-.21],w*.68,.16,0,6);
    };
    if((zone===1||zone===4)&&(id===0||id===3||id===7)){
      // Ruined sea gate and the beacon above a submerged cemetery.
      for(const s of [-1,1]){
        const h=id===7?2.36:4.71;
        spire(3*s,0,h,1.66,0x354156);
        for(let j=0;j<4;j++)spire(s*(3+r()*1.47),r()*3,h*r(),.81,0x526074);
        if(id!==7)b.box(0x536076,[s*1.72,h+.34,0],4.6,1.47,1.72,0,[0,0,-s*.43]);
        const color=zone===1?0x48ffb3:0xff9f40;
        b.rod(0x2d2333,[2.97*s,h,0],[2.97*s,h+1.86,0],.22,.47);
        b.orb(color,[2.97*s,h+2.01,0],.38,.67,.38,2);
        lamp([2.97*s,h+2.11,0],color,2.7);
      }
    }else if(zone===2&&[1,2,5,6,9].includes(id)){
      // Cooling basalt columns around the active vents.
      for(let j=0;j<36;j++){
        const a=j*2.39,d=.8*Math.sqrt(j),[x,,z]=ring(a,d);
        const h=.63+(5.3-d)*(.47+r()*.86);
        b.rod(pick(stone),[x,-.52,z],[x,h,z],.97,.88,0,6);
        if(j%4===0){
          b.rod(0xf74511,[x,h-.11,z],[x,h+.07,z],.93,.75,2,6);
          lamp([x,h+.17,z],0xf75427,1.34);
        }
      }
    }else if(zone===3&&id%3===2){
      for(let i=0;i<6;i++)b.rock(i%2?0xa9dffa:0xecffff,[r()*5-3,.6+i*.38,r()*4-2],5-i*.45,1.23,4-i*.38,0,[0,r(),.03]);
      icePeak(1.7,-1,1.65,4.27);
    }else if(zone===3){
      icePeak(0,0,4.38,major?7.8:3.27);
      for(let j=0;j<5;j++){const [x,,z]=ring(j*TAU/5,3.54);icePeak(x,z,1.16+1.04*r(),1.37+r()*(major?5:2));}
    }else if(zone===2)peak=crater();
    else if(zone===5&&[1,4,7,9].includes(id)){
      b.rod(0xc5ac71,[0,-.52,0],[0,.87,0],5.81,4.75,0,10);
      if(major){fort(0,-1.7,6.11);fort(-2.87,.37,4.22);fort(2.87,.37,4.22);}
      else{inn(-1.83,-.75,1.23,0x387390);inn(.94,-1.12,1.91,0x873720);}
      for(let j=0;j<16;j++){
        const x=3.12*Math.cos(j*.8),z=2+r()*1.43;
        b.rock(0x35764c,[x,1.17,z],1,1.55*r(),.84);
      }
    }else if(zone===5){
      b.rod(0xc19d6b,[0,-.75,0],[0,1.11,0],5.42,4.8,0,12);
      if(major){fort(-2.01,-1.49,4.6+r()*2);if(id%2)fort(1.37,-2,4.39);}
      for(const [x,z] of [[-2.37,1.6],[.04,1.93],[2.47,1.01],[3.32,-1.39]])
        inn(x,z,1.09+r()*1.34,pick([0x963c28,0xca4c27,0x306686]));
      for(let i=0;i<10;i++)b.box(rust,[1.34,.73,3.51+.39*i],1.45,.14,.36);
      for(const x of [.69,2])for(const z of [4,5.4,6.9])b.rod(wood,[x,-.32,z],[x,1.08,z],.107);
      b.box(wood,[-2.41,2.23,2.62],1.46,.58,.17);b.orb(brass,[-2.41,2.24,2.74],.22,.21,.08,1);
    }else{
      const ghost=zone===1,tilt=ghost?.04:.24+r()*.25;
      const prow=(t,s,y)=>[t*5.09,.32+t*t*1.84+t*tilt*4+y,s*(.17+1.73*(1-t*t))+y*tilt];
      for(const s of [-1,1]){
        for(let j=0;j<12;j++){
          const t=j/6-1;
          b.rod(wood,prow(t,s,-1),prow(t,s,1+r()*.9),.113,.086);
          for(let h=0;h<4;h++)if(ghost||r()>.34){
            const y=h*.43-.86;
            b.poly(h===3?(ghost?0x239477:brass):pick([wood,0x4d3023,0x593b3a]),[prow(t,s,y),prow(t+1/6,s,y),prow(t+1/6,s,y+.39),prow(t,s,y+.39)]);
          }
          if(ghost&&j%2)lamp(prow(t,s,.33),0x51ffaa,.84);
        }
      }
      mast(.83,.22,0,major?6.3:3.37,tilt,ghost?0x57b8a0:id%2?0xb7a58e:0);
      mast(-2.39,.14,0,major?4.7:2.91,ghost?-.08:-.76,ghost?0x427e7d:0);
      b.rod(wood,[-3,.57,0],[-6.3,1.77,1.52],.22,.061);
    }
    const obj=b.mesh();land.add(obj);obj.userData={zone,glow,peak};return obj;
  }
  function get(zone,id){
    const key=zone*10+id;
    if(!cache.has(key))cache.set(key,island(zone,id));
    return cache.get(key);
  }
  function reset(){for(const obj of cache.values())obj.visible=false;}
  function animate(){
    const t=U.time.value;
    for(const obj of cache.values()){
      if(!obj.visible)continue;
      obj.updateMatrix();
      const {zone,glow,peak}=obj.userData,s=obj.scale.x;
      for(const {p,c,size} of glow){
        tmp.copy(p).applyMatrix4(obj.matrix);
        fx.dot(tmp,size*s*(1.71+.28*Math.sin(t*4.3+p.x)),c,.76,1);
        fx.dot(tmp,size*s*.63,c,.96);
      }
      if(peak)fx.fire(tmp.set(0,peak,0).applyMatrix4(obj.matrix),1.44*s,obj.id,.9);
      if(zone===1||zone===4)for(let j=0;j<13;j++){
        const a=j*7.9+t*.17;
        tmp.set(Math.sin(a)*5,1.31+.4*Math.sin(a*2),3.7*Math.cos(a)).applyMatrix4(obj.matrix);
        fx.dot(tmp,s*5.7,zone===1?0x61f5ae:0xc2bdb2,zone===1?.37:.25,0,j*.69);
      }
      if(zone===2||zone===3)for(let j=0;j<55;j++){
        const a=j*8.789+obj.id,u=(j*.1278+t*(zone===2?.154:.23))%1;
        tmp.set(13*Math.sin(a)+u*5,12*(1-u),13*Math.cos(a*3.2)+u*4).applyMatrix4(obj.matrix);
        fx.dot(tmp,(zone===2?.134:.185)*s,zone===3?0xf9ffff:j%6?0x453747:0xff9a41,.78*Math.sin(u*Math.PI));
      }
    }
  }
  return {get,reset,animate};
};

