// The existing solid volumes are the armatures of these three sculptures.
// Keep every new surface in the visual pass. Angles are local to each plot.
import { frontDisk } from './london-west-end.js';

const TAU=2*Math.PI;
const {sin,cos}=Math;
const warm='#ffd083',aqua='#63f9d1',ivory='#fff3d6';
function skin(f,n,rows,point,shade,em=0){
  let lower=Array.from({length:n},(_,i)=>point(0,i*TAU/n));
  for(let row=1;row<=rows;row++){
    const upper=lower.map((_,i)=>point(row,i*TAU/n));
    for(let i=0;i<n;i++){
      const next=(i+1)%n;
      f.quad(lower[i],upper[i],upper[next],lower[next],shade(row,i),em);
    }
    lower=upper;
  }
}
function oval(f,x,z,profile,color,n=24,em=0){
  skin(f,n,profile.length-1,(j,a)=>{
    const [y,rx,rz=rx,dz=0]=profile[j];
    return [x+rx*cos(a),y,z+dz+rz*sin(a)];
  },()=>color,em);
}
function band(f,y,r,color,em=.82,h=1,rz=r){
  oval(f,0,0,[[y,r,rz],[y+h,r,rz]],color,40,em);
}
function peak(f,large){
  const profile=large?[[0,232],[49,212],[110,180],[187,145],[250,103],[293,59],[310,.2]]:[[0,105],[29,91],[75,64],[102,39]];
  const n=large?96:64,levels=(profile.length-1)*4;
  // Fluted granite with vertical weathering, merging into Atlantic rainforest
  // at independently varying heights around the mountain.
  function radius(t,a){
    const k=Math.min(profile.length-2,Math.floor(t/4)),u=t/4-k;
    const s=t/levels;
    // A windward shoulder and a steep landward face. The narrow vertical
    // flutes run through the bedrock instead of following the tessellation.
    const ridge=large?10+8*cos(2*a-.83)+5*sin(a+.8)+4*cos(4*a-.12*t):5+3*cos(3*a+.3);
    const granite=2.3*sin(13*a+.17*t)+1.6*cos(31*a-.09*t)+1.2*sin(23*a+.7);
    return profile[k][1]*(1-u)+profile[k+1][1]*u + 3.8+1.15*cos(11*a+.3*t)+.68*sin(27*a+.15*t)+.71*sin(5*a+t*.75)
      +sin(s*Math.PI)**2*(Math.max(3,ridge)*(large?2.05:1.1)+granite);
  }
  function surface(t,a){
    const k=Math.min(profile.length-2,Math.floor(t/4)),u=t/4-k,r=radius(t,a);
    return [r*cos(a),profile[k][0]*(1-u)+profile[k+1][0]*u,r*sin(a)];
  }
  const jade=['#16483f','#1c5245','#27634c','#316950','#336b47'];
  const granite=['#505a5d','#5e6a68','#676f72','#6f7d7b','#7c8982','#88968c'];
  const canopy=a=>(large?.36:.68)+.09*cos(a*3)+.04*sin(11*a)+.018*cos(23*a);
  // Offset the horizontal stone strata along every meridian. Their meeting
  // line follows the forest silhouette instead of climbing in square steps.
  const belt=large?7:8;
  const station=(j,a)=>{
    const edge=levels*canopy(a);
    return j<=belt?j*edge/belt:edge+(levels-edge)*(j-belt)/(levels-belt);
  };
  skin(f,n,levels,(j,a)=>surface(station(j,a),a),(j,i)=>{
    const a=(i+.5)*TAU/n,t=j/levels;
    const tone=.5+.19*sin(9*a-.11*j)+.13*cos(26*a+.09*j)+.10*sin(37*a+.21*j);
    return j<=belt?jade[Math.floor(tone*5)]:granite[Math.floor((tone*.72+t*.27)*6)];
  },.08);
  // Unequal, overlapping tree crowns rise from deep inside the stone.
  for(let i=0;i<n*3;i++){
    const a=(i+.41*cos(i))*TAU/n+.08*sin(4*i);
    const t=levels*Math.max(.045,canopy(a)*(.55+.41*sin(13.42*i)));
    const [x,y,z]=surface(t,a),r=(large?17:9)*(1+.32*cos(5*i));
    const c=jade[(i*3)%5],cx=x*.989,cz=z*.989;
    const branch=j=>{
      const p=TAU*j/6+i,radius=r*(1+.2*sin((j%6)*4+i));
      return [cx+radius*cos(p),y+.21*r*sin(p*2),cz+radius*sin(p)];
    };
    for(let j=0;j<6;j++){
      const p=branch(j),q=branch(j+1);
      f.tri(p,[cx+r*.19,y+r*.83,cz],q,c,.16);
      f.tri(q,[cx,y-r*1.35,cz],p,jade[(i+1)%3],.07);
    }
  }
  // Mineral seams taper into the summit. The same surface sampler keeps
  // each vein tight against the local stone profile.
  for(let i=0;i<n;i++){
    const a=i*TAU/n;
    const bottom=canopy(a)+.025+.08*sin(4*i);
    const top=.94-.26*(.5+.5*cos(i*1.4));
    if(bottom>=top)continue;
    const p=(j,k)=>{
      const t=bottom+(top-bottom)*j/8;
      const angle=a+.028*sin(i+j*.43)+.018*t+k*(.003+.011*sin(Math.PI*j/8));
      const [x,y,z]=surface(t*levels,angle);
      return [x+1.2*cos(angle),y,z+1.2*sin(angle)];
    };
    for(let j=0;j<8;j++)f.quad(p(j,0),p(j+1,0),p(j+1,1),p(j,1),granite[i%3===1?4:1],.09);
  }
  // Irregular skirt of low ferns where the rock meets the plaza.
  for(let i=0;i<n;i++){
    const a=i*TAU/n,scale=large?2:1,d=large?232:107;
    const sprig=(r,h,u)=>[(d+r*scale)*cos(a+u),h*scale,(d+r*scale)*sin(a+u)];
    for(let j=0;j<4;j++){
      const h=6+4.5*cos(i*2.25+j),t=9+4*sin(i+j);
      const tip=sprig(t,h*.76,(j-1.5)*.031);
      const mid=sprig(t*.54,h,(j-1.5)*.018);
      f.tri(sprig(-3,0,-.022),mid,tip,jade[(i+j)%5],.15);
      f.tri(sprig(-3,0,.022),tip,mid,jade[(i+j+1)%5],.19);
    }
  }
}
function sleeves(f,side){
  const xs=[8,15,23,31,42,53,64,70,73.5,75];
  const low=[157,162,169,177,183,188,191,192,194,201];
  const high=[220,219,218,217,216,215,214,214,214,213];
  skin(f,24,xs.length-1,(i,a)=>{
    const t=xs[i]/75,pleat=1+.045*cos(5*a+i*.28);
    return [side*xs[i],low[i]+(high[i]-low[i])*(1+cos(a))*.5,side*sin(a)*(17.7-8*t)*pleat];
  },(j,i)=>j===8?'#91b7b0':i<6||i>=18?'#e9edd9':'#adc7c1',.22);
  // The wide Art Deco sleeves narrow to rounded palms and joined fingers.
  const hand=[[71,207,5,6],[76,208,5,6],[82,208,4.6,6],[85.6,208,4.5,5.7],[87,208,3,3.6],[88,208,1,.1]];
  skin(f,14,hand.length-1,(i,a)=>{
    const [x,y,ry,rz]=hand[i];return [x*side,y+cos(a)*ry,side*sin(a)*rz];
  },()=>'#e1ebdc',.27);
}
export function corcovado(f){
  peak(f,false);
  // Terraced observation access on the road-facing slope.
  for(let i=0;i<24;i++){
    const y=5.5+i*4.03,z=111-i*2.94;
    f.box(0,y*.5,z,26,y,5,'#71857e',.14);
    f.box(0,y,z,29,.84,4.4,'#d6c9a5',.38);
    if(i%3===0)for(const x of [-14,14]){
      f.box(x,y+3,z,1.8,7,1.8,'#526861');
      f.box(x,y+7,z,2.1,1.3,2.1,warm,.89);
    }
  }
  oval(f,0,0,[[99,43],[102,46],[104,46],[104.2,.1]],'#748d89',40);
  band(f,101.7,46.3,warm);
  for(let i=0;i<28;i++){
    const a=i*TAU/28;
    f.box(44*cos(a),106,44*sin(a),1,4,1,'#b7c9b8');
  }
  band(f,107.7,44.3,ivory,.38,.65);
  for(const [y,w,d,h,color,em] of [[105,61,47,2,'#324c4e',.1],[106.4,59,46,.95,warm,.8],[115.7,57,44,1.5,'#96afa6',.16],[117,58,46,1.1,ivory,.62]])f.box(0,y,0,w,h,d,color,em);
  for(let i=-3;i<=3;i++)f.box(i*7,111,-21.1,2,7,.6,'#83988c');
  const robe=[[118,25],[122,25],[150,22],[176,19.8],[193,20.7],[208,23],[216,20],[221,14]];
  skin(f,64,robe.length-1,(j,a)=>{
    const [y,r]=robe[j],t=j/7,d=r+1.35*(1-t)*cos(16*a+.25*j);
    return [d*cos(a),y,d*sin(a)];
  },(j,i)=>['#d5e3d2','#bdcfc2','#cfe1d7','#e3eddb'][i%4],.22);
  for(const s of [-1,1]){
    sleeves(f,s);
    // Folded mantle, swept from the shoulder to the central collar.
    const fold=[[18,216,-16],[12,204,-21],[8,190,-21],[6,166,-21],[10,143,-22],[13,119,-23]];
    for(let k=1;k<fold.length;k++){
      const p=(i,dx)=>[s*(fold[i][0]+dx),fold[i][1],fold[i][2]+dx*.47];
      f.quad(p(k-1,0),p(k,0),p(k,3),p(k-1,3),'#e8f0d9',.31);
      f.quad(p(k-1,-2),p(k,-2),p(k,0),p(k-1,0),'#9eb6af',.14);
    }
  }
  oval(f,0,0,[[214,13],[217,15.7,14],[228,14.4,13.2],[239,14.4,13.2],[242,11,12],[244,6,8],[245,.1]],'#849d97',28,.16);
  oval(f,0,-3,[[216,4,10],[220,8,12],[227,10,12],[235,10.5,11.5],[239,9.5,10],[242,4,7]],'#d7dfcf',24,.26);
  oval(f,0,-11,[[215,.2],[218,5,4.7],[221,7.7,4.4],[225,8,3]],'#92a8a0',18,.15);
  for(const s of [-1,1]){
    f.tri([0,232,-15],[s*8,232.5,-11.5],[s*3.4,230,-14.8],'#829e95');
    f.tri([0,233,-15],[s*8,232.6,-11.5],[0,231.7,-15.4],ivory,.25);
    f.tri([0,232.5,-15.2],[s*1.9,226,-15.2],[0,226.7,-17.4],s===1?'#b5c5b5':ivory,.17);
  }
  f.box(0,223,-15,4,.6,.4,'#78978c');
  // The open collar, modelled beard and raised chest carving pick up the
  // warm floodlight while the recessed stone retains its cool colour.
  for(const s of [-1,1]){
    f.tri([0,197,-21.9],[s*4.1,202,-22.2],[0,204,-23.8],'#c4d5c7',.22);
    f.tri([0,204,-23.8],[s*4.1,202,-22.2],[s*2.6,206,-23.4],'#f5ebd4',.33);
    f.quad([0,204,-23.3],[s*15.8,217,-16.4],[s*14,218,-16.6],[0,206,-23.8],'#9cb4ab',.19);
    for(let i=0;i<4;i++){
      const x=s*(1+i*1.4);
      f.tri([x,222,-15.6],[x+s*1.2,222,-15],[x*.44,216,-14.1],'#78928a',.18);
    }
    for(let i=0;i<3;i++){
      const x=s*(8.5+i*1.5);
      f.quad([x,239,-10],[x+s,238,-9.6],[x+s*2,220,-10],[x+s*.5,221,-12],'#8ca39b',.08);
    }
  }
}
export function paoDeAcucar(f){
  peak(f,true);
  // A broad terrace on the summit, with no suspended cable or detached mast.
  oval(f,0,0,[[300,36],[307,38],[311,38],[311.2,.1]],'#657d77',40);
  band(f,307,38.5,aqua);
  band(f,310,38.6,ivory,.58,.7);
  for(let i=0;i<32;i++){
    const a=i*TAU/32;
    f.box(37.6*cos(a),313,37.6*sin(a),.8,4,.8,'#769694');
  }
  band(f,314.7,38,ivory,.42,.7);
  oval(f,0,0,[[311,26,22],[313,26,22],[313.1,23,19],[323,23,19],[324,27,23],[326,27,23],[328,.2]],'#355454',40,.1);
  for(let i=0;i<32;i++){
    const a=i*TAU/32,b=a+.168,p=(t,y)=>[23.2*cos(t),y,19.3*sin(t)];
    f.quad(p(a,314),p(a,322),p(b,322),p(b,314),i%5===0?'#79dccd':warm,i%3===0?.72:.52);
  }
  band(f,324,27.4,warm,.9,1.2,23.4);
}
function bonde(f,x){
  f.box(x,108,0,57,10,15,'#ed9c26',.24);
  f.box(x,118,0,56,13,14,'#583e38');
  f.box(x,125,0,61,2.7,18,'#415246');
  f.box(x,127,0,47,2,14,'#50796d');
  for(const s of [-1,1]){
    for(let i=-3;i<=3;i++){
      f.box(x+i*7.7,118,s*7.1,6.6,10,.7,i%3===0?'#f7cb7c':'#ffdfa0',.65);
      f.box(x+i*7.7+3.6,118,s*7.4,.75,12,.7,'#efae46',.36);
    }
    f.box(x,112,s*7.7,57,1.3,.8,'#704239');
    f.box(x,123.7,s*8,57,.84,.84,warm,.86);
    for(const offset of [-18,18]){
      frontDisk(f,x+offset,104,s*7.8,4.5,'#263438',.06,14);
      frontDisk(f,x+offset,104,s*8,2.6,'#72807a',.12,12);
    }
    f.box(x+28*s,118,0,.5,10,11,warm,.65);
    f.box(x+29*s,107,0,1,3,3,ivory,.89);
  }
}
export function arcosDaLapa(f){
  for(let i=-3;i<=3;i++){
    const x=i*46;
    f.box(x,5,0,12,10,28,'#8a9c91');
    f.box(x,31,0,10,44,26,'#ded8bb',.16);
    for(const s of [-1,1])f.box(x,25,s*13,1.2,33,1,warm,.72);
  }
  for(let x=-115;x<=115;x+=46){
    for(const y of [15,45])for(let i=0;i<18;i++){
      const a=i*Math.PI/18,b=(i+1)*Math.PI/18;
      const p=(t,r,z)=>[x+r*cos(t),y+r*sin(t),z];
      f.quad(p(a,18,-13),p(a,18,13),p(b,18,13),p(b,18,-13),'#78928b');
      for(const s of [-1,1]){
        const z=13*s,top=y===15?39:72;
        f.quad(p(a,22,z),p(b,22,z),[x+22*cos(b),top,z],[x+22*cos(a),top,z],'#e2dfc6',.21);
        f.quad(p(a,18,z),p(b,18,z),p(b,22,z),p(a,22,z),i%2?'#f4e7c8':'#d3cdb7',.2);
        f.quad(p(a,18,z+s*.28),p(b,18,z+s*.28),p(b,18.75,z+s*.28),p(a,18.75,z+s*.28),warm,.81);
      }
    }
  }
  for(const y of [39,72,80,88])f.box(0,y,0,285,2.5,31,'#e4dcbf',.24);
  for(const y of [40.6,78])f.box(0,y,0,284,1,30,aqua,.76);
  bonde(f,-34);
}

