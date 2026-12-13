import {TRACK,trackPoint} from './engine.js';
import {frame,details} from './london-west-end.js';
import {pane} from './night-streets.js';

const tau=Math.PI*2,brass='#ce914d',gold='#ffd590',lavender='#b18afc',ice='#89e7ff',iron='#214463';
function band(f,x,y,z,r,width,color,glow,segments=48){
  const p=(j,d)=>[x+Math.cos(j*tau/segments)*d,y+Math.sin(j*tau/segments)*d,z];
  for(let i=0;i<segments;i++)f.quad(p(i,r),p(i+1,r),p(i+1,r-width),p(i,r-width),color,glow);
}
function lancet(f,x,y,z,w,h,tone){
  const tip=y+h*.5;
  pane(f,x,y,z,w,h,tone,.65);
  f.tri([x-w/2,tip,z],[x+w/2,tip,z],[x,tip+w,z],tone,.69);
  pane(f,x,y+2,z+.38,.65,h+3,iron);
  pane(f,x,y+h*.21,z+.53,w,.87,brass,.4);
}
function elizabethTower(mesh,item){
  const base=frame(mesh,item);
  for(let j=0;j<4;j++){
    const f=frame(mesh,{...item,angle:item.angle+j*tau/4});
    // Gothic window reveals. The dial's hands and the original hour batons
    // are clear of the chapter ring and the backlit face.
    for(let i=-2;i<=2;i++){
      for(const y of [49,96,142,183])lancet(f,i*10,y,32.48,2.93,26,(i+j+y)%3?gold:'#af7241');
      pane(f,i*10,264,30.2,3.8,10,gold,.66);
      for(let k=-1;k<=1;k++)pane(f,i*10+k*3.2,211,36.3,1.4,3.4,brass,.64);
    }
    for(const s of [-1,1]){
      pane(f,29*s,113,33.5,2,194,brass,.55);
      pane(f,s*30,233,36,3.2,32,brass,.71);
      for(const u of [21,26])for(const t of [-1,1]){
        const x=s*u,y=233+10*t;
        f.quad([x,y-3,36.45],[x-2,y,36.45],[x,y+3,36.45],[x+2,y,36.45],gold,.8);
      }
      for(let k=1;k<=3;k++){
        const x=s*9*k;
        f.quad([x-1,272,31],[x+1,272,31],[x*.09+.51,345,3.92],[x*.09-.51,345,3.92],brass,.62);
      }
    }
    for(const y of [28,75,121,164,207,253]){
      const z=y===253?39:35;
      pane(f,0,y+1,z,2*z-1,1.6,gold,.91);
      pane(f,0,y-2,z,2*z-1,1.4,brass,.54);
    }
    band(f,0,233,36.54,17.55,2.4,gold,.64);
    // Deep gilt belfry openings and the two stages below the spire.
    for(const u of [-20,-10,0,10,20]){
      pane(f,u,266,30.78,6.6,10.4,iron);
      pane(f,u,266,31.25,4.5,9.8,gold,.71);
      for(let j=0;j<3;j++)pane(f,u,263+j*3,31.76,5,.92,brass);
    }
    for(const y of [277,301,324,342]){
      const r=30.4-(y-272)*.372;
      pane(f,0,y,r+1.3,2*r,1.65,brass,.54);
      pane(f,0,y+1.25,r+1,2*r,.7,gold,.66);
    }
    // Lit podium steps.
    for(let i=0;i<3;i++)pane(f,0,2+i*3,51-i*3,90-i*4,1,gold,.68);
  }
  for(let j=0;j<3;j++)base.box(0,1.55+j*3,0,101-j*6,3,101-j*6,'#93816d');
}

// Clustered plane-tree crowns above the same protected, solid trunk.
export function londonCanopy(mesh,item){
  const f=frame(mesh,item);
  for(let i=0;i<6;i++){
    const a=i*tau/6+item.x,dx=Math.cos(a)*(i%2?14:12),dz=Math.sin(a)*(i%2?14:12);
    const y=47+5*(i%3);
    const p=(j,r,h)=>[dx+Math.cos(j*tau/7)*r,y+h,dz+Math.sin(j*tau/7)*r];
    for(let j=0;j<7;j++){
      f.tri(p(j,13,0),p(j+1,13,0),p(0,0,-16),'#234745');
      f.quad(p(j,13,0),p(j+1,13,0),p(j+1,9,12),p(j,9,12),i%2?'#34735f':'#3e635c');
      f.tri(p(j,9,12),p(j+1,9,12),p(0,0,20),'#637e57');
    }
  }
}
function wheel(mesh,item){
  const f=frame(mesh,{...item,angle:item.angle+Math.PI/2});
  const pt=(i,r,z)=>[Math.cos(i*tau/128)*r,222+Math.sin(i*tau/128)*r,z];
  for(const s of [-1,1]){
    // A triangulated open inner rim, with alternating illuminated facets.
    for(let i=0;i<128;i++){
      const r=i%2?182:191,b=i%2?191:182;
      const tint=i%32<16?lavender:ice;
      f.quad(pt(i,r,s*9.96),pt(i+1,b,s*9.96),pt(i+1,b-1.4,s*9.96),pt(i,r-1.4,s*9.96),tint,.65);
    }
    band(f,0,222,s*9.8,192.2,2.6,lavender,.94,128);
    band(f,0,222,s*9.9,182,1.46,ice,.83,128);
    band(f,0,222,s*24,15,4,ice,.85);
    for(let i=0;i<32;i++){
      const [x,y]=pt(i*4,196,0);
      // Rounded end caps, steel mullions and wraparound capsule glazing.
      for(let j=0;j<10;j++){
        const shell=t=>[x+9.7*Math.cos(t*tau/10),y+6.45*Math.sin(t*tau/10),s*10];
        const glass=t=>[x+8.55*Math.cos(t*tau/10),y+5.31*Math.sin(t*tau/10),s*13.3];
        f.quad(shell(j),shell(j+1),glass(j+1),glass(j),j<5?'#a9c5d5':'#48647b',.3);
      }
      for(const t of [-1,1])pane(f,x+t*3,y,12.9*s,4.8,7.3,i%4===0?gold:ice,.46);
      pane(f,x,y-4.5,13.2*s,18,1.7,lavender,.9);
      f.quad(pt(i*4-2,180,s*7),pt(i*4-2,181.6,s*7),pt(i*4+4,13,s*15),pt(i*4+4,11.6,s*15),'#859fba',.13);
    }
    // Tapered legs and a ribbed, glazed boarding station below the capsules.
    const x=s*95;
    f.quad([x-2,7,45],[x+2,7,45],[1,222,7],[-1,222,7],ice,.78);
  }
  f.box(0,3,0,218,6,68,iron);
  f.box(0,10,0,171,8,57,'#345f7e');
  for(const s of [-1,1]){
    for(let i=-8;i<=8;i++)pane(f,i*9.7,10,s*29,8.4,6,i%3?ice:gold,.68);
    pane(f,0,15,s*31,178,2,lavender,.88);
  }
}

function bridgePier(mesh,item){
  for(let j=0;j<4;j++){
    const f=frame(mesh,{...item,angle:item.angle+j*tau/4,elevation:item.deck});
    for(const x of [-13,13]) {
      lancet(f,x,99,29,6.65,29,gold);
      lancet(f,x,56,28.3,7,27,ice);
    }
    for(const y of [30,83,132,148])pane(f,0,y+1,y===148?32.3:30.1,57,2,y===148?gold:ice,.84);
    for(const s of [-1,1]){
      pane(f,s*23,80,28.6,2,126,'#d1bc8e',.39);
      pane(f,s*23,160,30.7,2.3,13,ice,.64);
      f.quad([s*23,153,26.7],[s*21,153,26.7],[s*2,202,3.2],[s*3,202,3.2],ice,.75);
    }
  }
}
export function addBridgeLights(mesh){
  const bridge=TRACK.bridges[0],deck=bridge.deckHeight;
  details(mesh,()=>{
    for(const station of [-240,240]){
      const q=trackPoint(bridge.s+station),f=frame(mesh,{x:q.x,z:q.y,angle:q.angle+Math.PI*.5,elevation:deck});
      for(const s of [-1,1]){
        for(const y of [160,177])pane(f,0,y,s*20.5,222,2.1,ice,.92);
        band(f,0,168.5,s*21,8,3,gold,.91,24);
        for(let j=-4;j<=4;j++)if(j)pane(f,22*j,168,s*20.75,3.2,3.2,gold,.9);
      }
    }
    for(const side of [-1,1]){
      const point=(s,y)=>{const p=trackPoint(bridge.s+s,side*87);return [p.x,deck+y,p.y];};
      const height=s=>38+91*Math.pow(Math.max(0,1-Math.abs(Math.abs(s)-240)/260),2);
      for(let i=-500;i<500;i+=10){
        const y=height(i),b=height(i+10);
        mesh.quad(point(i,y),point(i+10,b),point(i+10,b+2.1),point(i,y+2.1),ice,.92);
        if(i%20===0){
          mesh.quad(point(i-1,25),point(i+1,25),point(i+1,y),point(i-1,y),iron,.35);
          mesh.quad(point(i-1.7,y-1),point(i+1.7,y-1),point(i+1.7,y+2.4),point(i-1.7,y+2.4),gold,.95);
        }
      }
    }
  });
}
export function londonNight(mesh,item){
  details(mesh,()=>{
    if(item.kind==='big-ben')elizabethTower(mesh,item);
    else if(item.kind==='london-eye')wheel(mesh,item);
    else if(item.kind==='tower-bridge-tower')bridgePier(mesh,item);
    else if(item.width&&item.depth){
      const f=frame(mesh,item),w=item.width*.86,d=item.depth*.51;
      // Theatre footlights and a lit entry carpet following each plot's yaw.
      const tone=/theatre|palladium|opera|palace/.test(item.kind)?lavender:gold;
      f.quad([-w/2,.86,-d],[-w/2,.86,-d-7],[w/2,.86,-d-7],[w/2,.86,-d],'#514459');
      for(let i=-3;i<=3;i++){
        const x=i*w*.15;
        f.quad([x-3,1,-d-2],[x+3,1,-d-2],[x+3,1,-d-4],[x-3,1,-d-4],tone,.87);
      }
      for(const s of [-1,1]){
        const x=s*w*.49;
        pane(f,x,9,-d-4,2.5,16,iron);
        pane(f,x,18,-d-4,4,5,tone,.94);
        pane(f,x,21,-d-4,5,1.5,iron);
      }
    }
  });
}
