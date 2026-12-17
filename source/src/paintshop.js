'use strict';
// A matching engraving on the sailcloth and on the sailmaker's sample swatches.
const Heraldry=[
 'M17 81l9-10-6-6 7-7 6 6 53-52-6 18-40 40 6 6-7 7-6-6-10 10ZM83 81l-9-10 6-6-7-7-6 6-53-52 6 18 40 40-6 6 7 7 6-6 10 10Z',
 'M50 4l8 29 22-13-13 22 29 8-29 8 13 22-22-13-8 29-8-29-22 13 13-22-29-8 29-8-13-22 22 13ZM50 37a13 13 0 1 0 .1 0Z',
 'M49 10C18 10 14 43 33 51Q17 64 12 39Q-2 68 31 64Q21 79 9 73Q20 91 40 63Q44 83 28 88Q46 96 50 72Q55 96 72 88Q56 83 60 63Q80 91 91 73Q79 79 69 64Q102 68 88 39Q83 64 67 51C86 43 82 10 49 10ZM32 39Q47 39 47 50Q34 52 32 39ZM68 39Q53 39 53 50Q66 52 68 39Z',
 'M12 30L34 50L50 15L66 50L88 30L78 69H22ZM23 74H77V82H23ZM9 26a5 5 0 1 1 .1 0M50 15a6 6 0 1 1 .1 0M91 26a5 5 0 1 1 .1 0',
 'M75 78A39 39 0 1 1 44 11Q16 62 75 78ZM68 11l4 14 14 4-14 4-4 14-4-14-14-4 14-4ZM83 47l3 7 7 3-7 3-3 7-3-7-7-3 7-3Z',
 'M51 4l-7 25-32-14 6 16 24 11-27-2 12 12 15 1-13 8 10 1-8 30 35-45-14 4 25-13 11-21-26 13 5-18Z'
];
Sea.makeMarks=function(){
  const c=document.createElement('canvas'),s=512;
  c.width=s*3;c.height=s*2;
  const ctx=c.getContext('2d');ctx.fillStyle='white';
  Heraldry.forEach((path,i)=>{
    ctx.save();ctx.translate((i%3)*s,Math.floor(i/3)*s);ctx.scale(s/100,s/100);
    ctx.fill(new Path2D(path),'evenodd');ctx.restore();
  });
  const marks=new THREE.CanvasTexture(c);marks.anisotropy=4;Sea.U.marks.value=marks;
};
Sea.carving=function(b,h,w,hull){
  // Surface 21..24 is selected per fleet in the hull vertex shader.
  for(const s of [-1,1]){
    const at=(x,y,z)=>[x,h+y,z*s];
    for(let i=0;i<4;i++){
      const p=hull(.132+i*.037,1.04,s,.19);
      b.rod(i%2?0x72d9fc:0xd9feff,p,[p[0]-.56,p[1]+1.6-.25*i,p[2]+s*.31],.32,.006,21,5);
    }
    for(let i=0;i<4;i++){
      const x=-4.89+2.67*i,z=w*(i===0?1.87:2.55);
      b.gem(0x085c57,at(x,-.06,z),.32,.45,22);
      b.gem(0x16f9aa,at(x,-.04,z+.1),.247,.347,22);
    }
    b.gem(0x29f5ab,at(-8.24,.1,.79),.155,.187,22);
    for(let i=0;i<5;i++){
      const a=i/4;
      b.curl(i%2?0xffbe38:0xffe6a1,[at(-7.3,.15,1.98),at(-5.77,.57-a,2.1),
        at(-3.23-1.6*a,2.75-3.22*a,2.91)],[.077,.278,.008],23,6,12);
    }
    b.gem(0xff511e,at(-7.23,.43,2.05),.41,.63,23);
    for(let i=0;i<5;i++){
      const x=-7.65+.175*i,z=.22+.278*i,y=i%2?.54:.861;
      b.rod(0xffc442,at(x,1.07,z),at(x-.08,1.13+y,z+.16),.246,.065,24,7);
      b.orb(0xf31c35,at(x-.08,1.16+y,z+.16),.12,.13,.12,24,7);
    }
    b.rod(0xfac23e,at(-7.75,1.1,0),at(-6.81,1.1,1.52),.227,.21,24,10);
    b.gem(0xf42027,at(-7.34,1.09,.94),.19,.25,24);
    b.gem(0xff300e,at(-8.24,.1,.79),.149,.209,24);
  }
};
