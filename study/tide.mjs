// Salt air. Original geometry in local metres. Positive Z runs into the river.
// Two geometry passes share one buffer. The first mirrors the banks and boat
// about sea level. The water shader breaks that image into strips of light.
const shared = `
precision highp float;
uniform vec2 resolution;
uniform vec4 lens; // horizontal camera position, height, horizon and focal length
uniform vec4 vessel; // x, depth, scale and yaw
uniform float time, night, sunX, flight;
float hash(vec2 p){
  vec3 v = fract(vec3(p.xyx) * vec3(.1031,.1030,.0973));
  v+=dot(v,v.yzx+19.19); return fract((v.x+v.y)*v.z);
}
float noise(vec2 p){
  vec2 a=floor(p),b=fract(p); b=b*b*(3.-2.*b);
  return mix(mix(hash(a),hash(a+vec2(1,0)),b.x),
             mix(hash(a+vec2(0,1)),hash(a+1.),b.x),b.y);
}
vec3 holdLight(vec3 c,vec2 pixel){
  return c + .026*(hash(pixel)-.5);
}
`;

const panorama = `#version 300 es
${shared}
uniform sampler2D reflection;
uniform float speed;
out vec4 ink;
float layers(vec2 p){
  float f=0.;
  for(int i=0;i<5;i++){
    f+=noise(p)*exp2(float(-i-1));
    p=mat2(2.07,-.41,.28,2.02)*p+5.25;
  }
  return f;
}
void main(){
  vec2 uv=gl_FragCoord.xy/resolution;
  float aspect=resolution.x/resolution.y;
  float r=uv.y-lens.z;
  float dx=(uv.x-sunX)*aspect;
  float h=0.094-night*.062+flight*(1.-night)*.036;
  float radius=min(.032,aspect*.038);
  vec3 gold=vec3(1.,.71,.35);
  vec3 c;
  if(r>0.){
    float d=length(vec2(dx,r-h));
    float t=smoothstep(0.,.4,r);
    vec3 air=mix(vec3(1.,.593,.366),vec3(.192,.315,.514),pow(t,.54));
    air=mix(air,mix(vec3(.84,.344,.28),vec3(.055,.115,.263),pow(t,.36)),night);
    if(flight>.5) {
      vec3 dawn=mix(vec3(.97,.754,.52),vec3(.102,.353,.572),smoothstep(.02,.52,r));
      air=mix(dawn,air,night);
    }
    float halo=exp(-3.6*d);
    c=air+vec3(.39,.28,.102)*halo;
    vec2 P=vec2(uv.x*aspect*2.8+time*.0027,r*18.);
    float flecks=layers(P*vec2(2.,1.8));
    float cloud=layers(P+flecks*.67);
    float band=smoothstep(.39,.66,cloud+.19*flecks-.08);
    float wisp=smoothstep(.42,.73,noise(P*vec2(5.,3.8))*.21+layers(P*vec2(2.,1.73))*.85);
    vec3 high=mix(vec3(.96,.64,.51),vec3(.29,.32,.48),smoothstep(.49,.74,cloud));
    high=mix(high,mix(vec3(1.,.91,.76),vec3(.45,.61,.74),smoothstep(.49,.71,cloud)),flight*(1.-night));
    c=mix(c,high*(1.-.45*night)+halo*gold*.72,band*.84);
    c+=vec3(.094,.052,.041)*wisp;
    c+=vec3(.61,.28,.085)*exp(-14.*d);
    c+=gold*.18*exp(-3.*abs(dx)-30.*abs(r-h));
    c=min(c,vec3(1.,.97,.81));
    c=mix(c,vec3(1.,1.,.98),1.-smoothstep(radius-.0007,radius+.0008,d));
    c+=vec3(.1,.065,.04)*smoothstep(.52,.64,flecks)*halo;
    c+=night*step(.9994,hash(floor(gl_FragCoord.xy*.83)))*t*.57;
  }else{
    float depth=lens.y*lens.w/max(-r,.0001);
    float x=(uv.x-.5)*depth*aspect/lens.w+lens.x;
    vec2 p=vec2(x,depth);
    float k=time*.48;
    // Long swells, a shorter opposing wave train, then little wind riffles.
    float swell=noise(p*vec2(.38,1.07)+vec2(-k*.4,k*.6));
    float chop=noise(p*vec2(1.14,5.3)+vec2(k*.38,2.*swell-k));
    float fleck=noise(p*vec2(3.6,11.7)+vec2(k,k+chop));
    float ripple=.52*swell+.32*chop+.16*fleck;
    float fine=chop*.65+fleck*.35;
    float fade=1.-smoothstep(40.,166.,depth);
    float stretch=smoothstep(0.,.56,-r);
    vec2 shift=vec2((ripple-.5)*.043/aspect,(fine-.48)*.113+.029*(swell-.5));
    vec2 sampleAt=uv+shift*(.33+stretch*1.15)*fade;
    vec4 mirror=texture(reflection,sampleAt);
    vec3 sea=mix(vec3(.12,.236,.32),vec3(.58,.49,.49),exp(5.6*r));
    sea=mix(sea,sea*vec3(.49,.58,.7),night);
    float line=exp(-abs(dx)*4.6);
    sea+=flight*(1.-night)*vec3(.008,.128,.16);
    c=sea+vec3(.49,.23,.077)*line*(1.-night*.35);
    c+=vec3(.16,.086,.037)*exp(-2.*abs(dx));
    c+=vec3(.51,.37,.26)*(ripple-.48)*(.67+fade*.7);
    float glare=exp(-abs(dx+(swell-.5)*.067)*15.);
    float glints=smoothstep(.77-.53*glare,.88-.34*glare,fine);
    c+=vec3(1.,.69,.35)*(glare*.23+glints*(glare*1.9+line*.22+.07));
    c+=gold*.18*smoothstep(.72,.86,ripple);
    c=mix(c,mirror.rgb*(.94-stretch*.3)+sea*.19,mirror.a*.94);
    // A V-shaped wake, in the same local frame as the ferry's waterline.
    vec2 point=(p-vec2(vessel.x,vessel.y))/vessel.z;
    vec2 course=vec2(cos(vessel.w),sin(vessel.w));
    float along=dot(course,point), crosswise=dot(vec2(-course.y,course.x),point);
    float abeam=abs(crosswise)-1.76+.177*min(along-4.,0.)+(fine-.5)*1.4;
    float foam=exp(-2.9*abs(abeam))*(1.-smoothstep(4.,8.,along));
    foam+=.52*exp(-.63*abs(crosswise))*(1.-smoothstep(-9.,-7.,along));
    c+=vec3(.92,.83,.68)*foam*(.17+speed)*smoothstep(-27.,-7.,along)*smoothstep(.22,.71,fine);
  }
  float vignette=smoothstep(.19,.75,length(uv-.5));
  ink=vec4(holdLight(c*(1.-vignette*.22),gl_FragCoord.xy),1.);
}`;

const geometry = `#version 300 es
${shared}
layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
layout(location=2) in vec3 color;
layout(location=3) in float group;
uniform float up, pierFigures;
out vec3 paint;
out vec3 world;
out float lamp;
mat2 turn(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
void main(){
  vec3 p=position, n=normal;
  lamp=step(1.05,color.r);
  if(group>5.5) {
    // Track a high-wing floatplane. A shallow bank exposes its wing struts.
    if(group>6.5) {
      p.yz=turn(.44+time*18.6)*p.yz;
      n.yz=turn(.44+time*18.6)*n.yz;
    }
    float fit=min(1.,1.365*resolution.x/resolution.y);
    float bank=-.145+.03*sin(time*.64);
    float tilt=-.031+.016*cos(time*.75);
    float yaw=-.61-.203*night+.046*sin(time*.27);
    p.yz=turn(bank)*p.yz;
    n.yz=turn(bank)*n.yz;
    p.xy=turn(tilt)*p.xy;
    n.xy=turn(tilt)*n.xy;
    p.xz=turn(yaw)*p.xz;
    n.xz=turn(yaw)*n.xz;
    float side=.32+.26*sin(time*.24);
    p=p*(1.55*fit)+vec3(lens.x+side*fit,9.51+.093*sin(time*.83),26.);
  }else if(group>2.5){
    float fit=min(1.,1.22*resolution.x/resolution.y);
    if(group>3.5){
      // Hold the two runners just short of the gate as the player decides.
      float anchor=(group>4.5)?-15.06:-16.94;
      float stride=min(3.,time);
      float phase=stride*6.28+.25*(group-4.);
      float bend=clamp((2.49-p.y)*2.,0.,1.);
      p.x+=(anchor-p.x)*bend*(1.-.94*cos(phase))*.79;
      p.x+=.95*smoothstep(0.,3.,stride)-.37;
      p.y+=.093*abs(sin(phase))*(1.-smoothstep(2.35,3.,stride));
      if(pierFigures<.5) p.y-=10.;
    }
    p.x*=fit;
  }else if(group>1.5){
    p.x+=sin(time*.106+p.z)*4.-flight*20.;
    p.y+=sin(time*.63+p.z)*.32+sin(time*4.7+p.z)*max(0.,p.y-8.)*.06;
  }else if(group>.5){
    p.yz=turn(.012*cos(time*1.38))*p.yz;
    p.y+=.042*sin(time*1.62);
    p.xz=turn(vessel.w)*p.xz;
    n.xz=turn(vessel.w)*n.xz;
    p=p*vessel.z+vec3(vessel.x,0,vessel.y);
  }
  if(group<.5 && p.z<16.01){
    p.x+=.079*sin(.83*time+.94*p.x+.35*p.z)*p.y;
  }
  world=p;
  float depth=p.z;
  float edge=max(0.,dot(n,normalize(vec3(.58,.38,.78))));
  float front=.5-.5*n.z;
  vec3 lit=mix(vec3(.385,.48,.68),vec3(.85,.75,.71),front*.83+n.y*.33);
  lit+=vec3(.75,.44,.19)*edge;
  vec3 pigment=(color*lit+vec3(.035,.037,.064))*(1.-night*vec3(.54,.45,.26));
  if(group>5.5) pigment+=color*vec3(.23,.18,.15);
  float haze=1.-exp(-.011*max(0.,depth-32.));
  paint=mix(pigment,color*(1.+night*.202),lamp);
  paint=mix(paint,mix(vec3(1.,.62,.48),vec3(.56,.315,.372),night),haze*(1.-lamp*.5));
  gl_Position=vec4((p.x-lens.x)*2.*lens.w*resolution.y/resolution.x,
    (p.y*up-lens.y)*2.*lens.w+(2.*lens.z-1.)*depth,
    depth*1.002-1.,depth);
}`;
const material = `#version 300 es
${shared}
in vec3 paint;
in vec3 world;
in float lamp;
out vec4 ink;
void main(){
  if(world.y<0.)discard;
  float delta=world.x-lens.x-(sunX-.5)*resolution.x/resolution.y*world.z/lens.w;
  float bloom=exp(-abs(delta)*4./world.z);
  float face=noise(vec2(world.x*3.+world.z*5.,world.y*.97));
  float leafy=smoothstep(64.,92.,world.z);
  float details=noise(vec2(world.x*2.,world.y*4.9));
  face+=leafy*.83*(details-.5);
  vec3 c=paint*(.912+.162*face);
  if(world.z<16.) c*=mix(vec3(.385,.51,.7),vec3(.86,.89,.95),smoothstep(.12,1.8,world.y));
  c+=vec3(.087,.036,.009)*bloom*(1.-.4*night);
  ink=vec4(holdLight(c,gl_FragCoord.xy),1.);
}`;

function river(){
  let seed=19471, group=0;
  const rand=()=> (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296;
  const pick=options=>options[Math.floor(rand()*options.length)];
  // One interleaved draw, with spare capacity for accents.
  const data=new Float32Array(2_000_000), palette=new Map();
  let cursor=0;
  function tri(a,b,c,key){
    if(!palette.has(key)) palette.set(key,key[0]==='!'?[1.31,.72,.31]:key.match(/../g).map(v=>parseInt(v,16)/255));
    const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2];
    const vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
    const x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;
    const len=Math.hypot(x,y,z)||1;
    const col=palette.get(key);
    for(const p of [a,b,c]){
      data[cursor++]=p[0];data[cursor++]=p[1];data[cursor++]=p[2];
      data[cursor++]=x/len;data[cursor++]=y/len;data[cursor++]=z/len;
      data[cursor++]=col[0];data[cursor++]=col[1];data[cursor++]=col[2];data[cursor++]=group;
    }
  }
  function quad(a,b,c,d,k){tri(a,b,c,k);tri(c,d,a,k);}
  const box=(x,y,z,w,h,l,k)=>{
    const X=x+w*.5,Y=y+h*.5,Z=z+l*.5;
    x-=w*.5;y-=h*.5;z-=l*.5;
    let a=[x,y,z],b=[x,Y,z],c=[X,Y,z],d=[X,y,z],e=[x,y,Z],f=[x,Y,Z],g=[X,Y,Z],i=[X,y,Z];
    quad(a,b,c,d,k);quad(i,g,f,e,k);quad(e,f,b,a,k);quad(d,c,g,i,k);
    quad(b,f,g,c,k);quad(a,d,i,e,k);
  };
  // Thin structural members, cables and rigging.
  function rod(a,b,width,key){
    let x=a[1]-b[1],y=b[0]-a[0];
    const fac=width*.5/(Math.hypot(x,y)||1);
    x*=fac;y*=fac;
    quad([a[0]+x,a[1]+y,a[2]],[b[0]+x,b[1]+y,b[2]],
         [b[0]-x,b[1]-y,b[2]],[a[0]-x,a[1]-y,a[2]],key);
  }
  function round(x,y,z,r,h,k,segments=9){
    for(let i=0;i<segments;i++){
      const edge=(i,h)=>[x+r*Math.cos(i*6.283185/segments),h,z+r*Math.sin(i*6.283185/segments)];
      quad(edge(i,y),edge(i,y+h),edge(i+1,y+h),edge(i+1,y),k);
      tri([x,y+h,z],edge(i+1,y+h),edge(i,y+h),k);
    }
  }
  function ring(x,y,z,r,w,k,segments=16){
    for(let i=0;i<segments;i++){
      const edge=(i,r)=>[x+r*Math.cos(i*6.283185/segments),y+r*Math.sin(i*6.283185/segments),z];
      quad(edge(i,r),edge(i+1,r),edge(i+1,r-w),edge(i,r-w),k);
    }
  }
  const wood='33272a',coal='141c24',brick='86402e',lamp='!',glass='19323e',cream='ffe1ad';
  // Layered live-oak canopies over the opposite bank.
  function canopy(x,y,z,w,h,k){
    for(let j=0;j<10;j++){
      const a=j*.62832, b=a+.62832;
      tri([x,y,z-.36],[x+Math.cos(a)*w,y+Math.sin(a)*h,z],
        [x+Math.cos(b)*w,y+Math.sin(b)*h,z],k);
    }
  }
  for(let level=0;level<3;level++){
    const depth=[206,132,77][level];
    const spread=depth*1.76;
    for(let x=-spread;x<spread;x+=1.8+rand()*3.7){
      let z=depth+rand()*9;
      let k=pick(['112936','352e2c','142429','473537']);
      let y=(2-level)*1.91+1.3+rand()*2.1+2*Math.cos(x*.1+level);
      if(level===2 && x>-34 && x<26)continue;
      box(x,.46,z,11,1.35,4,k);
      box(x,y*.5,z,.54,y,1,k);
      for(let j=0;j<7;j++)canopy(x+rand()*6-3,y+rand()*1.65,z-rand(),1.1+rand()*2,.58+rand()*1.51,k);
    }
  }
  function shed(x,z,w,h){
    let k=pick(['5a3731','63605b','393841','48363a']);
    box(x,h*.5,z,w,h,6,k);
    tri([x-w*.55,h,z-3],[x,h+w*.25,z-3],[x+w*.55,h,z-3],k);
    rod([x-w*.55,h,z-3.1],[x,h+w*.25,z-3.1],.32,coal);
    rod([x+w*.55,h,z-3.1],[x,h+w*.25,z-3.1],.32,coal);
    box(x+w*.3,h+.2,z-2,.7,3.4,.7,wood);
    for(let i=-w*.4;i<w*.42;i+=1.5)
      box(x+i,h*.69,z-3.1,.65,.74,.1,rand()<.52?lamp:coal);
  }
  for(let i=-14;i<=11;i++){
    const x=i*7.8;
    if(i>-3&&i<2)continue;
    shed(x,102+rand()*9,6+rand()*3,1.7+rand()*5);
  }
  // Old water tower and chimney row.
  for(const x of [-38,-35,-34,69,74]){
    const h=10+rand()*7;
    round(x,0,108,.71,h,brick);round(x,h-.67,108,.82,.56,wood);
    round(x,h-1.75,108,.75,.33,cream);
  }
  const tower=-23.36;
  for(let j=-1;j<2;j++)box(tower+j*1.71,5,85,.24,10,.24,wood);
  for(let i=0;i<2;i++)for(const j of [-1,1])
    rod([tower-j*1.7,2+i*3,85],[tower+j*1.7,5+i*3,85],.18,wood);
  round(tower,8,85,2.26,3.66,wood);round(tower,11.4,85,2.52,.55,coal);
  tri([tower-2.5,11.9,85],[tower,13.06,85],[tower+2.5,11.9,85],wood);
  box(tower,13.21,85,.21,.22,.22,lamp);
  for(let j=-5;j<2;j++)shed(-42+8*j,69+rand()*6,8,3+rand()*2);
  // Pilings, ropes and landing.
  box(-48,1.4,44,63,.57,4,wood);
  for(let i=0;i<23;i++){
    let x=-17-i*2.67;
    round(x,0,41,.23,2.6+rand()*.42,wood);
    if(i%3===0){
      box(x,3.8,42,.15,5.4,.15,coal);
      box(x,6.5,42,.29,.49,.26,lamp);
    }
  }
  // Ferry slip and the gangway behind the stern.
  group=3;
  box(-15.7,1.4,36,12,.46,3,wood);
  for(let i=0;i<6;i++){
    const x=-9.99-2.32*i;
    round(x,0,34.36,.25,2.4,coal);
    box(x,2.38,34.36,.49,.19,.52,'ae8e73');
    if(i===2||i===4){
      box(x,3.15,35,.125,4.31,.15,wood);
      box(x,5.34,35,.27,.35,.3,lamp);
      box(x,5.54,35,.45,.08,.45,wood);
    }
  }
  group=4;
  for(const [x,coat] of [[-16.94,'fa9634'],[-15.06,'192739']]){
    const z=34.87;
    canopy(x+.13,3.23,z,.157,.196,wood);
    box(x+.13,3.387,z,.375,.119,.33,coal);
    box(x+.29,3.34,z,.25,.039,.27,coal);
    rod([x+.07,3.06,z],[x-.03,2.4,z],.42,coat);
    rod([x+.02,2.98,z],[x+.32,2.7,z],.154,coat);
    rod([x+.32,2.7,z],[x+.48,2.95,z],.117,coat);
    rod([x-.11,2.98,z],[x-.46,2.69,z],.143,coat);
    rod([x-.46,2.69,z],[x-.37,2.41,z],.109,coat);
    rod([x-.03,2.47,z],[x+.27,2.09,z],.206,coal);
    rod([x+.27,2.12,z],[x+.36,1.63,z],.15,coal);
    rod([x-.03,2.47,z],[x-.19,2.06,z],.203,coal);
    rod([x-.19,2.12,z],[x-.58,1.83,z],.148,coal);
    group++;
  }
  group=0;
  for(let j=0;j<4;j++){
    let x=15.4+1.98*j,z=17+.71*j;
    round(x,0,z,.26,2.82+j*.24,wood);
    for(let i=0;i<3;i++)round(x,2.13+.13*i,z,.296,.074,'8f755c');
    for(let i=0;j<3&&i<15;i++){
      let y=a=>1.72-.62*Math.sin(a*.20944);
      rod([x+1.98*i/15,y(i),z+.71*i/15],[x+1.98*(i+1)/15,y(i+1),z+.71*(i+1)/15],.046,wood);
    }
  }
  for(let j=0;j<2;j++){
    let dir=j*2-1;
    for(let i=0;i<1800;i++){
      const x=dir*(5.2+rand()*18),z=9+rand()*7;
      const height=.78+.22*Math.cos(x*3.1)+.17*Math.sin(x*1.35);
      const y=.25+rand()*height*(1.55-.092*Math.max(0,10-Math.abs(x)));
      const k=pick(['4c3b2a','1d292c','242723','826043','231f21','413223']);
      const lean=.34*(rand()-.28);
      const a=x+lean*.33,b=x+lean*1.84;
      quad([x-.023,0,z],[a-.013,y*.57,z],[a+.013,y*.57,z],[x+.023,0,z],k);
      tri([a-.013,y*.57,z],[b,y,z],[a+.013,y*.57,z],k);
      if(i%14===0)rod([b,y,z],[b+lean*.39,y+.115,z],.043,'bb8754');
    }
  }
  group=2;
  for(let i=0;i<13;i++){
    let x=-11+19*rand(),y=10+rand()*3.1,z=29+rand()*10,r=.23+rand()*.41;
    for(let d of [-1,1]){
      let a=[x,y,z],b=[x+r*d*.44,y+.31*r,z],c=[x+d*r,y+.22*r,z];
      tri(a,b,[x+.44*d*r,y+.167*r,z],coal);
      tri(b,c,[x+.44*d*r,y+.167*r,z],coal);
    }
  }
  group=1;
  // Riveted hull. The prow rakes forward, while the bulbous stern tucks in.
  const lines=[[-8.87,.35,.95],[-8.6,1.39,.6],[-7.5,2.1,.33],[-6,2.31,.12],
    [-3,2.42,.02],[0,2.42,0],[4.6,2.27,.04],[6.7,1.97,.25],
    [8.17,1.32,.59],[9.41,.54,1.03],[10.14,0,1.42]];
  const hull=(i,y,d,over=0)=>{
    const [x,b,c]=lines[i];
    return [x+c*.55*(y-1.3),y+c*y*.24,d*(b*(.82+.11*y)+over)];
  };
  for(let i=0;i<lines.length-1;i++){
    for(let d of [-1,1]){
      for(const [base,top,tint,trim] of [[0,.32,'752e24',0],[.32,1.23,'0a2d37',0],
        [1.23,1.39,'dba24f',.02],[1.39,1.65,'0e2630',.05],[1.65,1.76,wood,.105]]){
        const a=hull(i,base,d,trim),b=hull(i,top,d,trim);
        const c=hull(i+1,top,d,trim),e=hull(i+1,base,d,trim);
        if(d===-1)quad(a,b,c,e,tint);else quad(e,c,b,a,tint);
      }
      quad(hull(i,1.76,d),hull(i,1.76,0),hull(i+1,1.76,0),hull(i+1,1.76,d),'a07652');
    }
  }
  const rail=(x1,x2,y,z,n)=>{
    for(let i=0;i<=n;i++)box(x1+i*(x2-x1)/n,y+.48,z,.05,.96,.05,coal);
    box((x1+x2)/2,y+.96,z,x2-x1+.12,.077,.095,'96522e');
    box((x1+x2)/2,y+.49,z,x2-x1,.033,.033,coal);
  };
  // Main passenger saloon and wheelhouse.
  box(-.26,2.92,0,11.92,2.35,3.71,cream);
  box(-.26,1.96,0,12.12,.43,3.86,'86351e');
  box(-.26,2.27,0,12.12,.085,3.86,wood);
  box(-.52,4.08,0,13.9,.18,4.77,'8d4026');
  box(-.52,4.21,0,14.16,.09,4.79,coal);
  box(2.72,5.17,0,4.4,1.92,2.81,cream);
  box(2.72,6.19,0,5.17,.23,3.5,brick);
  box(2.72,6.34,0,5.28,.081,3.56,coal);
  for(let d of [-1,1]){
    rail(-7.51,6.14,1.77,2.29*d,14);
    rail(-6.91,5.98,4.23,2.13*d,12);
    for(let i=-5;i<=5;i++){
      const x=i*1.053-.24;
      box(x,3.17,1.864*d,.926,1.38,.065,wood);
      box(x,3.17,1.904*d,.793,1.25,.04,i%5===0?glass:lamp);
      box(x,3.51,1.95*d,.81,.066,.035,wood);
      box(x+.19,3.22,1.95*d,.035,1.19,.03,wood);
      if(i%3!==0 && i%5!==0){
        let top=rand()*.28+2.97;
        const shift=rand()*.19-.14;
        canopy(x+shift,top,1.94*d,.14,.172,coal);
        box(x+shift,top-.19,1.94*d,.144,.23,.057,coal);
        canopy(x+shift,top-.49,1.94*d,.27,.35,coal);
      }
    }
    for(let i=0;i<4;i++){
      let x=1.21+1.008*i;
      box(x,5.44,1.445*d,.91,1.11,.081,wood);
      box(x,5.44,1.50*d,.79,1.,.056,i===3?lamp:glass);
      box(x,5.87,1.54*d,.76,.063,.06,'e89552');
    }
    for(let i=-7;i<=6;i+=3.22)box(i,2.96,2.22*d,.092,2.17,.095,wood);
    for(let x of [-4.71,3.41]){
      ring(x,2.49,2.49*d,.46,.14,'ea481b');
      for(let i of [-1,1]){
        box(x,2.49+.39*i,2.5*d,.165,.142,.057,cream);
        box(x+.39*i,2.49,2.5*d,.142,.165,.057,cream);
      }
    }
    // Fender tyres on short cords.
    for(let x of [-6.4,-2.14,1.91,5.46]){
      ring(x,.99,2.49*d,.452,.188,'101116');
      rod([x,1.34,2.49*d],[x+.08,1.81,2.49*d],.05,'c6975c');
    }
    for(let x of [4.95,5.74]){
      for(let z of [-1,0,1])box(x,x>5?3.16:5.4,z*.88,.08,1,.69,z===0?lamp:glass);
    }
    box(6.29,3.79,2.24*d,.153,.19,.14,lamp);
    box(4.88,6.17,1.84*d,.22,.157,.11,lamp);
  }
  // Chimney, engine casing, vents, steps and handholds.
  box(-2.45,4.6,0,3.56,.77,2.2,'85452d');
  round(-2.67,4.96,0,.758,2.41,coal,14);
  round(-2.67,6.24,0,.767,.63,'da4d1f',14);
  round(-2.67,6.4,0,.78,.101,cream,14);
  round(-2.67,7.28,0,.83,.15,coal,14);
  for(let x of [-4.86,-1.23]){
    round(x,4.24,-.61,.165,1.44,cream);
    round(x,5.61,-.61,.242,.23,brick);
  }
  for(let i=0;i<6;i++)box(-7.72+.28*i,1.95+.33*i,0,.38,.12,1.21,wood);
  for(let d of [-1,1])rod([-7.72,2.75,.67*d],[-6.13,4.59,.67*d],.082,coal);
  // Signal mast, halyards and pennant.
  box(2.47,7.58,0,.106,2.69,.106,wood);
  box(2.47,8.31,0,1.83,.067,.087,wood);
  box(2.47,8.95,0,.153,.157,.14,lamp);
  for(let x of [-6.69,7.82])rod([x,x<0?5.7:2.41,0],[2.47,8.55,0],.029,wood);
  box(-6.69,5.05,0,.079,1.94,.079,coal);
  box(-6.69,6.062,0,.148,.14,.134,lamp);
  tri([2.43,8.74,0],[.62,8.48,0],[2.43,8.09,0],'ca3b1d');
  round(8.13,2.04,0,.16,.82,coal);
  round(8.13,2.76,0,.26,.15,coal);
  // Flight uses an additional range of the same mesh, so the river shots keep
  // their original draw count. Aircraft axes are nose, up and span.
  const quayCount=cursor/10;
  group=6;
  const oxide='991e13', scarlet='e4381a', saffron='ffad28', ivory='fff6d5';
  const navy='0d2132', alloy='b8b6a9', black='0c1119';
  // Sweep elliptical sections for the fuselage, radial cowling and floats.
  // Each section gives station, height of centre, half-height and half-beam.
  function loft(stations,z,paint,exponent=1){
    const sections=24;
    const power=v=>Math.sign(v)*Math.pow(Math.abs(v),exponent);
    const slice=([x,y,h,w])=>Array.from({length:sections},(_,i)=>{
      const a=i*Math.PI*2/sections;
      return [x,y+h*power(Math.sin(a)),z-w*power(Math.cos(a))];
    });
    const loops=stations.map(slice);
    for(let s=0;s<loops.length-1;s++){
      const a=loops[s],b=loops[s+1];
      for(let j=0;j<sections;j++){
        const k=(j+1)%sections;
        quad(a[j],a[k],b[k],b[j],paint(s,j));
      }
    }
    for(let end of [0,loops.length-1]){
      const [x,y]=stations[end];
      for(let i=0;i<sections;i++)
        tri([x,y,z],loops[end][i],loops[end][(i+1)%sections],paint(end,i));
    }
  }
  const spine=[
    [-6.37,.34,.092,.074],[-5.78,.34,.244,.17],[-4.82,.33,.303,.26],
    [-2.82,.22,.55,.51],[-1.14,.13,.87,.75],[.34,.11,.95,.81],
    [1.34,.11,.94,.81],[1.87,.11,.94,.797],[2.54,-.039,.74,.76],[2.86,-.048,.72,.74]
  ];
  loft(spine,0,(s,j)=>{
    const band=j>5&&j<18?11-j:j>17?j-24:j;
    if(band>=0&&band<=4&&s>=4&&s<=7){
      if(band===4)return s===7?'83a5ae':'56768a';
      if(band===3)return s===7?'496c7e':'224055';
      return s===7?'274358':navy;
    }
    if(band>=0)return saffron;
    if(band===-1)return ivory;
    if(band===-2)return scarlet;
    return band===-3?oxide:navy;
  },.74);
  // Rounded engine cowl, cooling band, cylinders and spinner.
  loft([[2.65,0,.76,.769],[2.74,0,.84,.84],[2.9,0,.851,.85],
    [3.04,0,.855,.86],[3.54,0,.848,.844],[3.72,0,.789,.78],
    [3.76,0,.672,.67],[3.77,0,.632,.63]],0,
    s=>[black,navy,ivory,scarlet,scarlet,saffron,alloy,black][s]);
  for(let j=0;j<11;j++){
    const a=j*6.2832/11;
    rod([3.79,.22*Math.cos(a),.22*Math.sin(a)],
      [3.79,.59*Math.cos(a),.59*Math.sin(a)],.125,'5b6261');
  }
  loft([[3.74,0,.2,.2],[3.94,0,.17,.17],[4.18,0,.26,.26],[4.44,0,.17,.17],[4.58,0,.028,.028]],0,
    s=>[alloy,black,scarlet,saffron,saffron][s]);
  // Stepped fin and rudder with a cream sunburst.
  const fin=[[-6.25,.42],[-6.29,1.79],[-6.17,2.07],[-5.69,2.16],
    [-5.39,2.01],[-4.58,.91],[-3.68,.51]];
  for(let i=1;i<fin.length;i++){
    const [ax,ay]=fin[i-1],[bx,by]=fin[i];
    quad([ax,ay,-.062],[ax,ay,.062],[bx,by,.062],[bx,by,-.062],oxide);
  }
  for(let d of [-1,1]){
    for(let i=1;i<fin.length;i++)
      tri([-5.7,.55,d*.062],[...fin[i-1],d*.062],[...fin[i],d*.062],scarlet);
    tri([-6.265,1.86,d*.071],[-6.25,1.34,d*.071],[-4.7,1.04,d*.071],ivory);
    tri([-6.265,1.17,d*.071],[-6.25,.94,d*.071],[-4.73,1.02,d*.071],saffron);
    rod([-5.76,.54,d*.074],[-5.96,2.07,d*.074],.025,oxide);
    // Fixed tailplane with contrasting tips.
    const winglet=(span,a,b)=>[a,b,d*span];
    quad(winglet(0,-6.29,.43),winglet(2.14,-6.13,.52),winglet(2.14,-5.02,.52),winglet(0,-4.42,.43),ivory);
    quad(winglet(2.14,-6.13,.52),winglet(2.56,-5.97,.56),winglet(2.56,-5.29,.56),winglet(2.14,-5.02,.52),scarlet);
    rod([-5.53,1.63,0],[-5.41,.52,1.96*d],.032,alloy);
    // The canopy has three separate panes, each with a fine reflected rim.
    const side=(i,j)=>{
      const [x,y,h,w]=spine[i];
      const a=j*Math.PI/12;
      return [x,y+h*Math.sin(a)**.74,d*(w*Math.cos(a)**.74+.014)];
    };
    for(let i=4;i<=7;i++){
      for(let j=0;j<5;j++)rod(side(i,j),side(i,j+1),i===7?.079:.062,ivory);
      rod(side(i,0),side(i+1,0),.055,ivory);
      rod(side(i,3),side(i+1,3),.023,'b7cbce');
    }
    for(let j=0;j<5;j++){
      rod(side(8,j),side(8,j+1),.06,ivory);
    }
    rod([1.93,.98,0],[2.57,.71,0],.052,scarlet);
    rod([-2.9,.16,.536*d],[-2.28,.17,.639*d],.084,ivory);
    rod([-2.9,.24,.536*d],[-2.06,.25,.669*d],.048,ivory);
    box(1.59,.039,d*.81,.22,.047,.041,black);
    box(-1.05,.09,d*.77,.18,.043,.046,alloy);
    // A cambered, constant-chord utility wing with a raked outer panel.
    const profile=[[0,0],[.6,.042],[1.35,.085],[1.95,.106],[2.22,.156],
      [2.36,.261],[2.27,.354],[2.05,.389],[1.47,.405],[.62,.266]];
    const panels=[[0,1],[3.82,.994],[5.99,.974],[6.22,.957],[6.43,.949],
      [6.76,.938],[7.16,.898],[7.53,.844],[7.77,.68],[7.87,.41],[7.91,.091]];
    function foil(i,j){
      const [span,taper]=panels[i],[x,y]=profile[j%profile.length];
      return [(x-1.15)*taper+1.15,1.031+.038*span+y*taper,d*span];
    }
    for(let i=0;i<panels.length-1;i++){
      for(let j=0;j<profile.length;j++){
        let k=[saffron,saffron,navy,ivory,scarlet,ivory,scarlet,scarlet,scarlet,scarlet][i];
        if(i<2)k=[oxide,'e78721',saffron,saffron,scarlet,scarlet,saffron,saffron,saffron,saffron][j];
        quad(foil(i,j),foil(i+1,j),foil(i+1,j+1),foil(i,j+1),k);
      }
    }
    box(1.39,1.43,7.87*d,.177,.118,.117,lamp);
    box(2.3,1.405,3.83*d,.134,.11,.29,lamp);
    for(const x of [.26,1.89]){
      rod([.53,-.59,d*.63],[x,1.32,d*4.26],.133,navy);
      rod([.51,-.596,d*.65],[x-.02,1.29,d*4.28],.037,alloy);
      rod([x,1.29,d*2.98],[.53,-.59,d*.63],.031,alloy);
    }
    // Twin stepped floats, their flying wires and boarding step.
    const z=1.35*d;
    loft([[-3.39,-1.682,.083,.067],[-3.1,-1.69,.162,.202],
      [-1.54,-1.868,.251,.294],[.17,-1.998,.306,.331],[.2,-2.03,.371,.339],
      [1.98,-2.02,.336,.33],[3.57,-1.884,.227,.23],[4.16,-1.708,.062,.058]],
      z,(s,j)=>j===0||j===11?scarlet:j>=12?navy:s>=5?saffron:ivory,.82);
    for(let x of [-.59,1.77]){
      rod([x,-.496,d*.595],[x-.194,-1.731,z],.125,alloy);
      rod([x,-.496,-d*.595],[x-.194,-1.731,z],.032,black);
      box(x-.194,-1.763,0,.077,.103,2.72,'616c72');
    }
    rod([-.64,-1.691,z],[1.73,-.649,d*.673],.056,navy);
    rod([-.61,-.61,d*.656],[1.56,-1.671,z],.048,coal);
    box(-.104,-1.245,z,.994,.074,.327,alloy);
    box(-3.29,-1.844,z,.075,.56,.064,navy);
    tri([-3.29,-1.859,z],[-3.29,-2.225,z],[-3.59,-2.225,z],navy);
  }
  box(-5.96,2.143,0,.136,.086,.14,lamp);
  rod([-5.42,1.92,0],[.059,1.48,0],.013,black);
  // A two-bladed propeller spins about the engine's local axis.
  group=7;
  for(let d of [-1,1]){
    const tip=(a,b)=>[4.04,d*a,d*b];
    quad(tip(.1,-.055),tip(1.07,-.14),tip(1.07,.08),tip(.1,.072),black);
    quad(tip(1.07,-.14),tip(1.49,-.101),tip(1.49,.044),tip(1.07,.08),black);
    quad(tip(1.49,-.101),tip(1.638,-.062),tip(1.638,.036),tip(1.49,.044),saffron);
  }

  if(cursor>data.length)throw new Error('Tide mesh exceeds capacity');
  return {mesh:data.subarray(0,cursor),quayCount};
}

const vertex = `#version 300 es
void main(){
  vec2 v=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
  gl_Position=vec4(v*2.-1.,1.,1.);
}`;

export function mountTide(canvas){
  const gl=canvas.getContext('webgl2',{alpha:false,antialias:true,depth:true,preserveDrawingBuffer:false});
  if(!gl)throw new Error('Tide needs WebGL 2');
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  let paused=false,frame=0,disposed=false,last=0,clock=0;
  let castOff=0;
  let scene={view:'pilot',departed:false,late:false,dusk:false};
  let programs,buffer,vao,mirror,fbo,depth,count,quay;
  function build(vs,fs){
    const program=gl.createProgram();
    for(const [type,source] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
      const shader=gl.createShader(type);
      gl.shaderSource(shader,source);
      gl.compileShader(shader);
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program,shader);gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(program));
    const u={};
    for(const key of ['lens','resolution','vessel','time','night','up','speed','sunX','pierFigures','flight'])
      u[key]=gl.getUniformLocation(program,key);
    return {program,u};
  }
  function init(){
    programs=[build(vertex,panorama),build(geometry,material)];
    buffer=gl.createBuffer();
    vao=gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    const {mesh,quayCount}=river();
    quay=quayCount;
    count=mesh.length/10;
    gl.bufferData(gl.ARRAY_BUFFER,mesh,gl.STATIC_DRAW);
    [3,3,3,1].forEach((size,i)=>{
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i,size,gl.FLOAT,false,40,12*i);
    });
    mirror=gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D,mirror);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    depth=gl.createRenderbuffer();
    fbo=gl.createFramebuffer();
    resize();
  }
  let lastWidth,lastHeight;
  function resize(){
    if(paused||disposed)return;
    const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight);
    lastWidth=canvas.clientWidth;lastHeight=canvas.clientHeight;
    const scale=Math.min(devicePixelRatio||1,2,Math.sqrt(1880000/(w*h)),2700/Math.max(w,h));
    const W=canvas.width=Math.max(1,Math.round(w*scale));
    const H=canvas.height=Math.max(1,Math.round(h*scale));
    gl.viewport(0,0,W,H);
    gl.bindTexture(gl.TEXTURE_2D,mirror);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,W,H,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
    gl.bindRenderbuffer(gl.RENDERBUFFER,depth);
    gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,W,H);
    gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,mirror,0);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth);
    if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw new Error('Tide reflection unavailable');
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    redraw();
  }
  const shots={
    pilot: [0,30,-.32,-.084, .692,5.96],
    worker:[-6,25,.43,.056, .314,4.39],
    driver:[5,28,-.68,-.04,.748,6.4],
    memory:[-2,34,.12,-.074,.651,6.63],
    flight:[2,58,-.19,-.29,.78,3.19],
  };
  function render(){
    const {view,departed,late,dusk}=scene;
    const [cam,z,yaw,offset,sun,eye]=shots[view]||shots.pilot;
    const ar=canvas.width/canvas.height,f=.775;
    const flying=view==='flight';
    const cX=cam+Math.sin(clock*.075)*.11;
    const size=Math.min(1,ar*1.54);
    const scale=size*(flying ? .53 : departed ? .87 : 1);
    const yawAngle=yaw+(departed ? .23 : 0);
    const slide=view==='pilot' ? .072*Math.min(1,Math.max(0,(1-ar)/.35)) : 0;
    const cx=cam+(offset+slide+(departed ? .026 : 0))*Math.min(1,ar)*z/f;
    const progress=motion.matches ? .48 : 1-Math.exp(-.17*(clock-castOff));
    const x=cx+(departed ? 3.15*(progress-.39) : Math.sin(clock*.14)*.15)*scale;
    const night=dusk ? .95 : late ? .37 : 0.;
    function use({program,u}){
      gl.useProgram(program);
      gl.uniform2f(u.resolution,canvas.width,canvas.height);
      gl.uniform4f(u.lens,cX,eye,flying ? .449 : .665,f);
      gl.uniform1f(u.flight,flying ? 1 : 0);
      gl.uniform1f(u.sunX,flying ? (ar<.79 ? .86 : .76) : sun);
      gl.uniform1f(u.pierFigures,view==='pilot'?1:0);
      gl.uniform4f(u.vessel,x,z+(departed?progress*2.3:0),scale,yawAngle);
      gl.uniform1f(u.time,clock);
      gl.uniform1f(u.night,night);
      gl.uniform1f(u.speed,departed ? .88 : 0.);
    }
    function land(up){
      use(programs[1]);gl.uniform1f(programs[1].u.up,up);
      gl.enable(gl.DEPTH_TEST);
      gl.bindVertexArray(vao);
      gl.drawArrays(gl.TRIANGLES,0,flying ? count : quay);
    }
    gl.bindTexture(gl.TEXTURE_2D,null);
    gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);
    gl.clearColor(0,0,0,0);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    land(-1);
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    gl.disable(gl.DEPTH_TEST);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.bindTexture(gl.TEXTURE_2D,mirror);
    gl.bindVertexArray(null);
    use(programs[0]);
    gl.drawArrays(gl.TRIANGLES,0,3);
    land(1);
  }
  function tick(now){
    frame=0;
    if(disposed||paused||document.hidden||motion.matches)return;
    if(now-last>=1000/30-1){
      clock+=Math.min(.1,Math.max(0,(now-last)*.001));
      last=now;
      render();
    }
    frame=requestAnimationFrame(tick);
  }
  function redraw(){
    cancelAnimationFrame(frame);
    if(disposed||paused||document.hidden)return;
    render();
    last=performance.now();
    if(!motion.matches)frame=requestAnimationFrame(tick);
  }
  function lost(e){e.preventDefault();paused=true;cancelAnimationFrame(frame);}
  function restored(){paused=false;init();}
  init();
  const watcher=new ResizeObserver(()=>{
    if(canvas.clientWidth!==lastWidth||canvas.clientHeight!==lastHeight)resize();
  });
  watcher.observe(canvas);
  document.addEventListener('visibilitychange',redraw);
  motion.addEventListener('change',redraw);
  canvas.addEventListener('webglcontextlost',lost);
  canvas.addEventListener('webglcontextrestored',restored);
  return {
    setScene(data){
      if(data.departed&&!scene.departed)castOff=clock;
      scene={...scene,...data};
      redraw();
    },
    dispose(){
      if(disposed)return;
      disposed=true;
      watcher.disconnect();
      cancelAnimationFrame(frame);
      motion.removeEventListener('change',redraw);
      document.removeEventListener('visibilitychange',redraw);
      canvas.removeEventListener('webglcontextlost',lost);
      canvas.removeEventListener('webglcontextrestored',restored);
      if(!paused){
        gl.deleteVertexArray(vao);gl.deleteBuffer(buffer);
        gl.deleteTexture(mirror);gl.deleteFramebuffer(fbo);gl.deleteRenderbuffer(depth);
        for(const p of programs)gl.deleteProgram(p.program);
      }
    }
  };
}
