// Street furniture follows existing bollard stations and never adds a solid.
import { TRACK, trackPoint } from './engine.js';
import { frame, details } from './london-west-end.js';

// The high ribs are tucked under the stem. The two lower rings give the
// paper shell a lit waist and a dark edge against the gold cap.
function lantern(f, x, y, z, scale) {
  const point = (i,w,h) => [x+Math.cos(i*Math.PI/4)*w*scale,y+h*scale,z+Math.sin(i*Math.PI/4)*w*scale];
  const profile = [[2.6,6],[2.6,4.4],[5.6,2.45],[5.6,-2.45],[2.6,-4.4],[2.6,-5.5]];
  for (let j=0;j<5;j++) for (let i=0;i<8;i++) {
    const shade = ['#e5983e','#d42521',i%2?'#ff4422':'#fb311a','#cb1418','#ffbc52'][j];
    const a=profile[j], b=profile[j+1];
    f.quad(point(i,...a),point(i+1,...a),point(i+1,...b),point(i,...b),shade,j===2?.99:.84);
    if (j===2) {
      f.quad(point(i,5.64,2.45),point(i+.07,5.64,2.45),point(i+.07,5.64,-2.45),point(i,5.64,-2.45),'#ff9738',.94);
    }
  }
  for (let i=0;i<4;i++) {
    f.quad(point(i*2,.62,-5.4),point(i*2+2,.62,-5.4),point(i*2+2,1.2,-10),point(i*2,1.2,-10),'#ff8421',.85);
  }
}

function lanternStandard(f, side) {
  f.box(0,28,0,1.85,36,1.85,'#963333');
  f.box(0,46,-side*5,2.2,1.9,15,'#d99b4a',.43);
  f.box(0,43,-side*10,1,5.8,1,'#f6b455',.44);
  for(const x of [-.94,.94]) f.quad([x,38,0],[x,40,0],[x,45,-7*side],[x,45,-9*side],'#b85025',.43);
  lantern(f,0,35,-side*10,1);
}

// A triple bay canopy over the original timing line. The lowest extra part
// above the race lane is over 98 units high, clear of both chase cameras.
function festivalGate(f) {
  for(const side of [-1,1]) {
    for(const y of [13,19,96,111,117]) f.box(0,y,side*110,13,2.4,13,'#dda151',.86);
    for(const z of [91,71,51]) {
      const y = z===91 ? 97 : 113;
      f.box(0,y+12,z*side,1.1,24,1.1,'#ffc964',.45);
      lantern(f,0,y-3,z*side,z===91 ? 1.76 : 1.14);
    }
    for(let z=10;z<141;z+=10) f.box(0,135,side*z,27,4,4,'#32615e',.25);
  }
  for(const centre of [-97,0,97]) {
    const w=centre===0?61:48, y=centre===0?150:136;
    f.box(0,y-1,centre,29,5,2*w-13,'#113e4c');
    f.box(0,y+2,centre,32,1.6,2*w-9,'#ffb943',.86);
    for(const face of [-1,1]) {
      const point=(i,t,dy=0)=>{
        const u=i/8-1, lift=Math.pow(Math.abs(u),4);
        return [face*t*22, y+dy+4+lift*(4+t*5)+14*(1-t)*(1-t), centre+u*(w-9+9*t)];
      };
      for(let i=0;i<16;i++) {
        for(let j=0;j<4;j++) {
          const a=j/4,b=(j+1)/4;
          f.quad(point(i,a),point(i+1,a),point(i+1,b),point(i,b),i%2?'#bd5a1d':'#db7825',.27);
        }
        f.quad(point(i,1),point(i+1,1),point(i+1,1,-1.7),point(i,1,-1.7),'#ffcb5a',.98);
      }
    }
    f.box(0,y+19,centre,4,3,2*w-19,'#f0a540',.81);
  }
  f.box(0,140,0,16,13,102,'#204953',0);
  for(const face of [-1,1]) for(let i=0;i<11;i++) {
    const z=i*9-45,x=face*8.2;
    f.quad([x,140,z-3.2],[x,144,z],[x,140,z+3.2],[x,136,z],'#ffbc5a',.86);
  }
}

export function beijingFixtures(lamps, markers) {
  const list=[];
  for (const lamp of lamps) {
    const [x,,z]=lamp.lens.position;
    list.push({x,z,angle:lamp.angle,kind:'street'});
    const s=lamp.s,side=Math.round(s/141)%2?1:-1;
    const q=trackPoint(s,side*(TRACK.roadWidth/2+25));
    if (markers.some(m=>Math.hypot(m.x-q.x,m.y-q.y)<42)) continue;
    if (Math.abs(s-TRACK.startDistance)<50) continue;
    const p=trackPoint(s,side*(TRACK.roadWidth/2+15));
    list.push({x:p.x,z:p.y,angle:q.angle,kind:'silk',q,side});
  }
  const stadium=TRACK.stadium;
  for(let s=stadium.loopStart;s<stadium.loopEnd;s+=218) {
    const p=trackPoint(s);
    list.push({x:p.x,z:p.y,angle:p.angle,kind:'stadium'});
  }
  return list;
}

// The outer courts sit outside the sculpted landmark footprints. Low walls
// frame the silhouette without obscuring either the architecture or the road.
function courtFrame(mesh, item) {
  return frame(mesh,{...item,angle:item.angle+(item.side<0?Math.PI:0)});
}

function imperialCourt(f) {
  const floor = (x,z,w,d,h,c,g=0) => f.quad(
    [x-w/2,h,z-d/2],[x+w/2,h,z-d/2],[x+w/2,h,z+d/2],[x-w/2,h,z+d/2],c,g);
  // Five short white-stone crossings over the outer moat.
  floor(0,-23,462,238,.61,'#73636a',.17);
  floor(0,-96,460,44,.84,'#124259',.34);
  for (const z of [-119,-73]) {
    f.box(0,1.5,z,461,2.6,3,'#af9174');
    f.box(0,2,z+(z===-119?1.7:-1.7),461,1,1,'#f8ab59',.87);
  }
  for (const x of [-87,-43,0,43,87]) {
    const w=x===0?24:17;
    floor(x,-100,w+3,83,.75,'#bea98f',.21);
    const rise=i=>2+4*Math.sin(i*Math.PI/6);
    const position=(side,i,h)=>[x+side*w*.5,rise(i)+h,-128+i*10.5];
    for(let i=0;i<6;i++) {
      f.quad(position(-1,i,0),position(1,i,0),position(1,i+1,0),position(-1,i+1,0),'#dac7ac',.25);
      for(const side of [-1,1]){
        const edge=(t,h)=>position(side,t,h);
        f.quad(edge(i,-1.7),edge(i,0),edge(i+1,0),edge(i+1,-1.7),'#cda979',.45);
        f.quad(edge(i,2.8),edge(i,4),edge(i+1,4),edge(i+1,2.8),'#f9d591',.65);
        f.box(...edge(i,2),1.45,6,1.45,'#eddbc5',0);
      }
    }
    for(const side of [-1,1]){
      f.box(...position(side,6,2),1.45,6,1.45,'#eddbc5');
      for (const i of [0,6])f.box(...position(side,i,6),2.6,3.2,2.6,'#ffc85c',.93);
    }
  }
  // Eave and stone courses break into two red wings beyond the Huabiao.
  for(const side of [-1,1]) {
    const x=side*186;
    f.box(x,16,9,117,32,25,'#b52a25',.28);
    f.box(x,3,9,117,5,27,'#bcab90');
    f.box(x,32,9,118,3,28,'#304253');
    f.box(x,34,9,120,2,31,'#efa644',.88);
    for(let i=0;i<20;i++) {
      const a=x-60+i*6,b=a+6;
      for(const e of [-1,1]){
        const z=9+e*16;
        f.quad([a,35,z],[b,35,z],[b,39,9],[a,39,9],i%2?'#b87832':'#c48735',.22);
      }
    }
    f.box(x,39,9,121,1.5,2,'#e8b452',.51);
    for(let i=0;i<5;i++){
      const u=side*(139+i*23);
      f.box(u,17,-4,2,27,2,'#6d2629');
      f.box(u,29,-5,2.3,1.6,1,'#ffc160',.9);
      floor(u,-94,2.5,11,1.1,'#66455c',.29);
    }
    for(let i=0;i<22;i++) {
      const z=-99+6*Math.cos(i*1.79),k=side*(111+i*5);
      floor(k,z,1.7,1.2+2*(1+Math.sin(3.5*i)),1.16,i%3?'#458998':'#df9963',.47);
    }
  }
}

function templeCourt(f) {
  // Concentric stone apron. Radial joints converge on the centre of the hall.
  const p=(i,r,h)=>[Math.cos(i*Math.PI/32)*r,h,Math.sin(i*Math.PI/32)*r];
  for (let i=0;i<64;i++) {
    f.quad(p(i,111,.77),p(i+1,111,.77),p(i+1,139,.77),p(i,139,.77),i%2?'#928077':'#867875',.16);
    f.quad(p(i,139,.77),p(i+1,139,.77),p(i+1,141,.77),p(i,141,.77),'#dcae5b',.87);
  }
  const arch=i=>Math.PI*(i-2)/20;
  const edge=(i,h,r=167)=>[Math.cos(arch(i))*r,h,Math.sin(arch(i))*r];
  for(let i=0;i<24;i++){
    // The intro camera orbits the south terrace through this opening.
    if(i>=6&&i<18)continue;
    const band=(lo,hi,r1,r2,tint,glow=0)=>f.quad(edge(i,lo,r1),edge(i+1,lo,r1),edge(i+1,hi,r2),edge(i,hi,r2),tint,glow);
    band(0,25,167,167,'#b52c26',.24);
    band(25,27,167,164,'#f6af41',.82);
    band(27,33,164,170,'#195883',.33);
    band(0,4,166,166,'#d0b9a2');
    f.box(...edge(i,13),3,26,3,'#822324');
    if(i%2===0) {
      const t=i+.5;
      const r=i<6?161:173;
      f.quad(edge(t-.15,26,159),edge(t+.15,26,159),edge(t+.15,26,175),edge(t-.15,26,175),'#cc7b2c',.45);
      f.box(...edge(t,22,r),1,10,1,'#a77541');
      lantern(f,...edge(t,14,r),.72);
    }
  }
}

export function addBeijingBoulevard(mesh, fixtures, monuments) {
  details(mesh,()=>{
    const start=trackPoint(TRACK.startDistance);
    festivalGate(frame(mesh,{...start,z:start.y}));
    imperialCourt(courtFrame(mesh,monuments.find(p=>p.kind==='palace-gate')));
    templeCourt(courtFrame(mesh,monuments.find(p=>p.kind==='temple-of-heaven')));
    for(const {kind,q,side} of fixtures) {
      if(kind==='silk') lanternStandard(frame(mesh,{...q,z:q.y}),side);
    }
  });
}
