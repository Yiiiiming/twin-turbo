/** A continuous scenic Great Wall ridge. The existing Beijing racecourse stays untouched. */
import { TRACK, trackPoint } from './engine.js';
import { updateChaseCamera } from './renderer.js';
import { beijingReferenceTrack, beijingReferencePoint } from './beijing-reference.js';
const TAU = Math.PI * 2;
const cache = new WeakMap();
const empty = Object.freeze({ nodes: Object.freeze([]), segments: Object.freeze([]), towers: Object.freeze([]), length: 0 });
const mix = (a,b,t) => a+(b-a)*t;
const distance = (a,b) => Math.hypot(b.x-a.x,b.z-a.z);
const RIDGE_HALF_WIDTH = 96;
const passageCache=new WeakMap();

/** Only the new stadium entrance can interrupt the accepted outside ridge.
 * Test the actual ascending road and production camera/view envelopes in 3-D;
 * remote wall spans and all towers retain their original meshes and solids. */
export function beijingWallPassageCuts(){
 if(!TRACK.stadium)return{ridge:new Set(),wall:new Set()};
 if(passageCache.has(TRACK))return passageCache.get(TRACK);
 const samples=[],entry=TRACK.stadium.entry;
 for(let s=entry.start;s<=entry.end+240;s+=9){
  const road=trackPoint(s);samples.push({x:road.x,z:road.y,min:road.elevation-14,max:road.elevation+32,radius:84});
  for(const lane of[-48,0,48])for(const speed of[0,363,517]){
   const camera=updateChaseCamera({...trackPoint(s,lane),speed},null);
   samples.push({x:camera.eye[0],z:camera.eye[2],min:camera.eye[1]-12,max:camera.eye[1]+12,radius:34});
   for(let i=1;i<9;i++){const t=i/9,p=camera.eye.map((v,k)=>v+(camera.target[k]-v)*t);samples.push({x:p[0],z:p[2],min:p[1]-12,max:p[1]+12,radius:19});}
  }
 }
 const cuts={ridge:new Set(),wall:new Set()},overlap=(segment,halfDepth,top)=>samples.some(p=>{
  if(p.max<0||p.min>top)return false;
  const c=Math.cos(segment.angle),s=Math.sin(segment.angle),dx=p.x-segment.x,dz=p.z-segment.z,x=Math.max(0,Math.abs(dx*c+dz*s)-segment.length/2-2),z=Math.max(0,Math.abs(-dx*s+dz*c)-halfDepth);
  return Math.hypot(x,z)<=p.radius;
 });
 for(const span of beijingWallLayout().segments){
  if(overlap(span,RIDGE_HALF_WIDTH,Math.max(span.a.base,span.b.base)))cuts.ridge.add(span.index);
  if(overlap(span,24,span.base+87))cuts.wall.add(span.index);
 }
 passageCache.set(TRACK,cuts);return cuts;
}

export function beijingWallLayout() {
  if (TRACK.theme !== 'beijing') return empty;
  if (cache.has(TRACK)) return cache.get(TRACK);
  // Soften the exterior offsets at the two concave bends, rather than folding
  // an offset ribbon back over itself. These offsets change scenery only.
  const reference=beijingReferenceTrack();
  const turns = reference.segments.filter(segment => segment.kind === 'arc' && segment.direction < 0);
  const raw = [], samples = Math.ceil(reference.length/32);
  for (let i=0;i<=samples;i++) {
    const s=i/samples*reference.length,t=s/reference.length;
    let offset=550+45*Math.sin(t*TAU*3)+20*Math.cos(t*TAU*7);
    for (const turn of turns) {
      const delta=Math.abs(s-(turn.s+turn.length/2));
      offset-=205*Math.exp(-((delta/(turn.length*.8))**4));
    }
    const p=beijingReferencePoint(s,-offset);
    raw.push({x:p.x,z:p.y,s,base:105+42*Math.sin(t*TAU*3+.4)+23*Math.sin(t*TAU*7-.6)});
  }
  const arc=[0];for(let i=1;i<raw.length;i++)arc.push(arc.at(-1)+distance(raw[i-1],raw[i]));
  const length=arc.at(-1),count=Math.ceil(length/90),nodes=[];let cursor=0;
  for(let i=0;i<count;i++){
    const along=i/count*length;
    while(cursor+1<arc.length-1&&arc[cursor+1]<along)cursor++;
    const t=(along-arc[cursor])/(arc[cursor+1]-arc[cursor]);
    const a=raw[cursor],b=raw[cursor+1];
    nodes.push({x:mix(a.x,b.x,t),z:mix(a.z,b.z,t),s:mix(a.s,b.s,t),base:mix(a.base,b.base,t),along});
  }
  for(let i=0;i<count;i++){
    const a=nodes[(i+count-1)%count],n=nodes[i],b=nodes[(i+1)%count];
    const h=Math.atan2(b.z-a.z,b.x-a.x);
    Object.assign(n,{angle:h,nx:-Math.sin(h),nz:Math.cos(h)});Object.freeze(n);
  }
  const segments=nodes.map((a,i)=>{
    const b=nodes[(i+1)%count],angle=Math.atan2(b.z-a.z,b.x-a.x);
    return Object.freeze({a,b,index:i,x:(a.x+b.x)/2,z:(a.z+b.z)/2,length:distance(a,b),angle,base:(a.base+b.base)/2,halfWidth:RIDGE_HALF_WIDTH});
  });
  const towers=[],towerCount=18;
  for(let i=0;i<towerCount;i++){
    const n=nodes[Math.round(i/towerCount*count)%count];
    towers.push(Object.freeze({...n,index:i,kind:i%6===0?'gate-watchtower':i%3===1?'roof-watchtower':'battlement-watchtower',width:i%6===0?93:71,height:79+(i%3)*11,radius:i%6===0?67:56}));
  }
  const result=Object.freeze({nodes:Object.freeze(nodes),segments:Object.freeze(segments),towers:Object.freeze(towers),length,ridgeHalfWidth:RIDGE_HALF_WIDTH});
  cache.set(TRACK,result);return result;
}

/** Clearance for ordinary roadside scenery, including the full mountain skirt. */
export function beijingWallClearance(x,z,radius=0) {
  if(TRACK.theme!=='beijing')return true;
  const layout=beijingWallLayout();
  for(const segment of layout.segments){
    const {a,b}=segment,dx=b.x-a.x,dz=b.z-a.z;
    const t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz)));
    if(Math.hypot(x-a.x-t*dx,z-a.z-t*dz)<RIDGE_HALF_WIDTH+radius+18)return false;
  }
  return true;
}

function detail(mesh,draw){const colliders=mesh.colliders;mesh.colliders=null;try{draw();}finally{mesh.colliders=colliders;}}
function local(item,x,y,z){return[item.x+Math.cos(item.angle)*x-Math.sin(item.angle)*z,y,item.z+Math.sin(item.angle)*x+Math.cos(item.angle)*z];}
function box(mesh,item,x,y,z,w,h,d,color){mesh.box(...local(item,x,y,z),w,h,d,color,item.angle);}
function ridge(mesh,segment){
  const {a,b,index}=segment;
  const profile=[[-96,0],[-63,.27],[-29,.84],[0,1],[29,.84],[63,.27],[96,0]];
  const p=(node,c)=>[node.x+node.nx*c[0],Math.max(0,node.base*c[1]),node.z+node.nz*c[0]];
  // Each face grades from blue spruce in the ravines to jade at the crest.
  // Long runs of one tone keep the distant hills legible at racing speed.
  const shades=['#163841','#1b3f46','#234b4c','#2b5351','#395c55','#4a655a'];
  const rise=Math.sin(index*.37)+.6*Math.sin(index*.91);
  for(let i=0;i<profile.length-1;i++){
    const level=Math.min(i,5-i)*2,lit=rise>.25?1:0;
    const l=p(a,profile[i]),r=p(a,profile[i+1]),u=p(b,profile[i+1]),v=p(b,profile[i]);
    mesh.triangle(l,r,u,shades[level+lit]);
    mesh.triangle(l,u,v,shades[level+(rise>-.5?1:0)]);
  }
  // Layered boxes remain inside the visible ridge cross-section. They do not
  // turn the sloping hillside into a wide, invisible vertical collision wall.
  if(mesh.colliders){
    const height=Math.min(a.base,b.base),inset=Math.max(2,segment.length/2-5);
    for(const [lo,hi,width]of[[0,.2,70],[.2,.45,44],[.45,.7,29],[.7,.9,11]])mesh.colliders.push({
      id:`beijing-ridge-${index}-${lo}`,type:'box',x:segment.x,y:segment.z,halfWidth:inset,halfDepth:width,angle:segment.angle,minHeight:height*lo,maxHeight:height*hi,
    });
  }
}
function stonePrism(mesh,item,x,y,z,w,h,d,color,faces=[0,1,2,3,4,5]){
  const v=[[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]].map(([a,b,c])=>local(item,x+a*w/2,y+b*h/2,z+c*d/2));
  const indices=[[0,3,2,1],[4,5,6,7],[0,4,7,3],[1,2,6,5],[3,7,6,2],[0,1,5,4]];
  for(const face of faces)mesh.quad(...indices[face].map(i=>v[i]),color);
  if(mesh.colliders){const p=local(item,x,y,z);mesh.colliders.push({id:`beijing-wall-${mesh.colliders.length}`,type:'box',x:p[0],y:p[2],halfWidth:w/2,halfDepth:d/2,angle:item.angle,minHeight:y-h/2,maxHeight:y+h/2});}
}
const gilt='#ffb866';
// A soft, fixed pool on the masonry, baked into the existing vertex stream.
// Its perimeter matches the wall exactly. The CPU geometry path sees the
// same four triangles without a texture, transparency or another draw pass.
function uplight(mesh,item,z,halfWidth,bottom,top,stone){
  const normal=[-Math.sin(item.angle)*Math.sign(z),0,Math.cos(item.angle)*Math.sign(z)];
  const rim=[[-halfWidth,bottom],[halfWidth,bottom],[halfWidth,top],[-halfWidth,top]].map(([x,y])=>local(item,x,y,z));
  if(z<0)rim.reverse();
  const center=local(item,0,bottom+(top-bottom)*.26,z);
  for(let i=0;i<4;i++){
    const a=rim[i],b=rim[(i+1)%4];
    if(mesh.vertex){
      mesh.vertex(a,normal,stone);
      mesh.vertex(b,normal,stone);
      mesh.vertex(center,normal,'#f79a50',.59);
    }else mesh.triangle(a,b,center,stone);
  }
}
function curtainWall(mesh,segment){
  const {base,length,index}=segment,top=base+58;
  const stone=['#524253','#5d4853','#64515a','#574554'][Math.floor(index/3)%4];
  // Adjacent stone spans join below the parapets; their buried bottoms and
  // internal end faces need no triangles. Collision still uses the exact solid.
  stonePrism(mesh,segment,0,top/2,0,length+1.6,top,43,stone,[0,1,4,...(segment.cutBefore?[2]:[]),...(segment.cutAfter?[3]:[])]);
  for(const side of[-1,1])stonePrism(mesh,segment,0,top+7,side*19,length+1.7,14,6,'#8e6258',[0,1,4]);
  detail(mesh,()=>{
    mesh.quad(local(segment,-length/2,top+.8,-16),local(segment,-length/2,top+.8,16),local(segment,length/2,top+.8,16),local(segment,length/2,top+.8,-16),'#9b7765');
    for(const side of[-1,1]){
      const course=(half,y,h,d,color,light=0)=>{
        const x=side*half,z=side*d;
        mesh.quad(local(segment,-x,y,z),local(segment,x,y,z),local(segment,x,y+h,z),local(segment,-x,y+h,z),color,light);
      };
      uplight(mesh,segment,side*21.83,length*.44,base-7,top-4,stone);
      course(4,base+8,2.5,22.24,gilt,.63);
      course(length/2,top-4,4,22.05,'#352e42');
      course(length/2,top+11.6,2.4,22.37,'#e6a567',.39);
      course(2.1,top+16,8,22.86,'#33263b');
    }
  });
  for(const side of[-1,1]){
    stonePrism(mesh,segment,0,top+21,side*19,18,14,7,'#936958',[0,1,2,3,4]);
    detail(mesh,()=>mesh.quad(local(segment,-10,top+28.2,side*19-5),local(segment,-10,top+28.2,side*19+5),local(segment,10,top+28.2,side*19+5),local(segment,10,top+28.2,side*19-5),'#e1b98b',.26));
  }
}
function watchtower(mesh,item){
  const {base,width:w,height:h,index}=item,depth=68,top=base+h;
  const stone=index%2?'#76606a':'#865d5d';
  box(mesh,item,0,base+3,0,w+10,6,depth+10,'#64515a');
  box(mesh,item,0,base+h/2,0,w,h,depth,stone);
  box(mesh,item,0,top-3,0,w+7,6,depth+7,'#b38973');
  detail(mesh,()=>{
    // Splayed stone arches, amber paper and timber mullions. The bright
    // central bay and two lower-lit side bays remain distinct from the road.
    for(let face=0;face<4;face++){
      const frame={...item,angle:item.angle+face*Math.PI/2},front=-(face%2?w:depth)/2,span=face%2?depth:w;
      const panel=(x,y,offset,width,height,color,light=0)=>{
        const p=(u,v)=>local(frame,x+u*width/2,y+v*height,front-offset);
        mesh.quad(p(-1,0),p(-1,1),p(1,1),p(1,0),color,light);
      };
      uplight(mesh,frame,front-.4,span*.46,base+6,top-39,stone);
      panel(0,top-42,.9,span,3,'#48354a');
      panel(0,top-10,.9,span,4,'#4a3040');
      panel(0,top-5,3.91,span+7,2.4,gilt,.63);
      for(const x of[-19,0,19]){
        const tint=x?'#ffae52':'#ffdc89',glow=x ? .82 : .95,cy=top-20;
        panel(x,top-36,.46,14,16,'#452334');
        panel(x,top-36,.84,10,16,tint,glow);
        const arch=(r,step)=>local(frame,x+Math.cos(step*Math.PI/6)*r,cy+Math.sin(step*Math.PI/6)*r,front-.84);
        for(let i=0;i<6;i++){
          mesh.triangle(local(frame,x,cy,front-.84),arch(5,i+1),arch(5,i),tint,glow);
          mesh.quad(arch(5,i),arch(5,i+1),arch(7,i+1),arch(7,i),i%2?'#c59168':'#ae7659');
        }
        panel(x,top-36,1.25,1.4,19,'#864632');
        panel(x,cy-1,1.6,10,1.4,'#864632');
        panel(x,top-38,1.65,15,2,'#e8b282',.32);
      }
    }
  });
  if(item.kind==='roof-watchtower'){
    // Glazed tile, bronze verge caps and a pool of light below the eaves.
    detail(mesh,()=>{
      const y=top+8,edge=w/2+8;
      for(const side of[-1,1]){
        const front=t=>side*(depth/2+7)*(1-t);
        const p=(x,t,dy=0)=>local(item,x,y+22*Math.pow(t,.76)+4*(1-t)**5+dy,front(t));
        mesh.quad(p(-edge,0),p(edge,0),p(edge,0,-3),p(-edge,0,-3),gilt,.67);
        mesh.quad(p(-edge,0,-3),p(edge,0,-3),local(item,edge,y,0),local(item,-edge,y,0),'#663536');
        for(let step=0;step<5;step++){
          const a=step/5,b=(step+1)/5;
          const roof=[p(-edge,a),p(edge,a),p(edge,b),p(-edge,b)];
          mesh.quad(...(side>0?roof:roof.reverse()),step<2?'#254452':'#376069');
          for(let tile=-2;tile<=2;tile++){
            const tx=tile*w/5;
            mesh.quad(p(tx-1,a,.52),p(tx+1,a,.52),p(tx+1,b,.52),p(tx-1,b,.52),'#568285',.2);
          }
          for(const x of[-edge,edge]){
            mesh.quad(p(x,a),p(x,b),p(x,b,-3),p(x,a,-3),'#de9359',.52);
            mesh.quad(p(x,a,-3),p(x,b,-3),local(item,x,y,front(b)),local(item,x,y,front(a)),'#642d34');
          }
        }
      }
      box(mesh,item,0,y+23,0,w+19,3,4,'#db985d');
    });
    // The closed support walls are exact solids; the decorative roof overhang
    // stays above them and never receives an oversized collision cylinder.
    box(mesh,item,0,top+4,0,w+2,8,depth+2,'#9e3e33');
  }else{
    for(const side of[-1,1]){
      box(mesh,item,0,top+7,side*(depth/2-2),w+6,14,6,'#966856');
      box(mesh,item,side*(w/2-2),top+7,0,6,14,depth+6,'#966856');
      for(let i=-2;i<=2;i++)box(mesh,item,i*w/5,top+22,side*(depth/2-2),10,16,8,'#bc9071');
      for(let i=-1;i<=1;i++)box(mesh,item,side*(w/2-2),top+22,i*depth/4,8,16,10,'#bc9071');
    }
  }
  if(item.kind==='gate-watchtower'){
    for(const side of[-1,1]){
      box(mesh,item,side*(w/2+8),base+30,0,16,60,depth+8,'#765560');
      box(mesh,item,side*(w/2+8),base+61,0,19,3,depth+11,'#c39272');
    }
  }
}
export function addBeijingGreatWall(mesh){
  if(TRACK.theme!=='beijing')return;
  const {segments,towers}=beijingWallLayout(),cuts=beijingWallPassageCuts(),count=segments.length;
  // The surrounding hillside belongs to the projection environment; the
  // historic masonry and watchtowers below retain their original material.
  const material=mesh.surfaceMode;
  if(Number.isInteger(material))mesh.surfaceMode=3;
  for(const segment of segments){
    if(cuts.ridge.has(segment.index))continue;
    ridge(mesh,segment);
    // Close exposed rock ends where the new bridge crosses the local pass.
    for(const [node,neighbor]of[[segment.a,(segment.index+count-1)%count],[segment.b,(segment.index+1)%count]])if(cuts.ridge.has(neighbor)){
      const profile=[[-96,0],[-63,.27],[-29,.84],[0,1],[29,.84],[63,.27],[96,0]],p=([offset,scale])=>[node.x+node.nx*offset,node.base*scale,node.z+node.nz*offset];
      for(let i=0;i<profile.length-1;i++){const a=p(profile[i]),b=p(profile[i+1]);mesh.quad(a,b,[b[0],0,b[2]],[a[0],0,a[2]],i%2?'#234b4c':'#163841');}
    }
  }
  mesh.surfaceMode=material;
  for(const segment of segments){
    if(cuts.wall.has(segment.index))continue;
    curtainWall(mesh,{...segment,cutBefore:cuts.wall.has((segment.index+count-1)%count),cutAfter:cuts.wall.has((segment.index+1)%count)});
  }
  for(const tower of towers)watchtower(mesh,tower);
}
