'use strict';
// Hand-dyed cloth. The alpha edge cuts the little tears right out of the sails.
Sea.silk=function(mark,seed){
  const c=document.createElement('canvas'),s=1024,ctx=c.getContext('2d'),rand=Sea.rand(seed);
  c.width=c.height=s;
  const path=(p,col,stroke,width)=>{
    const a=new Path2D(p);if(col){ctx.fillStyle=col;ctx.fill(a);}
    if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke(a);}
  };
  const g=ctx.createLinearGradient(0,0,180,s);
  [[0,'#a81a23'],[.11,'#eb3729'],[.47,'#de231c'],[.85,'#af131e'],[1,'#801628']].forEach(([t,col])=>g.addColorStop(t,col));
  ctx.fillStyle=g;ctx.fillRect(0,0,s,s);
  for(let i=0;i<10;i++){
    let x=i*102.4;
    ctx.fillStyle=i%2?'#ff8b3716':'#64052709';ctx.fillRect(x,0,103,s);
    path(`M${x} 0 q-${rand()*22} 416 0 1024`,null,'#74102180',3);
  }
  for(let i=0;i<5100;i++){
    ctx.fillStyle=i%2?'#ffb45715':'#540f2810';
    ctx.fillRect(rand()*s,rand()*s,rand()*5.4,rand()*78);
  }
  for(const [x,y,a,z] of [[seed%2?70:776,638,.17,1],[seed%2?831:54,142,-.18,.66]]){
    ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.scale(z,z);
    path('M0 0 L158 -9 169 143 7 148Z','#ac5734','#661924',7);
    ctx.setLineDash([6,14]);path('M0 0 L158 -9 169 143 7 148Z',null,'#ffb672',16);
    ctx.restore();
  }
  if(mark){
    ctx.save();ctx.translate(512,496);
    for(let i=0;i<2;i++){
      ctx.save();ctx.scale(i?-1:1,1);
      const bone='#ffedbb';
      path('M-159 170 Q72 7 219 -232 Q259 -294 304 -325 Q297 -132 77 17 L-129 202Z',bone);
      path('M-165 167 Q-207 124 -196 94 Q-160 112 -122 162 Q-66 207 -54 250 Q-107 248 -128 218 L-203 272 Q-176 311 -120 269 Q-201 351 -235 255 L-179 187Z',bone);
      path('M-221 253 L-267 294 -247 313 -194 272Z',bone);
      ctx.beginPath();ctx.fillStyle=bone;ctx.arc(-260,305,23,0,Math.PI*2);ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }
  ctx.globalCompositeOperation='destination-out';
  for(let j=0;j<20;j++){
    const x=rand()*1024,h=rand()*87;
    path(`M${x} 1025 l${rand()*22} ${-h} l${3+rand()*22} ${h}Z`,'black');
  }
  for(let j=0;j<12;j++){
    const x=j%2?0:s;const d=(j%2?1:-1)*rand()*50;
    path(`M${x} ${rand()*1024}l${d} -21 l${-d} 36Z`,'black');
  }
  for(let j=0;j<500;j++)ctx.fillRect(rand()*s,rand()*s,1+rand()*4,rand()*12);
  const t=new THREE.CanvasTexture(c);t.anisotropy=4;return t;
};
Sea.canvasSet=()=>Sea.textiles??(Sea.textiles=[0,1,2].map(n=>Sea.painted(Sea.silk(n===0,217+n))));
Sea.corsair=function(n){
  const T=THREE,boat=new T.Group(),b=new Sea.Ink(),r=Sea.rand(3103+n);
  const box=b.box.bind(b),rod=b.rod.bind(b),curl=b.curl.bind(b),ring=b.ring.bind(b),orb=b.orb.bind(b);
  const G=0xe59639,H=0xffcb62,B=0x5b3025,D=0x281a25,W=0x8c4426,M=0x333548,I=0xffdeb0;
  const signs=[-1,1],circle=Math.PI*2,bulge=n===4?1:n===3?.92:.82,deckY=1.84+.32*n;
  // Store the actual lips of the three upper guns. Shots remain attached to
  // the rolling hull until ignition, then follow their own world-space paths.
  const ports=boat.userData.ports=[];
  const plus=([x,y,z],h)=>[x,y+h,z],gilt=(p,q,t=.055)=>rod(G,p,q,t,t,1);
  const lanterns=boat.userData.lanterns=[];
  function lamp(p,size=.23){
    lanterns.push([...p,size]);
    rod(0xffbe37,plus(p,-size*1.25),plus(p,size*1.25),size*.87,size*1.1,4,7);
    for(let i=0;i<5;i++){
      const a=i*circle/5,k=size*Math.cos(a),d=size*Math.sin(a);
      rod(D,[p[0]+k*.86,p[1]-size*1.28,p[2]+d*.86],[p[0]+k*1.12,p[1]+size*1.23,p[2]+d*1.13],size*.095);
    }
    rod(B,plus(p,size*1.22),plus(p,size*2),size*1.48,size*.32);
    rod(G,plus(p,-size*1.73),plus(p,-size*1.23),size*.77,size*1.09,1);
    orb(H,plus(p,size*2),size*.25,size*.25,size*.25,1);
  }
  function hull(t,f,s,ext=0){
    const u=t*2-1,fore=Math.pow(Math.max(0,-u),3.7),aft=Math.pow(Math.max(0,u),3.15);
    const x=u*6.79+(u>0?.49:-.58)*u*u*f;
    const w=bulge*(.085+2.32*Math.pow(Math.sin(Math.PI*t),.55)+1.76*Math.pow(t,8))*(.82+.19*f+.09*Math.sin(f*3));
    return [x,f*deckY+(1.15*fore+1.36*aft)*(.31+.69*f),s*(w+ext)];
  }
  for(const s of signs){
    const plankColors=[0x6a3424,0x86462b,0x773823,0x7d3b20,0x904725,0x733727,0x994e25,0x76361c,0x834326,0x783323];
    function strip(lo,hi,c,e=0,k=0){
      const p=[];for(let i=0;i<=38;i++)p.push(hull(i/38,lo,s,e),hull(i/38,hi,s,e));
      b.ribbon(c,p,k);
    }
    strip(-.74,1,D,-.012);
    strip(-.65,.083,0x512329);
    for(let i=1;i<10;i++)strip(i/10-.02,i/10+.071,plankColors[i],.01);
    for(let u of [.098,.49,.925]){
      strip(u-.025,u+.035,B,.054);
      strip(u-.013,u+.013,G,.071,1);
      for(let j=1;j<24;j++)orb(H,hull(j/24,u,s,.083),.044,.044,.036,1,6);
    }
    strip(.975,1.034,B,.08);strip(1.02,1.055,G,.094,1);
    for(let i=0;i<16;i++){
      const t=.044+i*.057,p=hull(t,1.03,s),q=hull(t+.057,1.03,s),a=plus(p,.51),d=plus(q,.51);
      rod(B,p,a,.073,.064);rod(B,a,d,.068);gilt(plus(a,.054),plus(d,.054),.038);
      if(i%2===0)orb(G,a,.091,.092,.091,1,7);
      if(i%3===0)rod(B,hull(t,.113,s,.039),hull(t,.447,s,.032),.076,.054);
    }
    // Brass lanterns on the forward and midship rail.
    for(const t of [.131,.49]){
      const foot=hull(t,1.04,s,.089);
      rod(D,foot,plus(foot,.788),.066,.051);
      gilt(plus(foot,.56),plus(foot,.72),.089);
      lamp(plus(foot,.96),t<.2?.196:.176);
    }
    // Framed gunports and iron barrels with hollow brass muzzles.
    const count=n+2;
    for(let i=0;i<count;i++)for(let row=0;row<(n===4?2:1);row++){
      const t=.222+i*.545/(count-1),f=n===4?.31+row*.383:.594;
      const [x,y,z]=hull(t,f,s,.069);
      const at=(d,h=0)=>[x,y+h,z+d*s];
      box(B,at(-.108),.94,.917,.334);
      box(G,at(.06),.833,.79,.087,1);box(0x1d1521,at(.119),.691,.644,.081);
      const gun=i-Math.floor((count-3)/2);
      const live=s===1&&gun>=0&&gun<3&&row===(n===4?1:0);
      const kind=live?10+2*gun:0;
      rod(M,at(.13),at(.68,.08),.246,.181,kind,16);
      rod(0x282133,at(.242,.019),at(.308,.029),.252,.25,kind,16);
      rod(0xc2863c,at(.312,.03),at(.335,.033),.235,.23,kind+1,16);
      rod(0x171728,at(.526,.057),at(.71,.085),.207,.207,kind,16);
      rod(G,at(.69,.082),at(.737,.089),.216,.216,kind+1,16);
      rod(0x130f1d,at(.74,.09),at(.758,.093),.146,.146,kind,16);
      if(live)ports[gun]=at(.758,.093);
    }
  }
  const floor=[];for(let j=0;j<=42;j++)floor.push(hull(j/42,1,-1),hull(j/42,1,1));
  b.ribbon(0xc9793a,floor,6);
  for(const t of [0,1]){
    let wall=[];for(let j=0;j<=19;j++)wall.push(hull(t,-.69+.09*j,1),hull(t,-.69+.09*j,-1));
    b.ribbon(W,wall);
  }
  for(let i=0;i<2;i++){
    const x=-2.46+4.1*i;
    box(B,[x,deckY+.09,0],1.53,.168,1.69);
    for(let k=0;k<7;k++)box(0xb3622c,[x-.6+.2*k,deckY+.22,0],.135,.121,1.55);
  }
  // An upturned stern with a stepped captain's gallery and diamond lattice windows.
  const tiers=n>=4?2:n>=2?1:0;
  for(let j=0;j<tiers;j++){
    const x=5.28+j*.67,y=deckY+1.13+1.18*j,w=3.12-j*.35,z=1.85*bulge;
    box(B,[x,y,0],w,1.44,z*2);
    for(const dy of [-.57,.57]){
      box(D,[x,y+dy,0],w+.21,.202,z*2+.31);
      box(G,[x,y+dy+.086,0],w+.241,.084,z*2+.36,1);
    }
    for(let s of signs){
      for(let i=0;i<4;i++){
        const a=x+w*(i-1.5)/4,side=(z+.016)*s;
        box(D,[a,y,side],w*.219,.982,.082);
        box(0xffad31,[a,y,side+.061*s],w*.177,.802,.061,3);
        for(let l of signs)box(B,[a,y,side+.105*s],.042,.912,.029,0,[0,0,.49*l]);
      }
      curl(G,[[x-w*.5-.9,y-.86,s*(z+.05)],[x-w*.5,y-.53,s*(z+.22)],[x-w*.5-.18,y+.42,s*(z+.22)],[x-w*.5-.49,y+.27,s*(z+.24)],[x-w*.5-.29,y,s*(z+.24)]],[.052,.128,.109,.066,.029],1);
    }
    for(let i=-2;i<=2;i++){
      box(0xffad29,[x+w*.5+.013,y,i*z*.381],.147,.79,z*.315,3);
      box(B,[x+w*.5+.11,y,i*z*.381],.094,.071,z*.346);
    }
  }
  const ty=deckY+1.86+1.18*(tiers-1);
  for(const s of signs){
    const z=1.77*s*bulge;
    const p=[6.98,ty+.33,z];
    rod(B,plus(p,-.87),plus(p,.37),.091);lamp(plus(p,.62),.276);
    if(tiers){
      rod(B,[4.31,ty-.54,z],[4.31,ty+.13,z],.085);
      lamp([4.31,ty+.24,z],.166);
      curl(G,[[6.68,ty,z],[7.38,ty+.47,z],[7.02,ty+1.03,z],[6.68,ty+.83,z],[6.88,ty+.61,z]],[.16,.14,.12,.099,.025],1);
    }
    curl(G,[[4.26,.66,s*1.77*bulge],[6.27,1.89,s*1.8*bulge],[7.25,3.54,s*1.71*bulge],[7.28,ty,z]],[.06,.17,.138,.07],1);
  }
  const wh=[2.6,deckY+1.09,0];
  rod(B,plus(wh,-1.2),wh,.134);ring(W,wh,.53,.076,0,[0,1.571,0]);
  for(let j=0;j<8;j++){
    const t=j*circle/8;gilt(wh,[wh[0],wh[1]+.697*Math.sin(t),.697*Math.cos(t)],.047);
  }
  const tip=[-10.61,deckY+2.9,0];
  const base=[-5,deckY+.62,0];
  const spar=t=>base.map((x,i)=>x+t*(tip[i]-x));
  rod(W,base,tip,.217,.078,0,12);rod(G,tip,spar(1.07),.134,.006,1);
  for(let i=0;i<7;i++)rod(i%2?B:G,spar(.28+.118*i),spar(.31+.118*i),.204-.015*i,.202-.015*i,1);
  for(let s of signs){
    curl(B,[tip,[-7.9,deckY+1.04,s*.33],[-5.37,deckY+.73,s*1.56]],.036);
    curl(G,[[-7.15,.42,0],[-7.94,deckY-.21,s*.43],[-6.58,deckY+.42,s*1.04],[-5.73,deckY-.07,1.57*s],[-5.15,deckY+.35,1.84*s]],[.102,.184,.131,.115,.035],1);
  }
  // Ram's head. Swept ridged horns sit proud of the carved bone face and sockets.
  const y=deckY+.32;
  curl(B,[[-6.79,-.56,0],[-7.59,1.04,0],[-7.94,y,0]],[.088,.26,.38]);
  orb(I,[-7.65,y,0],.67,.75,.849);
  rod(I,[-7.78,y-.22,0],[-8.26,y-1.26,0],.594,.283,0,10);
  for(let s of signs){
    orb(I,[-7.87,y-.21,.48*s],.502,.542,.39);
    orb(0x241623,[-8.181,y-.24,.656*s],.289,.319,.219);
    rod(I,[-8.44,y-.11,.28*s],[-8.02,y+.207,.847*s],.136,.174);
    orb(D,[-8.49,y-1.04,.148*s],.112,.192,.094);
    b.poly(B,[[-6.72,-.34,s*.055],[-7.63,1.04,s*.123],[-7.9,y-.12,s*.143],[-6.93,deckY+.57,s*.143]]);
    const horn=[];
    for(let i=0;i<=34;i++){
      const t=i/34,a=-1.52+6.74*t,d=1.18-.762*t;
      horn.push([-7.49+.53*Math.sin(a)*t-.37*t,y-.16+Math.cos(a)*d,s*(1.74+Math.sin(a)*d)]);
    }
    curl(0xd8862d,horn,[.46,.363,.217,.097,.012],1,12,34);
    for(let i=2;i<32;i+=3){
      const d=.45-.0128*i;
      rod(0xa05622,horn[i],horn[i+1],d+.041,d+.025,0,11);
    }
  }
  // Wind fills the cloth in two directions. The three ship classes below the
  // flagship have their own rig, deck height, beam and gun count.
  Sea.carving(b,deckY,bulge,hull);
  const rig=n===4?[[-4.74,11.02,4.32,4.64],[.02,13.07,5.81,6.11],[4.88,11.49,3.91,3.42]]:
    n===3?[[-3.14,10.48,5.54,4.92],[2.43,12.12,6.41,5.31]]:
    n===2?[[-1.88,10.21,6.62,5.33],[3.77,8.48,3.81,3.035]]:
    [[-.42,8.26,8.44,4.127]];
  // Keep the spar, its sail and its stays independent of the deck. Geometry
  // stays in model space so the port can still render the original thumbnails.
  boat.userData.rig=[];
  let last=tip;
  rig.forEach(([x,h,w,l],j)=>{
    const main=h===Math.max(...rig.map(k=>k[1]));
    const bar=h-1.94,yard=bar+.909;
    const root=deckY+(n===4&&j===2?2.99:.72)+.12*j;
    b.rod(B,[x,deckY,0],[x,root,0],.226,.191);
    b.rod(G,[x,root-.29,0],[x,root-.18,0],.236,.229,1);
    for(let i=0;i<8;i++){
      const a=i*.7854,px=x+.122*Math.cos(a),pz=.12*Math.sin(a);
      b.rod(i%2?0xc37640:0xfcc170,[px,root-.06,pz],[px+.027*Math.sin(i),root+.084+.35*(i*7%5)/5,pz],.067,.006);
    }
    const spar=new Sea.Ink(),lines=new Sea.Ink();
    const rod=spar.rod.bind(spar),orb=spar.orb.bind(spar),ring=spar.ring.bind(spar);
    const stay=lines.rod.bind(lines);
    rod(B,[x,root,0],[x,h,0],.191,.078);
    for(let k=0;k<5&&h-1-k*1.57>root;k++)rod(G,[x,h-1-k*1.57,0],[x,h-.86-k*1.57,0],.13+k*.016,.13+k*.016,1);
    orb(G,[x,h,0],.179,.197,.179,1);
    rod(W,[x,yard-.49,0],[x,yard,0],.353,.658,0,12);
    ring(G,[x,yard,0],.662,.074,1,[1.57,0,0]);
    for(let k=0;k<8;k++){
      const a=k*circle/8;rod(B,[x+.63*Math.cos(a),yard,Math.sin(a)*.63],[x+.63*Math.cos(a),yard+.39,Math.sin(a)*.63],.047);
    }
    ring(B,[x,yard+.38,0],.649,.055,0,[1.57,0,0]);
    const flag=[];
    for(let k=0;k<=24;k++){
      const t=k/24,a=x+t*(main?3.45:2.53),u=h-.064+.15*Math.sin(t*7)-t*.189;
      flag.push([a,u-(main?.98:.688)*(1-t*.37)+r()*.091,0],[a,u,0]);
    }
    spar.ribbon(0x151827,flag,7);
    const a=.814+(j-.9)*.055,c=Math.cos(a),d=Math.sin(a);
    const cross=t=>[x+t*c,bar+t*.038,.17+t*d];
    rod(B,cross(-.56*w),cross(.56*w),.102,.098);
    for(let s of signs){
      rod(G,cross(.52*w*s),cross(.578*w*s),.125,.125,1);
      rod(D,cross(.52*w*s),[x,yard,0],.026);
      for(const q of [-1,0,1])stay(D,[x+q*.81+.29,deckY+.42,s*1.795*bulge],[x,yard-.35,0],.033);
      for(let k=1;k<16;k++){
        const t=k/16,yy=T.MathUtils.lerp(deckY+.42,yard-.35,t);
        stay(B,[x-.56*(1-t),yy,s*1.795*(1-t)*bulge],[x+1.14*(1-t),yy,s*1.795*(1-t)*bulge],.023);
      }
    }
    const sail=new Sea.Ink(),points=[],faces=[],uv=[];
    function at(u,v){
      const top=Math.sin(Math.PI*u),arc=Math.sin(Math.PI*v),flare=1-.097*arc+.073*v;
      const t=(u-.5)*flare*w,bow=l*(.236*arc+.093*v+.053*top*arc)+.127;
      return [x+c*t-d*bow-.13*v,bar+.041*t-l*v+.153*top+.771*top*v*v,.17+d*t+c*bow+.061*Math.sin(u*19+.27)*arc];
    }
    for(let i=0;i<=25;i++)for(let k=0;k<=36;k++){
      const p=i*37+k;
      points.push(at(k/36,i/25));uv.push(k/36,1-i/25);
      if(i<25&&k<36)faces.push(p,p+37,p+1,p+1,p+37,p+38);
    }
    sail.build(0xffffff,points,faces,main?9:8,uv);
    for(let u of [0,1])stay(D,at(u,1),[x+.59,deckY+.67,(u-.5)*3.1*bulge],.032);
    const next=[x,h-.69,0];lines.curl(D,[last,[(last[0]+x)*.5,(last[1]+next[1])*.5-.42,0],next],.033);last=next;
    if(j===rig.length-1)stay(D,last,[6.7,ty+.12,0],.036);
    boat.userData.rig.push({x,root,h,index:boat.children.length,main});
    boat.add(spar.mesh(),sail.mesh(Sea.canvasSet()[main?0:1+j%2]),lines.mesh());
  });
  Sea.hands(b,n,deckY,bulge);
  boat.add(b.mesh(Sea.hullPaint(boat,0)));boat.userData.length=n;
  return boat;
};
