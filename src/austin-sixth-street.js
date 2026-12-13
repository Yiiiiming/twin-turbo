/** A compact architectural interpretation of East Sixth Street, not a survey.
 * References: maggiemaesaustin.com; casinoelcamino.net; driskillhotel.com/about;
 * austintexas.org/listings/the-blind-pig-pub/6073 and /explore/entertainment-districts/sixth-street.
 */
import { TRACK, trackPoint } from './engine.js';
import { frame, details, word, arch, window, cornice, frontDisk, beam } from './london-west-end.js';
export const SIXTH_STREET_VENUES=Object.freeze([
 {kind:'sixth-driskill',label:'The Driskill Bar',s:3200,side:1,radius:149,width:240,depth:130,height:151},
 {kind:'sixth-maggie',label:"Maggie Mae’s",s:3330,side:-1,radius:120,width:194,depth:100,height:99},
 {kind:'sixth-blind-pig',label:'The Blind Pig Pub',s:3595,side:-1,radius:111,width:186,depth:100,height:100},
 {kind:'sixth-casino',label:'Casino El Camino',s:3860,side:-1,radius:109,width:184,depth:94,height:74},
 {kind:'sixth-shakespeares',label:"Shakespeare’s Pub",s:3590,side:1,radius:121,width:206,depth:104,height:117},
].map(Object.freeze));
export function sixthStreetPlacements(){
 if(TRACK.theme!=='austin')return [];
 return SIXTH_STREET_VENUES.map(item=>{const p=trackPoint(item.s,item.side*(TRACK.roadWidth/2+item.radius+30));return Object.freeze({...item,x:p.x,z:p.y,angle:p.angle+(item.side<0?Math.PI:0),elevation:0});});
}
function rail(f,w,y,z,color='#343b36'){
 for(let x=-w/2;x<=w/2+.1;x+=7)f.box(x,y+7,z,.85,14,.85,color);
 f.box(0,y+14,z,w+2,1.5,1.5,color);f.box(0,y+1,z,w+2,1.1,1.1,color);
}
const face=(f,x,y,z,w,h,color,lit=0)=>f.quad([x-w/2,y-h/2,z],[x+w/2,y-h/2,z],[x+w/2,y+h/2,z],[x-w/2,y+h/2,z],color,lit);
function brickwork(f,w,h,z,color){
 // The bond is inlaid in one plane so mortar never protrudes through the trim.
 for(let y=9;y<h;y+=6){
  face(f,0,y,z,w,.46,color);
  for(let x=-w/2+((y/6|0)%2?8:2);x<w/2;x+=16)face(f,x,y+3,z,.45,5.5,color);
 }
}
function sideGallery(f,w,d,h,trim,neon,hotel){
 for(const s of [-1,1]){
  const tile=(z,y,depth,span,height,c,g=0)=>{
   const x=s*(w/2+depth);
   f.quad([x,y-height/2,z-span/2],[x,y-height/2,z+span/2],[x,y+height/2,z+span/2],[x,y+height/2,z-span/2],c,g);
  };
  for(let z=-d/2+5;z<d/2;z+=8)tile(z,h+2,1.3,4,4,trim,.24);
  for(const y of hotel?[42,74,102]:[37])f.box(s*(w/2+1),y,0,3,2,d+2,trim);
  for(const y of hotel?[22,58,89,115]:[21,h-12]){
   for(let i=0;i<5;i++){
    const z=d*(i-2)/5,H=y>100||h<60?14:21;
    tile(z,y,.6,15,H+4,trim);
    tile(z,y,1.2,12,H,'#1b2830',.11);
    for(const u of [-3,3])tile(z+u,y,1.8,4.5,H-2,(i+y)%3?'#ffbe68':'#6db4b2',.54);
    tile(z,y+H*.21,2.4,12,1.15,'#362422');
    tile(z,y-H/2-2,2.4,18,2,trim,.22);
   }
  }
  f.box(s*(w/2+1),h+7,0,3,1.8,d+3,neon,.79);
 }
}
// Each venue has its own enamel blade, facing approaching traffic.
function blade(mesh,item,h,neon,caption){
 const f=frame(mesh,item),x=(item.side>0?-1:1)*(item.width/2-19),z=-item.depth/2-15;
 const y=h-6,span=23;
 for(const off of [-12,12])f.box(x,y+off,z+7,2,2,19,'#333441');
 f.box(x,y,z,4,34,span,'#502b28');
 for(const s of [-1,1]){
  const surface=frame(mesh,{...item,angle:item.angle+s*Math.PI/2});
  // Rotate lettering toward traffic on both faces.
  const depth=-s*x-2.9;
  face(surface,s*z,y,depth,span-1,33,neon,.76);
  face(surface,s*z,y,depth-.6,span-4,30,'#291f31',.15);
  [...caption].forEach((letter,i)=>word(surface,letter,s*z,y+12-(i+1)*24/caption.length,depth-1.3,19/caption.length,14,neon,.91));
 }
}
function board(f,text,x,y,z,w,h,bg,fg){f.box(x,y,z,w,h,2,bg);f.box(x,y+h/2,z-.8,w+2,.8,1,'#dab789');f.box(x,y-h/2,z-.8,w+2,.8,1,'#dab789');word(f,text,x,y-h*.24,z-1.2,h*.46,w-10,fg,.65);}
function doors(f,w,z,trim){
 for(const x of [-w*.32,0,w*.32]){f.box(x,20,z,31,34,1.3,'#203937');for(const q of [-1,1])f.box(x+q*16,21,z-1.4,2,37,2,trim);f.box(x,19,z-1.9,1,32,1,trim);f.box(x+5,19,z-2.7,1.3,6,1,'#d7be7b');f.box(x,30,z-2,26,1.1,1,trim);}
}
function lights(mesh,f,w,y,z){
 for(const s of [-1,1])f.box(s*w/2,y-14,z,1.7,29,1.7,'#534644');
 const p=i=>[-w/2+i*w/20,y-6*Math.sin(i/20*Math.PI),z];
 for(let i=0;i<=20;i++){
  const [x,v]=p(i);
  if(i)beam(mesh,f.p(...p(i-1)),f.p(...p(i)),.58,'#3b3231');
  face(f,x,v-1,z,1.2,2,'#46312a');
  frontDisk(f,x,v-2.7,z,1.38,i%3?'#ffe69d':'#ff8d43',.92,8);
 }
}
function rooftop(mesh,f,w,d,y,color){
 f.box(0,y,0,w,3,d,'#554b42');rail(f,w-6,y+2,-d/2+2);for(const side of [-1,1]){for(let z=-d/2+5;z<d/2;z+=9)f.box(side*(w/2-3),y+9,z,1,14,1,'#383e36');f.box(side*(w/2-3),y+16,0,1.5,1.5,d-4,'#383e36');}
 for(const x of [-w*.32,0,w*.32]){f.cone(x,y+3,1,1.3,9,'#303f39',12,1.3);f.cone(x,y+12,1,10,1.4,'#b9915e',24,10);for(const dx of [-14,14])f.box(x+dx,y+7,1,7,8,7,color);}
 lights(mesh,f,w-10,y+28,-d/2+5);
}
export function addSixthStreetVenue(mesh,item){
 const f=frame(mesh,item),w=item.width,d=item.depth,front=-d/2-1,driskill=item.kind==='sixth-driskill';
 const styles={
  'sixth-driskill':['#b89981','#eadbc3','#5b6658'],
  'sixth-maggie':['#995c43','#d9b790','#2d654e'],
  'sixth-blind-pig':['#c6ac82','#e4cfab','#432d34'],
  'sixth-casino':['#865045','#cda98a','#272e2c'],
  'sixth-shakespeares':['#7e493d','#d7b797','#354b45'],
 };
 const [brick,trim,accent]=styles[item.kind],h=driskill?124:item.kind==='sixth-casino'?58:72;
 f.box(0,3,0,w+4,6,d+4,'#a69680');f.box(0,h/2+6,0,w,h,d,brick);
 details(mesh,()=>{
  brickwork(f,w-3,h-5,front,driskill?'#ae937d':'#765143');cornice(f,0,h+6,0,w,d,trim);
  doors(f,w,front-1,accent);
  const [neon,caption]={
   'sixth-driskill':['#ffcc79','BAR'],'sixth-maggie':['#8de8ce','LIVE'],
   'sixth-blind-pig':['#ff93ab','PIG'],'sixth-casino':['#d2f37d','BAR'],
   'sixth-shakespeares':['#ffc35a','PUB'],
  }[item.kind];
  sideGallery(f,w,d,h,trim,neon,driskill);
  blade(mesh,item,h,neon,caption);
  face(f,0,h+6,front-3.5,w-1,1.55,neon,.85);
  for(let x=-w/2+4;x<=w/2;x+=6)frontDisk(f,x,h+2,front-3,1.05,'#ffeabd',.91,8);
  for(const x of [-w*.32,0,w*.32]){
   for(const s of [-1,1]){
    face(f,x+s*7,21,front-2.4,10,14,'#ab572d',.42);
    face(f,x+s*7,33,front-2.4,11,3.5,neon,.78);
   }
  }
  for(const x of [-w*.42,-w*.14,w*.14,w*.42])f.box(x,24,front-2,3,39,4,trim);
  if(driskill){
   for(const y of [58,89,115])for(let x=-96;x<=96;x+=32)arch(f,x,y-11,front-1,15,25,trim,'#375366');
   for(const y of [58,89,115])for(let x=-96;x<=96;x+=32){
    for(const s of [-1,1])face(f,x+s*3.6,y-1,front-2.15,5.6,16,(x+y)%3?'#f2a252':'#639da1',.63);
    frontDisk(f,x,y+9,front-2.4,3.8,'#ffde90',.73,12);
   }
   for(const s of [-1,1]){
    f.box(s*106,135,front+5,23,2.7,20,'#ffb04f',.76);
    for(let y=56;y<129;y+=18)face(f,s*106,y,front-4.8,7,12,'#974726',.5);
    f.box(s*106,125,front+5,23,2.2,20,'#ffd788',.67);
   }
   for(const y of [73,102])f.box(0,y,front-.6,w,1.8,4,trim);
   for(const side of [-1,1]){f.box(side*106,86,front+5,21,95,18,trim);f.cone(side*106,135,front+5,15,19,'#67786b',32,1);}
   f.box(0,45,front-7,214,3,16,trim);rail(f,209,47,front-14,'#4b544b');board(f,'THE DRISKILL',0,142,front+1,135,14,'#554b41','#f5dfad');
   board(f,'E SIXTH ST',-83,42,front-19,62,10,'#2e6853','#f5e9ce');f.box(0,48,front-9,86,4,19,accent);board(f,'DRISKILL BAR',0,42,front-19,91,12,accent,'#edc689');
   for(const x of [-100,-68,68,100])f.box(x,31,front-4,3,25,3,trim);
  }else if(item.kind==='sixth-maggie'){
   for(const x of [-70,-35,0,35,70])arch(f,x,46,front-1,21,23,trim,'#364b42');
   f.box(0,41,front-8,w,3,19,accent);rail(f,w-5,44,front-16);board(f,'MAGGIE MAES',0,34,front-19,155,15,accent,'#f1cc7c');
   rooftop(mesh,f,w-9,d-7,h+12,accent);for(const x of [-w/2+9,w/2-9])f.box(x,h+28,9,2,32,2,accent);
   f.box(0,h+43,10,w-15,3,34,accent);f.box(0,h+34,-d/2+4.6,104,10,2,'#342036');
   word(f,'LIVE MUSIC',0,h+31,-d/2+3,7,92,'#fbd48c',.86);
  }else if(item.kind==='sixth-blind-pig'){
   for(const x of [-66,-22,22,66])window(f,x,61,front-1,24,15,'#9c815f','#25434a');
   rooftop(mesh,f,w-8,d-6,h+12,'#764a3f');board(f,'BLIND PIG PUB',0,37,front-3,165,16,'#4f3437','#efa2b5');
   // Distinct pink pig medallion, snout and ears rather than a generic sign.
   frontDisk(f,0,61,front-4,11,'#fa7796',.72);frontDisk(f,0,58,front-4.5,5,'#e2a9ae');for(const x of [-2,2])frontDisk(f,x,58,front-5,1,'#5e3d43',0,12);
   for(const x of [-7,7])f.tri([x-3,68,front-4],[x,77,front-4],[x+3,68,front-4],'#ce8d98');
  }else if(item.kind==='sixth-casino'){
   f.box(0,30,front-3,w-4,52,4,'#302f2c');
   for(const x of [-85,85])face(f,x,28,front-9,1.9,36,neon,.79);for(const x of [-65,65]){f.box(x,26,front-6,38,35,2,'#203331');for(let y=12;y<44;y+=5)f.box(x,y,front-8,35,1,1,'#8b985e');}
   board(f,'CASINO EL CAMINO',0,55,front-7,w-8,17,'#3b3930','#b6d16f');word(f,'BAR AND GRILL',0,40,front-8,6,99,'#e3b98a',.55);
   for(const side of [-1,1]){f.box(side*42,22,front-5,7,32,5,'#7e8760');f.cone(side*42,38,front-5,6,5,'#b7b290',16,3);}
   // Sculptural sunburst evokes the venue's eclectic courtyard and carved trim.
   frontDisk(f,0,19,front-8,8,'#acb779');for(let i=0;i<12;i++){let a=i*Math.PI/6;f.tri([Math.cos(a-.12)*9,19+Math.sin(a-.12)*9,front-8],[Math.cos(a)*14,19+Math.sin(a)*14,front-8],[Math.cos(a+.12)*9,19+Math.sin(a+.12)*9,front-8],'#aeb975');}
  }else{
   for(const x of [-76,-38,0,38,76])arch(f,x,47,front-1,24,26,trim,'#334740');board(f,'SHAKESPEARES',0,37,front-4,183,14,accent,'#efd8a2');
   rooftop(mesh,f,w-7,d-7,h+14,'#755241');for(const x of [-85,85])f.box(x,h+34,-d/2+8,3,39,3,accent);
   f.box(0,h+55,0,w-18,4,d-15,accent);for(const x of [-85,-42,0,42,85])f.box(x,h+34,d/2-8,3,39,3,accent);
   board(f,'ROOFTOP LIVE MUSIC',0,h+42,front+9,160,12,'#233d35','#eac086');
  }
  // Small entrance lanterns, sidewalk planters, and individual facade lamps.
  for(const x of [-w*.44,w*.44]){f.box(x,11,front-4,12,16,8,'#736548');f.cone(x,19,front-4,6,13,'#627a50',18,4);f.box(x,34,front-5,3,7,3,'#f3cf8c',.7);}
 });
}
