'use strict';
// Deck coordinates are stable across the firing rig, the chart and the fleet
// inspector. Reconstruct the surviving rig from confirmed hits on every view.
Sea.damageRig=(()=>{
  const T=THREE,U=Sea.U,clamp=x=>Math.min(1,Math.max(0,x));
  const ease=x=>(x=clamp(x),x*x*(3-2*x));
  const privateCloth=new WeakMap(),pivot=new T.Vector3(),offset=new T.Vector3();
  return function(boat,hits,latest=-1,age=10,lost=false,chart=false){
    const rig=boat.userData.rig,n=hits.length;
    const broken=hits.some(Boolean);
    if(!broken&&!boat.userData.damaged)return;
    boat.userData.damaged=broken;
    const station=k=>Math.min(rig.length-1,Math.floor((k+.5)*rig.length/n));
    const near=station(latest),impact=latest<0?1:ease((age-.05)/.31);
    let load=0,loose=false;
    const forces=rig.map(()=>0);
    for(let i=0;i<n;i++)if(hits[i]){
      const weight=i===latest?impact:1;
      forces[station(i)]+=weight;load+=weight;
    }
    for(let j=0;j<rig.length;j++){
      const {x,h,root,index,main}=rig[j],power=forces[j];
      const pole=boat.children[index],sail=boat.children[index+1],lines=boat.children[index+2];
      if(!privateCloth.has(sail)){
        const src=sail.material.uniforms,mat=Sea.painted(src.cloth.value);
        mat.uniforms.corsair.value=src.corsair.value;
        mat.uniforms.burnt.value=src.burnt.value;
        sail.material=mat;privateCloth.set(sail,mat);
      }
      const dt=age-.14-.14*Math.abs(j-near);
      const fall=lost?ease((dt-.24-(main?.24:0))/1.08):0;
      const t=U.time.value;
      const blast=j===near&&latest>=0?impact:0;
      const slack=clamp(power-blast+blast*ease(dt/.85));
      const spring=blast*ease((dt-.34)/.58)*Math.exp(-Math.max(0,dt-.91)*4)*Math.sin((dt-.67)*11);
      const snapped=clamp(.65*power+.09*load+.22*fall);
      const heat=latest<0?0:impact*(1-ease((dt-.27)/1.07))*(j===near?1:.21);
      sail.material.uniforms.fray.value.set(snapped,1.31+2.81*j+n*1.27,heat);
      const brokenAngle=main?.72:.98;
      let angle=slack*brokenAngle+spring*.112+slack*.026*Math.sin(t*2.08+j)+.091*Math.max(0,power-1);
      angle+=((chart?1.15:1.93)-angle)*fall;
      const sign=x<-.7?-1:1;
      const across=(chart?.32:.71)*(j%2===0?1:-1);
      const along=Math.sqrt(1-across*across);
      // The hinge stays fixed at the snapped timber, so the top describes
      // an arc. The opposite stays part as soon as the spar starts to fall.
      pivot.set(x,root,0);
      pole.rotation.set(-angle*across,.13*angle*sign,-angle*along*sign,'ZXY');
      offset.copy(pivot).applyQuaternion(pole.quaternion);
      pole.position.copy(pivot).sub(offset);
      pole.position.y-=fall*(chart?.54:1.21)+slack*.14;
      sail.position.copy(pole.position);sail.quaternion.copy(pole.quaternion);
      lines.visible=angle<.038&&!loose;
      loose=angle>=.038;
    }
    boat.updateMatrixWorld();
  };
})();
