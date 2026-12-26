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
      // Stars come in every brightness, mostly faint, and are never on a grid.
      vec3 stars(vec3 d){
        vec3 sum=vec3(0.), a=abs(d); vec2 f; float side; if(a.y>=a.x&&a.y>=a.z){ f=d.xz/a.y; side=0.; } else if(a.x>=a.z){ f=d.zy/a.x; side=sign(d.x)*3.; } else { f=d.xy/a.z; side=sign(d.z)*7.; }
        for(int i=0;i<2;i++){ float k=i==0?17.:62.; vec2 q=f*k, c=floor(q); vec2 h=c+side*31.+float(i)*17.; float r=hash12(h); if(r<(i==0?.42:.40)) continue;
          vec2 p=c+.2+.6*vec2(hash12(h+3.1),hash12(h+9.7)); float l=length(q-p)/k, m=pow(hash12(h+5.3),i==0?5.5:3.), tw=.8+.2*sin(uTime*(1.2+3.*r)+r*90.)*(1.-uStill);
          float w=max(.00062,length(fwidth(f))*.52); sum+=mix(vec3(1.,.80,.62),vec3(.72,.83,1.),hash12(h+1.9))*exp(-l*l/(w*w))*m*tw*(.00095*.00095/(w*w))*(i==0?2.4:.30); }
        return sum;
      }
      void main(){
        vec3 d=normalize(vDir), c=airColor(d.y<0.?normalize(vec3(d.x,-d.y*.2,d.z)):d); // past the edge of what there is, the horizon goes on
        if(uNight>.01&&d.y>.01) c+=stars(d)*uNight*smoothstep(.01,.36,d.y)*.42;
        float a=acos(clamp(dot(d,uDay),-1.,1.));
        if(uDisc>.5){ // The sun is darker at its rim, and not so round once it is in the haze.
          float r=a/.0088, disc=1.-smoothstep(.93,1.07,r); float rim=sqrt(max(1.-r*r,0.));
          c+=uSunColor*uDisc*disc*(.45+.55*rim)*26.*smoothstep(-.012,.004,d.y)*(1.-uRain);
        } else {
          float b=acos(clamp(dot(d,uSun),-1.,1.)), r=b/.0105, disc=1.-smoothstep(.93,1.05,r); vec3 u=normalize(cross(vec3(0.,1.,0.),uSun)), w=cross(uSun,u); vec2 q=vec2(dot(d,u),dot(d,w))/.0105;
          float sea=smoothstep(.42,.62,vnoise(q*2.1+7.)*.7+vnoise(q*5.3)*.3); c+=vec3(.90,.95,1.)*disc*(1.-.42*sea)*(.7+.3*sqrt(max(1.-r*r,0.)))*1.6*(1.-uRain)+uSunColor*(.9*exp(-b*26.)+.16*exp(-b*5.));
        }
        vec4 cl=cloudLayer(d); c=mix(c,cl.rgb,cl.a);
        gl_FragColor=vec4(grade(c,gl_FragCoord.xy),1.);
      }`,
  });
  const dome = new Mesh(new SphereGeometry(900, 48, 24), mat);
  dome.frustumCulled = false; dome.renderOrder = -10; dome.matrixAutoUpdate = false; dome.name = 'sky';
  return dome;
}
