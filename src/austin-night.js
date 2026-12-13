// Night façades and deck illumination for Austin's original silhouettes.
// Everything here is a skin on an existing structure. The racing line and
// physical envelopes come from the original day models in city-scenery.
import { TRACK, trackPoint } from './engine.js';
import { frame, details, word, frontDisk } from './london-west-end.js';
import { footballFrame } from './austin-football.js';

const TAU=2*Math.PI;
const cream='#ffedbf',gold='#ffb253',ember='#ff712d',brass='#ce914e',rose='#dfad8c',glass='#162e44',teal='#82e7df';
const face=(f,x,y,z,w,h,color,lit=0)=>f.quad([x-w/2,y-h/2,z],[x+w/2,y-h/2,z],[x+w/2,y+h/2,z],[x-w/2,y+h/2,z],color,lit);
const stripe=(f,a,b,z,w,color,lit=0)=>{
 const dx=b[0]-a[0],dy=b[1]-a[1],s=w/2/Math.hypot(dx,dy),p=([x,y],sign)=>[x-sign*dy*s,y+sign*dx*s,z];
 f.quad(p(a,-1),p(b,-1),p(b,1),p(a,1),color,lit);
};
function star(f,x,y,z,r){
 const p=i=>[x+Math.sin(i*TAU/10)*r*(i%2?.39:1),y+Math.cos(i*TAU/10)*r*(i%2?.39:1),z];
 for(let i=0;i<10;i++)f.tri([x,y,z-.9],p(i),p(i+1),i%2?cream:gold,i%2?.93:.68);
}
// A rippled Lone Star flag. White upper and red lower bars on the fly.
function flag(f,x,y,z,w,mastBase=y-w*.65*1.8){
 const h=w*.65,p=(u,v)=>[x+u*w,y+v*h-2*Math.sin(u*Math.PI),z+u*3.5*Math.sin(u*TAU)];
 const top=y+h*.2;
 f.box(x,(top+mastBase)/2,z,.95,top-mastBase,.95,brass);f.box(x,y+h*.22,z,1.7,1.7,1.7,cream,.8);
 for(let i=0;i<12;i++){
  const a=i/12,b=(i+1)/12;
  if(i<4)f.quad(p(a,-1),p(b,-1),p(b,0),p(a,0),'#183d77',.18);
  else for(const v of [-1,-.5])f.quad(p(a,v),p(b,v),p(b,v+.5),p(a,v+.5),v===-1?'#e13531':'#fff1d7',.52);
 }
 star(f,x+w/6,y-h/2-1,z-.75,w*.13);
}
// Cast-iron dome with tiered cornices, moulded ribs and a lantern. Surfaces
// follow the existing drum closely so that the silhouette stays continuous.
function rotunda(f){
 const p=(a,r,y)=>[Math.cos(a)*r,y,Math.sin(a)*r];
 const stone='#ce9578',light='#eac1a0',dark='#926954',iron='#9e8374',bronze='#645955';
 const mould=(profile,n)=>{
  for(let i=0;i<n;i++){
   const a=i*TAU/n,b=(i+1)*TAU/n;
   for(let j=1;j<profile.length;j++){
    const [y,r]=profile[j-1],[h,t,c]=profile[j];
    f.quad(p(a,r,y),p(a,t,h),p(b,t,h),p(b,r,y),c);
   }
  }
 };
 mould([[118,44],[121,48,stone],[123,48,light],[126,45,dark]],48);
 mould([[151,43],[154,47,stone],[156,47,light],[158,50,dark],[160.5,50.5,light],[164,49.4,stone],[166,46,dark],[171,46,stone],[173,45,light]],48);
 mould([[216,23],[220,21,iron],[222,15,bronze],[224,15,light],[225,12,dark],[227,11.8,light]],32);
 mould([[239,10],[241,13,stone],[243,13,light],[245,10,bronze],[249,7,iron],[251,4,light]],32);
 for(let i=0;i<16;i++){
  const a=i*TAU/16;
  // Metalwork between the columns, with springing arches and consoles.
  const local=(angle,r,x,y)=>p(angle+x/r,r,y);
  for(const [y,w,r,c] of [[126,3,46,light],[128,2.3,45.8,stone],[149,2.8,46,light],[151,3.6,46.5,stone]]){
   f.quad(local(a,r,-w,y),local(a,r,w,y),local(a,r,w,y+2),local(a,r,-w,y+2),c);
  }
  const arc=(j,r)=>local(a+TAU/32,44.7,Math.cos(j*Math.PI/8)*r,145+Math.sin(j*Math.PI/8)*r);
  for(let j=0;j<8;j++)f.quad(arc(j,4.6),arc(j+1,4.6),arc(j+1,6.3),arc(j,6.3),j%2?stone:light);
  const curve=(t,j,lift=0)=>p(t,(46.2+lift)*Math.cos(j*TAU/48),165+(61+lift)*Math.sin(j*TAU/48));
  for(let j=1;j<10;j++){
   const q=a+TAU/16;
   f.quad(curve(a,j),curve(a,j+1),curve(q,j+1),curve(q,j),i%2?'#ad8672':'#b18d79');
   for(const s of [-1,1])f.quad(curve(a+s*.031,j,.3),curve(a+s*.031,j+1,.3),curve(a,j+1,1),curve(a,j,1),s===1?light:dark);
  }
  const [x,,z]=p(a,11,0);
  if(i%2===0)f.cone(x,226,z,1.4,14,stone,8,1.05);
 }
 // Small bronze finial, draped figure and raised star on a square plinth.
 f.box(0,252,0,8,3,8,dark);
 f.cone(0,253,0,4.1,8.5,bronze,12,2.3);
 f.cone(0,261,0,2.3,4,bronze,12,3.1);
 f.cone(0,265,0,1.55,3.2,bronze,10,1.6);
 f.cone(0,268,0,2.3,1.9,bronze,10,.6);
 for(const s of [-1,1]){
  stripe(f,[s*2,264],[s*5,264+s*5],-.6,2,bronze);
  stripe(f,[s*2,264],[s*5,264+s*5],.6,2,bronze);
 }
 star(f,5,271,-.7,2.6);
}
function stonePortico(f){
 const shadow='#94604c',warm='#d49c7e',pale='#ecbf98',creamStone='#f2d5b6';
 for(const x of [-34,-17,0,17,34]){
  f.box(x,32,-65,11,5,11,warm);
  f.cone(x,34,-65,5.5,2,pale,16,4.8);
  // Reeded, slightly tapered shafts with a shaded return between each fillet.
  const flute=(i,r,y)=>[x+Math.sin(i*TAU/32)*r,y,-65+Math.cos(i*TAU/32)*r];
  for(let i=0;i<32;i++){
   const r=i%2?5.2:4.76,t=i%2?4.76:5.2;
   f.quad(flute(i,r,36),flute(i+1,t,36),flute(i+1,t-.29,91),flute(i,r-.29,91),i%2?pale:'#d3a683',.13);
  }
  f.cone(x,90,-65,4.9,2.6,warm,16,5.6);
  f.box(x,94,-65,11.7,3.5,11.7,pale);
  f.box(x,97,-65,13,2.5,13,warm);
  for(const s of [-1,1]){
   frontDisk(f,x+s*3.5,94,-71.6,1.9,shadow,0,10);
   frontDisk(f,x+s*3.5,94,-72,1.1,creamStone,0,8);
  }
 }
 f.box(0,99,-66,106,2,25,shadow);
 f.box(0,104,-66,110,2,27,pale);
 for(let x=-50;x<=50;x+=4)face(f,x,102,-78.6,2.6,2.3,creamStone,.2);
 for(const s of [-1,1]){
  // Roof returns and carved triangular tympanum.
  f.quad([0,132,-77],[s*54,104,-77],[s*54,104,-48],[0,132,-38],'#92604f');
  f.tri([0,132,-76],[s*54,104,-76],[0,104,-76],warm);
  f.tri([0,128,-76.5],[s*44,105.5,-76.5],[0,105.5,-76.5],shadow);
  stripe(f,[0,131.7],[s*54.5,104],-77.6,2.6,pale,.31);
  stripe(f,[0,128.6],[s*46,105.4],-77.6,1.25,creamStone,.17);
  for(let i=0;i<6;i++){
   const x=s*(11+3.6*i),y=112-i*.82;
   stripe(f,[x,y-1.4],[x+s*3,y+2],-77.4,1.45,pale);
   stripe(f,[x,y-1.4],[x+s*2,y-3],-77.4,1.16,warm);
  }
  // Granite cheeks, handrails and newels on each flight.
  const flight=(z,t,y,h,x,w,c)=>{
   const a=s*x-w/2,b=s*x+w/2;
   f.quad([a,y,z],[a,h,t],[b,h,t],[b,y,z],c);
   for(const edge of [a,b])f.quad([edge,y,z],[edge,h,t],[edge,h-2,t],[edge,y-2,z],warm);
  };
  flight(-99,-82,8,16,44,5,pale);
  flight(-82,-65,16,35,43,5,pale);
  flight(-99,-82,13,21,44,1.5,'#725545');
  flight(-82,-65,21,40,43,1.5,'#725545');
  for(let i=0;i<=8;i++){
   const x=s*(i<4?44:43),y=i<4?8+i*2:16+(i-4)*4.75,z=i<4?-99+i*4.25:-82+(i-4)*4.25;
   if(i%4===0){
    f.box(x,y-2,z,6,13,6,warm);f.box(x,y+4.8,z,7,1.5,7,pale);
   }else f.box(x,y+2.5,z,1.3,5,1.3,'#735044');
  }
 }
 frontDisk(f,0,114,-77.3,9.3,pale,.19,28);
 frontDisk(f,0,114,-77.9,8.2,'#684635',.16,28);
 star(f,0,114,-78.7,7.4);
}
function wing(f,s){
 const light='#e7bd9f',shade='#93624e';
 // Hipped copper roofs, projecting terminal pavilions and stone balustrades.
 const a=s*46,b=s*151,c=s*127;
 f.quad([a,87,-46],[b,87,-46],[c,103,0],[a,103,0],'#856557');
 f.tri([b,87,-46],[b,87,0],[c,103,0],'#946f5f');
 for(let i=0;i<12;i++) {
  const x=a+(b-a)*i/12,u=a+(c-a)*i/12;
  f.quad([x,87.5,-46],[x+s*.95,87.5,-46],[u+s*.95,103.5,0],[u,103.5,0],'#ad8670');
 }
 for(const x of [65,120]){
  f.box(s*x,96,-13,23,10,13,'#855c4f');
  f.box(s*x,102,-13,26,2.4,16,light);
  for(let i=-2;i<=2;i++)face(f,s*x+i*4,98,-20,2.8,5,glass);
 }
 for(const x of [50,90,130,150]){
  f.box(s*x,48,-52,4.7,65,6,'#c3967e');
  for(const y of [18,41,65,79])f.box(s*x,y,-53,6.6,2.2,7,light);
  for(let y=20;y<=78;y+=6)face(f,s*x,y,-55.5,4.5,.45,shade);
 }
 f.box(s*100,94,-48,105,2.2,4.8,light);
 for(let i=0;i<24;i++)face(f,s*(52+i*4.15),91,-48.5,2.5,5,light);
 for(let x=60;x<=140;x+=20){
  const z=-53.6;
  for(const y of [28,55,75]){
   const r=y===75?5:7;
   face(f,s*x,y,z,8,.8,'#8f6554');
   f.box(s*x,y-r-1.7,-52.4,13.3,1.4,4.7,light);
   for(const dx of [-1,1])face(f,s*x+dx*5.4,y,z,1.6,r*2,light);
  }
  f.tri([s*x-8,62,z],[s*x+8,62,z],[s*x,66.5,z],light);
  f.tri([s*x-5,62.6,z-.4],[s*x+5,62.6,z-.4],[s*x,65.1,z-.4],shade);
 }
}
function lanternDrum(f){
 const point=(a,r,y)=>[Math.sin(a)*r,y,Math.cos(a)*r];
 function band(y,r,h,color,lit){
  for(let i=0;i<64;i++){
   const a=i*TAU/64,b=(i+1)*TAU/64;
   f.quad(point(a,r,y),point(b,r,y),point(b,r,y+h),point(a,r,y+h),color,lit);
  }
 }
 for(const [y,r,h,color,lit] of [[122,48.5,1.4,rose,.45],[161,50.9,1.1,cream,.67],[167,46.9,1.5,gold,.54],[223,15.5,1.1,cream,.55],[242,13.6,1.3,gold,.58]])band(y,r,h,color,lit);
 for(let i=0;i<16;i++){
  const a=i*TAU/16,m=a+TAU/32;
  // Clockwise coffered bays, lamps and fanlights above the drum.
  const pane=(theta,w,y,h,r,c,lit)=>f.quad(point(theta-w,r,y),point(theta+w,r,y),point(theta+w,r,y+h),point(theta-w,r,y+h),c,lit);
  pane(m,.115,126,25,43,glass,.2);
  for(const s of [-1,1])pane(m+s*.045,.031,128,17,43.7,gold,.7);
  pane(m,.081,147,2,43.7,cream,.75);
  if(i%2===0)pane(a+TAU/16,.18,227,12,11,gold,.86);
 }
}
function capitolBay(f,x,y,z,w,h){
 face(f,x,y,z,w+4,h+3,'#956359');
 face(f,x,y,z-.5,w+1,h+1,glass,.1);
 for(const s of [-1,1])face(f,x+s*w*.24,y-1,z-1,w*.36,h-4,(x+y)%3?gold:'#88b7bf',.57);
 face(f,x,y+h*.39,z-1,w-1,1.5,cream,.75);
 face(f,x,y-h*.5-1.3,z-1,w+6,1.9,rose,.32);
}
function porticoOak(f,x,z){
 // Spreading, uneven clumps keep the lawn framing the stairs in the entry shot.
 f.cone(x,5,z,2.1,18,'#685242',8,1.3);
 for(let i=0;i<5;i++){
  const a=i*TAU/5+x*.07;
  const cx=x+6*Math.cos(a),cz=z+6*Math.sin(a),h=15+(i*3%7);
  f.cone(cx,h,cz,5.8,6,'#344e40',8,8);
  f.cone(cx,h+6,cz,8,6,i%2?'#526848':'#405c48',8,3.6);
  f.cone(cx,h+12,cz,3.6,1.1,'#70835c',8,.1);
 }
 f.cone(x,21,z,9.8,8,'#556e4f',9,8.4);
 f.cone(x,29,z,8.4,4,'#657854',9,.3);
}
function formalGarden(f){
 // Raised stone precinct, divided lawns and lamps flanking the steps.
 for(const side of [-1,1]){
  f.box(0,1.5,side*87,256,3,29,'#7a5d5a');
  f.box(0,3.2,side*91,80,1.2,22,'#cbac89');
  for(const x of [-89,89]){
   f.box(x,3.8,side*88,78,1.9,23,'#d59565');
   f.box(x,4.8,side*88,75,1.2,19,'#354f46');
   porticoOak(f,x,side*88);
   for(const off of [-8,8])f.box(x,6.5,side*88+off,72,4,3.8,'#5b7046');
   for(const off of [-18,18]){
    f.box(x+off,7,side*88,8,4.5,7,'#697c50');
    for(let i=0;i<5;i++)f.box(x+off+(i-2)*1.45,10,side*88+(i%2?1:-1),1.6,1.8,1.6,i%2?'#f4995c':'#d8703c',.4);
   }
   for(const dx of [-27,27]){
    f.cone(x+dx,5,side*88,7,5,'#474c3a',10,6.5);
    f.cone(x+dx,10,side*88,6.5,4,'#546444',10,4.5);
    f.cone(x+dx,14,side*88,4.5,1.4,'#757547',10,.3);
   }
  }
  for(const x of [-127,-48,48,127]){
   f.box(x,8,side*89,4,11,4,'#795544');
   f.box(x,20,side*89,1.8,15,1.8,'#604239');
   f.cone(x,26,side*89,1.7,2,brass,8,3.5);
   f.box(x,31,side*89,4,6,4,cream,.9);
   f.cone(x,34,side*89,4,4,'#815543',8,.45);
  }
  // Two runs meet at the central granite landing.
  for(let i=0;i<4;i++)f.box(0,4.5+i*1.65,side*(95-2.7*i),90-i,1.75,3,'#cc9f83');
 }
}
function capitol(mesh,item){
 // The original drum and its freestanding columns are aligned in world axes.
 const drum=frame(mesh,{...item,angle:0});
 lanternDrum(drum);
 rotunda(drum);
 for(const side of [-1,1]){
  const f=frame(mesh,{...item,angle:item.angle+(side===1?Math.PI:0)});
  for(const s of [-1,1]){
   const x=s*100;
   for(const y of [13,40,66,87])f.box(x,y,-50,107,2.4,6,y===87?gold:rose,y===87?.63:.14);
   for(let i=0;i<5;i++)for(const y of [28,55,75])capitolBay(f,s*(60+i*20),y,-51.9,8,y===75?10:14);
   for(const q of [52,149])for(let y=17;y<80;y+=7)face(f,s*q,y,-53.7,6,5.8,'#edc4a2',.2);
   for(let i=0;i<13;i++)face(f,s*(53+i*8),83,-53,4,3,cream,.5);
   for(const x of [17,34])for(const y of [46,74])capitolBay(f,s*x,y,-57.6,10,19);
   for(const x of [17,34])f.box(s*x,26,-64,8,12,9,rose);
   // Rooftop parapets and corner lanterns on both wings.
   f.box(s*100,89,-46,105,5,3,'#b5816b');
   for(const x of [59,99,139]){
    f.box(s*x,91,-46,6,9,6,rose);
    f.box(s*x,96,-46,7,1.7,7,cream,.69);
   }
  }
  for(let i=0;i<7;i++)f.box(0,11.5+i*3,-79+i*2.5,85-i*1.4,3,7,'#cba18b');
  f.box(0,21,-63,80,20,14,'#b7866d');
  stonePortico(f);
  for(const s of [-1,1])wing(f,s);
  for(const x of [-25.5,-8.5,8.5,25.5]){
   face(f,x,47,-58,13,31,glass,.18);
   for(const dx of [-2.7,2.7])face(f,x+dx,48,-58.7,4.3,25,gold,.65);
   face(f,x,66,-58.7,11,3,cream,.75);
  }
  face(f,0,100.5,-78.1,105,1.5,cream,.42);
  // Long elevations are what the driver sees first on the approach.
  const end=frame(mesh,{...item,angle:item.angle+side*Math.PI/2});
  for(const x of [-36,-18,0,18,36])for(const y of [28,55,74])capitolBay(end,x,y,-153,9,y===74?9:15);
  for(const y of [13,40,66,84])face(end,0,y,-156.2,100,2.1,y===84?gold:rose,.53);
  for(const x of [-46,-27,-9,9,27,46]){
   end.box(x,48,-153,3.5,64,4.5,'#cc9076');
   for(const y of [16,39,65,79])end.box(x,y,-154,5,3,5,'#e2b79c');
  }
  end.box(0,89,-147.4,95,6,4,'#b37f65');
  end.box(0,94,-147.4,97,2,5,'#e2b79c');
  for(let x=-44;x<=44;x+=4)face(end,x,92,-150,2.45,4,'#ddaa8a');
  for(const x of [-36,-18,0,18,36]){
   for(const y of [28,55,74]){
    face(end,x,y,-154.5,9,.85,'#806359');
    face(end,x,y-6,-154.5,13,1.35,'#f0c59b');
   }
   end.tri([x-7,62,-155],[x+7,62,-155],[x,66,-155],'#ecc4a0');
  }
 }
 const base=frame(mesh,item);
 formalGarden(base);
 flag(base,91,142,0,29,100);
}

function turntable(f){
 // A low vinyl terrace with amber track edges set into the grooves.
 const p=(i,r,y)=>[Math.sin(i*TAU/48)*r,y,Math.cos(i*TAU/48)*r];
 for(let i=0;i<48;i++){
  const j=i+1;
  f.tri([0,2,0],p(j,67,2),p(i,67,2),'#37273c',.2);
  f.quad(p(i,67,0),p(j,67,0),p(j,67,2),p(i,67,2),i%4?brass:cream,.72);
  for(const r of [46,52,61,65])f.quad(p(i,r,2.6),p(j,r,2.6),p(j,r+1,2.6),p(i,r+1,2.6),r===61?ember:'#714139',r===61?.86:.24);
 }
 // Floor cans and a pair of truss-mounted footlights at the edge of the stage.
 for(let k=0;k<5;k++){
  const a=(k-2)*.39,x=56*Math.sin(a),z=-56*Math.cos(a);
  f.box(x,4,z,6,3.4,7,glass);
  f.box(x,6,z,5,1.25,5,k%2?teal:gold,.89);
 }
 for(const s of [-1,1]){
  const x=18*s,z=-16;
  for(const u of [-2.5,2.5])f.box(x+u,32,z,1.4,40,1.4,'#7e5555');
  for(let i=0;i<6;i++){
   const y=14+i*6;
   stripe(f,[x-2.5,y],[x+2.5,y+6],z-.7,1.1,brass,.54);
   stripe(f,[x+2.5,y],[x-2.5,y+6],z-.7,1.1,brass,.54);
  }
  f.box(x,52,z,8,7,6,glass);
  frontDisk(f,x,52,z-3.6,2.6,teal,.93,14);
 }
}
function guitar(f){
 turntable(f);
 // Copper and turquoise bindings follow both lobes of the acoustic body.
 // Solve the shared ellipse boundary in y exactly as the solid does.
 let lo=84,hi=109;
 for(let i=0;i<32;i++){
  const y=(lo+hi)/2;
  if(27*Math.sqrt(1-((y-84)/25)**2)>20*Math.sqrt(1-((y-106)/21)**2))lo=y;else hi=y;
 }
 for(const [cy,rx,ry] of [[84,27,25],[106,20,21]]){
  const cut=Math.asin((lo-cy)/ry),a=cy===84?cut:Math.PI-cut,b=cy===84?-Math.PI-cut:cut;
  const p=(i,inset,z)=>{
   const t=a+(b-a)*i/40;
   // Join both bindings at the same shared waist, even on oblique views.
   if(i===0||i===40)return [Math.sign(Math.cos(t))*(Math.cos(cut)*rx-inset),lo,z];
   return [Math.cos(t)*(rx-inset),cy+Math.sin(t)*(ry-inset),z];
  };
  for(let i=0;i<40;i++){
   for(const z of [-5.65,6.1]){
    f.quad(p(i,0,z),p(i+1,0,z),p(i+1,1.85,z),p(i,1.85,z),glass,.18);
    f.quad(p(i,1.85,z),p(i+1,1.85,z),p(i+1,2.7,z),p(i,2.7,z),cream,.89);
   }
   f.quad(p(i,-.5,-1.2),p(i+1,-.5,-1.2),p(i+1,-.5,1.2),p(i,-.5,1.2),teal,.88);
  }
 }
 const ring=(i,r)=>[Math.cos(i*TAU/48)*r,104+Math.sin(i*TAU/48)*r,-6.55];
 for(let i=0;i<48;i++)f.quad(ring(i,8.5),ring(i+1,8.5),ring(i+1,10.3),ring(i,10.3),i%2?cream:brass,.71);
 face(f,0,74,-6.1,16,4,'#643333',.28);
 face(f,0,137.8,-6.2,7.8,50.7,'#733431',.31);
 for(let i=0;i<12;i++)face(f,0,113+i*3+i*i*.13,-6.9,7,.82,cream,.73);
 for(const s of [-1,1]){
  for(let i=0;i<3;i++)frontDisk(f,s*10.5,167+i*5,-4.1,1.45,gold,.89,12);
  face(f,s*3.9,139,-6.4,.75,54,teal,.82);
  face(f,s*3.3,35,-5.1,1,45,gold,.77);
 }
 for(const y of [5,12])f.box(0,y,0,66,1.35,48,y===5?gold:teal,.77);
 f.box(0,37,0,27,27,11,'#253248');
 frontDisk(f,0,37,-6,12,ember,.7,32);
 star(f,0,37,-6.6,10);
 // Amplifier stacks flanking the stage.
 f.box(52,32,-11.9,61,37,2.8,glass);
 for(const x of [29,75]){
  f.box(x,28,-14,11,30,3,'#313441');
  for(const y of [21,34]){
   frontDisk(f,x,y,-16,4.6,teal,.7,16);
   frontDisk(f,x,y,-16.6,3.6,'#131e31',.18,16);
   frontDisk(f,x,y,-17.1,1.5,brass,.6,10);
  }
 }
 for(let i=0;i<11;i++){
  const h=8+((i*17+1)%15);
  face(f,37+i*3,20+h/2,-13.8,1.9,h,i%3?ember:gold,.83);
  face(f,37+i*3,22+h,-13.8,1.9,1.4,teal,.86);
 }
 f.box(52,55,-13,67,7,2,'#54332e');
 for(let x=21;x<=84;x+=4)frontDisk(f,x,55,-14.7,1.25,cream,.95,8);
 for(const y of [10,50,59])f.box(52,y,22,68,1.5,70,y===50?teal:gold,.78);
 f.box(52,66,0,66,15,4,'#36243a');word(f,'LIVE',52,61,-2.7,10,50,cream,.87);
}
function musicHall(f){
 f.box(0,69,-53,133,19,7,'#47233b');
 word(f,'AUSTIN MUSIC HALL',0,64,-57.2,10,123,cream,.9);
 for(const y of [60,78])face(f,0,y,-57.3,131,1.4,gold,.82);
 for(const s of [-1,1]){
  const x=s*88;
  f.box(x,93,-40,29,35,4,glass);
  for(let i=-3;i<=3;i++){
   const h=19+(3-Math.abs(i))*4;
   face(f,x+i*3.6,77+h/2,-42.8,2.2,h,i%2?ember:gold,.85);
  }
  f.box(x,118,0,28,6,66,'#975844');
  f.box(x,122,0,24,2,61,cream,.66);
  for(const y of [75,112])f.box(x,y,0,38,1.5,87,gold,.81);
  for(let i=0;i<6;i++){
   const z=-31+i*12;
   f.box(s*100,35,z,3,62,4,'#c18961');
   f.box(s*104,93,z,2,27,4,i%2?gold:ember,.7);
   f.box(s*100,32,z+5,1.5,34,4,'#285162',.28);
  }
 }
 for(let i=-4;i<=4;i++){
  const x=i*20;
  for(const s of [-1,1])face(f,x+s*3,31,-49.2,4.2,33,i%2?gold:'#ad9dde',.49);
  face(f,x,39,-49.9,12,1.6,glass);
  f.box(x,51,-50,15,2,5,brass);
 }
 f.box(0,29,-56,130,4,18,'#823a29');
 for(const y of [26,32])f.box(0,y,-65,132,1.5,2,ember,.87);
 for(let x=-63;x<=63;x+=4)frontDisk(f,x,29,-66.8,1.1,cream,.93,8);
 for(const x of [-60,-20,20,60])f.box(x,14,-63,2.7,28,2.7,'#be8650');
}
function stadium(f){
 // Keep the live video rectangle and the clock completely clear.
 for(const s of [-1,1]){
  const x=s*268;
  for(const offset of [-8,8])f.box(x+offset,123,210,3.5,185,3.5,'#536272');
  for(let i=0;i<8;i++){
   const y=40+i*21;
   for(const sign of [-1,1])stripe(f,[x+sign*8,y],[x-sign*8,y+21],208,1.9,'#8e9c9a',.32);
  }
  f.box(x,222,210,56,34,7,'#33374a');
  for(let i=0;i<7;i++)for(let j=0;j<4;j++){
   const a=x-22.5+i*7.5,b=211+j*7.5;
   frontDisk(f,a,b,205,3.2,cream,.89,10);
   frontDisk(f,a,b,204.6,2.2,'#fffcf4',.94,8);
  }
  flag(f,x-14,272,210,30);
  for(const y of [65,251])f.box(s*181,y,195,12,14,11,ember,.78);
  for(const off of [230,236])f.box(s*off,158,187,2.1,156,2,off===230?gold:ember,.84);
  f.box(s*180,246,194,103,3,14,cream,.66);
 }
 // The rear is visible during the approach to the guitar. Expose the
 // structure and its team-colour crest instead of a blank black screen.
 for(const x of [-214,-153,-92,92,153,214]){
  f.box(x,158,199,4.2,157,4,'#844529');
  f.box(x,158,202,1.6,155,2,ember,.72);
 }
 for(const y of [90,130,186,226])f.box(0,y,200,452,3,3,'#935530');
 for(const s of [-1,1]){
  for(const x of [92,153])for(const y of [90,130,186]){
   const h=y===130?56:40;
   stripe(f,[x*s,y],[(x+61)*s,y+h],203,2.3,brass,.34);
   stripe(f,[x*s,y+h],[(x+61)*s,y],203,2.3,brass,.34);
  }
 }
 frontDisk(f,0,158,202.5,74,'#873312',.43,48);
 frontDisk(f,0,158,203.3,68,'#e36b22',.73,48);
 star(f,0,158,205,63);
 for(const y of [81,235])f.box(0,y,188.2,459,2,1.6,gold,.8);
 f.box(0,256,194,243,24,9,'#8f3a18');
 word(f,'AUSTIN',0,249,188.7,14,153,cream,.84);
 for(const x of [-102,102])star(f,x,256,188.5,9.5);
}
function bridges(mesh){
 for(const b of TRACK.bridges||[])for(const s of [-1,1]){
  const arch=b.kind==='austin-arch',deck=b.deckHeight;
  const point=(i,l,h)=>{
   const q=trackPoint(b.s+b.halfSpan*(i/22-1),s*l);
   return [q.x,deck+h,q.y];
  };
  const archHeight=i=>32+153*(1-(i/22-1)**2);
  for(let i=0;i<44;i++){
   if(arch){
    const a=archHeight(i),c=archHeight(i+1);
    for(const y of [-3.7,2.2])mesh.quad(point(i,93,a+y),point(i+1,93,c+y),point(i+1,93,c+y+1.7),point(i,93,a+y+1.7),y<0?gold:ember,.85);
    if(i%4===0)mesh.quad(point(i-.08,96,19),point(i+.08,96,19),point(i+.08,96,a-5),point(i-.08,96,a-5),cream,.6);
   }
   for(const y of [9,20])mesh.quad(point(i,87,y),point(i+1,87,y),point(i+1,87,y+1.5),point(i,87,y+1.5),y===9?ember:gold,.83);
   if(i%2===0){
    const p=trackPoint(b.s+b.halfSpan*(i/22-1),s*90);
    const f=frame(mesh,{x:p.x,z:p.y,angle:p.angle,elevation:deck});
    f.box(0,11,0,3,22,5,arch?'#a06350':'#ad8c6d');
    f.box(0,23,0,4,2,6,cream,.79);
    if(!arch&&i%4===0){
     f.box(0,34,0,2,21,2,'#422943');
     f.box(0,46,0,5,7,5,cream,.92);
     f.cone(0,49.5,0,5,4,'#895440',8,.6);
    }
   }
  }
 }
}
export function addAustinNight(mesh,landmarks){
 if(TRACK.theme!=='austin')return;
 details(mesh,()=>{
  for(const item of landmarks){
   if(item.kind==='texas-capitol')capitol(mesh,item);
   if(item.kind==='music-guitar')guitar(frame(mesh,item));
   if(item.kind==='austin-music-hall')musicHall(frame(mesh,{...item,angle:item.angle+(item.side<0?Math.PI:0)}));
   if(item.kind==='football-team')stadium(frame(mesh,footballFrame(item)));
  }
  bridges(mesh);
 });
}
