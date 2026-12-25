import { BackSide, Mesh, ShaderMaterial, SphereGeometry } from 'three';
import { CLOUDS, COMMON } from './glsl.ts';
import { look } from './look.ts';

/** The dome. Follows the camera, always drawn behind everything else. */
export function makeSky(): Mesh {
  const mat = new ShaderMaterial({
    side: BackSide, depthWrite: false, depthTest: true, uniforms: { ...look },
    vertexShader: /* glsl */`
      varying vec3 vDir;
      void main(){ vDir=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position=p.xyww; }`,
    fragmentShader: /* glsl */`
      ${COMMON}
      ${CLOUDS}
      varying vec3 vDir;
      void main(){
        vec3 d=normalize(vDir);
        vec3 c=airColor(d);
        if(uNight>.01&&d.y>.02){
          vec2 q=floor(d.xz/(d.y+.35)*210.); float s=hash12(q);
          float tw=.75+.25*sin(uTime*1.7+s*90.)*(1.-uStill);
          c+=step(.9972,s)*uNight*tw*vec3(.62,.68,.8)*smoothstep(.02,.35,d.y)*(.4+1.6*hash12(q+7.));
        }
        float a=acos(clamp(dot(d,uSun),-1.,1.));
        // Larger than life and a little flattened near the horizon.
        float disc=1.-smoothstep(.0190,.0232,a), low=1.-smoothstep(.04,.42,uSun.y);
        vec3 core=mix(vec3(1.,.95,.84)*2.6,mix(uSunColor*.62,vec3(1.,.80,.46)*1.28,.62)*(1.-.22*smoothstep(.0,.0225,a)),low);
        c=mix(c,core,disc*uDisc*smoothstep(-.03,.012,d.y)*(1.-uRain));
        float moon=(1.-uDisc)*(1.-smoothstep(.0148,.0162,a)); c=mix(c,vec3(.80,.86,.95)*(.86+.14*vnoise(d.xz*160.)),moon*(1.-uRain));
        vec4 cl=cloudLayer(d);
        c=mix(c,cl.rgb,cl.a*(1.-disc*uDisc*.35));
        gl_FragColor=vec4(grade(c,gl_FragCoord.xy),1.);
      }`,
  });
  const dome = new Mesh(new SphereGeometry(900, 48, 24), mat);
  dome.frustumCulled = false; dome.renderOrder = -10; dome.matrixAutoUpdate = false; dome.name = 'sky';
  return dome;
}
