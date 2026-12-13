import {frame,details} from './london-west-end.js';
import {pane} from './night-streets.js';
const tau=Math.PI*2,mist='#baf1ff',sky='#5ac3ff',peach='#ffd29e',amber='#ce9460';

// The spheres have three circular public galleries with mullions,
// lit ceilings and a line of warm interior glazing between the rings.
export function pearlGalleries(f){
  for(const [cy,r] of [[167,76],[371,53],[483,20]]){
    const count=cy===483?24:48;
    const polar=(i,y,extra=0)=>{
      const a=i*tau/count,radius=Math.sqrt(r*r-y*y)+extra;
      return [Math.cos(a)*radius,cy+y,Math.sin(a)*radius];
    };
    for(let i=0;i<count;i++){
      for(const b of [-.28,.02,.29]){
        const y=r*b,high=y+r*.105;
        f.quad(polar(i,y,1.85),polar(i+1,y,1.85),polar(i+1,high,1.85),polar(i,high,1.85),i%8===0?peach:'#476daf',i%8===0?.73:.31);
        f.quad(polar(i,high,2),polar(i+1,high,2),polar(i+1,high+1.45,2),polar(i,high+1.45,2),b<0?mist:'#ff93b9',.84);
        f.quad(polar(i,y,2.2),polar(i+.15,y,2.2),polar(i+.15,high,2.2),polar(i,high,2.2),mist,.61);
      }
    }
  }
  for(let i=0;i<12;i++){
    const p=(j,r,h)=>[Math.cos(tau*j/12)*r,h,Math.sin(tau*j/12)*r];
    f.quad(p(i,22,227),p(i+.2,22,227),p(i+.2,19,327),p(i,19,327),i%3?mist:'#ff86a4',.78);
    f.quad(p(i,18,414),p(i+.23,18,414),p(i+.23,16.7,470),p(i,16.7,470),mist,.73);
  }
}

// Gilded fluting, smaller side bays and radially laid seams on the
// copper dome. The inscription sits in front of the cornice.
export function bundDetails(mesh,item,f){
  // Three bronze entrance doors set back between the giant columns.
  for(const x of [-34,0,34]){
    const leaf='#302f37';
    pane(f,x,26,-52.4,21,31,'#806145');
    pane(f,x,25,-52.95,17,28,leaf);
    for(const side of [-1,1]){
      pane(f,x+side*4.1,26,-53.55,6.8,21,'#e9b97c',.45);
      for(let y=18;y<=32;y+=6)pane(f,x+side*4.1,y,-54.2,7,1.17,leaf);
      pane(f,x+side*2,24,-54.73,.8,5.2,peach,.42);
    }
    const arch=(i,r,z)=>[x+r*Math.cos(i*Math.PI/16),40+r*Math.sin(i*Math.PI/16),z];
    for(let i=0;i<16;i++){
      f.tri([x,40,-52.66],arch(i,9.5,-52.66),arch(i+1,9.5,-52.66),i%4?'#ac815e':leaf,.29);
      f.quad(arch(i,9.5,-53),arch(i+1,9.5,-53),arch(i+1,12,-53),arch(i,12,-53),i%2?'#e7c7a2':'#b29370');
    }
  }
  for(const s of [-1,1]){
    // Rusticated end bays with vertical reveals on the river elevation.
    for(const x of [92,111])pane(f,x*s,59,-50.2,4,96,'#c3ad8e');
    for(let j=0;j<12;j++){
      const y=14+j*7.9;
      for(const x of [92,111])pane(f,x*s,y,-50.66,4.8,6.85,'#efe0c5');
    }
    for(let y=27;y<103;y+=32){
      pane(f,101.5*s,y,-50.6,12,23,'#c1aa8a');
      pane(f,101.5*s,y,-51.15,9,20,'#20384b');
      pane(f,101.5*s,y+3,-51.7,9,1.5,amber,.35);
      pane(f,101.5*s,y,-51.85,1,20,amber,.29);
      f.box(101.5*s,y-11,-51,16,2,5,'#e5d3bc');
    }
  }
  // Deep stone entablature in front of the shadowed portico.
  for(const [y,z,w,d,h,c]of [[102,-58,188,20,3,'#ab9278'],[105,-58,191,21,3,'#d7c1a2'],
    [109,-58,195,20,5,'#917252'],[112,-58,197,22,2,'#e1c9ad'],[118,-58,200,23,3,'#cfbe9c']]){
    f.box(0,y,z,w,h,d,c);
  }
  for(let i=-15;i<=15;i++)pane(f,6*i,109,-68.5,3.6,4,'#f4e3ca');
  for(const y of [12,45,81,108,116,125,144]){
    const width=y>119?196:231,depth=y>119?-69.4:-49.7;
    pane(f,0,y,depth,width,2,y===116?peach:amber,.69);
  }
  for(const x of [-83,-50,-17,17,50,83]){
    for(let j=-2;j<=2;j++){
      const dx=j*2.4;
      pane(f,x+dx,55,-58.5-Math.sqrt(6.6**2-dx*dx),.85,76,j%2===0?peach:'#856748',.56);
    }
    for(const y of [17,97])pane(f,x,y,-66.5,15,1.9,peach,.76);
  }
  for(let i=-15;i<=15;i++)pane(f,6*i,115,-68.4,4.2,4.3,'#bf9975',.34);
  for(let i=0;i<24;i++){
    const a=i*tau/24,p=(j,r,y)=>[Math.cos(a+j)*r,y,8+Math.sin(a+j)*r];
    f.quad(p(.051,42.8,136),p(.207,42.8,136),p(.207,42.8,149),p(.051,42.8,149),'#916945',.41);
    for(const y of [150,153,193])f.quad(p(0,y===193?7:45,y),p(.263,y===193?7:45,y),p(.263,y===193?7:45,y+1.72),p(0,y===193?7:45,y+1.72),peach,.7);
  }
  for(const side of [-1,1]){
    const g=frame(mesh,{...item,angle:item.angle+side*Math.PI/2});
    for(const y of [29,62,96])for(let i=-2;i<=2;i++){
      const u=i*19+8*side;
      pane(g,u,y,-116.4,13.6,22,'#f6d7b1');
      pane(g,u,y,-116.9,10,18,(i+y)%3?'#385470':peach,(i+y)%3?.08:.58);
      pane(g,u,y+3,-117.4,11,1.3,amber);
    }
  }
  for(let i=0;i<16;i++){
    const p=(col,row)=>{
      const a=col*tau/16,b=row*Math.PI/20;
      return [Math.sin(a)*45*Math.cos(b),153+41*Math.sin(b),8+Math.cos(a)*45*Math.cos(b)];
    };
    for(let j=0;j<9;j++)f.quad(p(i,j),p(i+.12,j),p(i+.12,j+1),p(i,j+1),peach,.59);
  }
  for(let i=0;i<4;i++){
    const w=106-8*i,z=-78+2.7*i;
    f.box(0,1.6+i*2.1,z,w,2.2,4.4,'#b69d87');
    pane(f,0,2.4+i*2.1,z-2.45,w,1.1,peach,.62);
  }
}
export function skylineLighting(f,kind){
  if(kind==='jin-mao'){
    for(let i=0;i<16;i++){
      const y=10+i*18,r=79.6-i*3.2;
      const pt=(j,h)=>[Math.cos(tau*j/8)*r,h,Math.sin(tau*j/8)*r];
      for(let j=0;j<8;j++)f.quad(pt(j,y+16),pt(j+1,y+16),pt(j+1,y+18),pt(j,y+18),i%3?mist:peach,.8);
    }
  }else{
    for(const s of [-1,1]){
      for(const t of [-1,1]){
        f.quad([t*60,10,s*45],[t*63,10,s*45],[t*39,352,s*30.7],[t*36,352,s*30.7],sky,.92);
        f.quad([t*23,355,s*30.7],[t*26,355,s*30.7],[t*19,435,s*26],[t*16,435,s*26],mist,.9);
      }
      pane(f,0,353,s*31,79,3,sky,.86);
      pane(f,0,440,s*25,63,4,mist,.97);
    }
  }
}

export function courtLights(mesh,item){
  const w=item.width*.44,z=-item.depth*.47;
  const f=frame(mesh,item),tone=item.family==='heritage'?peach:mist;
  details(mesh,()=>{
    for(const q of [-1,1]){
      const x=q*w;
      // Recessed ground strips frame the open walk up to the doors.
      f.quad([x-1,.19,z],[x+1,.19,z],[x+1,.19,-z],[x-1,.19,-z],tone,.65);
      pane(f,x,9,z,3,17,'#425160');
      pane(f,x,18,z,4.6,5.5,tone,.88);
      pane(f,x,21,z,5.2,1.6,'#536577');
      for(let i=0;i<4;i++){
        const u=x*(.49+i*.12);
        f.quad([u-3,.24,z],[u+3,.24,z],[u+3,.24,z-2],[u-3,.24,z-2],tone,.83);
      }
    }
  });
}
