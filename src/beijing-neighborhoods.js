/** Beijing's ordinary streets connect the landmark stops into a continuous city.
 * Scenery remains at ground level beside the unchanged elevated road section.
 * Local -Z is the frontage, so opposite sides face back toward the racecourse.
 */
import { TRACK, trackPoint, projectTrack } from './engine.js';
import { beijingReferenceTrack, beijingReferencePoint } from './beijing-reference.js';
import { legacyToStadiumDistance } from './beijing-stadium-route.js';
import { beijingStadiumClearance } from './beijing-stadium.js';
import { beijingWallClearance } from './beijing-great-wall.js';

const EMPTY=Object.freeze([]);
const wrap=s=>{const length=beijingReferenceTrack().length;return ((s%length)+length)%length;};

// Keep a clear fan between the road and each landmark, even when its setback
// leaves enough geometric space for a house directly in front of the facade.
function blocksLandmarkView(x,z,radius,landmarks){
 for(const landmark of landmarks){
  if(landmark.kind==='beijing-birds-nest'&&TRACK.stadium)continue;
  const road=trackPoint(projectTrack(landmark.x,landmark.z).s);
  const dx=landmark.x-road.x,dz=landmark.z-road.y,length=Math.hypot(dx,dz);
  if(length<1)continue;
  const along=((x-road.x)*dx+(z-road.y)*dz)/length;
  const across=Math.abs((x-road.x)*dz-(z-road.y)*dx)/length;
  if(along>0&&along<length&&across<radius+landmark.radius*.55)return true;
 }
 return false;
}

export function beijingNeighborhoodPlacements(landmarks=[]){
 if(TRACK.theme!=='beijing')return EMPTY;
 const reference=beijingReferenceTrack();
 const result=[],count=Math.ceil(reference.length/116),step=reference.length/count;
 const accepts=(p,radius)=>projectTrack(p.x,p.y).distance>=TRACK.roadWidth/2+radius+18
  &&beijingWallClearance(p.x,p.y,radius)
  // Leave a small forecourt at China Zun: a house immediately before the tower
  // hid its flared base along the opening-straight approach.
  &&landmarks.every(other=>other.kind==='beijing-birds-nest'&&TRACK.stadium
   ?beijingStadiumClearance(TRACK.stadium,p.x,p.y,radius+25)
   :Math.hypot(other.x-p.x,other.z-p.y)>=other.radius+radius+(other.kind==='beijing-china-zun'?95:25))
  &&result.every(other=>Math.hypot(other.x-p.x,other.z-p.y)>=other.radius+radius+7)
  &&!blocksLandmarkView(p.x,p.y,radius,landmarks);
 for(let index=0;index<count;index++)for(const side of [-1,1]){
  const s=wrap(36+index*step+(side>0?step*.5:0)),road=beijingReferencePoint(s);
  const variant=(index+(side>0?3:0))%9;
  const garden=road.elevation>8;
  const tree=garden?variant%2===0:variant===0;
  const block=garden?variant===3||variant===7:variant%3===2;
  const kind=tree?'beijing-garden-tree':block?'beijing-street-block':'beijing-courtyard';
  const width=tree?36:kind==='beijing-street-block'?62+(variant%2)*8:70+(variant%2)*6;
  const depth=tree?36:kind==='beijing-street-block'?42:52;
  const radius=tree?19:Math.hypot(width+8,depth+8)/2;
  const height=tree?(garden?84:48):kind==='beijing-street-block'?(garden?68:48+(variant%2)*12):37;
  let chosen;
  // Small shifts fix corner crowding without producing large empty districts.
  for(const shift of [0,18,-18]){
   const at=wrap(s+shift),p=beijingReferencePoint(at,side*(TRACK.roadWidth/2+radius+32+(variant%3)*8));
   if(!accepts(p,radius))continue;
   chosen={kind,x:p.x,z:p.y,s:at,angle:p.angle+(side<0?Math.PI:0),side,radius,width,depth,height,variant,elevation:0,garden};
   break;
  }
  // A slim tree can occupy small leftover plots near squares without covering
  // the landmark. It is still subject to the same facade-view exclusion.
  if(!chosen&&!tree&&index%2===0){
   const smallRadius=19,p=beijingReferencePoint(s,side*(TRACK.roadWidth/2+smallRadius+34));
   if(accepts(p,smallRadius))chosen={kind:'beijing-garden-tree',x:p.x,z:p.y,s,angle:p.angle,side,radius:smallRadius,width:36,depth:36,height:garden?84:48,variant,elevation:0,garden};
  }
  if(chosen){
   if(TRACK.stadium){chosen.legacyS=chosen.s;chosen.s=chosen.s>=TRACK.stadium.legacyStart&&chosen.s<=TRACK.stadium.legacyEnd?projectTrack(chosen.x,chosen.z).s:legacyToStadiumDistance(TRACK.stadium,chosen.s);}
   result.push(Object.freeze(chosen));
  }
 }
 return Object.freeze(result);
}

// The occupied boxes, tree trunk and layered canopy hulls match their original
// dimensions. The curved eaves, screens and hanging lights use faces only.
const slate='#25354c', blueTile='#354860', wood='#983335', lacquer='#713039';
const gilt='#ffbf55', paper='#ffd386', amber='#ff9960', silk='#ff352e';
const jade='#6ac9e3', porcelain='#bacddd', glass='#23435b';

function frame(mesh,item){
 const co=Math.cos(item.angle),si=Math.sin(item.angle);
 const p=(x,y,z)=>[item.x+co*x-si*z,y,item.z+si*x+co*z];
 const quad=(a,b,c,d,color,glow=0)=>mesh.quad(p(...a),p(...b),p(...c),p(...d),color,glow);
 const tri=(a,b,c,color,glow=0)=>mesh.triangle(p(...a),p(...b),p(...c),color,glow);
 // The same occupied rectangular prism, omitting its buried underside.
 // Dressed wall faces, glass and lanterns never enlarge the solid volume.
 const box=(x,y,z,w,h,d,color)=>{
  const [cx,cy,cz]=p(x,y,z);
  if(mesh.colliders)mesh.colliders.push({id:'prop-'+mesh.colliders.length,type:'box',
   x:cx,y:cz,halfWidth:w/2,halfDepth:d/2,angle:item.angle,minHeight:cy-h/2,maxHeight:cy+h/2});
  const a=x-w/2,b=x+w/2,l=y-h/2,t=y+h/2,u=z-d/2,v=z+d/2;
  quad([a,l,u],[a,t,u],[b,t,u],[b,l,u],color);
  quad([a,l,v],[b,l,v],[b,t,v],[a,t,v],color);
  quad([a,l,u],[a,l,v],[a,t,v],[a,t,u],color);
  quad([b,l,u],[b,t,u],[b,t,v],[b,l,v],color);
  quad([a,t,u],[a,t,v],[b,t,v],[b,t,u],color);
 };
 // Track-facing glazing. The end walls are especially visible
 // from the moving camera as the car approaches along local X.
 const panel=(x,y,z,w,h,color,glow=0)=>{
  const a=x-w/2,b=x+w/2,l=y-h/2,t=y+h/2;
  quad([a,l,z],[a,t,z],[b,t,z],[b,l,z],color,glow);
 };
 const flank=(x,y,z,w,h,color,glow=0)=>{
  const a=z-w/2,b=z+w/2,l=y-h/2,t=y+h/2;
  quad([x,l,a],[x,t,a],[x,t,b],[x,l,b],color,glow);
 };
 return {box,tri,quad,panel,flank};
}

// Three swept sections along each pitch. Lifted outer corners frame the
// double doors, with a warm strip of light beneath the timber fascia.
function roof(f,y,z,w,d,h,tile){
 const eave=[[-.5,.30,.5],[-.33,.04,.45],[.33,.04,.45],[.5,.30,.5]];
 const left=[-.41*w,y+h,z],right=[.41*w,y+h,z];
 for(const side of [-1,1]){
  const edge=eave.map(([u,v,t])=>[u*w,y+v*h,z+side*d*t]);
  const ridge=[left,[-.33*w,y+h,z],[.33*w,y+h,z],right];
  for(let i=0;i<3;i++){
   const a=edge[i],b=edge[i+1];
   if(side<0)f.quad(a,ridge[i],ridge[i+1],b,tile);
   else f.quad(a,b,ridge[i+1],ridge[i],tile);
   if(side<0)f.quad(a,b,[b[0],b[1]-.85,b[2]],[a[0],a[1]-.85,a[2]],gilt,.74);
  }
  const x=side*w/2;
  f.tri([x,y+.30*h,z-d/2],[x,y+.30*h,z+d/2],[x*.82,y+h,z],blueTile);
 }
 f.panel(0,y+h,z-.15,w*.85,1.2,blueTile);
}

function lantern(f,x,y,z){
 // Eight sloped faces make a luminous paper shade with a pinched neck and
 // a brass tassel. It holds its silhouette even when seen nearly side-on.
 const ring=[[x-2.55,y,z],[x,y,z-2.55],[x+2.55,y,z],[x,y,z+2.55]];
 for(let i=0;i<4;i++){
  const a=ring[i],b=ring[(i+1)%4];
  f.tri(a,b,[x,y+3.65,z],silk,.98);
  f.tri(b,a,[x,y-3.65,z],silk,.83);
 }
 f.panel(x,y,z,1.1,12,gilt,.74);
 f.flank(x,y,z,1.1,12,gilt,.74);
}

function shop(f,w,d,variant,brick){
 const front=-(d-10)/2+2;
 f.box(0,13,2,w-6,23,d-10,brick);
 roof(f,24.5,2,w+7,d+5,10,variant===4?blueTile:slate);
 f.panel(0,20,d/2-2.8,w-3,1.4,slate);
 for (const x of [-w*.28,0,w*.28]) f.panel(x,13,d/2-2.7,12,6,amber,.52);
 // A continuous lintel, projecting silk canopy and five backlit timber bays.
 f.panel(0,21.8,front-.24,w-7,5.2,wood);
 f.panel(0,22,front-.54,18,4.7,glass);
 f.panel(0,22,front-.77,13,1.05,gilt,.74);
 f.quad([-w*.445,17,front-5.1],[w*.445,17,front-5.1],[w*.445,19.6,front],[-w*.445,19.6,front],variant===7?'#285459':lacquer);
 f.panel(0,16.9,front-5.2,w*.89,1.05,gilt,.74);
 for(let i=-2;i<=2;i++){
  const x=i*w*.159;
  f.panel(x,10.4,front-.25,w*.143,12,wood);
  f.panel(x,11,front-.43,w*.117,i?8:10,i?paper:amber,i ? .65 : .52);
  f.panel(x,11,front-.67,1,10,lacquer);
 }
 f.panel(0,13.6,front-.79,w*.80,.85,lacquer);
 for(const side of [-1,1]){
  lantern(f,w*.375*side,12,front-4.4);
  const x=side*((w-6)/2+.25);
  f.flank(x,12,1,29,12,lacquer);
  for(const z of [-8,1,10])f.flank(x+side*.25,12,z,6.8,9,variant===1?amber:paper,.52);
  f.flank(x+side*.45,19.5,1,38,1,gilt,.74);
 }
}

function courtyard(mesh,item){
 const f=frame(mesh,item),w=item.width,d=item.depth,v=item.variant,brick=v%2?'#736776':'#a38980';
 f.box(0,1.4,0,w,2.8,d,'#80767b');
 if(v%3===1)return shop(f,w,d,v,brick);
 const wing=w*.21,backZ=d*.30,front=-d/2+2;
 f.box(0,14,backZ,w-4,25,17,brick);
 for(const side of [-1,1]){
  f.box(side*(w-wing)/2,11.5,-4,wing,20,31,brick);
  f.box(side*(w/4+4),6.5,front,w/2-10,11,3,'#84737a');
 }
 f.box(0,10.5,front,13,19,4,wood);
 roof(f,26.5,backZ,w+4,23,10,slate);
 f.panel(0,22.5,backZ+8.7,w-3,1.4,gilt,.74);
 for (const x of [-w*.27,0,w*.27]){
  f.panel(x,14,backZ+8.8,12,10,wood);
  f.panel(x,14,backZ+9,10,8,paper,.52);
 }
 roof(f,20,front,27,12,7,blueTile);
 for(const side of [-1,1]){
  // Two wings turn perpendicular to the main hall around the stone court.
  const x=side*(w-wing)/2,r=wing/2+2;
  for(const e of [-1,1])f.quad([x+e*r,22,-21],[x+e*r,22,13],[x,28,12],[x,28,-20],slate);
  f.tri([x-r,22,-21],[x+r,22,-21],[x,28,-20],blueTile);
  f.flank(x+side*r,21.65,-4,34,1,gilt,.74);
  f.panel(side*(w/4+4),12.6,front-1.77,w/2-9,2.2,slate);
  f.panel(side*3.1,12,front-2.23,4.5,7.5,amber,.52);
  lantern(f,side*9.1,15.1,front-3.25);
 }
 f.panel(0,10.2,front-2.47,.92,16.5,gilt,.74);
 for(const x of [-w*.255,0,w*.255])f.panel(x,15,backZ-8.74,12,12,paper,.65);
}

function streetBlock(mesh,item){
 const f=frame(mesh,item),w=item.width,d=item.depth,h=item.height,v=item.variant;
 const front=-d/2,top=h+3,cols=v===8?4:5,rows=h>50?4:3;
 const trim=v===5?jade:gilt;
 f.box(0,1.5,0,w+2,3,d+2,'#736776');
 f.box(0,h/2+3,0,w,h,d,v%2?'#455168':'#354360');
 // Recessed penthouse with a stepped or slanting metallic crown.
 const rise=v===2?6:3;
 const a=[-w*.38,top+3,-15],b=[w*.38,top+rise,-15],c=[w*.38,top+rise,15],e=[-w*.38,top+3,15];
 f.quad([-w*.38,top,-15],a,b,[w*.38,top,-15],glass);
 f.quad([-w*.38,top,15],[w*.38,top,15],c,e,glass);
 f.quad(a,e,c,b,blueTile);
 for(const side of [-1,1]){
  const x=side*w*.38;
  f.flank(x,top+(side>0?rise:3)/2,0,30,side>0?rise:3,slate);
  f.flank(side*(w*.5+.25),top-1.6,0,d,1.65,trim,.74);
 }
 f.panel(0,top-1.6,front-.27,w,1.65,trim,.74);
 const step=(h-4)/rows;
 for(let row=0;row<rows;row++){
  const y=4+step*(row+.5);
  for(let i=0;i<cols;i++){
   const x=(i-(cols-1)/2)*w*.91/cols,k=(i*3+row*5+v)%8;
   const tint=k===2?amber:k===4?porcelain:k<5?glass:jade;
   f.panel(x,y,front-.3,w*.78/cols,step*.68,tint,tint===glass?0:.42);
  }
  f.panel(0,y,d/2+.25,w-6,step*.56,row%2?glass:jade,row%2?0:.42);
  for(const side of [-1,1]){
   const x=side*(w/2+.24),bright=(row+v+side)%3!==0;
   f.flank(x,y,0,d-5,step*.63,bright?jade:glass,bright ? .42 : 0);
   f.flank(x+side*.18,y,side*7,2.3,step*.73,slate);
  }
 }
 f.panel(0,10,front-.61,15,14,glass);
 f.panel(0,9,front-.89,10,11,paper,.65);
 f.panel(0,9,front-1.1,1.2,11,slate);
 f.quad([-10,16,front-3.8],[-10,17,front],[10,17,front],[10,16,front-3.8],porcelain);
 f.panel(0,16,front-3.83,20,1.1,trim,.74);
}

function gardenTree(mesh,item){
 const f=frame(mesh,item),h=item.height;
 f.box(0,1,0,20,2,20,'#736776');
 mesh.cone(item.x,1,item.z,2.1,h*.7,'#583637',6,1.5,item.angle);
 // Keep the exact circular occupancy of the planted canopy layers. Their
 // visible crowns break into asymmetric fans to avoid identical topiary.
 for(const [base,height,radius]of [[.43,.23,18],[.66,.24,18],[.90,.10,11]]){
  if(mesh.colliders)mesh.colliders.push({id:'prop-'+mesh.colliders.length,type:'circle',
   x:item.x,y:item.z,radius,minHeight:h*base,maxHeight:h*base+h*height});
 }
 const phase=item.s*.016,autumn=Math.floor(item.s/380)%3===0;
 const crown=(x,y,z,r,dy,shade,light)=>{
  const point=i=>{
   const a=i*Math.PI/3+phase,radius=r*(.88+.12*Math.cos(3*a));
   return [x+radius*Math.cos(a),y+.15*dy*Math.sin(a*2),z+radius*Math.sin(a)];
  };
  for(let i=0;i<6;i++){
   const a=point(i),b=point(i+1);
   f.tri(a,b,[x,y-dy*.75,z],shade);
   f.tri(b,a,[x+r*.09,y+dy,z],light);
  }
 };
 const sign=Math.sin(phase)>0?1:-1;
 crown(-sign*6,h*.61,1,11.8,h*.18,'#173e43',autumn?'#af5943':'#206059');
 crown(sign*7,h*.67,2,10,h*.18,'#206059',autumn?'#d7773e':'#40846b');
 crown(1,h*.8,-5,12.7,h*.18,'#206059',autumn?'#ec9443':'#75aa73');
 crown(-sign*2,h*.91,2,7.9,h*.09,'#40846b',autumn?'#ffb351':'#75aa73');
}

export function addBeijingNeighborhood(mesh,item){
 if(item.kind==='beijing-courtyard')courtyard(mesh,item);
 else if(item.kind==='beijing-street-block')streetBlock(mesh,item);
 else if(item.kind==='beijing-garden-tree')gardenTree(mesh,item);
}
