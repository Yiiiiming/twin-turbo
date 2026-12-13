// Beijing at night. Each model uses its existing structural footprint, with
// the facade skin, trim and illuminated interior kept outside collision data.
import { frame, details, frontDisk, word } from './london-west-end.js';

const TAU = Math.PI * 2;
const stone='#d6c9ae', trim='#f6e6c6', bronze='#ae8150', ink='#142338';
const ice='#8beaff', ivory='#fff1cb', amber='#ffd899', jade='#287371';
const blue=['#163451','#245277','#307095','#4589ac'];
const sides=[-1,1];

function foundation(f,width,depth) {
  f.box(0,3,0,width,6,depth,'#747684');
  f.box(0,7,0,width-3,2,depth-3,'#cfbea0');
}
function panel(f,x,y,z,w,h,color,emission=0) {
  f.quad([x-w/2,y-h/2,z],[x-w/2,y+h/2,z],[x+w/2,y+h/2,z],[x+w/2,y-h/2,z],color,emission);
}
// Slim structural members use one sheet in the plane of the facade.
function strip(f,a,b,offset,color,glow=.2) {
  const corner=(p,s)=>p.map((v,i)=>v+offset[i]*s*.5);
  f.quad(corner(a,-1),corner(a,1),corner(b,1),corner(b,-1),color,glow);
}
function lightBand(f,x,y,z,w,d,color=amber,h=1.1) {
  f.box(x,y,z,w,h,d,color,.88);
}
// Street views usually approach the end elevation before the main entrance.
function gallery(f,x,y,z,n,pitch,height) {
  for(const side of sides)for(let i=0;i<n;i++){
    const u=z+(i-(n-1)/2)*pitch;
    const end=(offset,w,h,c,glow)=>{
      const p=(a,b)=>[side*(x+offset),y+a*h*.5,u+b*w*.5];
      f.quad(p(-1,-1),p(1,-1),p(1,1),p(-1,1),c,glow);
    };
    end(.18,pitch*.75,height,ink,.19);
    end(.47,pitch*.61,height-2,i%3===2?'#ac774f':'#f4b467',.67);
    end(.85,1.1,height,bronze,.44);
    end(.88,pitch*.75,1.2,bronze,.44);
  }
}

function chinaZun(f) {
  foundation(f,139,139);
  f.box(0,250,0,76,486,76,ink);
}
function towerSkin(f) {
  // A squared vase with a flared mouth and rounded, champagne-lit corners.
  // Sample many floors but fewer vertical ribs to avoid shimmering at speed.
  const half=y=>41+21*((y/500-.48)*2)**2;
  const face=(side,x,y,d=0)=>{
    const h=half(y),z=-h-d;
    x*=h;
    return [[x,y,z],[-z,y,x],[-x,y,-z],[z,y,-x]][side];
  };
  for(let j=0;j<32;j++){
    const y=8+j*15.25,top=y+15.25;
    const belt=j===0||j===11||j===21||j===30;
    for(let k=0;k<4;k++){
      const p=(x,t,d=0)=>face(k,x,t,d);
      const value=Math.abs(k-1);
      for(let i=0;i<8;i++){
        const a=-.84+i*.21,b=a+.21;
        const lit=(j*19+i*3+k*11)%13<2;
        const shade=blue[Math.min(3,Math.floor((j+i%3*3+value)/10))];
        f.quad(p(a,y),p(a,top),p(b,top),p(b,y),shade,.21);
        if(lit||belt)f.quad(p(a+.01,y+2,.32),p(a+.01,y+6,.32),p(b-.01,y+6,.32),p(b-.01,y+2,.32),
          belt?ice:amber,belt?.7:.62);
        if(i>0)f.quad(p(a-.009,y,.5),p(a-.009,top,.5),p(a+.009,top,.5),p(a+.009,y,.5),'#8abaca',.32);
      }
      f.quad(p(-.84,y,.21),p(-.84,y+1.6,.21),p(.84,y+1.6,.21),p(.84,y,.21),'#182b48',.35);
      const next=(x,t)=>face((k+1)%4,x,t);
      const arc=(a,t)=>p(.84+.16*Math.sin(a),t,half(t)*.16*(Math.cos(a)-1));
      for(let i=0;i<3;i++){
        const a=i*Math.PI/6, b=(i+1)*Math.PI/6;
        f.quad(arc(a,y),arc(a,top),arc(b,top),arc(b,y),i===1?'#ffe5b4':'#bf8854',i===1?.82:.53);
      }
      if(j===31){
        const cornice=[p(-.84,top),p(.84,top),next(-.84,top)];
        for(let i=0;i<2;i++){
          const a=cornice[i],b=cornice[i+1],rim=v=>[v[0]*1.04,502,v[2]*1.04];
          const crown=v=>[v[0]*1.04,506,v[2]*1.04];
          f.quad(a,b,rim(b),rim(a),i?amber:'#f1d092',.88);
          f.quad(rim(a),rim(b),crown(b),crown(a),ivory,.91);
          f.tri(crown(a),crown(b),[0,506,0],ink);
        }
      }
    }
  }
  f.box(0,17,0,126,18,126,'#285575',.28);
  lightBand(f,0,27,0,130,130,amber,2);
  for(let i=-7;i<=7;i++)panel(f,i*8,17,-63.4,1.2,17,trim,.5);
}

// Clip a seeded cell to all its neighbours. Shared edges and modest relief
// give a continuous soap-bubble skin all the way around the Water Cube.
function bubbles(f,w,h,nx,ny,place) {
  const sites=[];
  for(let i=0;i<ny;i++)for(let j=0;j<nx;j++){
    sites.push([(j+.5+.29*Math.sin(17*i+5*j))*w/nx,(i+.5+.31*Math.cos(15*j+8*i))*h/ny]);
  }
  const colors=['#277abc','#298ed8','#3aa5d7','#3bbadb','#2068a4','#53c9dd'];
  sites.forEach(([x,y],i)=>{
    let poly=[[0,0],[w,0],[w,h],[0,h]];
    for(const [u,v] of sites){
      const dx=u-x,dy=v-y;
      if(!dx&&!dy)continue;
      const distance=p=>(p[0]-(u+x)/2)*dx+(p[1]-(v+y)/2)*dy;
      const clipped=[];
      for(let k=0;k<poly.length;k++){
        const a=poly[k],b=poly[(k+1)%poly.length],da=distance(a),db=distance(b);
        if(da<=0)clipped.push(a);
        if((da<0&&db>0)||(db<0&&da>0)){
          const t=da/(da-db);
          clipped.push([a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])]);
        }
      }
      poly=clipped;
    }
    for(let j=0;j<poly.length;j++){
      const a=poly[j],b=poly[(j+1)%poly.length];
      const inner=([u,v])=>place(u*.955+x*.045,v*.955+y*.045,.38);
      f.tri(place(x,y,1.75),inner(a),inner(b),colors[(i*7+Math.floor(i/4))%6],.63);
      f.quad(place(...a,0),place(...b,0),inner(b),inner(a),'#b1f1ff',.96);
    }
  });
}
function waterCube(f) {
  foundation(f,282,172);
  f.box(0,51,0,266,87,156,'#26759b');
}
function cubeSkin(f) {
  for(const s of sides){
    bubbles(f,266,86,11,4,(x,y,d)=>[x-133,8.5+y,s*(78.25+d)]);
    bubbles(f,156,86,6,4,(x,y,d)=>[s*(133.25+d),8.5+y,x-78]);
  }
  bubbles(f,266,156,11,6,(x,z,d)=>[x-133,94.8+d,z-78]);
  for(const y of [9,94.7])lightBand(f,0,y,0,267.5,157.5,ice,1.65);
  f.box(0,16,-81,95,16,3,ink);
  for(let i=-5;i<=5;i++)panel(f,i*8,15,-82.7,6.8,13,'#73bde1',.43);
  lightBand(f,0,24,-81,102,10,ivory,1.5);
  word(f,'WATER CUBE',0,26,-81,6,73,ivory,.94);
}

function ncpa(f,mesh,item) {
  foundation(f,304,196);
  f.box(0,8,0,300,2,191,'#18354a');
  // The original shallow tiers stay fully inside the ellipsoid.
  if(mesh.colliders)for(let band=0;band<5;band++){
    const bottom=band*15,top=bottom+15,tr=Math.sqrt(1-(top/78)**2);
    for(let x=-126;x<=126;x+=18){
      const e=(Math.abs(x)+9)/139;
      if(e>=tr)continue;
      const d=87*Math.sqrt(tr*tr-e*e),c=f.p(x,9+bottom+7.5,0);
      mesh.colliders.push({type:'box',x:c[0],y:c[2],halfWidth:9,halfDepth:d,angle:item.angle,minHeight:9+bottom,maxHeight:9+top});
    }
  }
}
function operaSkin(f) {
  // The glass segment sweeps across the titanium shell. Longitude follows
  // the reveal so its bright ribs are continuous, even at the crown.
  const p=(i,j,d=0)=>{
    const t=j*Math.PI/24,a=i*TAU/64+.39*Math.sin(t*1.7);
    return [(139+d)*Math.cos(a)*Math.cos(t),9+(78+d)*Math.sin(t),(87+d)*Math.sin(a)*Math.cos(t)];
  };
  const tones=['#42658a','#627c9a','#7c98ad','#a9bfca','#ced6da'];
  for(let i=0;i<64;i++){
    const inGlass=i%32>=9&&i%32<23;
    for(let j=0;j<12;j++){
      const metal=tones[Math.min(4,Math.floor(j/4+1.12+1.1*Math.sin(i*.39)))];
      const color=inGlass?(j<3?'#f9b96e':blue[Math.min(3,Math.floor(j/3))]):metal;
      if(j===11)f.tri(p(i,j),p(i,12),p(i+1,j),color,.32);
      else f.quad(p(i,j),p(i,j+1),p(i+1,j+1),p(i+1,j),color,inGlass?.51:.34);
      const seam=i%32===9||i%32===23;
      if(j<11&&(inGlass||seam||i%2===0)){
        const d=seam?.22:.088;
        f.quad(p(i,j,.48),p(i,j+1,.48),p(i+d,j+1,.48),p(i+d,j,.48),seam?ivory:'#bbd9e4',seam?.9:.49);
      }
      if(inGlass&&j<9)f.quad(p(i,j,.65),p(i,j+.1,.65),p(i+1,j+.1,.65),p(i+1,j,.65),j===0?amber:'#456586',.73);
    }
    const reflect=(n,r)=>[r*139*Math.cos(n*TAU/64),9.32,r*87*Math.sin(n*TAU/64)];
    f.quad(reflect(i,1.004),reflect(i+1,1.004),reflect(i+1,1.017),reflect(i,1.017),ivory,.94);
    f.quad(reflect(i,1.018),reflect(i+1,1.018),reflect(i+1,1.071),reflect(i,1.071),inGlass?'#a87048':'#376e89',.52);
  }
}

const towers=[[[-83,8,19],[-51,292,16]],[[82,8,-17],[50,248,-17]]];
function cctv(f) {
  foundation(f,251,134);
  for(const [a,b] of towers)for(let j=0;j<12;j++){
    const t=(j+.5)/12;
    f.box(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t,62,(b[1]-a[1])/12,61,ink);
  }
  f.box(0,278,0,159,61,91,'#285174');
}
function cctvSkin(f) {
  // Continuous diagonal exoskeleton wraps the two oblique legs and bridge.
  const cage=(a,b,w,d,tiers,columns)=>{
    for(let k=0;k<4;k++){
      const n=k%2?2:columns;
      const p=(i,j,offset=0)=>{
        const t=j/tiers,across=(i/n-.5)*(k%2?d:w);
        const [x,z]=[[across,-d/2-offset],[w/2+offset,across],[-across,d/2+offset],[-w/2-offset,-across]][k];
        return [x+a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,z+a[2]+(b[2]-a[2])*t];
      };
      for(let j=0;j<tiers;j++){
        f.quad(p(0,j),p(0,j+1),p(n,j+1),p(n,j),blue[(j+k)%3],.27);
        for(let t=1;t<4;t++){
          const r=j+t*.25;
          f.quad(p(0,r,.27),p(n,r,.27),p(n,r+.043,.27),p(0,r+.043,.27),t===2&&j%3===1?amber:'#6c9abe',.58);
        }
        for(let i=0;i<n;i++)for(const s of sides){
          const x=s>0?i:i+1;
          strip(f,p(x,j,.62),p(x+s,j+1,.62),[0,1.72,0],s>0?'#a5cfdd':'#6ca5c9',.6);
        }
        for(const i of [0,n])f.quad(p(i,j,.9),p(i+.06,j,.9),p(i+.06,j+1,.9),p(i,j+1,.9),ice,.85);
      }
    }
  };
  for(const [a,b] of towers){
    cage(a,b,66,65,8,2);
    f.box(b[0],b[1],b[2],66,1.25,65,blue[1]);
  }
  cage([0,247.4,0],[0,309,0],160,92,2,5);
  lightBand(f,0,309.8,0,161,93,ivory,1.7);
  lightBand(f,0,247.3,0,161,93,ice,1.2);
  f.box(0,16,0,216,16,111,'#284964',.34);
  lightBand(f,0,24,0,220,115,amber);
  word(f,'CCTV',0,11,-56,10,47,ivory,.93);
}

// Recessed arched glazing with a fanlight, warm foyer and bronze crossbars.
function portal(f,x,y,z,w,h) {
  const r=w/2,spring=y+h-r;
  panel(f,x,(spring+y)/2,z,w,spring-y,ink);
  for(let i=0;i<3;i++){
    panel(f,x+(i-1)*w/3,(spring+y)/2,z-.3,w/3-1.4,spring-y-2, i===1?'#d58146':'#f3b464',.73);
  }
  for(const side of sides)panel(f,x+side*(r+.8),(spring+y)/2,z-.6,1.8,spring-y,trim,.44);
  const arc=(i,d)=>[x+(r+d)*Math.cos(i*Math.PI/12),spring+(r+d)*Math.sin(i*Math.PI/12),z];
  for(let j=0;j<12;j++){
    f.tri([x,spring,z],arc(j,0),arc(j+1,0),j%3?'#cd8849':'#a96533',.68);
    f.quad(arc(j,0),arc(j,1.8),arc(j+1,1.8),arc(j+1,0),trim,.44);
  }
  for(const yy of [spring,y+h*.22])panel(f,x,yy,z-.65,w,1.5,bronze,.33);
}
function windows(f,x,y,z,w,h,n,pitch){
  for(let i=0;i<n;i++){
    const u=x+(i-(n-1)/2)*pitch;
    panel(f,u,y,z,w+2,h+2,bronze,.34);
    panel(f,u,y,z-.26,w,h,i%3===0?'#dd9247':'#ffcc87',.74);
    panel(f,u,y,z-.55,1,h,ink);
    panel(f,u,y+h*.16,z-.6,w,.85,ink);
  }
}
function nationalMuseum(f) {
  foundation(f,324,129);
  f.box(0,43,6,308,70,105,'#b89a70');
}
function museumSkin(f) {
  for(const y of [30,58])gallery(f,154,y,6,7,13,21);
  for(const y of [13,77,86])f.box(0,y,3,316,y===86?7:4,118,stone,.32);
  lightBand(f,0,80,3,317,119);
  for(const s of sides)for(const y of [27,50,67])windows(f,s*120,y,-47.5,10,12,4,16);
  for(let i=-3;i<=3;i++){
    const x=i*23;
    f.cone(x,15,-61,4.8,61,trim,12,4.2);
    f.box(x,17,-61,11,5,11,stone);
    f.box(x,74,-61,12,4,12,bronze);
    lightBand(f,x,71,-61,11,11);
    for(let j=-1;j<=1;j++)panel(f,x+j*2,43,-65.85,.71,47,ivory,.6);
    if(i<3)portal(f,x+11.5,15,-48,16,52);
  }
  f.box(0,84,-54,178,10,27,'#763929',.47);
  word(f,'NATIONAL MUSEUM OF CHINA',0,81,-68,6,161,ivory,.93);
  for(let i=0;i<5;i++)f.box(0,1.6+i*1.5,-78+i*3,174,3.2+i*3,3.2,stone,.36);
}

// Swept green tile caps with upturned tips and gilded ridge lines.
function stationRoof(f,x,y,z,w,d,h) {
  const ring=(u,k,t)=>{
    const a=.5*(1-t*.5),b=.5*(1-t*.95);
    const yy=y+h*t*t+4*u*u*(1-t);
    return k%2?[x+w*a*(k===1?1:-1),yy,z+d*b*u]:[x+w*a*u,yy,z+d*b*(k===0?1:-1)];
  };
  for(let k=0;k<4;k++)for(let j=0;j<10;j++){
    const a=j/5-1,b=a+.2;
    for(let t=0;t<4;t++){
      const p=u=>ring(u,k,t/4),q=u=>ring(u,k,(t+1)/4);
      f.quad(p(a),q(a),q(b),p(b),j%2?'#1a5a55':jade,.33);
    }
    strip(f,ring(a,k,0),ring(b,k,0),[0,1.7,0],amber,.93);
  }
  f.box(x,y+h,z,w*.55,2,d*.06,bronze,.64);
}
function station(f) {
  foundation(f,339,146);
  f.box(0,42,8,325,68,115,stone);
}
function stationSkin(f) {
  f.box(0,79,5,327,6,122,trim,.32);
  for(let i=-4;i<=4;i++)portal(f,i*34,12,-50,21,51);
  for(let i=-5;i<5;i++)f.box(i*34+17,42,-51,4,65,7,trim,.34);
  for(const s of sides){
    f.box(s*113,95,8,47,42,48,stone,.38);
    stationRoof(f,s*113,117,8,68,68,22);
    frontDisk(f,s*113,100,-17,14,ink,.4,32);
    frontDisk(f,s*113,100,-17.6,12.5,ivory,.95,32);
    const clock=(t,r)=>[s*113+Math.sin(t)*r,100+Math.cos(t)*r,-18.4];
    for(let j=0;j<12;j++){
      const t=j*TAU/12;
      strip(f,clock(t,9.3),clock(t,11.8),[Math.cos(t),-Math.sin(t),0],ink);
    }
    strip(f,clock(0,0),clock(0,8.6),[1.5,0,0],ink);
    strip(f,clock(0,0),clock(2.1,6.9),[.6,1.5,0],ink);
  }
  for(const y of [26,54])gallery(f,162.5,y,8,7,15,21);
  f.box(0,93,7,107,23,64,stone,.25);
  windows(f,0,95,-26,7,13,9,11);
  stationRoof(f,0,107,7,139,83,22);
  lightBand(f,0,74,5,327,121);
  f.box(0,80,-57,196,12,4,'#9e2927',.5);
  word(f,'BEIJING RAILWAY STATION',0,76.5,-59.5,7,180,ivory,.95);
  f.box(0,25,-61,97,3,19,jade,.5);
  lightBand(f,0,23,-61,97,19);
}
function exhibition(f) {
  foundation(f,329,150);
  f.box(0,57,9,313,100,125,'#c7a778');
  f.box(0,112,4,90,58,91,trim);
}
function exhibitionSkin(f) {
  for(const y of [28,55,82])gallery(f,156.5,y,9,8,14,21);
  for(const s of sides)for(let i=0;i<5;i++){
    portal(f,s*(40+i*25),18,-54,15,66);
    f.box(s*(52+i*25),54,-55,3,89,3,stone,.3);
  }
  for(const x of [-27,-9,9,27]){
    f.cone(x,15,-65,4.4,85,trim,16,3.4);
    f.box(x,97,-65,11,5,11,bronze,.4);
  }
  for(const y of [13,103,142]){
    const w=y===142?98:321,d=y===142?99:135;
    f.box(0,y,4,w,5,d,trim,.34);
    lightBand(f,0,y-3,4,w,d);
  }
  f.box(0,169,4,57,53,56,stone,.32);
  for(const x of [-19,0,19])portal(f,x,150,-25,10,37);
  windows(f,0,125,-42,8,20,6,13);
  f.cone(0,197,4,32,14,bronze,4,19);
  lightBand(f,0,196,4,62,62);
  f.cone(0,211,4,8,36,'#f5b642',16,1);
  f.box(0,247,4,2,13,2,amber,.9);
  const p=(i,r)=>[Math.sin(i*TAU/10)*r,255+Math.cos(i*TAU/10)*r,2];
  for(let i=0;i<10;i++)f.tri([0,255,2],p(i,i%2?4:10),p(i+1,(i+1)%2?4:10),'#ff4230',1);
  word(f,'BEIJING EXHIBITION CENTER',0,104,-65,6,198,ivory,.9);
}
function capitalMuseum(f){
  foundation(f,264,150);
  f.box(38,66,9,160,112,124,ink);
  f.box(-85,70,11,72,125,92,'#264751');
}
function capitalSkin(f){
  for(let j=0;j<12;j++)for(let i=0;i<12;i++){
    const x=-34+i*13,y=16+j*9;
    panel(f,x,y,-54,12.3,8.25,j===1&&i%3===1?amber:blue[(i+j)%3],.46);
  }
  // Patinated bronze drum emerges through the projecting roof.
  const p=(a,y,r)=>[-74+(y-11)*.18+Math.cos(a)*r,y,Math.sin(a)*r-5];
  for(let j=0;j<17;j++)for(let i=0;i<36;i++){
    const a=i*TAU/36,b=(i+1)*TAU/36,y=10+j*8;
    const r=j%3?42:42.7,next=(j+1)%3?42:42.7;
    f.quad(p(a,y,r),p(b,y,r),p(b,y+8,next),p(a,y+8,next),j%3?bronze:'#d6a561',.41);
    if(j%3===0)f.quad(p(a,y,43),p(b,y,43),p(b,y+1,43),p(a,y+1,43),amber,.89);
    if(j===16)f.tri(p(a,y+8,r),p(b,y+8,r),p(0,y+8,0),bronze);
  }
  f.box(0,139,0,268,8,151,'#b3bece',.29);
  f.box(0,145,0,272,3,155,trim,.4);
  lightBand(f,0,143,0,271,154,ivory);
  for(let x=-119;x<123;x+=12)f.box(x,134,0,1.4,5,140,'#627b77');
  f.box(39,24,-57,152,13,2,ink);
  word(f,'CAPITAL MUSEUM',39,21,-58.5,6,121,ivory,.86);
}
function planetarium(f){
  foundation(f,249,162);
  f.box(-52,37,5,127,58,130,stone);
  f.box(79,54,4,86,92,126,ink);
  f.cone(-52,57,5,52,10,trim,64,52);
}
function planetariumSkin(f){
  const p=(i,j,d=0)=>{
    const u=i*TAU/40,v=j*Math.PI/20;
    return [-52+(52+d)*Math.cos(v)*Math.cos(u),66+(54+d)*Math.sin(v),5+(52+d)*Math.cos(v)*Math.sin(u)];
  };
  for(let i=0;i<40;i++)for(let j=0;j<10;j++){
    const color=(i===29||i===30)?'#193152':j<5?'#657d9e':'#98aec4';
    if(j===9)f.tri(p(i,j),p(i,10),p(i+1,j),color,.38);
    else f.quad(p(i,j),p(i,j+1),p(i+1,j+1),p(i+1,j),color,.38);
    if(i%4===0&&j<9)f.quad(p(i,j,.42),p(i,j+1,.42),p(i+.13,j+1,.42),p(i+.13,j,.42),ice,.83);
  }
  for(let i=0;i<40;i++)f.quad(p(i,0,.53),p(i+1,0,.53),p(i+1,.35,.53),p(i,.35,.53),ice,.96);
  for(let j=0;j<6;j++)for(let i=0;i<6;i++)panel(f,44+i*14,19+j*14,-60,13,13,blue[Math.min(3,Math.floor((i+j)*.35))],.43);
  // Backlit orbital traces on the planetarium's second facade.
  for(let l=0;l<3;l++)for(let j=0;j<40;j++){
    const q=t=>{
      const a=TAU*t/40,b=l*Math.PI/3;
      return [79+34*Math.cos(a)*Math.cos(b)-13*Math.sin(a)*Math.sin(b),
        55+13*Math.sin(a)*Math.cos(b)+34*Math.cos(a)*Math.sin(b),-61-l*.21];
    };
    const a=q(j),b=q(j+1),length=Math.hypot(b[0]-a[0],b[1]-a[1]);
    strip(f,a,b,[(a[1]-b[1])/length,(b[0]-a[0])/length,0],ice,.98);
  }
  frontDisk(f,79,55,-62,5,ivory,1,24);
  for(const x of [-100,-74,-48,-22])portal(f,x,14,-61,17,34);
  lightBand(f,79,100,4,88,127,ice);
  f.box(-52,55,-63,126,10,2,ink);
  word(f,'BEIJING PLANETARIUM',-52,52,-64.5,6,117,ivory,.87);
}

const models={
  'beijing-national-museum':[nationalMuseum,museumSkin],
  'beijing-railway-station':[station,stationSkin],
  'beijing-exhibition-center':[exhibition,exhibitionSkin],
  'beijing-capital-museum':[capitalMuseum,capitalSkin],
  'beijing-planetarium':[planetarium,planetariumSkin],
  'beijing-china-zun':[chinaZun,towerSkin],
  'beijing-water-cube':[waterCube,cubeSkin],
  'beijing-ncpa':[ncpa,operaSkin],
  'beijing-cctv':[cctv,cctvSkin],
};
export function addModernLandmark(mesh,item){
  const model=models[item.kind];
  if(!model)return false;
  const f=frame(mesh,item);
  model[0](f,mesh,item);
  details(mesh,()=>model[1](f));
  return true;
}
