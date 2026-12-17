'use strict';
Sea.finish=function(renderer,frame){
  const T=THREE;
  const cam=new T.OrthographicCamera(-1,1,1,-1,0,1);
  const mat=new T.ShaderMaterial({
    uniforms:{...Sea.U,scene:{value:frame.texture},depth:{value:frame.depthTexture},pixel:{value:new T.Vector2()}},
    depthTest:false,depthWrite:false,
    vertexShader:`varying vec2 st;
      void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:Sea.shared+`
      varying vec2 st;
      uniform sampler2D scene,depth;
      uniform vec2 pixel;
      float z(vec2 p){float d=textureLod(depth,p,0.).x;return .21*mix(1.,.38,fieldShape.w)/(1.-d+d*(.21/1900.));}
      void main(){
        vec4 s=texture2D(scene,st);
        vec3 c=s.rgb;
        float here=z(st);
        float ink=0.,shadow=0.;
        vec2 dir=vec2(1.,0.);
        float width=clamp(.00093/pixel.y,.73,1.65);
        vec3 glow=vec3(0.);
        for(int i=0;i<8;i++){
          vec2 off=dir*pixel*width;
          vec4 tap=texture2D(scene,st+off);
          float delta=here-z(st+off);
          float a=smoothstep(.011,.061,delta/max(1.,min(here,80.)));
          float outline=1.-smoothstep(80.,128.,here-delta);
          ink=max(ink,tap.a*a*outline);
          shadow=max(shadow,tap.a*outline*smoothstep(.004,.032,delta/here));
          vec3 q=texture2D(scene,st+off*4.).rgb;
          glow+=q*max(0.,q.r+q.g+q.b-2.53);
          dir=mat2(.7071068,-.7071068,.7071068,.7071068)*dir;
        }
        vec3 dark=palette(vec3(.085,.089,.20),vec3(.12,.054,.184),vec3(.043,.034,.139));
        c=mix(c,dark,min(.94,.586*ink+.167*shadow));
        c+=glow*(.013+.024*mood.z);
        vec2 vignette=(st-.5)*vec2(1.06,1.22);
        c*=1.028-.115*dot(vignette,vignette);
        float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
        c+=(grain-.5)*.021;
        gl_FragColor=vec4(c,1.);
      }
    `
  });
  const quad=new T.Mesh(new T.PlaneGeometry(2,2),mat);
  return ()=>{
    mat.uniforms.pixel.value.set(1/frame.width,1/frame.height);
    renderer.setRenderTarget(null);renderer.render(quad,cam);
  };
};
