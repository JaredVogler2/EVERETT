// The skin of your own hands. No photograph is sharp enough for a hand at
// forty centimeters, so everything a hand has is drawn here, line by line, on
// the plan of the hand: the folds over the knuckles, the creases of the palm,
// tendons, veins, nails. It is the same at any distance, it knows who the hand
// belongs to and how old they are, and it knows how far each finger is bent.
//
// Lengths are millimeters on a hand 190 long: a runs to the fingertips, c
// towards the thumb, n out of the back. See plan.ts.

/** What a hand has to be told about: twenty places, ten bends, four sets of sliders. */
export const OWN_SKIN = /* glsl */`
uniform vec4 uKnob[20], uBend[10], uHand[4];
vec3 hG; float hInk, hPx, hVar;
/** A fold where x is 0: a sharp line at the bottom of a soft valley. It never gets thinner than a point of the screen, only fainter, and it is not equally deep everywhere. */
void crease(float x,vec3 way,float w,float deep,float on){ on*=hVar; if(on<.02) return; float a=abs(x),W=sqrt(w*w*2.2+hPx*hPx*.5); if(a>W*4.) return; float e=exp(-a/W),core=sqrt(w*w*.18+hPx*hPx*.35); deep*=on; hG+=way*((x<0.?-1.:1.)*min(1.,a/(core*.9))*deep*e*w*1.7/(W*W)); hInk+=deep*(exp(-x*x/(core*core))*w*.42/core*.85+.22*e); }
/** The same the other way up: something lies under the skin. */
float ridge(float x,vec3 way,float w,float high,float on){ if(on<.02||abs(x)>w*3.) return 0.; float e=exp(-x*x/(w*w))*on; hG-=way*(2.*x/(w*w)*high*e); return e; }
/** Many folds side by side, every so many millimeters. */
void pleats(float x,vec3 way,float every,float deep,float on){ float k=6.2832/every,c=.5+.5*cos(x*k),fade=exp(-hPx*hPx*5./(every*every))*on; if(fade<.02) return; float f=c*c*c; hG+=way*(deep*fade*1.5*c*c*sin(x*k)*k); hInk+=deep*fade*f; }
/** How far from a stretch of line, and which way that is. */
float off_(vec2 p,vec2 a,vec2 b,out vec2 way){ vec2 d=b-a,q=p-a; float t=clamp(dot(q,d)/dot(d,d),0.,1.); q-=d*t; float l=length(q); way=q/max(l,1e-3); return l; }
/** Short faint lines strewn over a palm, most of them lying the same way. */
void strewn(vec2 q,float cell,float lie,float deep,float on){ if(on<.02) return; vec2 g=q/cell,b=floor(g-.5); for(int i=0;i<4;i++){ vec2 c=b+vec2(i&1,i>>1); float h=hash12(c+lie*7.),k=hash12(c*1.7+31.+lie),t=lie+(h-.5)*1.5; vec2 d=(g-c-vec2(.25)-.5*vec2(k,fract(h*9.7)))*cell,a=vec2(cos(t),sin(t)); float l=dot(d,a),x=dot(d,vec2(-a.y,a.x))+(k-.5)*.06*l*l; crease(x,vec3(-a.y,a.x,0.),.16,deep*(.3+k),on*smoothstep(cell*.62,cell*.25,abs(l))); } }
/** Round marks, one at most to a cell: how much of one is here. */
float dots(vec2 q,float cell,float seed,float share,float small_,float big){ vec2 g=q/cell,b=floor(g-.5); float s=0.; for(int i=0;i<4;i++){ vec2 c=b+vec2(i&1,i>>1); float h=hash12(c+seed),k=hash12(c*1.3+seed*3.+17.); if(h>share) continue; vec2 d=(g-c-.3-.4*vec2(k,fract(k*37.)))*cell; float R=mix(small_,big,fract(h*91.)*k),r=length(d*vec2(1.,.8+.4*fract(k*11.)))+(vnoise(q*(1.6/R)+c)-.5)*R*.8; s=max(s,smoothstep(R*1.15,R*.45,r)*(.5+.5*fract(h*57.))); } return s; }
const vec4 VEIN[11]=vec4[11](vec4(82.,-23.,60.,-21.),vec4(60.,-21.,38.,-13.),vec4(38.,-13.,10.,-19.),vec4(10.,-19.,-70.,-22.),vec4(84.,16.,64.,11.),vec4(64.,11.,42.,15.),vec4(42.,15.,14.,24.),vec4(14.,24.,-80.,20.),vec4(60.,-21.,55.,-4.),vec4(55.,-4.,64.,11.),vec4(38.,-13.,-10.,2.));
const vec2 NAIL[5]=vec2[5](vec2(6.3,13.6),vec2(5.4,14.6),vec2(4.95,12.9),vec2(5.05,11.8),vec2(4.15,8.6));
vec3 ownHand(vec3 V,float dist,out vec3 ambient){
  int tag=int(vPart.y+.5),side=tag&1,dig=tag>>1; float s=side==0?1.:-1.,k=uHand[0].x,old=uHand[0].z,kid=uHand[0].w,lines=uHand[1].z; vec3 px=dFdx(vAt),py=dFdy(vAt),rx=dFdx(vRest),ry=dFdy(vRest),p=vec3(-vRest.z,vRest.x*s,vRest.y)*k,ra=vec3(-rx.z,rx.x*s,rx.y)*k,rb=vec3(-ry.z,ry.x*s,ry.y)*k,N=normalize(vec3(-vWas.z,vWas.x*s,vWas.y)); hG=vec3(0.); hInk=0.; hPx=max(length(ra),length(rb));
  vec2 q=vec2(p.x,p.y/uHand[0].y); hVar=.40+1.15*smoothstep(.12,.88,vnoise(p.xy*.135+p.z*.05+5.)); float n1=vnoise3(vRest*95.+7.),n2=vnoise3(vRest*270.+3.),back=smoothstep(.02,.5,N.z),pad=smoothstep(.05,.55,-N.z),red=0.,tip_=0.,nail=0.,moon=0.,white=0.,dirt=0.,hx=0.,hy=0.,shut=0.; 
  // which finger this belongs to is only known by the triangle; where one begins in the palm is worked out again here, so that nothing ends at an edge
  vec3 tA=uKnob[0].xyz,tD=uKnob[1].xyz-tA; float tt=dot(p-tA,tD)/dot(tD,tD),th=smoothstep(.10,1.,tt)*(1.-smoothstep(17.,27.,length(p-tA-tD*clamp(tt,0.,1.5)))); if(dig==0) th=max(th,smoothstep(.75,1.05,tt)); vec3 tU=normalize(mix(vec3(0.,0.,1.),vec3(-.44,.52,.73),th)); if(dig==5||dig==0){ back=smoothstep(.02,.48,dot(N,tU)); pad=smoothstep(.04,.52,-dot(N,tU)); }
  float reach=1.; if(dig==5){ if(th>.25) dig=0; else if(q.x>uKnob[4].x-12.){ float c=q.y*uHand[0].y; dig=c>(uKnob[4].y+uKnob[8].y)*.5?1:c>(uKnob[8].y+uKnob[12].y)*.5?2:c>(uKnob[12].y+uKnob[16].y)*.5?3:4; } }
  vec4 bend=dig<5?uBend[side*5+dig]:vec4(0.);
  if(dig<5){
    vec4 A=uKnob[dig*4],B=uKnob[dig*4+1],C=uKnob[dig*4+2],E=uKnob[dig*4+3]; vec3 D=normalize(E.xyz-B.xyz),U=dig==0?tU:vec3(0.,0.,1.); U=normalize(U-D*dot(U,D)); vec3 S=cross(U,D),r=p-B.xyz; float t=dot(r,D),x=dot(r,S),R=B.w,on=dot(N,U),wob=(vnoise(vec2(x*.33+float(dig)*9.,t*.22+s))-.5)*1.5; reach=smoothstep(R*1.75,R*1.25,abs(x)); if(dig==0&&tag>>1==5) reach*=smoothstep(.25,.62,th); if(dig>0){ back=smoothstep(.02,.48,on); pad=smoothstep(.04,.52,-on); } float pd=pad*reach,bk=back*reach;
    // over the middle joint the skin has to be long enough for a bent finger: straight, it lies in folds that meet at the sides
    float y=(t+wob*.5)/(1.-.45*min(1.,x*x/(R*R*1.15))); pleats(y,D,mix(2.0,1.55,kid),mix(.17,.34,old)*lines,exp(-y*y/(5.4*5.4))*bk*(1.-.88*smoothstep(.16,.75,bend.y))); red=max(red,exp(-t*t/60.)*bk);
    if(C.w>0.){ float t2=t-C.w,y2=(t2+wob*.4)/(1.-.4*min(1.,x*x/(R*R))); pleats(y2,D,1.45,mix(.10,.22,old)*lines,exp(-y2*y2/8.5)*bk*(1.-.8*smoothstep(.16,.7,bend.z))); red=max(red,.7*exp(-t2*t2/26.)*bk); crease(t2-.4+.020*x*x+wob*.35,D,.46,.48,pd); crease(t2+1.4+.01*x*x-wob*.6,D,.20,.14,pd); }
    { float th=dig==0?.45:1.; crease(t-1.7+.018*x*x+wob*.4,D,.46,.50*th,pd); crease(t+1.6+.012*x*x-wob*.5,D,.42,.36*th,pd); crease(t+.1+.03*x*x-wob*.9,D,.22,.16*th,pd); } float root=t+(dig==0?A.w*.86:A.w*.55); if(dig>0){ crease(root-1.4-.010*x*x+wob*.5,D,.44,.46,pd); crease(root+2.0-.012*x*x-wob*.4,D,.36,.26,pd); }
    for(int i=0;i<3;i++){ float z=t-(i==0?-A.w*.27:i==1?C.w*.38:C.w*.66); crease(z+wob*2.1+x*(.05+.03*float(i)),D,.18,.13*(.5+old),pd*.8); }
    float tip=smoothstep(C.w+3.,length(E.xyz-B.xyz)-1.,t); tip_=tip; red=max(red,tip*(.35+.65*pad)); shut=pad*clamp(bend.x*.45+bend.y*.65,0.,1.);
    vec2 g=vUv*8.-4.; if(g.y>-1.2&&back>.02){
      vec2 H=NAIL[dig]; float len_=uHand[2].w*H.y*.5,e3=(uHand[2].w-.10*g.x*g.x-g.y)*H.y,w=max(hPx*.6,.10),ry=g.y*H.y<len_?.92*H.x:.30*H.x; vec2 P=vec2(g.x*H.x,(g.y+.07*g.x*g.x)*H.y-len_),r2=vec2(.86*H.x,ry),e=abs(P)-vec2(H.x,len_)+r2; float in_=min(H.x-abs(P.x),len_-abs(P.y)); if(e.x>0.&&e.y>0.){ float l=length(e/r2); in_=min(in_,(1.-l)*l/max(length(e/(r2*r2)),1e-3)); } nail=smoothstep(-w,w,in_);
      moon=smoothstep(.29,.20,g.y-.30*g.x*g.x)*nail*(dig==0?1.:dig<3?.75:.35); white=smoothstep(.0,.10,g.y-(uHand[2].w-.115)+.10*g.x*g.x)*nail; dirt=smoothstep(.9,.1,abs(e3+.05))*nail;
      // the plate lies a little lower than the skin that holds it, and the skin rolls over its edge
      float edge=smoothstep(-1.5,-.35,in_)*(1.-nail)*step(0.,e3+.6),h1=-.30*exp(-pow((in_+.05)/.34,2.))*(-2.*(in_+.05)/.1156)-.16*nail*smoothstep(1.2,.2,in_); if(e3>.4||in_<e3-.05){ hx+=h1*dFdx(in_)/k; hy+=h1*dFdy(in_)/k; } hInk+=.13*exp(-pow((in_+.1)/.34,2.))*step(.3,e3); red=max(red,edge*.8);
      float rib=cos(g.x*31.+n1*2.)*uHand[2].y*nail; hx+=rib*.035*dFdx(g.x)*H.x/k*exp(-hPx*3.); hy+=rib*.035*dFdy(g.x)*H.x/k*exp(-hPx*3.); }
  }
  // ---- the back of the hand and the inside of it
  float arm=smoothstep(4.,-26.,q.x),low=dig==0?1.-smoothstep(.55,1.15,tt):dig<5?smoothstep(uKnob[dig*4+1].x-uKnob[dig*4].x,0.,q.x-uKnob[dig*4].x):1.; vec2 warp=(vec2(vnoise(q*.075+4.),vnoise(q*.075+31.))-.5)*9.,w2; float vein=0.;
  if(back*low>.02){
    float on=back*low;
    for(int f=1;f<5;f++){ vec2 K=vec2(uKnob[f*4].x,uKnob[f*4].y/uHand[0].y),d=q-K; float b=uBend[side*5+f].x,u=clamp((q.x+10.)/(K.x+10.),0.,1.),c0=K.y*.30,x=q.y-mix(c0,K.y,u); ridge(x,normalize(vec3((c0-K.y)/(K.x+10.),1.,0.)),2.3,.62*uHand[1].y,on*smoothstep(.04,.34,u)*(1.-smoothstep(.80,.97,u))*mix(1.,.55,b));
      float e=exp(-dot(d*d,vec2(.0125,.0145)))*on; red=max(red,e*mix(.75,1.,b)); pleats(d.x+.9*sin(d.y*.55)+warp.x*.25,vec3(1.,0.,0.),2.3,.10*lines*(.6+old),e*(1.-.95*smoothstep(.15,.6,b)));
      if(f<4){ vec2 K2=vec2(uKnob[f*4+4].x,uKnob[f*4+4].y/uHand[0].y),m=q-mix(K,K2,.5)+vec2(17.,0.); float z=exp(-dot(m*m,vec2(.0030,.030)))*on*uHand[1].y; hG+=vec3(m.x*.006,m.y*.06,0.)*z*.85; } }
    { vec2 way; float x=off_(q,vec2(-6.,15.),vec2(48.,43.),way); ridge(x,vec3(way,0.),2.5,.60*uHand[1].y,on*(1.-smoothstep(30.,50.,q.x))); }
    vec2 v=q+warp*.62; float near_=9.; vec2 way=vec2(0.); for(int i=0;i<11;i++){ float d=off_(v,VEIN[i].xy,VEIN[i].zw,w2); if(d<near_){ near_=d; way=w2; } } float full=uHand[1].x*on*smoothstep(.18,.62,vnoise(q*.052+19.)+.22); vein=ridge(near_,vec3(way,0.),1.75,.50,full); vein=max(vein,full*exp(-near_*near_/9.)*.8);
  }
  if(pad*low>.02||arm>0.){
    float on=pad*low; crease(q.x-66.-.012*(q.y+20.)*(q.y+20.)+warp.x*.24,normalize(vec3(1.,-.024*(q.y+20.),0.)),.50,.52,on*smoothstep(-44.,-34.,q.y)*smoothstep(19.,4.,q.y)); crease(q.x-46.-.27*(q.y+28.)-.0022*(q.y+28.)*(q.y-34.)+warp.y*.26,normalize(vec3(1.,-.27,0.)),.48,.48,on*smoothstep(-32.,-12.,q.y)*smoothstep(38.,32.,q.y));
    { vec2 d=q-vec2(20.,53.); float l=length(d); crease(l-44.+warp.x*.20,vec3(d/max(l,1.),0.),.54,.56,on*smoothstep(-8.,14.,q.x)*smoothstep(67.,58.,q.x)*step(q.y,53.)); } crease(q.y+3.+warp.y*.8+.05*(q.x-40.),vec3(.05,1.,0.),.26,.17,on*smoothstep(14.,26.,q.x)*smoothstep(60.,44.,q.x)*.8);
    crease(q.x-71.-.008*(q.y+20.)*(q.y+20.)+warp.y*.4,normalize(vec3(1.,-.016*(q.y+20.),0.)),.24,.16,on*smoothstep(-40.,-26.,q.y)*smoothstep(4.,-8.,q.y));
    strewn(q,11.,1.2,.17*lines,on); strewn(q+vec2(5.,3.),8.,.35,.13*lines,on*smoothstep(30.,55.,q.x)); strewn(q*vec2(1.,1.)+19.,9.,2.3,.13*lines,on*smoothstep(8.,24.,q.y));
    float wr=smoothstep(.0,.5,-N.z); crease(q.x+3.5+.006*q.y*q.y+warp.x*.12,vec3(1.,0.,0.),.55,.48,wr); crease(q.x+10.5+.005*q.y*q.y-warp.x*.10,vec3(1.,0.,0.),.45,.30,wr);
    float a=q.x*.55+q.y*.83+warp.x*.8,b=q.x*.80-q.y*.60+warp.y*.8; pleats(a,vec3(.55,.83,0.),3.1,.022,on*smoothstep(.45,.75,n1)*lines); pleats(b,vec3(.80,-.60,0.),2.7,.020,on*smoothstep(.55,.35,n1)*lines); shut=max(shut,on*.25*(uBend[side*5+2].x+uBend[side*5+3].x)*smoothstep(10.,70.,q.x));
  }
  // ---- the net of fine lines that all skin has, and its grain
  float soft_=1.-nail,close=1.-smoothstep(.9,2.2,dist); { float turned=smoothstep(.45,.80,abs(N.y)); vec2 h=q; vec3 hy_=vec3(0.,1.,0.); float net=mix(.018,.030,old)*(1.-kid*.6)*(1.-pad*.65)*soft_*lines*(1.-turned),a=h.x*.86+h.y*.50+n1*.5,b=h.x*.42-h.y*.91+n1*.6,m1=vnoise(h*.27+2.),m2=vnoise(h*.24+31.); pleats(a,vec3(.86,0.,0.)+hy_*.50,1.30,net*smoothstep(.25,.75,m1)*1.3,1.); pleats(b,vec3(.42,0.,0.)-hy_*.91,1.18,net*smoothstep(.25,.75,m2)*1.3,1.);
    if(turned>.5){ h=vec2(p.x,p.z); hy_=vec3(0.,0.,1.); } vec4 P=texture(uDetail,vec3(h/11.,0.)); hG+=(vec3(1.,0.,0.)*(P.x*2.-1.)+hy_*(P.y*2.-1.))*mix(1.,.35,smoothstep(.0,.5,.5-abs(turned-.5)))*close*soft_*mix(.10,.17,old); hInk+=(.75-P.z)*.10*close*soft_; }
  hx+=dot(hG,ra)/k; hy+=dot(hG,rb)/k;
  // ---- color
  vec3 tone=uMe[0].rgb; float pale=smoothstep(.04,.45,light_(tone)),in2=max(pad,0.)*smoothstep(-30.,0.,q.x); vec3 inside=mix(mix(tone*1.6,vec3(.36,.20,.145),.62),tone*vec3(1.09,.93,.87),smoothstep(.12,.75,pale)),col=mix(tone,inside,in2); { float hol=exp(-dot((q-vec2(48.,-4.))*vec2(.030,.044),(q-vec2(48.,-4.))*vec2(.030,.044))),bl=vnoise(q*.105+3.)*.62+vnoise(q*.31+9.)*.38; col*=mix(vec3(1.),mix(vec3(1.05,1.03,.95),mix(vec3(1.02,.90,.86),vec3(1.04,.83,.77),pale),clamp(smoothstep(.30,.74,bl)*(1.-.75*hol)+.22*(1.-hol),0.,1.)),in2*(1.-tip_)); col*=mix(vec3(1.),mix(vec3(1.02,1.02,1.0),vec3(1.0,.92,.90),smoothstep(.3,.75,bl)),(1.-in2)*.8); }
  col*=(.90+.13*n1+.07*n2)*exp((n1-.5)*vec3(.07,-.10,-.05)); col*=mix(vec3(1.),mix(vec3(.70,.60,.56),vec3(1.05,.77,.70),pale),clamp(red*uHand[2].z*(1.-nail),0.,1.)*mix(1.,.55,in2)); col=mix(col,col*mix(vec3(.80,.86,.92),vec3(.76,.90,1.0),pale),vein*mix(.55,.85,pale));
  vec2 sk=vec2(q.x+p.z*.4,q.y*1.1-p.z*.7)+s*40.; float spot=0.; if(uHand[2].x>.02&&back>.02) spot=max(dots(sk,10.5,3.,.62*uHand[2].x,.8,2.9),dots(sk,5.5,29.,.5*uHand[2].x,.35,.9)*.8)*back*(1.-nail); col*=mix(vec3(1.),vec3(.72,.55,.43),spot*.72); if(uMe[3].y>.02&&in2<.98&&hPx<1.) col*=mix(vec3(1.),vec3(.76,.58,.46),dots(sk,2.9,51.,.42,.22,.55)*uMe[3].y*.75*(1.-in2)*(1.-nail)*exp(-hPx*1.6)); col*=exp(-mix(vec3(.62,.86,.92),vec3(.50,.98,1.10),pale)*clamp(hInk,0.,1.1));
  if(uHand[3].x>.01){ float up=arm*back*smoothstep(.2,.7,vnoise3(vRest*30.)); vec2 h=vec2(q.x*.35+q.y*.12,q.y*1.9+q.x*.22+2.*n1); float hair=smoothstep(.80,.93,vnoise(h*vec2(.45,1.15)))*exp(-hPx*1.2); col=mix(col,uHairs[1].rgb*.8+col*.18,hair*up*uHand[3].x); }
  vec3 plate=mix(tone*1.35+vec3(.085,.045,.040),tone*vec3(1.07,.74,.68)+vec3(.075,.050,.048),pale); plate=mix(plate,plate*vec3(1.04,1.16,1.18)+vec3(.05,.055,.055),moon*.75); plate=mix(plate,vec3(.70,.64,.54),white*.85); plate*=1.-.10*old*n1; col=mix(col,plate,nail); col=mix(col,vec3(.055,.045,.036),max(dirt*uHand[1].w,uHand[1].w*.35*smoothstep(.12,.6,hInk)*(1.-nail)));
  Surf f; f.ng=normalize(vN); f.metal=0.; f.soft=.4; airAt(vAt,f.ng,0.); f.sky=mix(uIndoor,1.,airKnown); f.albedo=min(col,vec3(.92)); vec3 n=dent(f.ng,px,py,hx,hy); if(dot(n,V)<.02) n=normalize(n+V*(.04-dot(n,V))); f.n=n;
  float oil=mix(mix(.46,.30,old),.22,in2)*(1.-.5*spot); f.rough=mix(mix(.60,.53,oil)+.05*old,.27+.14*old+.10*uHand[1].w,nail); f.rough=mix(f.rough,.66,white*.4); f.rough=blunt(f.rough,n); f.occ=clamp(vTint.x*(1.-.42*clamp(hInk*1.3,0.,1.))*(1.-.62*shut),0.,1.); f.thin=vTint.z*(1.-nail); return lightSkin(f,V,vMore.x,oil,ambient);
}
`;

/** What a sleeve at arm's length has that a sleeve across the street has not: ribs, stitches, small creases. */
export const OWN_CLOTH = /* glsl */`
void sewn(inout vec3 n,inout vec3 col,inout float occ,vec3 px,vec3 py){
  float d=vMore.y*8.,rib=vMore.x,hx=0.,hy=0.; vec2 ux=dFdx(vUv)*1000.,uy=dFdy(vUv)*1000.,m=vUv*1000.; float foot=max(length(ux),length(uy));
  if(rib>.02){ float every=3.7,k=6.2832/every,a=m.x*k,c=cos(a),f=exp(-foot*foot*4./(every*every))*rib; hx-=.55*sin(a)*k*ux.x*f; hy-=.55*sin(a)*k*uy.x*f; occ*=mix(1.,.52+.48*smoothstep(-1.,.35,c),f); col*=mix(1.,.80+.20*smoothstep(-1.,.4,c),f); }
  if(d<3.){ float w=sqrt(.42+foot*foot*.4),e=exp(-d*d/(w*w)),h=1.1*d/(w*w)*e*(.65/w); hx+=h*dFdx(d); hy+=h*dFdy(d); float each=abs(fract(m.x/3.1)-.5),t=smoothstep(.40,.30,each)*smoothstep(.36,.16,d)*exp(-foot*1.5); col=mix(col*mix(1.,.80,e),mix(vec3(light_(col)),col,.6)*1.5+.02,t*.75); occ*=1.-.30*e*(1.-t); }
  { vec2 q=m*vec2(.030,.044)+vTint.w*9.; float e=.35,a=vnoise(q),b=vnoise(q+vec2(e,0.)),c=vnoise(q+vec2(0.,e)); vec2 q2=m*vec2(.075,.10)+vTint.w*5.; float a2=vnoise(q2),b2=vnoise(q2+vec2(e,0.)),c2=vnoise(q2+vec2(0.,e)); vec2 g=(vec2(b,c)-a)/e*vec2(.030,.044)*3.4*(1.-rib)+(vec2(b2,c2)-a2)/e*vec2(.075,.10)*1.15*(1.-rib)*exp(-foot*.4); hx+=dot(g,ux); hy+=dot(g,uy); }
  n=dent(n,px,py,hx*.001,hy*.001);
}
`;
