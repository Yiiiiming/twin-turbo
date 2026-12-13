/** Compact architectural interpretations, not a geographical reconstruction.
 * Primary references are attached to each model below. No paid assets or route edits.
 * Frontages face local -Z; detailed trim never creates invisible collision boxes.
 */
import { TRACK, trackPoint, projectTrack } from './engine.js';
import { beijingReferenceTrack, beijingReferencePoint, beijingReferenceProjection } from './beijing-reference.js';
import { addModernLandmark } from './beijing-modern.js';
import { addBeijingStadium, beijingStadiumClearance } from './beijing-stadium.js';
import { legacyToStadiumDistance } from './beijing-stadium-route.js';
import { beijingWallClearance } from './beijing-great-wall.js';
import { frame, details, beam, word, arch, window, frontDisk } from './london-west-end.js';
const TAU=Math.PI*2;
const AXIS='https://whc.unesco.org/en/list/1714/';
const SUMMER='https://whc.unesco.org/en/list/880/';
export const BEIJING_LANDMARKS=Object.freeze([
 ['beijing-birds-nest','国家体育场 · 鸟巢',980,238,'https://english.beijing.gov.cn/specials/beijinglifeonthesubway/landmarksalongthesubwaylines/line8/202206/t20220624_2750396.html'],
 ['beijing-water-cube','国家游泳中心 · 水立方',167,99,'https://english.beijing.gov.cn/beijing2022/venues/beijing/202103/t20210316_2308897.html'],
 ['beijing-ncpa','国家大剧院',183,90,'https://en.chncpa.org/'],
 ['beijing-cctv','中央电视台总部',156,330,'https://www.oma.com/projects/cctv-headquarters'],
 ['beijing-china-zun','中国尊',104,510,'https://www.kpf.com/project/citic-tower-china-zun'],
 ['beijing-beihai-dagoba','北海公园 · 白塔',134,239,'https://english.visitbeijing.com.cn/article/47OOq4hGyXn'],
 ['beijing-fragrant-tower','颐和园 · 佛香阁',142,234,SUMMER],
 ['beijing-seventeen-arch','颐和园 · 十七孔桥',185,60,SUMMER],
 ['beijing-drum-tower','鼓楼',132,164,AXIS],
 ['beijing-bell-tower','钟楼',102,207,AXIS],
 ['beijing-zhengyangmen','正阳门',143,191,AXIS],
 ['beijing-jingshan','景山 · 万春亭',121,154,AXIS],
 ['beijing-yonghe','雍和宫 · 万福阁',154,227,'https://english.visitbeijing.com.cn/article/47OLnUJdpOe'],
 ['beijing-confucius','孔庙 · 大成殿',145,108,'https://english.visitbeijing.com.cn/article/47OMtLMvO5S'],
 ['beijing-national-museum','中国国家博物馆',178,92,'https://english.beijing.gov.cn/travellinginbeijing/museums/'],
 ['beijing-railway-station','北京站',190,142,'https://www.beijing.gov.cn/hudong/gfxwjzj/zjxx/202309/P020230907659075819808.pdf'],
 ['beijing-exhibition-center','北京展览馆',185,264,'https://english.beijing.gov.cn/investinginbeijing/InvestmentSpecial/exhibition/Key_venues/202510/t20251024_4237790.html'],
 ['beijing-miaoying','妙应寺 · 白塔',134,251,'https://english.beijing.gov.cn/beijinginfo/facts/religion/202005/t20200518_1900210.html'],
 ['beijing-capital-museum','首都博物馆',158,157,'https://english.beijing.gov.cn/travellinginbeijing/museums/'],
 ['beijing-planetarium','北京天文馆',151,128,'https://english.beijing.gov.cn/beijinginfo/culture/culturaltreasures/cityofmuseums/list/202604/t20260427_4617304.html'],
].map(([kind,label,radius,height,source])=>Object.freeze({kind,label,radius,height,source})));
export const BEIJING_REFINEMENTS=Object.freeze([
 {kind:'temple-of-heaven',label:'天坛 · 祈年殿',radius:116,height:246,source:'https://english.visitbeijing.com.cn/article/47ONy6AX0b3'},
 {kind:'palace-gate',label:'天安门城楼',radius:163,height:157,source:AXIS},
 {kind:'beijing-paifang',label:'北京彩绘牌楼',radius:120,height:134,source:AXIS},
].map(Object.freeze));

// A single promenade plan includes the original three landmarks. Small changes
// stay inside each plot's slot; failed plots never migrate into another district.
export const BEIJING_DISTRICTS=Object.freeze([
 {id:'old-city',label:'古都与天际线',kinds:['beijing-paifang','beijing-zhengyangmen','beijing-china-zun','beijing-national-museum','beijing-ncpa']},
 {id:'culture',label:'京城文脉',kinds:['temple-of-heaven','beijing-confucius','beijing-yonghe','beijing-drum-tower','beijing-bell-tower']},
 {id:'gardens',label:'园林长城',kinds:['beijing-miaoying','beijing-jingshan','beijing-beihai-dagoba','beijing-fragrant-tower','beijing-seventeen-arch']},
 {id:'modern',label:'现代建筑与城楼',kinds:['beijing-water-cube','beijing-birds-nest','beijing-cctv','palace-gate']},
 {id:'civic',label:'城市街区',kinds:['beijing-exhibition-center','beijing-planetarium','beijing-capital-museum','beijing-railway-station']},
].map(d=>Object.freeze({...d,kinds:Object.freeze(d.kinds)})));

function referenceLandmarkPlacements(existing=[]){
 if(TRACK.theme!=='beijing')return [];
 const reference=beijingReferenceTrack();
 const result=[],metadata=[...BEIJING_LANDMARKS,...BEIJING_REFINEMENTS];
 // China Zun anchors the opening straight: the long approach reveals its full
 // silhouette before the chase camera passes below its crown. The late curved
 // slot never showed the whole tower, even though the model was still present.
 const plan=BEIJING_DISTRICTS.flatMap(d=>d.kinds.map(kind=>({kind,district:d.id})));
 const circularGap=(a,b)=>{const delta=Math.abs(a-b)%reference.length;return Math.min(delta,reference.length-delta);};
 for(const [index,plot]of plan.entries()){
  if(existing.some(item=>item.kind===plot.kind))continue;
  const original=metadata.find(m=>m.kind===plot.kind),meta=plot.kind==='beijing-birds-nest'?{...original,radius:213,height:110}:original,fraction=(index+.5)/plan.length,preferredSide=index%2?1:-1;
  let chosen;
  // Ground-level gardens remain visible from the 48-unit raised road. The
  // surrounding terrain is flat, so a road elevation is not a building veto.
  search: for(const shift of [0,-45,45,-90,90])for(const side of [preferredSide,-preferredSide])for(const setback of [76,112,40]){
   const s=reference.startDistance+fraction*reference.length+shift,p=beijingReferencePoint(s,side*(TRACK.roadWidth/2+meta.radius+setback));
   if(beijingReferenceProjection(p.x,p.y).distance<TRACK.roadWidth/2+meta.radius+30||!beijingWallClearance(p.x,p.y,meta.radius+10))continue;
   if([...existing,...result].some(q=>circularGap(s,q.s)<480||Math.hypot(p.x-q.x,p.y-q.z)<meta.radius+q.radius+80))continue;
   const refined=BEIJING_REFINEMENTS.some(m=>m.kind===meta.kind);
   chosen=Object.freeze({...meta,...plot,fraction,x:p.x,z:p.y,s,side,angle:p.angle+(!refined&&side<0?Math.PI:0),elevation:0});break search;
  }
  if(!chosen)throw new Error(`Beijing: no clear plot inside district slot for ${meta.kind}`);
  result.push(chosen);
 }
 return Object.freeze(result);
}

/** Retain the accepted city in world space; only plots touched by the new
 * stadium or its approaches move. The stadium footprint is a capsule, not its
 * much larger bounding circle, so nearby neighborhoods remain intact. */
export function beijingLandmarkPlacements(existing=[]){
 const original=referenceLandmarkPlacements(existing),stadium=TRACK.stadium;
 if(!stadium)return original;
 const bird=original.find(p=>p.kind==='beijing-birds-nest');
 const result=[],clear=(x,z,radius,others)=>projectTrack(x,z).distance>=TRACK.roadWidth/2+radius+30
  &&beijingWallClearance(x,z,radius+10)&&beijingStadiumClearance(stadium,x,z,radius+35)
  &&others.every(p=>Math.hypot(x-p.x,z-p.z)>=radius+p.radius+80);
 const ordinary=original.filter(p=>p!==bird),pending=[];
 // Reserve every untouched plot before looking for replacements.
 for(const item of ordinary){
  if(clear(item.x,item.z,item.radius,existing))result.push({...item,legacyS:item.s,s:legacyToStadiumDistance(stadium,item.s)});
  else pending.push(item);
 }
 for(const item of pending){
  let chosen;
  for(let distance=24;distance<=1400&&!chosen;distance+=24){
   for(let i=0;i<40;i++){
    const a=i/40*TAU,x=item.x+Math.cos(a)*distance,z=item.z+Math.sin(a)*distance;
    if(!clear(x,z,item.radius,[...existing,...result]))continue;
    const road=projectTrack(x,z),side=road.offset>=0?1:-1,refined=BEIJING_REFINEMENTS.some(m=>m.kind===item.kind);
    chosen={...item,x,z,s:road.s,legacyS:item.s,side,angle:road.angle+(!refined&&side<0?Math.PI:0)};break;
   }
  }
  if(!chosen)throw new Error(`Beijing stadium: no safe local relocation for ${item.kind}`);
  result.push(chosen);
 }
 if(bird)result.push({...bird,...BEIJING_LANDMARKS.find(m=>m.kind===bird.kind),x:stadium.center.x,z:stadium.center.z,
  angle:stadium.angle,s:(stadium.loopStart+stadium.loopEnd)/2,legacyS:bird.s,stadium});
 return Object.freeze(original.map(p=>Object.freeze(result.find(q=>q.kind===p.kind))));
}

const C={red:'#9c3e31',darkRed:'#633b31',gold:'#bb9344',goldLight:'#ddba69',blue:'#235a86',green:'#35635c',stone:'#d6d2bc',white:'#ece8d5',brick:'#858a80',glass:'#527b87'};
const rect=(f,x,y,z,w,h,color)=>f.quad([x-w/2,y-h/2,z],[x+w/2,y-h/2,z],[x+w/2,y+h/2,z],[x-w/2,y+h/2,z],color);
function line(mesh,f,a,b,w,c){
 if(w>1.8){beam(mesh,f.p(...a),f.p(...b),w,c);return;}
 // Sub-pixel tile ribs and window mullions need two crossed ribbons, not a
 // six-face solid prism. This retains the same contour with 1/3 the triangles.
 const aa=f.p(...a),bb=f.p(...b),d=bb.map((v,i)=>v-aa[i]),n=Math.hypot(...d)||1,axis=d.map(v=>v/n),ref=Math.abs(axis[1])>.9?[1,0,0]:[0,1,0];
 const cross=(u,v)=>[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],raw=cross(axis,ref),rn=Math.hypot(...raw),u=raw.map(v=>v/rn),v=cross(axis,u);
 for(const dir of (w<=.7?[u]:[u,v])){const p=(point,sign)=>point.map((q,i)=>q+dir[i]*w*.5*sign);mesh.quad(p(aa,-1),p(aa,1),p(bb,1),p(bb,-1),c);}
}
function slab(f,w,d,y=3){f.box(0,y,0,w,y*2,d,C.stone);f.box(0,y*2+1,0,w-3,2,d-3,C.white);}
function sign(f,text,x,y,z,w){f.box(x,y,z,w,13,2,'#254547');word(f,text,x,y-3,z-1.2,6.5,w-7,'#e5c985',.1);}
// Ming and Qing street facades. The enamel and gilt bands carry their own
// warm light while solid volumes keep the original collision footprints.
const H={lacquer:'#bd3027',wood:'#692421',jade:'#195766',teal:'#196d79',ink:'#102b3b',
 gilt:'#ffc954',lamp:'#ffed9a',amber:'#ffac45',silk:'#ff4a26',marble:'#f8e8ca'};
function strip(f,x,y,z,w,h,color,light=0){
 f.quad([x-w/2,y-h/2,z],[x-w/2,y+h/2,z],[x+w/2,y+h/2,z],[x+w/2,y-h/2,z],color,light);
}
function rail(mesh,f,w,d,y){
 // The pierced balustrade sits on a dark plinth. Each broadside has a
 // shallow relief panel between the carved posts.
 for(const side of [-1,1]){
  const z=side*d/2,n=Math.ceil(w/13),span=w/n;
  for(let i=0;i<=n;i++){
   const x=-w/2+span*i;
   f.box(x,y+6.3,z,2,12.6,2,H.marble);
   f.cone(x,y+12.6,z,1.68,2.7,C.white,5,0);
   if(i<n){
    strip(f,x+span/2,y+6,z,span-2,4.15,'#b7af9c');
    strip(f,x+span/2,y+6,z+side*.33,span-4,2,H.marble,.15);
   }
  }
  for(const h of [2.7,9.4])f.box(0,y+h,z,w,1.8,2.2,C.white);
  const x=side*w/2;
  for(let i=1;i<Math.ceil(d/13);i++)f.box(x,y+6,-d/2+d*i/Math.ceil(d/13),2,12,2,H.marble);
  for(const h of [2.7,9.4])f.box(x,y+h,0,2.2,1.8,d,C.white);
 }
}
function stairs(f,x,z,width,steps,height,depth){for(let i=0;i<steps;i++)f.box(x,height*(i+1)/2,z+i*depth,width,height*(i+1),depth,C.stone);}
function lantern(f,x,y,z,r){
 // Faceted red silk, a gold collar and a narrow tassel. All rings meet,
 // keeping the outline readable even at the far end of an approach.
 const rings=[[-1.8,.12],[-1,.12],[-.83,.59],[-.6,.89],[0,1],[.6,.89],[.84,.53],[1,.53],[1.51,.09]];
 const colors=[H.amber,H.gilt,H.silk,'#ec331a',H.silk,'#e82e18',H.gilt,H.wood];
 for(let i=0;i<8;i++){
  const p=(j,k)=>[x+r*rings[j][1]*Math.cos(k*TAU/8),y+r*rings[j][0],z+r*rings[j][1]*Math.sin(k*TAU/8)];
  for(let k=0;k<8;k++)f.quad(p(i,k),p(i+1,k),p(i+1,k+1),p(i,k+1),colors[i],i===7?0:k%2?.85:.57);
 }
}
// Each gable shares its entire hip seam with the tiled slope. The eave
// rises toward each corner and curls away from a concave roof profile.
function roof(mesh,f,x,y,z,w,d,h,color=C.gold){
 const glazed=color===C.gold,n=Math.min(32,Math.max(8,Math.ceil(w/13)*2));
 const lift=Math.min(9.5,h*.29),bands=5,hip=Math.min(.49,.81*d/w);
 const raised=(p,v)=>[p[0],p[1]+v,p[2]];
 const profile=(t,u)=>h*t*(.44+.56*t)+lift*Math.pow(Math.abs(u),5)*(1-t)*(1-t);
 const at=(u,t,s)=>[x+u*w*.5*(1-hip*t),y+profile(t,u),z+s*d*.5*(1-t)];
 const trim=glazed?H.gilt:'#67a598',tile=glazed?'#d99932':color,shade=glazed?'#be7b27':'#3c7069';
 function cornice(a,b){
  f.quad(a,b,raised(b,-1.15),raised(a,-1.15),H.lamp,.78);
  f.quad(raised(a,-1.15),raised(b,-1.15),raised(b,-3.5),raised(a,-3.5),H.wood,.12);
  const inner=p=>[x+(p[0]-x)*.68,y-3.5,z+(p[2]-z)*.64];
  f.quad(raised(a,-3.5),raised(b,-3.5),inner(b),inner(a),'#633227',.24);
 }
 for(const side of [-1,1]){
  for(let i=0;i<n;i++){
   const u=2*i/n-1,v=2*(i+1)/n-1;
   cornice(at(u,0,side),at(v,0,side));
   for(let j=0;j<bands;j++){
    const a=at(u,j/bands,side),b=at(v,j/bands,side),c=at(v,(j+1)/bands,side),e=at(u,(j+1)/bands,side);
    const bed=i%2?tile:shade;
    if(side>0)f.quad(a,b,c,e,bed,.19);
    else f.quad(e,c,b,a,bed,.19);
    if(i%2===0){
     const ridge=(t)=>raised(at(u+.34/n,t,side),.3);
     f.quad(raised(a,.3),raised(e,.3),ridge((j+1)/bands),ridge(j/bands),trim,.41);
    }
   }
  }
  const end=side;
  for(let i=0;i<8;i++){
   const t=i/4-1,v=(i+1)/4-1;
   const g=(u,b)=>[x+end*w*.5*(1-hip*b),y+profile(b,u),z+u*d*.5*(1-b)];
   cornice(g(t,0),g(v,0));
   for(let j=0;j<bands;j++){
    const a=g(t,j/bands),b=g(v,j/bands),c=g(v,(j+1)/bands),e=g(t,(j+1)/bands);
    const tint=i%2?tile:shade;
    if(j===bands-1)f.tri(end>0?b:a,end>0?a:b,c,tint,.34);
    else if(end>0)f.quad(e,c,b,a,tint,.34);
    else f.quad(a,b,c,e,tint,.34);
   }
  }
  for(const face of [-1,1]){
   for(let j=0;j<bands;j++){
    const edge=t=>raised(at(end,t,face),.75);
    const a=edge(j/bands),b=edge((j+1)/bands);
    const inset=p=>[p[0]-end*1.8,p[1],p[2]-face*1.3];
    f.quad(a,b,inset(b),inset(a),H.gilt,.55);
   }
   const tip=at(end,0,face);
   line(mesh,f,tip,[tip[0]+end*2.8,tip[1]+3.8,tip[2]+face*2.2],1.65,H.gilt);
   if(w>85)for(let i=0;i<3;i++){
    const a=at(end,.085+.10*i,face);
    f.cone(a[0],a[1]+.4,a[2],1.35,2.8,H.gilt,5,.35);
   }
  }
 }
 const ridgeW=w*(1-hip);
 f.box(x,y+h,z,ridgeW+4,2.9,3,trim, .42);
 for(const s of [-1,1]){
  f.cone(x+s*ridgeW/2,y+h+1,z,2.55,4.5,H.gilt,8,1.1);
  line(mesh,f,[x+s*ridgeW/2,y+h+4,z],[x+s*(ridgeW/2+3),y+h+8,z],1.7,H.gilt);
 }
}
function bracketBand(f,x,y,z,w,side=-1){
 const face=z+side*2.44;
 f.box(x,y,z,w,7,4,H.jade);
 f.box(x,y+4,z,w,1.6,5,H.gilt,.44);
 const modules=Math.max(1,Math.round(w/13)),span=w/modules;
 for(let i=0;i<modules;i++){
  const q=x-w/2+(i+.5)*span;
  // Stepped projecting arms above a dark corbel.
  strip(f,q,y-3,face,span*.28,7,H.ink,.15);
  strip(f,q,y-2,face+side*.45,span*.57,2.2,H.teal,.42);
  strip(f,q,y,face+side*.82,span*.77,1.5,H.gilt,.5);
  strip(f,q,y+1.65,face+side*1.13,span*.93,1.62,H.lacquer,.33);
  const front=face+side*1.45;
  f.quad([q-span*.2,y,front],[q,y+2,front],[q+span*.2,y,front],[q,y-2,front],H.lamp,.67);
 }
}
function lattice(f,x,y,z,w,h,side=-1){
 // A light well behind transoms, a dark sill and two folding lower doors.
 strip(f,x,y,z,w,h,H.wood);
 strip(f,x,y+h*.11,z+side*.36,w*.88,h*.57,'#ed9a4c',.64);
 for(const i of [-2,-1,0,1,2])strip(f,x+i*w*.15,y+h*.11,z+side*.64,i===0?1.4:.65,h*.6,H.wood);
 for(const j of [-.19,.15,.32,.42])strip(f,x,y+h*j,z+side*.88,w,.82,H.wood);
 for(const s of [-1,1])strip(f,x+s*w*.23,y-h*.34,z+side*.4,w*.39,h*.21,'#ac3921',.15);
 strip(f,x,y-h*.02,z+side*.98,w,.48,H.gilt,.47);
}
function hall(mesh,f,{x=0,z=0,y=8,w=140,d=76,h=53,roofH=28,color=C.gold,columns=7,frieze=0}={}){
 f.box(x,y+h/2,z,w-18,h,d-15,C.red);
 details(mesh,()=>{
  const span=(w-24)/(columns-1);
  for(const side of [-1,1]){
   const face=z+side*(d/2-1);
   for(let i=0;i<columns;i++){
    const q=x-w/2+12+i*span;
    f.cone(q,y,face,2.65,h,H.lacquer,10,2.65);
    f.cone(q,y-1,face,3.75,4,C.stone,8,3.65);
    f.cone(q,y+h-10,face,3.12,1.6,H.gilt,8,3.12);
    if(i<columns-1)lattice(f,q+span/2,y+h*.43,face-side*4.3,span-4.5,h*.71,side);
   }
   bracketBand(f,x,y+h-4,z+side*d/2,w+1,side);
  }
  for(const s of [-1,1]){
   const wall=x+s*(w/2-8.5);
   for(let j=-1;j<=1;j++){
    const p=j*d*.225;
    f.quad([wall,y+7,z+p-d*.074],[wall,y+h-8,z+p-d*.074],[wall,y+h-8,z+p+d*.074],[wall,y+7,z+p+d*.074],H.amber,.44);
    for(const segment of [.32,.52,.67])f.quad([wall+s*.5,y+h*segment,z+p-d*.074],[wall+s*.5,y+h*segment+1,z+p-d*.074],
     [wall+s*.5,y+h*segment+1,z+p+d*.074],[wall+s*.5,y+h*segment,z+p+d*.074],H.wood);
   }
  }
  if(frieze){
   // Carry the eaves above the nameboard, including the oblique fly-in view.
   f.box(x,y+h+frieze/2,z,w,frieze,d+2,H.jade,.2);
   for(const face of [-1,1]){
    const front=z+(d/2+1.5)*face;
    for(let i=-9;i<=9;i++){
     strip(f,x+i*10,y+h+5,front,8,7,H.ink,.12);
     strip(f,x+i*10,y+h+5,front+face*.6,4.4,2.2,H.amber,.54);
    }
    strip(f,x,y+h+frieze-1.5,front+face*.5,w,1.5,H.lamp,.64);
   }
  }
  roof(mesh,f,x,y+h+frieze,z,w+28,d+31,roofH,color);
 });
}
function roundRoof(f,y,r,h,color=C.blue,sides=64,exposedBands=4){
 // Dense cobalt glaze at the rim gives way to sky highlights toward the cap.
 const shape=[1,.79,.59,.43,.30,.20,.12,.06],blue=color===C.blue;
 const colors=blue?['#204976','#1b5789','#1c6491','#206c9f','#2679ac','#3689b6','#5099bf']
  :['#ba7429','#c17d24','#da9536','#efa938','#efb449','#f6bd55','#ffd575'];
 const ray=(i,j,dy=0,dr=0)=>{
  const a=i*TAU/sides,R=r*shape[j]+dr;
  return [Math.cos(a)*R,y+h*j/7+dy,Math.sin(a)*R];
 };
 for(let j=0;j<7;j++)f.cone(0,y+j*h/7,0,r*shape[j],h/7,colors[j],sides,r*shape[j+1]);
 for(let i=0;i<sides;i++){
  f.quad(ray(i,0,0,.5),ray(i,0,-1.65,.5),ray(i+1,0,-1.65,.5),ray(i+1,0,0,.5),H.lamp,.75);
  f.quad(ray(i,0,-1.65,.5),ray(i,0,-4,-r*.31),ray(i+1,0,-4,-r*.31),ray(i+1,0,-1.65,.5),H.wood,.18);
  // Raised ribs follow the conical surface until the tiles disappear
  // beneath the next tier. The last two bands have much tighter spacing.
  if(i%2===0||sides===8)for(let j=0;j<exposedBands;j++){
   const b=i+(sides===8?.04:.19);
   f.quad(ray(i,j,.43),ray(b,j,.43),ray(b,j+1,.43),ray(i,j+1,.43),
    blue?(i%4?'#50a6c9':'#71c1dd'):H.lamp,.37);
  }
 }
}
function ringRail(mesh,f,r,y){
 const count=48;
 for(let i=0;i<count;i++){
  const a=i/count*TAU,b=(i+1)/count*TAU;
  const p=(v,dy)=>[Math.cos(v)*r,y+dy,Math.sin(v)*r];
  if(Math.abs(Math.cos((a+b)/2))<.154)continue;
  f.cone(...p(a,0),1.4,12,C.white,6,1.4);
  f.cone(...p(a,12),1.65,2,H.marble,6,0);
  for(const h of [3,10])line(mesh,f,p(a,h),p(b,h),1.5,C.white);
  f.quad(p(a,.1),p(b,.1),p(b,1.35),p(a,1.35),H.lamp,.65);
 }
}
function temple(mesh,item){const f=frame(mesh,item);
 // Three white-marble terraces and three blue roof tiers.
 for(const [i,r]of[112,98,85].entries())f.cone(0,i*8,0,r,8,C.stone,80,r);
 f.cone(0,24,0,56,65,C.red,64,56);f.cone(0,106,0,43,30,C.red,64,43);f.cone(0,154,0,31,27,C.red,64,31);
 details(mesh,()=>{
  [110,96,83].forEach((r,i)=>ringRail(mesh,f,r,(i+1)*8));
  for(let i=0;i<24;i++){
   const a=i/24*TAU,ca=Math.cos(a),sa=Math.sin(a);
   const [x,,z]=f.p(ca*58,0,sa*58);
   const q=frame(mesh,{...item,x,z,angle:(item.angle||0)+a+Math.PI/2});
   lattice(q,0,52,0,12.6,45);
   q.cone(-7.6,24,-3,2.15,61,H.lacquer,10,2.15);
   q.cone(-7.6,24,-3,3.15,5,H.marble,8,2.76);
   bracketBand(q,0,81,-2,15.25);
   if(i%3===0)lantern(q,0,76,-11,4.9);
  }
  // Raised white marble risers and pierced stone panels. Clear the
  // axial flights of steps where the rail would otherwise cross them.
  for(const [j,r]of [112,98,85].entries()){
   const p=(i,rad,y)=>[Math.cos(i*TAU/48)*rad,j*8+8+y,Math.sin(i*TAU/48)*rad];
   for(let i=0;i<48;i++){
    const axial=Math.abs(Math.cos((i+.5)*TAU/48))<.154;
    const inner=j===2?56:r-14;
    f.quad(p(i,r,0),p(i+1,r,0),p(i+1,inner,0),p(i,inner,0),i%2?C.white:'#e6e0d4');
    if(!axial){
     f.quad(p(i+.1,r-2.1,4),p(i+.9,r-2.1,4),p(i+.9,r-2.1,9),p(i+.1,r-2.1,9),H.marble);
     f.quad(p(i+.2,r-1.6,6.5),p(i+.5,r-1.6,8.6),p(i+.8,r-1.6,6.5),p(i+.5,r-1.6,4.4),'#bbaf9e');
    }
   }
  }
  for(const [y,r]of[[108,44],[157,32]]){
   f.cone(0,y-10,0,r-1,10,H.lacquer,48,r);
   f.cone(0,y,0,r,20,H.jade,48,r);
   f.cone(0,y,0,r+.3,1.5,H.gilt,48,r+.3);
   f.cone(0,y+18.5,0,r+.3,1.5,H.gilt,48,r+.3);
   for(let i=0;i<24;i++){
    const a=i/24*TAU;
    const point=(b,h,offset=.84)=>[Math.cos(b)*(r+offset),y+h,Math.sin(b)*(r+offset)];
    const turn=a+TAU/24;
    for(const v of [3.2,16.8])f.quad(point(a,v,1),point(turn,v,1),point(turn,v+1.1,1),point(a,v+1.1,1),H.teal,.3);
    const left=a+.055,right=turn-.055;
    f.quad(point(left,10,1.3),point(a+TAU/48,15,1.3),point(right,10,1.3),point(a+TAU/48,5,1.3),H.gilt,.38);
    f.box(...point(a,10),2.5,19,2.5,H.gilt);
    const mid=a+TAU/48,angle=TAU/72;
    f.quad(point(mid-angle*.54,10,1.85),point(mid,13,1.85),point(mid+angle*.54,10,1.85),point(mid,7,1.85),H.ink,.16);
   }
  }
  roundRoof(f,87,77,40);roundRoof(f,134,63,40);roundRoof(f,179,48,49,C.blue,64,6);
  f.cone(0,228,0,5,3,H.gilt,24,4);
  f.cone(0,231,0,4,4,H.lamp,24,6.3);
  f.cone(0,235,0,6.3,4,H.gilt,24,4);
  f.cone(0,239,0,4,7,H.lamp,24,0);
  for(const side of [-1,1]){
   const run=(x,y,z)=>[x,y,z*side];
   for(let i=0;i<10;i++){
    const z=113.7-i*3.45,y=(i+1)*2.41;
    f.quad(run(-12,y,z),run(12,y,z),run(12,y,z-3.45),run(-12,y,z-3.45),H.marble);
    f.quad(run(-12,y-2.41,z),run(12,y-2.41,z),run(12,y,z),run(-12,y,z),C.stone);
   }
   for(const x of [-12,0,12]){
    f.quad(run(x-1.1,3,114),run(x+1.1,3,114),run(x+1.1,26,79),run(x-1.1,26,79),C.white);
    if(x)f.quad(run(x,0,114),run(x,4,114),run(x,26,79),run(x,0,79),C.stone);
   }
  }
 });}
function palace(mesh,item){
 const f=frame(mesh,item);
 slab(f,270,102);f.box(0,25,0,255,36,86,C.red);f.box(0,46,0,262,7,93,C.stone);
 hall(mesh,f,{y:50,w:194,d:72,h:53,roofH:30,columns:9,frieze:14});
 details(mesh,()=>{
  roof(mesh,f,0,76,0,238,116,27);
  rail(mesh,f,253,83,50);
  bracketBand(f,0,70,-37,195);
  for(let i=0;i<8;i++)lantern(f,(i-3.5)*21.25,64,-51,5.9);
  strip(f,0,44.5,-46.9,262,1.9,H.lamp,.61);
  strip(f,0,48,-47,262,.87,H.gilt,.48);
  for(const x of [-87,-43,0,43,87]){
   arch(f,x,7,-44,21,27,C.gold,'#403630');
   for(const dx of [-7,-3.5,3.5,7])for(let y=10;y<28;y+=4)frontDisk(f,x+dx,y,-45.7,.77,H.gilt,.65,6);
   for(const side of [-1,1])strip(f,x+side*11.5,15,-46.6,.95,16,H.lamp,.55);
   for(let i=0;i<18;i++){
    const arc=(j,r)=>[x+Math.cos(j*Math.PI/18)*r,23.5+Math.sin(j*Math.PI/18)*r,-45.55];
    f.quad(arc(i,11),arc(i+1,11),arc(i+1,12.4),arc(i,12.4),H.lamp,.54);
   }
  }
  // Huabiao relief bands, cloud tablets and a small finial.
  for(const side of [-1,1]){
   const x=side*143;
   f.cone(x,8,-23,4,65,C.white,16,4);
   for(let i=0;i<3;i++)f.cone(x,3+i*4,-23,10-i*2,4,H.marble,12,9-i*2);
   for(let i=0;i<30;i++){
    const helix=(j,dy)=>[x+Math.cos(j*TAU/10)*4.32,15+1.7*j+dy,-23+Math.sin(j*TAU/10)*4.32];
    f.quad(helix(i,0),helix(i,1.8),helix(i+1,1.8),helix(i+1,0),'#e3b775',.27);
   }
   f.cone(x,68,-23,9,6,C.white,16,9);
   f.box(x,77,-23,25,3,6,C.white);
   for(const s of [-1,1])frontDisk(f,x+8*s,78,-26.5,3.45,H.marble,.22,12);
   f.cone(x,80,-23,4,7,C.white,12,1);
  }
  // A coursed stone plinth and deep reveals behind each gate leaf.
  for(const x of [-87,-43,0,43,87]){
   for(const s of [-1,1]){
    const a=10.45*s,b=12.55*s;
    f.quad([x+a,7,-45.2],[x+b,7,-47.2],[x+b,23,-47.2],[x+a,23,-45.2],'#985437');
    strip(f,x+s*4.6,19,-45.28,8.7,20,'#8d3023');
    strip(f,x+s*3,17,-46.1,1.3,4,H.gilt,.4);
   }
   for(let i=0;i<18;i++){
    const arc=(k,r,z)=>[x+Math.cos(k*Math.PI/18)*r,23.5+Math.sin(k*Math.PI/18)*r,z];
    f.quad(arc(i,10.4,-45.4),arc(i+1,10.4,-45.4),arc(i+1,12.5,-47.45),arc(i,12.5,-47.45),i%2?'#c7b18e':'#a88d70');
   }
  }
  for(const s of [-1,1]){
   for(const x of [21.5,65,109]){
    for(let j=0;j<4;j++)strip(f,x*s,9+j*2.6,-43.55,j%2?14:15,2.15,j%2?'#a18574':'#bba48d');
   }
   for(let j=0;j<13;j++){
    const z=-40+j*6.5;
    f.quad([s*128,7,z],[s*128,15,z],[s*128,15,z+6],[s*128,7,z+6],'#b89b85');
   }
  }
  f.box(0,103,-41,97,15,7,H.gilt,.34);
  sign(f,'TIANANMEN',0,103,-45,94);
 });
}
function paifang(mesh,item){
 const f=frame(mesh,item);
 for(const x of [-87,-33,33,87]){f.box(x,6,0,17,12,20,C.stone);f.cone(x,11,0,4.5,86,C.red,16,4.5);}
 details(mesh,()=>{
  for(const x of [-87,-33,33,87]){
   f.cone(x,12,0,8,6,'#66523b',12,5.7);
   for(const y of [18,22,54,58,72,80])f.cone(x,y,0,5.1,1.7,H.gilt,12,5.1);
   strip(f,x,38,-4.7,1.4,28,H.amber,.44);
  }
  for(const y of [61,73]){
   f.box(0,y,0,188,6,16,H.teal);
   for(const dy of [-2.2,2.2])strip(f,0,y+dy,-8.4,188,.9,H.gilt,.63);
  }
  bracketBand(f,0,79,-8,189);f.box(0,97,0,68,23,14,C.blue);
  bracketBand(f,0,106,-8,70);
  roof(mesh,f,0,110,0,91,42,17,C.green);
  for(const side of [-1,1]){
   roof(mesh,f,side*60,83,0,56,36,16,C.green);
   for(const dx of [-12,0,12]){
    const x=side*60+dx;
    frontDisk(f,x,67,-8.7,4.05,H.gilt,.46,12);
    frontDisk(f,x,67,-9.05,2.73,H.jade,.33,12);
    frontDisk(f,x,67,-9.4,1.36,H.lamp,.94,8);
   }
   for(const offset of [-20,20]){
    const x=side*60+offset;
    f.tri([x,58,-5],[x-Math.sign(offset)*13,58,-5],[x,46,-5],H.jade,.26);
    line(mesh,f,[x,46,-6],[x-Math.sign(offset)*13,58,-6],1.6,H.gilt);
   }
   lantern(f,side*60,49,0,6.45);
   lantern(f,side*20,51,0,5.05);
   roof(mesh,f,side*87,98,0,27,29,12,C.green);
  }
  sign(f,'BEIJING',0,98,-8,59);
 });
}
function dagoba(mesh,item,miaoying=false){const f=frame(mesh,item);slab(f,144,128);f.box(0,19,0,105,22,91,C.stone);const y=30;
 // Tibetan stupa profiles differ: Beihai slender bulb; Miaoying wide inverted bowl with 13 rings.
 const profile=miaoying?[[0,53],[15,50],[30,42],[45,40],[60,43],[76,47],[94,40],[105,27],[115,20]]:[[0,47],[13,43],[23,34],[48,33],[66,40],[84,42],[98,29],[107,16]];
 for(let i=1;i<profile.length;i++)f.cone(0,y+profile[i-1][0],0,profile[i-1][1],profile[i][0]-profile[i-1][0],C.white,64,profile[i][1]);
 details(mesh,()=>{
  rail(mesh,f,111,97,30);
  // A continuous gilt neck supports thirteen distinct prayer rings.
  f.cone(0,y+106,0,22,79,miaoying?'#a06b3f':'#c09559',36,11);
  for(let i=0;i<13;i++)f.cone(0,y+109+i*5.7,0,25-i*.8,3.2,i%4===0?H.marble:C.white,40,25-i*.8);
  f.cone(0,y+182,0,21,3,H.wood,36,27);
  f.cone(0,y+185,0,27,6,H.gilt,36,13);
  f.cone(0,y+191,0,8,4,H.lamp,24,10);
  f.cone(0,y+195,0,10,4,H.gilt,24,5);
  f.cone(0,y+199,0,5,11,H.lamp,24,0);
  for(let i=0;i<12;i++){
   const a=i/12*TAU,x=Math.cos(a)*25,z=Math.sin(a)*25;
   f.cone(x,y+178,z,2.4,6,H.gilt,8,.67);
   line(mesh,f,[x,y+178,z],[x,y+174,z],1.35,H.lamp);
  }
  const wall=miaoying?44:38;
  arch(f,0,41,-wall,14,29,'#c8b991','#514339');
  for(const side of [-1,1]){
   lantern(f,side*14,67,-wall,3.85);
   hall(mesh,f,{x:side*73,z:27,y:8,w:47,d:39,h:29,roofH:15,color:miaoying?'#606a60':C.gold,columns:3});
  }
  sign(f,miaoying?'MIAOYING TEMPLE':'BEIHAI WHITE PAGODA',0,20,-67,124);
 });
}
function fragrant(mesh,item){const f=frame(mesh,item);for(let i=0;i<4;i++)f.box(0,9+i*14,0,190-i*25,16,144-i*17,C.stone);f.cone(0,58,0,48,130,C.red,8,48);
 details(mesh,()=>{
 for(const y of [88,132,176]){
  f.cone(0,y,0,64,4,H.teal,8,64);
  roundRoof(f,y+4,64,31,C.gold,8);
 }
 for(let i=0;i<8;i++){
  const a=i/8*TAU,mid=a+TAU/16;
  f.cone(Math.cos(a)*49,62,Math.sin(a)*49,2.5,117,H.lacquer,12,2.5);
  const [x,,z]=f.p(Math.cos(mid)*45,0,Math.sin(mid)*45);
  const q=frame(mesh,{...item,x,z,angle:(item.angle||0)+mid+Math.PI/2});
  for(const y of [77,120,164])lattice(q,0,y,0,24,18);
  for(const y of [87,131,175])strip(q,0,y,-1,37,1.7,H.lamp,.75);
 }
 rail(mesh,f,165,121,40);stairs(f,0,-96,31,9,6,6);sign(f,'TOWER OF BUDDHIST INCENSE',0,22,-76,170);f.cone(0,211,0,4,23,C.goldLight,16,0);
 });}
function seventeen(mesh,item){
 const f=frame(mesh,item);
 slab(f,342,129);
 // The stone plinth ends at y=8. Keep the water top at y=9.
 details(mesh,()=>{f.box(0,8.5,0,338,1,124,'#527f82');});
 for(let i=-8;i<=8;i++){
  const x=i*18,h=38-16*Math.abs(i/8),r=6.4,spring=h-r;
  f.box(x-8,8+spring/2,0,4,spring,40,C.stone);
  for(let j=0;j<10;j++){
   const arc=(a,radius,z)=>[x+Math.cos(a*Math.PI/10)*radius,8+spring+Math.sin(a*Math.PI/10)*radius,z];
   for(const side of [-1,1]){
    const a=arc(j,r,side*20),b=arc(j+1,r,side*20);
    f.quad(a,b,[b[0],h+8,b[2]],[a[0],h+8,a[2]],C.white);
    const z=side*20.38;
    f.quad(arc(j,r,z),arc(j+1,r,z),arc(j+1,r+1.22,z),arc(j,r+1.22,z),H.lamp,.65);
   }
   f.quad(arc(j,r,-20),arc(j+1,r,-20),arc(j+1,r,20),arc(j,r,20),'#b38351',.24);
  }
  f.box(x,h+10,0,18,4,43,C.stone);
  details(mesh,()=>{
   for(const side of [-1,1]){
    f.box(x,h+18,side*20,18,1.7,2,C.white);
    f.cone(x,h+12,side*20,1.2,9,C.white,8,1.2);
    f.cone(x,h+21,side*20,2,3,H.gilt,8,1);
    strip(f,x,h+11,side*21.8,18,.96,H.lamp,.76);
    strip(f,x-8,9+spring/2,side*20.45,1.12,spring,H.gilt,.38);
    // Staggered, narrowing light trails over the water, aligned with
    // the illuminated architraves rather than a second mirrored bridge.
    for(let j=0;j<6;j++){
     const width=(j%2?4.7:6.8)-j*.48,dx=1.38*Math.sin(i*39+j*17);
     const z=side*(24+5.6*j+Math.sin(i*j+1)*1.74);
     f.quad([x-width+dx,9.36,z],[x+width+dx,9.36,z],[x+width*.53+dx,9.36,z+1.4],[x-width*.82+dx,9.36,z+1.4],
      j%2?'#e5bf7e':'#b3ab7a',.53-j*.066);
    }
   }
  });
 }
 details(mesh,()=>sign(f,'SEVENTEEN ARCH BRIDGE',0,17,-62,170));
}
function drumBell(mesh,item,bell=false){const f=frame(mesh,item);const w=bell?126:185,d=bell?91:129;slab(f,w+12,d+12);f.box(0,44,0,w,74,d,bell?'#8d8b7d':C.red);
 details(mesh,()=>{for(const z of [-d/2-.5,d/2+.5])for(const x of (bell?[0]:[-62,0,62]))arch(f,x,8,z,25,42,C.stone,'#3a3c32');
  for(let y=13;y<79;y+=8)for(const side of [-1,1])rect(f,0,y,side*(d/2+1),w,.45,'#b0a895');rail(mesh,f,w+2,d+2,83);
 });
 hall(mesh,f,{y:86,w:w-22,d:d-20,h:bell?58:39,roofH:bell?39:29,color:bell?'#596d63':C.gold,columns:bell?5:7});
 details(mesh,()=>{roof(mesh,f,0,bell?118:110,0,w+5,d+9,24,bell?'#596d63':C.gold);sign(f,bell?'BELL TOWER':'DRUM TOWER',0,97,-d/2,90);
  if(bell){f.cone(0,91,-42,13,28,'#8d8556',32,8);f.box(0,123,-42,29,3,3,C.darkRed);}else for(const x of [-61,-30,0,30,61]){frontDisk(f,x,108,-d/2-2,9,'#c09862');frontDisk(f,x,108,-d/2-3,7,'#ded1a5');}
 });}
function zhengyang(mesh,item){const f=frame(mesh,item);slab(f,236,138);f.box(0,42,0,222,69,125,'#85897f');
 details(mesh,()=>{arch(f,0,9,-63,40,47,C.stone,'#363e37');for(let y=15;y<74;y+=9)for(const s of [-1,1])rect(f,0,y,s*63.1,220,.6,'#a1a195');rail(mesh,f,221,123,79);});
 hall(mesh,f,{y:86,w:160,d:86,h:56,roofH:37,color:'#587166',columns:7});details(mesh,()=>{roof(mesh,f,0,119,0,211,132,25,'#587166');sign(f,'ZHENGYANGMEN',0,143,-48,104);});}
function jingshan(mesh,item){const f=frame(mesh,item);f.cone(0,0,0,115,51,'#7f9367',64,49);f.cone(0,51,0,51,6,C.stone,32,51);
 hall(mesh,f,{y:59,w:65,d:63,h:45,roofH:30,columns:5});details(mesh,()=>{roof(mesh,f,0,85,0,101,99,22);rail(mesh,f,79,77,60);sign(f,'WANCHUN PAVILION',0,101,-34,61);});}
function yonghe(mesh,item){const f=frame(mesh,item);slab(f,245,146);f.box(0,96,9,99,177,76,C.red);
 details(mesh,()=>{for(const y of [62,119,176]){roof(mesh,f,0,y,8,135,108,35);bracketBand(f,0,y-7,-31,103);for(const x of [-43,-22,0,22,43]){f.cone(x,y-48,-32,2.5,42,C.red,12,2.5);window(f,x,y-30,-31,12,24,C.gold,'#4e3c31');}}
  for(const side of [-1,1]){hall(mesh,f,{x:side*86,z:14,y:9,w:55,d:82,h:40,roofH:23,columns:3});f.box(side*59,90,5,39,7,28,C.red);roof(mesh,f,side*59,94,5,48,38,18);}
  stairs(f,0,-60,69,4,3,6);sign(f,'YONGHE LAMA TEMPLE',0,59,-44,110);f.cone(0,213,8,4,14,C.goldLight,16,0);
 });}
function confucius(mesh,item){const f=frame(mesh,item);slab(f,236,151);hall(mesh,f,{y:20,w:199,d:94,h:46,roofH:32,columns:9});details(mesh,()=>{rail(mesh,f,221,127,13);stairs(f,0,-71,48,4,4,5);sign(f,'DACHENG HALL',0,55,-52,87);
 for(const side of [-1,1])for(const z of [-22,10,42]){f.box(side*111,17,z,10,28,5,'#999c91');f.cone(side*111,31,z,7,4,C.stone,4,0);}
 });}
const draws={
 'beijing-birds-nest':addBeijingStadium,
 'beijing-beihai-dagoba':(m,i)=>dagoba(m,i,false),'beijing-fragrant-tower':fragrant,'beijing-seventeen-arch':seventeen,
 'beijing-drum-tower':(m,i)=>drumBell(m,i,false),'beijing-bell-tower':(m,i)=>drumBell(m,i,true),'beijing-zhengyangmen':zhengyang,
 'beijing-jingshan':jingshan,'beijing-yonghe':yonghe,'beijing-confucius':confucius,
 'beijing-miaoying':(m,i)=>dagoba(m,i,true),
 'temple-of-heaven':temple,'palace-gate':palace,'beijing-paifang':paifang,
};
export function addBeijingCityLandmark(mesh,item){
 if(addModernLandmark(mesh,item))return;
 // Existing placement angles followed road tangent; orient refinements explicitly.
 const refined=BEIJING_REFINEMENTS.some(meta=>meta.kind===item.kind);
 draws[item.kind]?.(mesh,refined?{...item,angle:item.angle+(item.side<0?Math.PI:0)}:item);
}
