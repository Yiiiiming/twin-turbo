/** Austin architecture, compact game interpretations (not geographical survey).
 * Sources: austintheatre.org/about/history/ (Paramount blade sign);
 * frosttoweraustin.com (Frost Bank Tower); lakeflato.com/project/austin-central-library/;
 * gensler.com/projects/university-of-texas-moody-center; acllive.com/about.
 */
import { TRACK, trackPoint, projectTrack } from './engine.js';
import { frame, details, beam, word, arch, cornice, frontDisk } from './london-west-end.js';
export const AUSTIN_LANDMARKS=Object.freeze([
 {kind:'austin-paramount',label:'Paramount Theatre',radius:116,width:182,depth:116,height:178,s:4830,side:1},
 {kind:'austin-frost-tower',label:'Frost Bank Tower',radius:132,width:212,depth:148,height:408,s:7300,side:-1},
 {kind:'austin-moody-center',label:'Moody Center',radius:173,width:316,depth:232,height:109,s:10800,side:1},
 {kind:'austin-central-library',label:'Austin Central Library',radius:162,width:266,depth:150,height:163,s:13700,side:-1},
 {kind:'austin-acl-live',label:'ACL Live at The Moody Theater',radius:145,width:238,depth:138,height:175,s:15300,side:1},
].map(Object.freeze));
/** The base landmarks are passed in by city-scenery, avoiding a circular import.
 * Plots must clear every road branch and riverbank, not just their own station. */
export function austinLandmarkPlacements(existing=[]){
 if(TRACK.theme!=='austin')return [];
 const result=[];
 for(const meta of AUSTIN_LANDMARKS){let item;
  for(const shift of [0,100,-100,200,-200,350,-350]){for(const side of [meta.side,-meta.side]){
   const s=meta.s+shift,p=trackPoint(s,side*(TRACK.roadWidth/2+meta.radius+32));
   if(p.elevation>1||projectTrack(p.x,p.y).distance<TRACK.roadWidth/2+meta.radius+28)continue;
   if(TRACK.river&&Math.abs(p.y-TRACK.river.centerZ)<TRACK.river.halfWidth+meta.radius+25)continue;
   if([...existing,...result].some(other=>Math.hypot(other.x-p.x,other.z-p.y)<other.radius+meta.radius+28))continue;
   item=Object.freeze({...meta,s,side,x:p.x,z:p.y,angle:p.angle+(side<0?Math.PI:0),elevation:0});break;
  }if(item)break;}
  if(!item)throw new Error(`Austin: no clear plot for ${meta.kind}`);result.push(item);
 }
 return result;
}
const rect=(f,x,y,z,w,h,color,glow=0)=>f.quad([x-w/2,y-h/2,z],[x+w/2,y-h/2,z],[x+w/2,y+h/2,z],[x-w/2,y+h/2,z],color,glow);
function windows(f,x,y,z,w,h,trim='#b0c4be',glass='#3e6770'){
 rect(f,x,y,z,w+3,h+3,trim);rect(f,x,y,z-.5,w,h,glass);rect(f,x,y,z-.8,1,h,trim);rect(f,x,y+2,z-.8,w,1,trim);f.box(x,y-h/2-2,z,w+6,2,4,trim);
}
function railing(f,x,y,z,w,color='#6f7b76'){
 f.box(x,y+10,z,w,1.3,1.3,color);f.box(x,y+1,z,w,1,1,color);for(let q=-w/2;q<=w/2;q+=8)f.box(x+q,y+5,z,1,10,1,color);
}
function plaque(f,text,y,z,w,color='#ecdec2',back='#324a4b',height=13){f.box(0,y,z,w,height+8,2,back);word(f,text,0,y-height/2,z-1.2,height,w-10,color,.35);}
function tree(f,x,y,z,r=7){f.box(x,y+8,z,2,16,2,'#786a50');f.cone(x,y+14,z,r,13,'#6f8860',18,r*.25);}
function podium(f,w,d){f.box(0,3,0,w,6,d,'#a8ab98');f.box(0,7,0,w-4,2,d-4,'#d7d4bd');}
const tungsten='#ffb766',cool='#89d9d8',orange='#ff802b',ivory='#ffe6ba',midnight='#152d41';
// Printed and glazed side elevations, always seen in perspective on approach.
function sidePane(f,x,y,z,w,h,color,lit=0){
 f.quad([x,y-h/2,z-w/2],[x,y-h/2,z+w/2],[x,y+h/2,z+w/2],[x,y+h/2,z-w/2],color,lit);
}
function facade(f,wall,center,width,bays,levels,height,trim){
 const dx=Math.sign(wall),span=width/bays;
 for(const y of levels){
  sidePane(f,wall+dx*.46,y,center,width,height+2,trim);
  for(let i=0;i<bays;i++){
   const z=center+span*(i-(bays-1)/2);
   sidePane(f,wall+dx,y,z,span-2,height,midnight,.21);
   for(const j of [-1,1]){
    const c=(i*43+y+j)%5===0?cool:tungsten;
    sidePane(f,wall+dx*1.6,y,z+span*.225,span*.38,height-3,c,(y+i*3)%4?.56:.23);
   }
   sidePane(f,wall+dx*2.2,y+height*.19,z,span-1,1.3,midnight);
  }
 }
}
function litPane(f,x,y,z,w,h,color){
 for(const s of [-1,1])for(const v of [-1,1]){
  const height=h/2+v*2;
  rect(f,x+s*w*.235,y-v*(h-height)/2,z,w*.38,height-2,color,v===1?.33:.69);
 }
}
function paramount(mesh,item){const f=frame(mesh,item),cream='#dbcfb4',stone='#eee1c6',glass='#3c5356',w=170,d=102;
 podium(f,182,116);f.box(0,68,3,w,122,d,'#b5977c');
 details(mesh,()=>{
  for(const s of [-1,1]){
   facade(f,s*85,3,93,5,[25,54,88,117],19,'#b79473');
   for(const y of [39,67,106,132])f.box(s*86,y,3,5,2,102,y===132?tungsten:cream,y===132?.65:0);
   for(let z=-46;z<=54;z+=20)f.box(s*88,68,z,2.2,117,2.7,stone);
   // Bulbs on both faces of the projecting theater sign.
   const blade=frame(mesh,{...item,angle:item.angle+s*Math.PI/2});
   [...'PARAMOUNT'].forEach((letter,i)=>word(blade,letter,-s*62,162-i*12,-12.1,9,10,ivory,.93));
   f.box(s*11,112,-68,1.6,119,2,tungsten,.78);
  }
  for(const x of [-67,-34,0,34,67]){
   litPane(f,x,84,-51.1,19,27,tungsten);
   frontDisk(f,x,102,-51.5,5.8,'#ff924a',.63,14);
   litPane(f,x,119,-51.1,15,9,cool);
  }
  for(const x of [-55,-18,18,55])for(const s of [-1,1])rect(f,x+s*6.5,25,-51.4,9,17,tungsten,.45);
  for(const y of [49,130])f.box(0,y,y===49?-69:-52,155,1.4,2,orange,.8);
  cornice(f,0,129,3,174,106,stone);f.box(0,138,9,165,11,90,cream);
  for(let y=22;y<126;y+=8)rect(f,0,y,-49.2,169,.55,'#9f846c');
  for(const x of [-67,-34,0,34,67]){arch(f,x,70,-50,20,39,stone,glass);windows(f,x,119,-50,16,10,cream,glass);}
  for(const x of [-79,-48,-17,17,48,79]){f.box(x,82,-53,5,88,3,stone);f.box(x,126,-54,10,5,5,stone);for(const sign of [-1,1])frontDisk(f,x+sign*3,124,-57,2.6,'#bbab88',0,18);}
  for(const x of [-55,-18,18,55]){f.box(x,22,-50,27,28,2,glass);f.box(x,22,-51.5,1.4,28,1,stone);f.box(x,16,-52,23,1,1,stone);}
  // The real vertical blade, reinstated in 2015, is the defining street silhouette.
  f.box(0,112,-62,23,121,12,'#a03c31');f.box(0,113,-69,20,118,2,'#b45137');
  [...'PARAMOUNT'].forEach((letter,i)=>word(f,letter,0,162-i*12,-70.3,10,13,'#ffe5ac',.85));
  for(const side of [-1,1])for(let y=57;y<=171;y+=7)frontDisk(f,side*10,y,-70.8,.88,ivory,.94,9);
  f.box(0,46,-57,151,8,22,'#b34c3b');f.box(0,40,-67,151,8,3,stone);f.box(0,36,-68,156,2,4,'#e3c286');
  word(f,'PARAMOUNT',0,41,-69,6,88,'#80392e');f.box(0,30,-66,104,9,2,midnight);
  word(f,'AUSTIN LIVE',0,27,-67.8,5,86,'#efc478',.8);
  for(let x=-69;x<=69;x+=8)f.box(x,36,-71,1.5,1.5,1,'#ffdda1',.8);
  for(const x of [-66,66]){f.box(x,23,-66,3,23,3,stone);f.box(x,31,-64,5,10,5,'#e8c87f',.55);}
 });}
// A continuous arcade recesses the lobby behind the aluminum grid. Its
// narrow canopy sits between the public sidewalk and the terraced bank.
function frostLobby(f){
 const steel='#a1afb7',shadow='#345366',stone='#cebd9f',glass='#21445d',line='#8aa5ad';
 for(let i=0;i<8;i++){
  const x=-82+i*24,y=30;
  for(const s of [-1,1]){
   rect(f,x+s*3.6,y,-64.2,6.3,18,i===3||i===4?tungsten:'#42889d',i===3||i===4?.5:.3);
   rect(f,x+s*3.6,y+6,-64.4,5.8,4,'#a6d5d9',.42);
  }
  f.box(x,20,-64,19,1.1,3.5,steel);
  f.box(x,19,-64,19,.8,3,shadow);
 }
 for(let i=-4;i<=4;i++){
  const x=i*24;
  f.box(x,28,-64,2.8,38,4.1,steel);
  f.box(x,28,-66.5,1.7,38,.85,line);
  for(const y of [11,44])f.box(x,y,-64.5,4.3,3,5.8,stone);
 }
 // The stone return wraps the street corner.
 for(const y of [16,42,73]){
   const low=y<50;
   f.box(0,y,0,low?195:154,1.2,low?130:109,line);
 }
 for(const s of [-1,1]){
  for(let i=0;i<6;i++){
   const z=-50+i*20;
   f.box(s*97,29,z,3,35,1.9,steel);
   sidePane(f,s*99,33,z+5,7.8,1.3,'#7e7369');
  }
  for(let i=0;i<6;i++){
   const x=s*(5+i*11);
   rect(f,x,63,-54,9,25,glass);
  }
  f.box(s*62,59,-54,1.6,15,2.1,steel);
 }
 for(const y of [45,75,85])f.box(0,y,0,y>50?158:199,1.4,y>50?113:132,y===75?line:steel);
 // Cantilevered lobby brow and revolving door frames.
 f.box(0,39,-71,96,2.7,18,shadow);
 f.box(0,40.6,-72,99,1.3,18,steel);
 f.box(0,38.3,-80.3,95,.72,1.1,ivory,.76);
 for(const x of [-39,-13,13,39]){
  f.box(x,23,-75,2.2,30,2.2,line);
  f.box(x,9,-75,3.5,3.5,3.5,steel);
  f.box(x,36,-76,11,1.3,5,'#fbe6b7',.65);
 }
 for(const x of [-24,0,24]){
  f.box(x,22,-67,21,27,2.2,glass);
  for(const dx of [-6,6]){
   rect(f,x+dx,22,-68.7,8,23,'#4d94a3',.35);
   rect(f,x+dx,30,-69,8,3,tungsten,.57);
   f.box(x+dx*.42,20,-69.3,.65,6,.7,steel);
  }
  f.box(x,22,-69,1.1,26,1.3,steel);
 }
 for(let i=0;i<4;i++)f.box(0,1.1+i*2,-87+i*2.75,98-i*1.5,2.2,4,stone);
 for(const s of [-1,1]){
  f.box(s*63,6.5,-75,21,10,11,steel);
  f.box(s*63,12,-75,20,4,10,'#517055');
  f.box(s*63,10.3,-81,19,1,1,'#ffce8c',.71);
 }
}
function frost(mesh,item){const f=frame(mesh,item),steel='#a6bdc0',glass='#416c83';podium(f,208,142);f.box(0,28,0,193,39,125,'#949b99');f.box(0,64,0,152,34,107,glass);f.box(0,206,0,112,255,102,glass);
 details(mesh,()=>{
  frostLobby(f);
  for(const s of [-1,1]){
   facade(f,s*96.5,0,116,7,[29],24,steel);
   facade(f,s*76,0,98,6,[64],18,'#7498a4');
   for(let k=0;k<21;k++){
    const y=100+k*11;
    for(let i=-3;i<=3;i++){
     const n=(29*k+i*19+k*i*7+96)%13;
     const c=n<2?'#d79962':n<5?'#82b7c7':['#244865','#2a5372','#315775'][(k+Math.abs(i))%3];
     const emission=n<2?.58:n<5?.41:.22;
     rect(f,i*15,y,s*52.1,13,8.6,c,emission);
     sidePane(f,57*s,y,i*14,12,8.6,c,emission);
    }
   }
   for(const x of [-56,56])f.box(x,212,s*51.5,1.8,234,1.8,'#8cdffe',.72);
   for(const y of [48,80,91,328])rect(f,0,y,s*(y===48?66:y===328?53:56.5),y===48?191:y===328?106:147,1.7,cool,.69);
  }
  for(const y of [48,80,91])f.box(0,y,0,y===48?198:156,3,y===48?130:111,steel);
  for(let y=95;y<332;y+=11){f.box(0,y,0,114,1.2,104,'#a5b5bd');for(const side of [-1,1])for(const x of [-45,-30,-15,0,15,30,45]){rect(f,x,y+5,side<0?-52.2:52.2,1,9,'#7197a4');}}
  for(const side of [-1,1])for(const x of [-56,56])f.box(x,212,side*50,2,238,2,'#bfd0ce');
  for(const x of [-82,-58,-34,-10,14,38,62,86])windows(f,x,30,-63,15,20,'#b5bcab','#315968');
  plaque(f,'FROST BANK',63,-56,124,'#e1e9e2','#3d586b',10);
  // Eight folded glass petals form the distinctive crystalline crown.
  const count=8;
  for(let i=0;i<count;i++){
   const a=i/count*Math.PI*2,b=(i+1)/count*Math.PI*2,m=(a+b)/2;
   const p=(t,r,y)=>[Math.cos(t)*r,y,Math.sin(t)*r];
   const left=p(a,71,329),right=p(b,71,329),top=p(m,i%2?49:61,i%2?388:407),inner=p(m,23,350);
   f.tri(left,right,top,i%2?'#88c2ee':'#3a8db3',i%2?.64:.39);
   // Etched fans catch the changing angle of the folded glass.
   const peak=p(m,i%2?50:62,i%2?388:407);
   for(const t of [.08,.29,.5,.71,.92]){
    const q=t=>left.map((v,j)=>(v+(right[j]-v)*t)*(j===1?1:1.026));
    f.tri(q(t-.023),q(t+.023),peak,t===.5?ivory:cool,.93);
   }f.tri(right,inner,top,'#56869f');f.tri(inner,left,top,'#a7c7ce');
   beam(mesh,f.p(...left),f.p(...top),1.7,steel);beam(mesh,f.p(...right),f.p(...top),1.7,steel);
  }
  f.box(0,339,0,52,20,52,'#547b92');for(const x of [-78,78]){f.box(x,11,-60,20,6,15,'#c6beac');tree(f,x,14,-60,6);}
 });}
function library(mesh,item){const f=frame(mesh,item),stone='#c9c4ad',steel='#687d7d',glass='#4f7c85';podium(f,266,150);
 f.box(-45,60,8,166,106,125,stone);f.box(79,47,18,71,80,105,'#879797');f.box(14,106,23,205,43,100,glass);
 details(mesh,()=>{
  // Reading porches, exposed steel, limestone strata and photovoltaic shade roof.
  facade(f,-128,8,112,5,[18,38,60,83,103],15,'#b29e80');
  facade(f,114.5,18,96,4,[20,42,64],16,'#a3aca3');
  facade(f,116.5,23,95,4,[98,118],13,'#728b91');
  for(const x of [-108,-74,-40,-6,28])for(const y of [37,60,83,110])litPane(f,x,y,-57.16,25,15,(x+y)%3?tungsten:cool);
  for(const x of [51,74,97])litPane(f,x,61,-39.2,17,49,tungsten);
  for(const [y,z,w,x] of [[27,-66,174,-38],[49,-66,174,-38],[71,-66,174,-38],[93,-66,174,-38],[127,-66,174,-38],[134,-51,244,4],[158,-54.2,246,4]])rect(f,x,y,z,w,1.65,y===158?cool:tungsten,.7);
  // Slatted screens continue around the terrace return.
  for(const s of [-1,1])for(let i=0;i<11;i++)f.box(4+s*119,146,-39+i*11,2,19,3,'#c77842');
  for(let x=-113;x<=117;x+=10)f.box(x,146,-48,2,18,3,x%3?'#d7935d':'#9d5b42');
  for(const y of [27,49,71,93,127])f.box(-38,y,-56,174,3,19,'#b8b9aa');
  for(const x of [-108,-74,-40,-6,28])for(const y of [37,60,83,110])windows(f,x,y,-56,25,15,'#879a99',glass);
  for(const x of [51,74,97]){f.box(x,44,-40,2.5,70,3,steel);windows(f,x,61,-38,17,49,steel,'#709795');}
  for(const y of [35,69,102]){f.box(75,y,-53,94,3,24,'#8c9e99');railing(f,75,y+3,-64,91);}
  f.box(4,133,16,244,5,131,'#b96d3e');f.box(4,135,16,248,2,134,stone);
  for(const x of [-103,-45,14,73,111])for(const z of [-44,63])f.box(x,146,z,3,20,3,steel);
  f.box(4,158,14,250,4,135,steel);
  for(let x=-115;x<124;x+=20)for(let z=-46;z<70;z+=23)f.box(x,161,z,18,1.6,21,'#334f60');
  for(const x of [-75,-25,25,75]){f.box(x,139,22,29,7,24,'#938b6d');tree(f,x,143,22,8);}
  plaque(f,'AUSTIN CENTRAL LIBRARY',20,-68,205,'#f0e6c8','#48686b',10);
  // Large rust-orange stair volumes break the neutral stone elevations.
  for(let i=0;i<8;i++)f.box(-112+i*9,12+i*5,-66,10,3,14,'#b67546');
 });}
function moody(mesh,item){const f=frame(mesh,item),rx=150,rz=105;const ring=(rX,rZ,y)=>Array.from({length:64},(_,i)=>[Math.cos(i/64*Math.PI*2)*rX,y,Math.sin(i/64*Math.PI*2)*rZ]);
 // A solid inset arena bowl supplies collision, the glass perimeter uses height-aware facets.
 f.box(0,39,0,215,70,136,'#9d9481');
 const bottom=ring(rx-12,rz-11,7),top=ring(rx-12,rz-11,69),roof=ring(rx+7,rz+9,89),rim=ring(rx+4,rz+7,94);
 for(let i=0;i<64;i++){const j=(i+1)%64;f.quad(bottom[i],bottom[j],top[j],top[i],i%4===0?'#55746c':'#60878b');}
 // The actual oval outline, not one oversized rectangular collider, stays solid.
 if(mesh.colliders)for(let i=0;i<64;i++){const j=(i+1)%64,a=bottom[i],b=bottom[j],c=f.p((a[0]+b[0])/2,38,(a[2]+b[2])/2);mesh.colliders.push({id:`prop-${mesh.colliders.length}`,type:'box',x:c[0],y:c[2],halfWidth:Math.hypot(a[0]-b[0],a[2]-b[2])/2,halfDepth:2,angle:item.angle+Math.atan2(b[2]-a[2],b[0]-a[0]),minHeight:7,maxHeight:70});}
 details(mesh,()=>{
  // Alternating folded copper fins carry the bowl's illuminated ribbon.
  const facet=(i,rX,rZ,y)=>[Math.cos(i*Math.PI/32)*rX,y,Math.sin(i*Math.PI/32)*rZ];
  for(let i=0;i<64;i++){
   const p=(j,y)=>facet(i+j,139.2,95.2,y);
   for(const y of [8,25,47])f.quad(p(.14,y),p(.86,y),p(.86,y+(y===8?13:18)),p(.14,y+(y===8?13:18)),(i+y)%3?'#233e57':'#d68b59',.52);
   const q=(j,y)=>facet(i+j,139+(y-69)*.95,95+(y-69)*.95,y);
   const c=facet(i+.5,156,111,79);
   f.tri(q(0,70),q(1,70),c,orange,.61);
   f.tri(q(0,70),q(0,88),c,'#9c482c',.42);
   f.tri(q(1,70),q(1,88),c,'#ffba68',.57);
   f.tri(q(0,88),q(1,88),c,'#c37744',.33);
   f.quad(facet(i,158,115,89),facet(i+1,158,115,89),facet(i+1,157,114,91),facet(i,157,114,91),ivory,.86);
   const a=facet(i,155,113,94),b=facet(i+1,155,113,94);
   f.quad(a,b,facet(i+1,154,112,95),facet(i,154,112,95),orange,.91);
  }
  for(let i=0;i<64;i++){const j=(i+1)%64;f.quad(top[i],top[j],roof[j],roof[i],'#b2946e');f.quad(roof[i],roof[j],rim[j],rim[i],'#d6c3a0');f.tri([0,105,0],rim[j],rim[i],'#9b9988');
   beam(mesh,f.p(...bottom[i]),f.p(...top[i]),1.7,'#bcc1af');if(i%2===0)beam(mesh,f.p(top[i][0],71,top[i][2]),f.p(...roof[i]),2.2,'#766854');
  }
  for(const y of [23,45,67]){const r=ring(rx-11,rz-10,y);for(let i=0;i<64;i++)beam(mesh,f.p(...r[i]),f.p(...r[(i+1)%64]),1,'#b4b8a7');}
  plaque(f,'MOODY CENTER',59,-98,149,'#eee5cb','#455a56',11);
  for(const x of [-96,-64,-32,0,32,64,96]){f.box(x,12,-106,17,23,2,'#344e4b');f.box(x,13,-108,1.2,24,1,'#adb6a7');}
  for(const side of [-1,1]){f.box(side*134,18,-53,12,34,9,'#af7044');word(f,'UT',side*134,18,-58,7,8,'#f2dfb1');}
 });}
function acl(mesh,item){const f=frame(mesh,item),stone='#bda98c',dark='#354847',glass='#5c7e7c';podium(f,238,138);f.box(-46,63,12,130,110,108,stone);f.box(65,52,20,87,88,104,dark);f.box(0,136,34,172,59,62,'#81938e');
 details(mesh,()=>{
  facade(f,-111,12,99,6,[25,52,79,103],17,'#a89370');
  facade(f,108.5,20,98,5,[23,49,74],17,'#6f715e');
  for(const s of [-1,1])facade(f,86*s,34,56,3,[123,149],19,'#97aba9');
  for(const x of [-96,-64,-32,0])for(const y of [31,58,85])litPane(f,x,y,-45.1,21,18,tungsten);
  for(const x of [-36,0,36,72])litPane(f,x,144,-.1,25,29,cool);
  for(const x of [51,72,93])for(const y of [36,60,84])rect(f,x,y,-33.5,17,18,x===72?orange:tungsten,.48);
  for(const y of [105,111])rect(f,1,y,-73.3,225,2.3,y===105?orange:ivory,.79);
  f.box(1,109,-69,225,4,7,'#753021');
  for(let x=-106;x<=106;x+=6)frontDisk(f,x,108,-73.2,1.15,ivory,.85,10);
  for(const s of [-1,1])f.box(s*113,66,-55,2,80,2,orange,.78);
  f.box(0,166,34,174,2,64,'#ed8748',.7);
  for(let y=19;y<113;y+=9)rect(f,-46,y,-43,129,.6,'#978e79');
  for(const x of [-96,-64,-32,0])for(const y of [31,58,85])windows(f,x,y,-44,21,18,'#adb6a4',glass);
  f.box(1,108,-10,226,6,125,'#d2c7ac');f.box(2,98,-61,224,16,7,'#494f42');
  word(f,'ACL LIVE',-9,96,-65,10,138,'#f5d29a',.65);
  for(const x of [39,61,83,104])f.box(x,51,-33,1.6,75,2,'#afbaaf');for(const y of [24,48,72])f.box(73,y,-34,78,1.6,2,'#b3bcb0');
  f.box(63,34,-43,94,3,31,'#a29274');railing(f,62,37,-57,90);
  f.box(-69,144,-5,26,49,9,'#be7450');word(f,'ACL',-68,140,-10,13,23,'#f4dfaf',.6);
  for(const x of [-72,-36,0,36,72])windows(f,x,144,1,25,29,'#a6b5ad','#446866');
  plaque(f,'THE MOODY THEATER',17,-53,165,'#e6d5b1','#354d48',8);
  for(const x of [-99,99]){f.box(x,10,-57,23,9,17,'#9c8a6e');tree(f,x,15,-57,7);}
  // Abstract live-music panels on the entrance doors, inspired by sound bars.
  for(let i=0;i<15;i++)f.box(-45+i*6,40,-51,2.3,7+(i%5)*3,1,[orange,cool,tungsten][i%3],.81);
 });}
export function addAustinLandmark(mesh,item){({'austin-paramount':paramount,'austin-frost-tower':frost,'austin-central-library':library,'austin-moody-center':moody,'austin-acl-live':acl}[item.kind])?.(mesh,item);}
