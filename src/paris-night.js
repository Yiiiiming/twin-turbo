import { TRACK, trackPoint, projectTrack } from './engine.js';
import { frame, details, frontDisk } from './london-west-end.js';
const point=(item,x,y,z)=>[item.x+Math.cos(item.angle)*x-Math.sin(item.angle)*z,y,item.z+Math.sin(item.angle)*x+Math.cos(item.angle)*z];
const boxAt=(mesh,item,x,y,z,w,h,d,color,glow=0)=>mesh.box(...point(item,x,y,z),w,h,d,color,item.angle,glow);
function beam(mesh,a,b,width,color,light=0,section=width){
 const delta=b.map((v,i)=>v-a[i]),length=Math.hypot(...delta),axis=delta.map(v=>v/length);
 const ref=Math.abs(axis[1])>.9?[1,0,0]:[0,1,0],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 const raw=cross(axis,ref),n=Math.hypot(...raw),u=raw.map(v=>v/n),v=cross(axis,u);
 const ring=end=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([p,q])=>end.map((value,i)=>value+(u[i]*p+v[i]*q)*section/2));
 const r=ring(a),t=ring(b);mesh.quad(...r,color,light);mesh.quad(...t,color,light);
 for(let i=0;i<4;i++)mesh.quad(r[i],t[i],t[(i+1)%4],r[(i+1)%4],color,light);
 if(mesh.colliders)mesh.colliders.push({id:`prop-${mesh.colliders.length}`,type:'box',x:(a[0]+b[0])/2,y:(a[2]+b[2])/2,
  halfWidth:(Math.hypot(delta[0],delta[2])+width)/2,halfDepth:width/2,angle:Math.atan2(delta[2],delta[0]),minHeight:Math.min(a[1],b[1])-width/2,maxHeight:Math.max(a[1],b[1])+width/2});
}
/** Zinc mansard: a steep lower slope, a shallow upper slope and a flat crown. */
function mansard(mesh,item,cx,cz,y,w,d,h,color){
 const ring=(level,shrink)=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>point(item,cx+a*(w/2-shrink),level,cz+b*(d/2-shrink)));
 const low=ring(y,0),mid=ring(y+h*.78,Math.min(w,d)*.12),top=ring(y+h,Math.min(w,d)*.3);
 for(let i=0;i<4;i++){const j=(i+1)%4;mesh.quad(low[i],low[j],mid[j],mid[i],color);mesh.quad(mid[i],mid[j],top[j],top[i],color);}
 mesh.quad(...top,color);
}
const champagne='#ffd18a',ivory='#ffedbc',brass='#ca8745';
const sides=[-1,1];
// Painted sections sit clear of the original load-bearing shapes. The same
// local facade can be swept around a square or attached to a bridge station.
function facade(mesh,item,turn=0){
 const f=frame(mesh,{...item,angle:item.angle+turn});
 const pane=(x,y,z,w,h,c,g=0)=>f.quad([x-w/2,y-h/2,z],[x-w/2,y+h/2,z],[x+w/2,y+h/2,z],[x+w/2,y-h/2,z],c,g);
 const trim=([x,y,z],[u,v,t],w,c,g=0)=>{
  const k=w/(2*Math.hypot(u-x,v-y)),a=(y-v)*k,b=(u-x)*k;
  f.quad([x-a,y-b,z],[x+a,y+b,z],[u+a,v+b,t],[u-a,v-b,t],c,g);
 };
 const arch=(x,y,z,rise,radius,thick,n,c,g=0)=>{
  const at=(i,d)=>[x+Math.cos(i/n*Math.PI)*(radius+d),y+Math.sin(i/n*Math.PI)*(rise+d),z];
  for(let i=0;i<n;i++)f.quad(at(i,0),at(i,thick),at(i+1,thick),at(i+1,0),c,g);
 };
 return {...f,pane,trim,arch};
}
function eiffel(mesh,item){
 parisParvis(mesh,item);
 const iron='#c37c3b',lattice='#875133',half=y=>5+73*Math.exp(-y/118);
 const at=(sx,sz,y,insetX=0,insetZ=0)=>point(item,sx*(half(y)-insetX),y,sz*(half(y)-insetZ));
 for(const sx of [-1,1])for(const sz of [-1,1])boxAt(mesh,item,sx*(half(0)-13),4,sz*(half(0)-13),30,8,30,'#bdb6a2');
 // Four splayed lattice legs, each a tapering square column with crossed bracing.
 const legLevels=[0,24,48,72,100,126,152],leg=y=>Math.max(9,26-y*.11);
 for(const sx of [-1,1])for(const sz of [-1,1])for(let i=0;i<legLevels.length-1;i++){
  const corners=y=>[[0,0],[leg(y),0],[leg(y),leg(y)],[0,leg(y)]].map(([a,b])=>at(sx,sz,y,a,b));
  const low=corners(legLevels[i]),high=corners(legLevels[i+1]);
  for(let k=0;k<4;k++){
   beam(mesh,low[k],high[k],3,iron,.48);
   beam(mesh,low[k],high[(k+1)%4],1.4,lattice,.26);beam(mesh,low[(k+1)%4],high[k],1.4,lattice,.26);
  }
 }
 // The decorative arches spring between the legs beneath the first platform.
 for(const axis of [0,1])for(const face of [-1,1]){
  const arch=t=>{const y=22+44*Math.sin(t),span=(half(22)-leg(22))*-Math.cos(t);
   return axis?point(item,face*half(y),y,span):point(item,span,y,face*half(y));};
  for(let i=0;i<16;i++)beam(mesh,arch(i/16*Math.PI),arch((i+1)/16*Math.PI),2.6,iron,.48);
 }
 const platform=(y,depth,color)=>{const w=half(y)*2+8;boxAt(mesh,item,0,y,0,w,depth,w,color);
  for(const side of [-1,1]){boxAt(mesh,item,0,y+depth/2+3,side*w/2,w,1.2,1.2,lattice,.26);boxAt(mesh,item,side*w/2,y+depth/2+3,0,1.2,1.2,w,lattice,.26);}
  return w;};
 const first=platform(72,7,'#794322');boxAt(mesh,item,0,82,0,first*.72,11,first*.72,'#8b745f');
 for(const side of [-1,1]){boxAt(mesh,item,0,82,side*first*.36,first*.66,4,.8,'#e7c47d',.45);boxAt(mesh,item,side*first*.36,82,0,.8,4,first*.66,'#e7c47d',.45);}
 const second=platform(152,6,'#804725');boxAt(mesh,item,0,160,0,second*.62,9,second*.62,'#8b745f');
 // Above the second platform the legs join into one slender braced shaft.
 const shaft=[152,182,212,242,272,302,330,352];
 for(let i=0;i<shaft.length-1;i++){
  const ring=y=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([sx,sz])=>at(sx,sz,y));
  const low=ring(shaft[i]),high=ring(shaft[i+1]);
  for(let k=0;k<4;k++){beam(mesh,low[k],high[k],2.4,iron,.48);beam(mesh,low[k],high[(k+1)%4],1.1,lattice,.26);beam(mesh,low[(k+1)%4],high[k],1.1,lattice,.26);}
 }
 platform(352,4,'#6d5847');boxAt(mesh,item,0,361,0,12,12,12,'#8b745f');
 mesh.cone(item.x,367,item.z,7,7,iron,12,2.5);mesh.cone(item.x,374,item.z,2.5,46,'#cdc3ae',8,0);
 boxAt(mesh,item,0,364,0,12.6,2.4,12.6,'#f3d58b',.8);
 // Champagne edge light, shorter secondary cross ties, flared gussets and
 // pierced spandrels give the tower a legible, open truss at driving speed.
 details(mesh,()=>{
  for(let face=0;face<4;face++){
   const f=facade(mesh,item,face*Math.PI/2);
   for(const side of sides){
    const atLeg=(y,t,off=1.65)=>[side*(half(y)-leg(y)*t),y,-half(y)-off];
    for(let i=0;i<legLevels.length-1;i++){
     const a=legLevels[i],b=legLevels[i+1],m=(a+b)*.5;
     for(const k of [0,1]){
      f.trim(atLeg(a,k),atLeg(b,k),1.18,champagne,.93);
      f.trim(atLeg(a,k,.85),atLeg(m,.5,.85),.68,ivory,.7);
      f.trim(atLeg(m,.5,.85),atLeg(b,k,.85),.68,ivory,.7);
      f.tri(atLeg(a,k),atLeg(a,k?.76:.24),atLeg(a+4,k),brass,.63);
     }
     for(const y of [m,b-1,b+1])f.trim(atLeg(y,0),atLeg(y,1),1.1,y===m?brass:champagne,.67);
    }
    f.box(side*65,8.6,-65,30,1.2,30,brass,.55);
    f.pane(side*65,5,-80.25,27,1.2,ivory,.86);
   }
   // Curved arch rim and radial fan between the rim and the first gallery.
   const spring=half(22)-leg(22),archPoint=(i,lift)=>{
    const t=Math.PI*i/32,y=22+44*Math.sin(t);
    return [-spring*Math.cos(t),y+lift,-half(y+lift)-1.6];
   };
   for(let i=0;i<32;i++){
    for(const lift of [0,4])f.trim(archPoint(i,lift),archPoint(i+1,lift),lift?.72:1.2,champagne,.89);
    f.trim(archPoint(i,0),archPoint(i+1,4),.7,brass,.67);
    if(i%2===0&&Math.abs(i-16)>4)f.trim(archPoint(i,4),[(i-16)*1.89,69,-half(69)],.96,brass,.55);
   }
   for(let i=0;i<shaft.length-1;i++){
    const a=shaft[i],b=shaft[i+1],m=(a+b)/2;
    const shaftAt=(y,t)=>[half(y)*t,y,-half(y)-1.35];
    for(const k of sides){
     f.trim(shaftAt(a,k),shaftAt(b,k),1,ivory,.96);
     for(const y of [a,b])f.trim(shaftAt(y,0),shaftAt(m,k),.94,champagne,.72);
    }
    for(const y of [m,b])f.trim(shaftAt(y,-1),shaftAt(y,1),1.25,champagne,.86);
   }
   // Two-storey restaurant, perimetric viewing rails and summit lantern.
   for(const [y,h,inset] of [[72,7,.36],[152,6,.31],[352,4,0]]){
    const w=2*half(y)+8,n=Math.ceil(w/4);
    for(const offset of [-h/2+.3,h/2-.3])f.pane(0,y+offset,-w/2-.18,w,1.2,ivory,.97);
    for(let i=0;i<n;i++){
     const dx=w/n,x=(i+.5)*dx-w/2;
     f.pane(x,y,-w/2-.23,dx*.57,h*.45,i%4?champagne:ivory,.87);
     f.pane(x,y+h/2+1.4,-w/2-.3,.67,3,brass,.67);
     if(inset)f.pane(x*inset*2,y+h/2+5.7,-w*inset-.6,dx*inset*1.53,5,i%3?champagne:'#ff9d4d',.88);
    }
   }
   // The visible lift tracks rise between the legs to the first two decks.
   // Narrow the framing as it passes the service level in the upper shaft.
   for(const s of sides){
    for(const [a,b] of [[9,37],[37,68],[86,117],[117,149]]){
     const p=(y,offset)=>[s*(half(y)-leg(y)*.46+offset),y,-half(y)-(offset===0?1.84:2.13)];
     f.trim(p(a,0),p(b,0),2.8,'#814734',.27);
     for(const offset of [-1.45,1.45])f.trim(p(a,offset),p(b,offset),.48,'#ffc385',.63);
    }
    for(const [y,h] of [[72,7],[152,6]]){
     const w=half(y)+4;
     for(let i=1;i<7;i++){
      const x=i*w/7;
      f.trim([x*s,y-h*.5,-w],[x*s*.85,y-h*.5-5.5,-w+3],1.13,iron,.42);
     }
     if(s===1)f.pane(0,y+5,-w-.71,w*2,.72,'#7f4724',.39);
     if(s===1&&face===0){
      const r=w*(y===72?.72:.62),level=y===72?87.83:164.86;
      for(let j=-6;j<=6;j++){
       const x=j*r/7;
       f.quad([x-.28,level,-r],[x-.28,level,r],[x+.28,level,r],[x+.28,level,-r],brass,.45);
      }
      f.box(0,level+1.36,0,r*1.45,2.2,r*1.45,'#673e32',.23);
      f.box(0,level+2.63,0,r*1.16,.6,r*1.16,'#a17657',.37);
     }
    }
    const cabin=face%2===0?45:109;
    f.box(s*(half(cabin)-leg(cabin)*.46),cabin,-half(cabin)-1.8,4.3,6.4,2.6,'#a5442f',.44);
    f.pane(s*(half(cabin)-leg(cabin)*.46),cabin+1,-half(cabin)-3.42,3.6,2,ivory,.69);
   }
   f.pane(0,360,-6.36,11,4,champagne,.91);
   f.trim([0,374,-2.6],[0,418,-.28],1.26,'#ffd6aa',.9);
  }
  for(const [y,w] of [[374,6],[387,4.8],[399,3.6],[418,1.8]])boxAt(mesh,item,0,y,0,w,1.9,w,y===418?'#ff9350':ivory,.98);
 });

}
// Limestone carving in relief. Each ridge has a lit arris and a darker
// return to its bed. Depth is intentional for the orbit past the piers.
function carvedGroup(f,cx,hand){
 const stone='#d9b792',chalk='#efd3a5',warm='#c4966a',shade='#8b6349',dark='#715043';
 function ridge(p,q,w,t,depth=1.1,c=stone,shadow=shade){
  const dx=q[0]-p[0],dy=q[1]-p[1],d=Math.hypot(dx,dy);
  const at=([x,y,z],s)=>[x-s*dy/d,y+s*dx/d,z];
  const over=([x,y,z])=>[x,y,z-depth];
  f.quad(at(p,w),at(q,t),over(q),over(p),c,.38);
  f.quad(over(p),over(q),at(q,-t),at(p,-w),shadow,.25);
 }
 function boss(x,y,z,w,h,c){
  const arc=i=>[x+w*Math.cos(i*Math.PI/4),y+h*Math.sin(i*Math.PI/4),z];
  for(let i=0;i<8;i++)f.tri(arc(i+1),arc(i),[x-.24*w,y+.3*h,z-.83*w],i<4?c:warm,.33);
 }
 function statue(x,y,z,h,lean,left,right,robe){
  const X=(u,v,d=0)=>[cx+hand*(x+h*(u+lean*v)),y+h*v,z-d];
  const a=X(0,.49,.8),b=X(0,.78,1.2);
  // Shoulders and angled head, a pleated tunic and feet on different planes.
  ridge(a,b,.125*h,.183*h,1.61,robe,warm);
  const [hx,hy,hz]=X(.033,.91,1.7);
  boss(hx,hy,hz,.087*h,.107*h,stone);
  ridge(X(-.071,.959,2.4),X(.121,.945,2.3),.037*h,.023*h,.47,shade,dark);
  for(const s of sides){
   const [u,v]=s<0?left:right;
   const elbow=X(.14*s+u*.44,.64+(v-.74)*.44,.66);
   ridge(X(.135*s,.763,1.4),elbow,.06*h,.05*h,.86,robe);
   ridge(elbow,X(u,v,1.71),.05*h,.038*h,.9,stone,warm);
   const knee=X(s*.147+.045,s<0?.275:.22,1.16);
   ridge(X(s*.074,.5,.81),knee,.1*h,.066*h,.9,warm);
   ridge(knee,X(s*.183,.045,1.44),.06*h,.042*h,.87,stone);
   ridge(X(s*.2,.048,1.64),X(s*.18+.1,.035,1.72),.04*h,.022*h,.71,stone);
  }
  for(let k=0;k<4;k++){
   const t=(k-1.5)*.066;
   ridge(X(t,.538,2),X(1.65*t-.036,.289+.046*Math.sin(k*2),1.8),.039*h,.071*h,.84,k%2?stone:robe);
  }
 }
 // A cross-lit rocky base and two distinct groups inspired by the reliefs
 // of the Departure and the Triumph on the avenue side.
 f.box(cx,17.7,-40,33,2.3,7,stone,.32);
 f.box(cx,19.3,-40.4,31,1.15,7.4,chalk,.38);
 f.pane(cx,38.7,-38.45,31.6,36.9,'#bb936f',.26);
 for(let i=0;i<9;i++)boss(cx-12+i*3,21.8+.93*Math.sin(i*2),-40.15,3.1,2.1,i%2?warm:stone);
 for(const s of sides){
  // Overlapping curved feather vanes fall behind the raised arms.
  for(let i=0;i<6;i++){
   const x=cx+s*3,y=43-i*.63;
   const mid=[cx+s*8.3,48-i*.87,-39.91-i*.11];
   ridge([x,y,-39.4],mid,1.24,.74,.74,i%2?stone:warm);
   ridge(mid,[cx+s*(15.6-i*.49),54-i*1.73,-39.13],.78,.07,.58,i%2?chalk:stone);
  }
 }
 statue(0,34.7,-40.31,19.35,hand*.074,[-.43,.8],[.42,1.06],chalk);
 statue(-9,22,-40.9,14.23,.13,[-.27,.9],[.34,.71],warm);
 statue(9.2,21,-40.3,17.8,-.17,[-.37,.6],[.29,.99],stone);
 statue(-3,21,-42,hand>0?18.1:15.2,.13,[-.43,.54],[.38,.84],chalk);
 statue(4,20.6,-42.8,13,-.19,[-.34,.97],[.38,.38],stone);
 boss(cx+hand*10.6,27.4,-43.15,3.36,4.3,stone);
 boss(cx+hand*10.6,27.4,-45.5,1.26,1.73,chalk);
 // A swathe of drapery crosses each raised figure at the waist.
 for(let i=0;i<6;i++){
  const at=(x,y,z)=>[cx+x*hand,y,z];
  ridge(at(1.8-i*.76,44.2,-43.69),at(-1.5-i,38.7+i*.41,-42.91),.67,.92,.81,i%2?warm:stone);
 }
 // The long upper panel contains a procession in lower relief.
 f.pane(cx,80,-38.26,33,9.6,'#956c50',.28);
 for(let i=-5;i<=5;i++){
  const x=cx+2.77*i,y=82.2+Math.sin(2.3*i)*.69;
  ridge([x-.57,75.8,-38.85],[x,y,-39],1.38,.89,.9,i%3?stone:warm);
  ridge([x,y-1.5,-39.3],[x+1.8,y-1+Math.cos(i),-39.3],.46,.21,.71,chalk);
  boss(x,y,-39.6,.72,.94,stone);
 }
 // Reclining winged spandrel figure with the drapery following the arch.
 const s=Math.sign(cx),at=(x,y,z)=>[x*s,y,z];
 for(let j=0;j<6;j++)ridge(at(32,89,-38),at(14+j*1.36,99-j*.71,-37.66),1.1,.24,.85,j%2?stone:chalk);
 ridge(at(32,89,-38.7),at(40,94,-38.7),2.1,2.6,1.71,stone);
 for(let i=0;i<4;i++)ridge(at(34,90-i*.63,-39.5),at(40+i,77+i*1.3,-38.5),1.24,.68,1.1,i%2?chalk:stone);
 ridge(at(39,93,-39),at(34,99,-39),.91,.48,1.1,chalk);
 ridge(at(39,93,-39),at(48,92,-38),1.2,.42,1.14,chalk);
 boss(s*41,96,-39,1.78,2.1,chalk);
}
function arcDeTriomphe(mesh,item){
 parisParvis(mesh,item);
 const stone='#e6c9a1',shade='#b19279',trim='#f1d9ae',relief='#c9aa84';
 boxAt(mesh,item,0,2,0,158,4,80,'#b5ad98');
 for(const side of [-1,1]){
  boxAt(mesh,item,side*52,53,0,46,102,74,stone,.32);
  for(const face of [-1,1]){
   boxAt(mesh,item,side*52,40,face*37.6,30,34,1.2,relief);boxAt(mesh,item,side*52,80,face*37.6,34,9,1,relief);
   for(const edge of [-1,1])boxAt(mesh,item,side*52+edge*20,52,face*37.8,3,96,1.2,trim);
  }
  // Smaller transverse arches pierce each side face.
  boxAt(mesh,item,side*75.6,30,0,1,44,26,'#6f6a5d');
  for(let i=0;i<10;i++){const a=i/10*Math.PI,b=(i+1)/10*Math.PI;
   mesh.triangle(point(item,side*75.7,52,0),point(item,side*75.7,52+Math.sin(a)*13,Math.cos(a)*13),point(item,side*75.7,52+Math.sin(b)*13,Math.cos(b)*13),'#6f6a5d');}
 }
 // The great arch: a barrel vault with spandrels filled up to the entablature.
 for(let i=0;i<20;i++){
  const a=i/20*Math.PI,b=(i+1)/20*Math.PI,p=(angle,z)=>point(item,Math.cos(angle)*29,62+Math.sin(angle)*29,z);
  mesh.quad(p(a,-37),p(b,-37),p(b,37),p(a,37),shade,.29);
  for(const face of [-1,1])mesh.quad(p(a,face*37),p(b,face*37),point(item,Math.cos(b)*29,104,face*37),point(item,Math.cos(a)*29,104,face*37),stone,.31);
 }
 boxAt(mesh,item,0,108,0,154,8,78,trim);boxAt(mesh,item,0,118,0,150,12,74,stone);
 for(let x=-66;x<=66;x+=12)for(const face of [-1,1])boxAt(mesh,item,x,118,face*37.5,5,7,1,relief);
 boxAt(mesh,item,0,126,0,154,4,78,trim);boxAt(mesh,item,0,142,0,146,28,70,stone);boxAt(mesh,item,0,157,0,150,3,74,trim);
 for(const [x,color]of [[-9,'#2f4f8f'],[0,'#efefea'],[9,'#c0393b']])boxAt(mesh,item,x,68,0,9,44,.8,color);
 details(mesh,()=>{
  const amber='#ffbe74',shadow='#86664e',honey='#ffd79a';
  for(const face of [0,Math.PI]){
   const f=facade(mesh,item,face);
   // Carved voussoirs with an illuminated soffit, keystone and friezes.
   const rim=(i,r)=>[Math.cos(i*Math.PI/27)*r,62+Math.sin(i*Math.PI/27)*r,-38.65];
   for(let i=0;i<27;i++){
    const r=i===13?39:35;
    f.quad(rim(i,29),rim(i,r),rim(i+.94,r),rim(i+.94,29),i%3?honey:trim,i===13?.71:.26);
   }
   for(const [radius,thick] of [[29,1.16],[34.8,.9],[36.45,.52]])f.arch(0,62,-39,radius,radius,thick,40,'#f5d5a8',.57);
   for(const [y,w,z] of [[6,154,39],[106,154,39.3],[112,150,40.08],[126,154,40.77],[154,145,37.19]]){
    if(y>6)f.pane(0,y,-z,w,1.6,ivory,.87);
    else for(const s of sides)f.box(52*s,y,-37.8,47,4,2.8,honey,.45);
   }
   for(let i=-11;i<=11;i++){
    f.pane(i*6.3,103,-37.55,3.9,2.5,shadow,.2);
    f.pane(i*6.3,108,-39.6,2.9,2.7,amber,.47);
   }
   for(const s of sides){
    const x=s*52;
    f.pane(s*29.85,33,-38.93,1.4,58,ivory,.77);
    for(let y=13;y<99;y+=6)for(const a of sides)f.pane(x+a*19.7,y,-38.64,4,.38,shadow,.37);
    for(const y of [18,62,86])f.box(x,y,-37.9,45,2,3.66,honey,.44);
    carvedGroup(f,x,face===0?s:-s);
    for(const y of [9.3,62.9,75,85])f.pane(x,y,-39.1,43,.86,'#f8dbaf',.42);
    for(let y=11;y<103;y+=4.25){
     f.pane(x,y,-37.18,45,.22,'#aa8768',.25);
     for(const d of [-16,15])f.pane(x+d+(Math.round(y)%2)*1.6,y+1.94,-37.23,.22,3.88,'#aa8768',.29);
    }
    for(let i=0;i<5;i++)f.pane(x,65.8+i*1.42,-37.55,22-i%2*5,.61,'#926953',.22);
    for(const a of sides){
     f.pane(x+a*17.33,35.4,-37.58,.92,50,shade,.17);
     f.pane(x+a*16.44,35.4,-37.76,.83,50,trim,.41);
    }
   }
   // Projecting stepped cornice and deep shadow lines separate the battle
   // frieze from the carved shields and recessed panels of the attic.
   for(const [y,w,h,c,z] of [[112,154,1,trim,39.3],[124,151,1.6,shadow,39.6],[126.4,156,1.1,trim,40],[129,151,1.5,stone,38],[153,149,1.2,trim,37.5],[155.3,150,.93,shadow,37.8],[159,147,1.7,trim,37.45],[161,145,1.5,stone,36.6]]){
    f.box(0,y,-z+2,w,h,5,c,.28);
   }
   f.pane(0,118,-38.26,149,10,shade,.23);
   for(let i=-27;i<=27;i++){
    const x=2.64*i,y=119.6+Math.sin(i*1.26)*.84;
    f.trim([x-1.5,113.6,-38.48],[x,y,-38.48],2.16,i%2?stone:trim,.33);
    f.trim([x+1,114,-38.67],[x,y-2,-38.67],.85,shadow,.21);
    f.trim([x,y-1,-38.73],[x+2,y+Math.cos(i*2),-38.73],1.04,stone,.29);
    frontDisk(f,x,y,-38.87,.97,stone,.33,5);
   }
   for(let i=-7;i<=7;i++){
    const x=i*9.53;
    f.pane(x,141,-35.25,8.73,21,shade,.19);
    f.pane(x,141,-35.48,7.8,19.5,stone,.25);
    f.pane(x,140.8,-35.73,6.36,17,'#c5a485',.24);
    f.pane(x,141,-36,5.73,16,'#e1c19e',.24);
    f.pane(x-4.3,141,-36.2,.96,21,trim,.44);
    frontDisk(f,x,145,-36.28,3.11,shadow,.26,12);
    frontDisk(f,x,145,-36.55,2.55,stone,.34,12);
    for(const a of sides){
     f.trim([x+a,142,-36.4],[x+a*2.4,135,-36.4],.71,shade,.29);
     f.trim([x+a*1.5,142,-36.5],[x+a*2.9,136,-36.5],.65,trim,.39);
    }
   }
   const side=facade(mesh,item,face+Math.PI/2);
   side.arch(0,52,-76.4,13,13,3,18,honey,.74);
   for(const s of sides){
    side.pane(s*14.6,29,-76.5,3,46,honey,.71);
    side.pane(s*26,56,-75.2,10,82,relief,.27);
    side.pane(s*26,56,-75.45,8.5,76,stone,.32);
   }
   for(const y of [62,105,124,154])side.pane(0,y,y<100?-76.8:y===154?-73.65:-77.47,72,1.45,ivory,.57);
   for(let i=-2;i<=2;i++){
    const x=i*12;
    side.pane(x,141,-73.18,10,20,shade,.13);
    side.pane(x,141,-73.38,8.5,18,stone,.28);
    frontDisk(side,x,145,-73.6,3.45,trim,.53,12);
   }
   // Silk folds retain the flag's familiar silhouette but catch alternating light.
   for(let j=0;j<18;j++){
    const p=(i,top)=>[i*1.5-13.5,top?90:46+1.5*Math.sin(i*.52),-2.2-.92*Math.cos(i*1.13)];
    f.quad(p(j,0),p(j,1),p(j+1,1),p(j+1,0),['#e94755','#fff0db','#4568b1'][face===0?2-Math.floor(j/6):Math.floor(j/6)],.31+.14*Math.sin(j*1.13));
   }
  }
  boxAt(mesh,item,0,159.7,0,144,2.5,72,'#d0ad91',.25);
  // Recessed coffering visible looking up through the vault.
  for(let i=0;i<20;i++)for(let j=-3;j<=3;j++){
   const p=(t,z)=>[28.68*Math.cos(t*Math.PI/20),62+28.68*Math.sin(t*Math.PI/20),j*10+z];
   mesh.quad(point(item,...p(i+.12,-4)),point(item,...p(i+.88,-4)),point(item,...p(i+.88,4)),point(item,...p(i+.12,4)),i%4?shadow:honey,.38);
  }
 });
}
function louvre(mesh,item){
 parisParvis(mesh,item);
 const glass='#597eaa',frame='#d7bb86',stone='#ecc99a',back=item.side;
 mesh.quad(point(item,-102,.4,-76*back),point(item,102,.4,-76*back),point(item,102,.4,66*back),point(item,-102,.4,66*back),'#cfc7b1',0,[0,1,0]);
 // The I. M. Pei pyramid: four glass faces with a visible diamond grid.
 const apex=point(item,0,56,0),base=[[-44,-44],[44,-44],[44,44],[-44,44]].map(([x,z])=>point(item,x,1,z));
 for(let i=0;i<4;i++){
  const a=base[i],b=base[(i+1)%4],lerp=(p,q,t)=>p.map((v,k)=>v+(q[k]-v)*t);
  // Shimmering, diagonally cut glazing under fine champagne mullions.
  const vertex=(x,y)=>lerp(lerp(a,b,x/Math.max(1,12-y)),apex,y/12);
  for(let row=0;row<12;row++)for(let col=0;col<12-row;col++){
   const c=['#6386a3','#7288af','#618ca5','#739db5','#668fa9'][(row*4+col*3+i)%5],k=.19+row*.028;
   const p=vertex(col,row),q=vertex(col+1,row),r=vertex(col,row+1);
   mesh.triangle(p,q,r,c,k);
   if(col<11-row)mesh.triangle(q,vertex(col+1,row+1),r,c,k-.11);
   for(const [u,v] of [[p,r],[q,r]]){
    const edge=(p,t)=>p.map((v,k)=>v+(b[k]-a[k])*t+(k===1?.46:0));
    mesh.quad(edge(u,-.0024),edge(u,.0024),edge(v,.0024),edge(v,-.0024),'#e7d0a5',.47);
   }
  }
  for(let k=1;k<6;k++){const t=k/6;beam(mesh,lerp(a,apex,t),lerp(b,apex,t),.9,frame,.39,.47);beam(mesh,lerp(a,b,t),apex,.9,'#445a73',.23,.36);}
  beam(mesh,a,apex,1.6,frame,.59,1.09);beam(mesh,a,b,1.6,frame,.56,1.15);
 }
 for(const [x,z]of [[-64,-26],[64,-26],[0,-60]]){
  const c=point(item,x,1,z*back);mesh.cone(c[0],1,c[2],13,12,glass,4,0,item.angle+Math.PI/4);
 }
 for(const x of [-72,72]){boxAt(mesh,item,x,1.5,28*back,46,3,26,'#bdb39b');boxAt(mesh,item,x,3.2,28*back,40,.6,20,'#6ea8b9',.2);}
 // The palace wing stands behind the courtyard, away from the road.
 const wingZ=back*87;boxAt(mesh,item,0,24,wingZ,200,48,34,stone);boxAt(mesh,item,0,49,wingZ,204,3,37,'#e6dec8');
 for(let x=-92;x<=92;x+=11.5)for(const y of [13,33]){boxAt(mesh,item,x,y,wingZ-back*17.3,6,11,.8,'#4a5b60');boxAt(mesh,item,x+5.75,y+1,wingZ-back*17.6,1.6,20,.8,'#e8e0ca');}
 mansard(mesh,item,0,wingZ,50.5,200,34,17,'#5d6a73');
 boxAt(mesh,item,0,36,wingZ,44,72,38,stone);mansard(mesh,item,0,wingZ,72,44,38,26,'#566570');
 for(const x of [-14,0,14])boxAt(mesh,item,x,22,wingZ-back*19.6,7,24,1,'#4a5b60');
 details(mesh,()=>{
  const f=facade(mesh,item,back>0?0:Math.PI),z=69;
  // End pavilions face cars as they arrive and leave the Cour Napoléon.
  for(const s of sides){
   const g=facade(mesh,item,(back>0?0:Math.PI)+s*Math.PI/2);
   for(const dx of [-10,0,10]){
    const x=s*87+dx;
    for(const y of [13,32]){
     g.pane(x,y,-100.28,6.9,12,'#815a49',.18);
     g.pane(x,y,-100.53,5.6,10.6,'#f5c47c',.58);
     g.pane(x,y,-100.78,.78,10.65,'#554551',.25);
     g.pane(x,y+1,-101.04,5.8,.71,'#554551',.22);
     g.arch(x,y+5.6,-100.83,3.34,3.29,1.17,9,'#f5d6a1',.4);
    }
   }
   for(const y of [4,21,42])g.box(s*87,y,-100.2,34,1.5,1.6,'#f2d4ac',.35);
   for(const y of [4,22,45])f.box(s*61,y,69.72,77.52,1.17,2.1,'#eed4ac',.35);
  }
  for(let i=-8;i<=8;i++){
   const x=i*11.5;
   if(Math.abs(x)<22)continue;
   for(const y of [13,33]){
    f.pane(x,y,z,5.35,10,i%3===0?'#e0a264':ivory,.73);
    f.arch(x,y+4.6,z,3.6,3.6,1,10,'#ffe1ae',.49);
    f.pane(x,y,z-.3,.7,10,'#593b44');
    f.pane(x,y+2,z-.3,6,.68,'#593b44');
    f.box(x,y-6,z,8,1,2.5,champagne,.49);
   }
   f.box(x,55,71,6.4,8,4.6,'#d1ad82');
   f.pane(x,55,68.5,4.4,5.4,ivory,.89);
   f.tri([x-4,59,68.4],[x,62.5,69],[x+4,59,68.4],ivory,.52);
   f.box(x+5,65,77,2,9,3,'#aa7f5c');
  }
  for(const x of [-14,0,14]){
   f.pane(x,22,66.6,5.8,22,champagne,.83);
   f.arch(x,34,66.6,4,4,1.2,12,ivory,.7);
   for(const s of sides)f.cone(x+s*5,7,65,1.45,49,'#ffdeac',10,1.1);
   f.pane(x,47,67.55,6,11,'#ffce89',.74);
   f.pane(x,47,67.25,.72,11,'#6b5057');
  }
  for(const y of [6,40,55,70])f.box(0,y,66,45,1.6,4,ivory,.72);
  f.tri([-21,56,64],[0,69,64],[21,56,64],ivory,.42);
  f.tri([-15,57,63.8],[0,66,63.8],[15,57,63.8],'#97614f',.39);
  frontDisk(f,0,60.5,63.5,2.9,champagne,.89,16);
  for(let i=-4;i<=4;i++)f.trim([i*5,72,67.48],[i*3.1,92,72.2],.73,champagne,.64);
  // Fountain jets with a parabolic fall. Thin facets read as reflected light.
  for(const x of [-72,72]){
   for(let i=0;i<12;i++){
    const a=i*Math.PI/6,jet=t=>[x+Math.cos(a)*t*8,3.6+37*t*(1-t),28+Math.sin(a)*t*8];
    for(let j=0;j<7;j++){
     const a=jet(j/7),b=jet((j+1)/7);
     f.quad(a,b,[b[0]+.52,b[1],b[2]+.3],[a[0]+.52,a[1],a[2]+.3],'#b5eeff',.82);
    }
   }
   f.box(x,4,28,37,.4,17,'#72b0da',.54);
  }
 });
}
function bridgePylon(mesh,item){
 const top=item.deck+58,gold='#d9b04f';
 boxAt(mesh,item,0,top/2,0,18,top,18,'#d8cfb6');boxAt(mesh,item,0,top+2,0,22,5,22,'#e5dcc4');boxAt(mesh,item,0,6,0,24,12,24,'#c8bfa4');
 for(const y of [item.deck+8,item.deck+30])boxAt(mesh,item,0,y,0,20,3,20,'#c8bfa4');
 for(const x of [-1,1])for(const z of [-1,1])boxAt(mesh,item,x*8.5,top/2,z*8.5,3,top-12,3,'#e5dcc4');
 // A gilded winged figure crowns each of the four Pont Alexandre III pylons.
 mesh.cone(item.x,top+4,item.z,6,14,gold,10,3.5);boxAt(mesh,item,0,top+21,0,7,9,5,gold,.25);
 for(const side of [-1,1])beam(mesh,point(item,0,top+22,0),point(item,side*14,top+31,0),3.4,gold);
 mesh.cone(item.x,top+25,item.z,2.5,5,gold,8,0);
 details(mesh,()=>{
  for(let i=0;i<4;i++){
   const f=facade(mesh,item,i*Math.PI/2);
   // Raised cartouche, garlands, stepped cornice and gilt acanthus.
   for(const y of [9,32,50,58])f.pane(0,top-y,-10.45,20,.97,champagne,.81);
   for(const s of sides){
    f.pane(s*8.25,top-30,-10.24,.92,56,ivory,.66);
    f.trim([s*8,top-12,-10],[s*3,top-18,-10],1.2,champagne,.78);
    f.trim([s*3,top-18,-10],[0,top-16,-10],1.1,brass,.62);
   }
   f.pane(0,top-17,-9.2,11,17,'#476273',.22);
   frontDisk(f,0,top-15,-9.55,4.8,gold,.79,16);
   frontDisk(f,0,top-15,-9.7,3.3,'#3d5158',.31,16);
   f.tri([-3,top-19,-9.8],[0,top-12,-9.8],[3,top-19,-9.8],champagne,.85);
   f.pane(0,top+3,-11.24,21,1.15,ivory,.88);
   if(i%2===0)for(const s of sides)for(let k=0;k<6;k++){
    const x=s*(16-k*1.55),y=top+33-k*1.92;
    f.tri([s*2,top+21,-1.4],[x,y,-3],[x-.96*s,y-3.6,-2],k%2?ivory:champagne,.84);
    f.tri([s*2,top+21,-1.4],[x-.96*s,y-3.6,-2],[s*4,top+16,-2],gold,.52);
   }
  }
 });
}
// Ironwork at deck level carries a scalloped chain of lights. Use the
// centreline tangents, so each section follows the precise bridge heading.
function balustrade(mesh,bridge){
 const gold=bridge.kind==='paris-alexandre',span=bridge.halfSpan-(gold?34:22);
 const bays=Math.ceil(2*span/25),length=span*2/bays,deck=bridge.deckHeight;
 for(const side of sides){
  const q=trackPoint(bridge.s,side*(gold?84:73));
  const f=facade(mesh,{x:q.x,z:q.y,angle:q.angle});
  f.box(0,deck+1.6,0,span*2,3.2,3,gold?'#324455':'#d6aa7c');
  f.box(0,deck+10,0,span*2,1.25,2.4,gold?'#895329':'#ac7952');
  f.box(0,deck+10.9,0,span*2,.55,2.5,champagne,.82);
  for(let i=0;i<bays;i++){
   const x=-span+i*length,mid=x+length/2,z=-side*.4;
   f.box(x,deck+6,0,2.4,7,2.4,gold?'#956134':'#eac493',.36);
   if(gold){
    f.arch(mid,deck+4,z,4.65,length*.41,.76,9,champagne,.69);
    for(const s of sides)f.trim([mid+s*length*.37,deck+8.9,z],[mid,deck+3.2,z],.94,brass,.71);
    frontDisk(f,mid,deck+5.8,z*2,1.8,ivory,.85,8);
   }else for(let h=1;h<5;h++){
    const x1=x+h*length/5;
    f.pane(x1,deck+6.5,z,2.1,7,'#e0b989',.41);
    f.pane(x1,deck+8,z*2,3.6,1.4,ivory,.54);
   }
  }
  if(!gold)continue;
  for(let offset=-bridge.halfSpan+40;offset<=bridge.halfSpan-40;offset+=58){
   // Three pear-shaped lanterns with curved, forked brackets.
   f.cone(offset,deck+2,0,3,11,'#4b4847',8,2.25);
   for(const y of [13,28,33])f.cone(offset,deck+y,0,2.6,1.35,brass,8,2.55);
   for(const s of sides){
    f.trim([offset,deck+29,0],[offset+s*6,deck+34,0],1.45,brass,.62);
    f.trim([offset+s*6,deck+34,0],[offset+s*6,deck+38,0],1.5,brass,.62);
   }
   for(const dx of [-6,0,6]){
    const x=offset+dx;
    const p=(k,y,r)=>[x+r*Math.cos(k*Math.PI/4),deck+y,r*Math.sin(k*Math.PI/4)];
    for(let k=0;k<8;k++){
     f.quad(p(k,37,1.6),p(k,39.5,3.68),p(k+1,39.5,3.68),p(k+1,37,1.6),champagne,.83);
     f.quad(p(k,39.5,3.68),p(k,43.4,3.1),p(k+1,43.4,3.1),p(k+1,39.5,3.68),ivory,.95);
     f.tri(p(k,43.4,3.3),[x,deck+46.6,0],p(k+1,43.4,3.3),brass,.58);
    }
   }
  }
 }
}
function parisBridges(mesh){
 for(const bridge of TRACK.bridges||[]){
  const deck=bridge.deckHeight,span=bridge.halfSpan;
  details(mesh,()=>balustrade(mesh,bridge));
  if(bridge.kind==='paris-alexandre'){
   // One low steel arch under the deck, with Belle Époque lamps along both parapets.
   for(const side of [-1,1])for(let i=0;i<32;i++){
    const a=-span+30+i/32*(span*2-60),b=-span+30+(i+1)/32*(span*2-60),height=s=>8+(deck-18)*(1-(s/(span-30))**2);
    const ap=trackPoint(bridge.s+a,side*64),bp=trackPoint(bridge.s+b,side*64);
    beam(mesh,[ap.x,height(a),ap.y],[bp.x,height(b),bp.y],6,'#5c6f68');
    if(i%3===0)beam(mesh,[ap.x,height(a),ap.y],[ap.x,deck-4,ap.y],2,'#7c8c84');
    const rib=(offset,h)=>{const p=trackPoint(bridge.s+offset,side*67.6);return [p.x,h,p.y];};
    mesh.quad(rib(a,height(a)-.8),rib(a,height(a)+.8),rib(b,height(b)+.8),rib(b,height(b)-.8),champagne,.88);
    if(i%2===0)mesh.quad(rib(a,height(a)),rib(a,height(a)+2),rib(b,deck-4),rib(b,deck-6),brass,.61);
   }
   for(let offset=-span+40;offset<=span-40;offset+=58)for(const side of [-1,1]){
    const p=trackPoint(bridge.s+offset,side*84);
    mesh.box(p.x,deck+20,p.y,3,40,3,'#3c4a45',p.angle);
    for(const lift of [-6,0,6]){const q=trackPoint(bridge.s+offset+lift,side*84);mesh.cone(q.x,deck+38,q.y,3,5,'#f4e3a8',8,3);}
   }
  }else if(bridge.kind==='paris-pont-neuf'){
   // Five masonry arches on cutwater piers, built entirely beneath the road deck.
   const length=span*2-40,pier=20,count=5,opening=(length-(count+1)*pier)/count,rise=Math.min(opening/2,deck-16);
   for(let k=0;k<=count;k++){
    const s=bridge.s-length/2+pier/2+k*(opening+pier),p=trackPoint(s);
    mesh.box(p.x,(deck-4)/2,p.y,pier,deck-4,128,'#c9bea1',p.angle);
    for(const side of [-1,1]){const q=trackPoint(s,side*70);mesh.cone(q.x,0,q.y,pier*.55,deck-14,'#bfb498',10,pier*.5);}
   }
   for(let k=0;k<count;k++)for(let i=0;i<12;i++){
    const from=-length/2+pier+k*(opening+pier)+i/12*opening,to=from+opening/12,mid=(from+to)/2;
    const t=(mid-(-length/2+pier+k*(opening+pier)))/opening,arch=deck-16-rise+rise*Math.sin(t*Math.PI);
    const p=trackPoint(bridge.s+mid);
    mesh.box(p.x,(arch+deck-4)/2,p.y,opening/12+.4,deck-4-arch,128,'#d3c9ad',p.angle);
    for(const side of sides){
     const q=trackPoint(bridge.s+mid,side*64.4);
     const f=facade(mesh,{x:q.x,z:q.y,angle:q.angle});
     f.pane(0,arch+2,0,opening/12,4,i%2?ivory:champagne,.74);
    }
   }
   for(const side of [-1,1])for(let offset=-span+20;offset<span-20;offset+=24){
    const p=trackPoint(bridge.s+offset,side*72);mesh.box(p.x,deck-6,p.y,25,4,8,'#e2d9c0',p.angle);
   }
  }
 }
}
function bateauxMouches(mesh,x,z){
 const f=facade(mesh,{x,z,angle:0});
 for(const side of sides){
  // Raked ends, dark waterline and the glass canopy of each sightseeing boat.
  f.tri([side*61,6,12],[side*74,6,0],[side*61,6,-12],'#ebc89a',.4);
  for(const face of sides){
   f.quad([side*61,6,face*12],[side*74,6,0],[side*68,0,0],[side*61,0,face*11],'#644e65');
   f.quad([side*61,6.2,face*12],[side*74,6.2,0],[side*74,5.2,0],[side*61,5.2,face*12],ivory,.75);
  }
  f.pane(0,5,side*13.14,119,1.2,champagne,.86);
  for(let i=0;i<16;i++)f.pane(-38+i*5.55,10.6,side*9.6,4.6,6.4,i%4?'#ffce83':'#b6b8f9',.79);
  f.box(4,15.95,side*9.9,93,.51,1,ivory,.82);
 }
 for(let i=0;i<10;i++){
  const u=i*Math.PI/10,v=(i+1)*Math.PI/10;
  const at=(t,xx,r=0)=>[xx,16+(3.7+r)*Math.sin(t),(9+r)*Math.cos(t)];
  f.quad(at(u,-36),at(v,-36),at(v,43),at(u,43),i%2?'#7999c1':'#9dbae4',.39);
  for(let x=-33;x<=40;x+=9)f.quad(at(u,x,.14),at(v,x,.14),at(v,x+.8,.14),at(u,x+.8,.14),ivory,.76);
 }
 f.box(55,10,0,9,7,14,'#a1aed4',.52);
 f.box(55,14,0,11,1,16,'#e4c0ab',.7);
}
function parisQuays(mesh){
 const river=TRACK.river;if(!river)return;
 for(const side of [-1,1])for(let x=-700;x<TRACK.width+700;x+=80){
  const z=river.centerZ+side*(river.halfWidth+8);if(projectTrack(x,z).distance<140)continue;
  mesh.box(x,7,z,80,14,12,'#c9bfa5');mesh.box(x,15,z,80,3,15,'#ddd4bc');
  const bank=facade(mesh,{x,z,angle:0});
  bank.pane(0,15,-side*7.68,79,1.29,champagne,.88);
  for(const dx of [-34,-10,14,38]){
   bank.pane(dx,6.5,-side*6.22,2,13,'#927875',.32);
   bank.pane(dx,10,-side*6.41,4,1.6,ivory,.85);
  }
  // Green bouquiniste book stalls line the parapets of both banks.
  if((Math.round(x/80)+side)%3===0){
   mesh.box(x,20,z+side*2,16,7,7,'#3f5f4a');
   bank.quad([-8,23.5,side*5.4],[-8,27,-side*1.7],[8,27,-side*1.7],[8,23.5,side*5.4],'#355d51',.4);
   bank.pane(0,22,-side*1.8,14,2.4,champagne,.72);
   for(let j=0;j<5;j++)bank.pane(-6+j*3,22,-side*1.95,2,1.9,['#b88753','#ce7155','#88b59f'][j%3],.47);
  }
 }
 for(const [fraction,lane]of [[.18,-1],[.42,1],[.63,-1],[.86,1]]){
  const x=TRACK.width*fraction,z=river.centerZ+lane*river.halfWidth*.45;
  if((TRACK.bridges||[]).some(bridge=>Math.abs(bridge.x-x)<420))continue;
  mesh.box(x,3,z,124,7,26,'#ecebe2');mesh.box(x,1.5,z,126,3,27,'#34505c');
  mesh.box(x+4,10.5,z,92,8,19,'#8fb5c1',0,.12);mesh.box(x+4,15.2,z,95,1.4,21,'#f2f1ea');
  details(mesh,()=>bateauxMouches(mesh,x,z));
 }
}

/** Radial paving and the small clipped trees and gas lamps of the parvis.
 * Every point stays inside its landmark's reserved plot. The outer ring is
 * intentionally low so the approach to doors and courts remains unchanged.
 */
export function parisParvis(mesh,item){
 const R=item.radius;
 if(!Number.isFinite(R))return; // Menu holograms display the monument alone.
 const tower=item.kind==='eiffel-tower',arc=item.kind==='arc-de-triomphe',court=item.kind==='louvre-pyramid';
 const steps=tower||arc?48:24;
 const f=facade(mesh,item,court?Math.PI:0);
 const polar=(i,r,h)=>[Math.cos(i/steps*2*Math.PI)*r,h,Math.sin(i/steps*2*Math.PI)*r];
 const p=(i,r)=>polar(i,r,.24);
 details(mesh,()=>{
  for(let i=0;i<steps;i++){
   // A starburst for the Place de l’Étoile and a cooler, slate-and-bronze
   // paving fan for the courtyards.
   f.tri([0,.24,0],p(i+1,R-5),p(i,R-5),i%2?'#645264':'#554860',.19);
   f.quad(p(i,R-5),p(i+1,R-5),p(i+1,R),p(i,R),i%2?'#99838a':'#796e7c',.31);
   const light=(r,w,c,g)=>f.quad(polar(i,r,.37),polar(i+1,r,.37),polar(i+1,r+w,.37),polar(i,r+w,.37),c,g);
   light(R-4.3,1.2,champagne,.68);
   if(tower||arc||court){
    light(R-8,1.2,'#d6b887',.5);
    light(R*.39,1.45,champagne,.46);
    f.tri(polar(i,R*.4,.32),polar(i+1,R*.4,.32),polar(i+.5,R*.81,.32),i%2?'#836f79':'#9c888c',.27);
    f.tri(polar(i-.15,R-6,.32),polar(i+.15,R-6,.32),polar(i,R*.4,.32),'#b3a0a1',.38);
   }
  }
  const z=tower?84:arc?48:court?76:item.depth/2;
  const x=tower?84:arc?78:court?103:item.width/2;
  for(const s of sides){
   const dx=s*x*.78,front=-z-3;
   // Octagonal planters and a paired cast-iron street lantern at the entrance.
   f.cone(dx,.45,front,3.04,2.7,'#866254',6,2.6);
   f.cone(dx,2.98,front,1.12,19,'#4e3d48',6,.63);
   for(const y of [4.5,17.5,20.5])f.pane(dx,y,front-1.2,3.2,1,champagne,.73);
   for(const a of sides){
    const u=dx+a*3.15;
    f.trim([dx,15,front],[u,19,front],.91,brass,.62);
    f.cone(u,18.6,front,1.2,1.5,'#8d6956',5,2.45);
    f.cone(u,25,front,2.93,3.2,'#716052',5,.15);
    const pt=(i,r,h)=>[u+Math.cos(i/6*2*Math.PI)*r,h,front+Math.sin(i/6*2*Math.PI)*r];
    for(let j=0;j<6;j++)f.quad(pt(j,1.77,20),pt(j,2.45,25),pt(j+1,2.45,25),pt(j+1,1.77,20),ivory,.94);
   }
   for(const v of [-.56,.5]){
    const xx=s*(x+3),zz=v*z;
    f.cone(xx,.3,zz,5.3,5.1,'#56475a',6,6.4);
    f.cone(xx,5.4,zz,6.58,1.25,'#b39377',6,6.5);
    f.cone(xx,6.65,zz,2.1,7.6,'#504453',6,1.67);
    for(const [r,h,top,c] of [[5,12,8,'#19464b'],[8,18,6,'#2c6664'],[6,25,.3,'#4a8171']]){
     f.cone(xx,h,zz,r,h===12?6:7,c,7,top);
    }
   }
  }
 });
}
export { eiffel,arcDeTriomphe,louvre,bridgePylon,parisBridges,parisQuays };
