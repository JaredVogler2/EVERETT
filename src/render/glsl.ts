// Shared shader vocabulary. Colour is linear until grade() at the very end.
export const COMMON = /* glsl */`
uniform float uTime, uCloud, uLamps, uHaze, uExposure, uNight, uDisc, uRain, uFade, uStill, uMemory;
uniform vec3 uSun, uSunColor, uZenith, uHigh, uSunside, uFarside, uShade, uBounce, uCloudLit, uCloudShade, uSea, uWind;
uniform vec4 uTintWash;
#define TAU 6.28318530718
float hash12(vec2 p){ vec3 v=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); v+=dot(v,v.yzx+33.33); return fract((v.x+v.y)*v.z); }
float hash13(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float vnoise(vec2 p){
  vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash12(i),hash12(i+vec2(1,0)),f.x),mix(hash12(i+vec2(0,1)),hash12(i+1.),f.x),f.y);
}
float vnoise3(vec3 p){
  vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(mix(hash13(i),hash13(i+vec3(1,0,0)),f.x),mix(hash13(i+vec3(0,1,0)),hash13(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(hash13(i+vec3(0,0,1)),hash13(i+vec3(1,0,1)),f.x),mix(hash13(i+vec3(0,1,1)),hash13(i+vec3(1,1,1)),f.x),f.y),f.z);
}
float fbm(vec2 p){
  float f=0.,a=.5;
  for(int i=0;i<5;i++){ f+=a*vnoise(p); p=mat2(1.62,1.18,-1.18,1.62)*p+5.2; a*=.5; }
  return f;
}
// Clear air. Bright and warm toward the sun, lavender opposite, deep overhead.
vec3 airColor(vec3 d){
  float up=clamp(d.y,0.,1.);
  vec2 az=normalize(d.xz+1e-5), sz=normalize(uSun.xz+1e-5);
  float toward=dot(az,sz)*.5+.5;
  vec3 rim=mix(uFarside,uSunside,smoothstep(.28,1.,toward));
  vec3 c=mix(rim,uHigh,smoothstep(0.,.34,pow(up,.82)));
  c=mix(c,uZenith,smoothstep(.12,.86,pow(up,.74)));
  float s=clamp(dot(d,uSun),0.,1.);   // a hair over one, to the 4200th, is a black pixel
  float low=1.-smoothstep(.0,.5,uSun.y);
  c+=uSunColor*uDisc*(.055*pow(s,4.)+.17*pow(s,22.)*(.35+.65*low)+.36*pow(s,130.)*(.35+.65*low)+.52*pow(s,900.)+.9*pow(s,4200.));
  return c;
}
vec3 hazeOver(vec3 c,vec3 world,vec3 eye){
  vec3 v=world-eye; float dist=length(v); vec3 d=v/max(dist,1e-4);
  float lowAir=exp(-max(world.y,0.)*.014);
  float amount=1.-exp(-dist*uHaze*lowAir);
  vec3 tint=airColor(normalize(vec3(d.x,max(d.y,.015)*.6+.012,d.z)));
  return mix(c,tint,amount*.96);
}
// How much of this one thing you'd know anywhere.
float known=0.;
// A soft shoulder, a slightly cool toe, a little richness in the middle.
vec3 grade(vec3 c,vec2 px){
  c=mix(c,uTintWash.rgb,uTintWash.a);
  vec3 x=max(c*uExposure*1.28,0.);
  c=(x*(2.62*x+.055))/(x*(2.50*x+.62)+.135);
  float l=dot(c,vec3(.2126,.7152,.0722));
  // What you only remember has lost most of its color. The bell cord hasn't.
  if(uMemory>0.){ vec3 pale=mix(vec3(l)*vec3(1.03,1.,.94),c,.17)*.82+.045; c=mix(c,mix(pale,c,known),uMemory); }
  c=max(mix(vec3(l),c,1.10),0.);
  c=pow(min(c,1.),vec3(1./2.2));
  c=c*.965+vec3(.020,.018,.036)*(1.-smoothstep(0.,.5,l));
  c+=(hash12(px+fract(uTime*7.31)*61.*(1.-uStill))-.5)*.017;
  return c*(1.-uFade);
}
`;

export const CLOUDS = /* glsl */`
vec2 cloudSpace(vec3 d,out vec2 fineAt){
  vec2 p=d.xz/(d.y+.145);
  vec2 w=normalize(uWind.xz); vec2 q=vec2(dot(p,w)*.40,dot(p,vec2(-w.y,w.x))*1.42)+vec2(uTime*.0026*(1.-uStill),11.3);
  fineAt=q*vec2(4.2,6.1); return q;
}
vec3 cloudPaint(float body,float bend,float s,float cover){
  // Lit from beneath and beside while the sun is low, slate where it is thick.
  float thick=smoothstep(cover+.06,cover+.36,body);
  float lit=clamp(.40+.50*pow(s,3.)+.95*(bend-.46)-.86*thick*(1.-.55*pow(s,9.)),0.,1.);
  vec3 c=mix(uCloudShade,uCloudLit,lit);
  return c+uSunColor*uDisc*(.30*pow(s,22.)+.11*pow(s,5.)*(1.-thick));
}
vec4 cloudLayer(vec3 d){
  if(d.y<.004) return vec4(0.);
  vec2 f; vec2 q=cloudSpace(d,f);
  float bend=fbm(q*1.1+3.1), body=fbm(q*1.45+bend*1.25), fine=fbm(f+body*2.2);
  float cover=mix(.66,.24,uCloud), s=max(dot(d,uSun),0.);
  float shape=body+.15*(fine-.5);
  float m=smoothstep(cover,cover+.17,shape);
  float wisp=smoothstep(.50,.78,fine*.55+body*.52)*.30*(1.-uCloud*.4);
  vec3 c=cloudPaint(shape,bend,s,cover);
  float edge=m*(1.-m)*4.; c+=(uCloudLit*.20+uSunColor*uDisc*.22*pow(s,14.))*edge*(.35+pow(s,3.));
  return vec4(c,clamp(m*.94+wisp,0.,1.)*smoothstep(.0,.075,d.y));
}
/** What a rippled river remembers of the same sky. */
vec4 cloudSoft(vec3 d){
  if(d.y<.004) return vec4(0.);
  vec2 f; vec2 q=cloudSpace(d,f);
  float bend=vnoise(q*1.1+3.1)*.6+.2, body=vnoise(q*1.45+bend*1.25)*.62+vnoise(q*3.1+4.)*.38;
  float cover=mix(.66,.24,uCloud);
  return vec4(cloudPaint(body,bend,max(dot(d,uSun),0.),cover),smoothstep(cover-.06,cover+.26,body)*.9*smoothstep(.0,.075,d.y));
}
`;
