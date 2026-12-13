import { rioHills } from './rio-bairro.js';
import { addRioShore } from './rio-coast.js';
import { frame, details } from './london-west-end.js';
import { arcosDaLapa, corcovado, paoDeAcucar } from './rio-summits.js';

const {sin,cos}=Math,TAU=Math.PI*2;
const warm='#ffc675',cream='#ffe4ad',aqua='#4ee3bc',brass='#967042';
function light(f,x,y,z,w,h,color=warm,em=.81){
  f.quad([x-w/2,y-h/2,z],[x-w/2,y+h/2,z],[x+w/2,y+h/2,z],[x+w/2,y-h/2,z],color,em);
}
function ring(f,x,y,z,rx,rz,h,color,n=32){
  const p=(a,t)=>[x+rx*cos(a),y+t,z+rz*sin(a)];
  for(let i=0;i<n;i++){
    const a=i/n*TAU,b=(i+1)/n*TAU;
    f.quad(p(a,0),p(a,h),p(b,h),p(b,0),color,.8);
  }
}
function domeRibs(f,x,y,z,r,h,n=12){
  ring(f,x,y,z,r+1,r+1,1.6,warm);
  for(let j=0;j<n;j++){
    const a=TAU*j/n;
    const p=(i,side)=>{
      const t=Math.PI*i/10,rx=(r+1)*cos(t);
      return [x+rx*cos(a)-side*.56*sin(a),y+h*sin(t)+.22,z+rx*sin(a)+side*.56*cos(a)];
    };
    for(let k=0;k<5;k++)f.quad(p(k,-1),p(k+1,-1),p(k+1,1),p(k,1),j%2?warm:cream,.55);
  }
}
function lantern(f,x,y,z,r){
  // Four panes within a tapered copper frame, open at the hidden end caps.
  const p=(i,h,scale)=>[x+r*scale*cos(i*Math.PI/2+.7854),y+h,z+r*scale*sin(i*Math.PI/2+.7854)];
  for(let i=0;i<4;i++){
    f.quad(p(i,-6,.48),p(i,0,.76),p(i+1,0,.76),p(i+1,-6,.48),warm,.89);
    f.tri(p(i,-6,.48),p(i+1,-6,.48),p(i,-8,0),brass);
  }
}

// Table of public cornices, fascia depth and portico span, in local plot units.
// Ends are folded round the corners so each street approach catches the glow.
const entablatures={
  'rio-theatro-municipal':[0,86,-62,111,21],
  'rio-biblioteca-nacional':[0,104,-65,118,15],
  'rio-belas-artes':[0,93,-57,215,126],
  'rio-palacio-tiradentes':[0,96,-56,135,24],
  'rio-paco-imperial':[0,67,-68,194,36],
  'rio-ccbb':[0,105,-52,179,121],
  'rio-real-gabinete':[0,122,-48,144,108],
  'rio-palacio-catete':[0,117,-55,183,122],
  'rio-museu-nacional':[0,91,-60,217,130],
  'rio-palacio-laranjeiras':[0,84,-51,112,12],
};
// Corner rustication, deep shadow lines and framed stone bays. Use actual
// wall planes, since porticos and the two theatre wings project independently.
const quoins={
  'rio-theatro-municipal':[[78,-60.5,48,111],[-78,-60.5,48,111]],
  'rio-biblioteca-nacional':[[0,-52,188,110]],
  'rio-belas-artes':[[0,-54,208,91]],
  'rio-palacio-tiradentes':[[0,-38,190,101]],
  'rio-paco-imperial':[[0,-67,194,66]],
  'rio-ccbb':[[0,-48,172,102]],
  'rio-real-gabinete':[[0,-46,138,119]],
  'rio-palacio-catete':[[0,-52,176,113]],
  'rio-museu-nacional':[[0,-57,212,87]],
  'rio-palacio-laranjeiras':[[0,-40,190,92]],
};
function stonework(f,x,z,w,h){
  for(const s of [-1,1]){
    for(let y=5,i=0;y<h-4;y+=6,i++){
      const a=x+s*(w/2+.72),b=a-s*(i%2?5:7),front=z-(i%2?1.9:1.4);
      const shade=i%2?'#cfbda1':'#e1cb9e';
      f.quad([a,y,front],[a,y+5.6,front],[b,y+5.6,front],[b,y,front],shade,.24);
      f.quad([a,y,z+5],[a,y+5.6,z+5],[a,y+5.6,front],[a,y,front],'#ac9673',.18);
      f.quad([b,y,front],[b,y+5.6,front],[b,y+5.6,z],[b,y,z],'#765c4a',.12);
    }
    f.box(x+s*(w/2-3),6,z,9,4.5,7,'#937859',.22);
    f.box(x+s*(w/2-3),h-3,z,10,3.5,9,'#eed3a4',.23);
  }
  f.box(x,h-.6,z,w+4,1.8,7,'#76573e',.15);
  f.box(x,h+.8,z,w+5,1.4,9,'#d2b997',.27);
}
function civic(f,kind){
  const [x,y,z,w,d]=entablatures[kind];
  for(const bay of quoins[kind])stonework(f,...bay);
  f.box(x,y,z+d/2,w+1.6,1.55,d+1.5,cream,.76);
  for(let i=5;i<w-3;i+=7){
    const a=x-w/2+i;
    light(f,a,y-2,z-1.7,2.5,2.8,'#d9b880',.29);
    f.quad([a-1.25,y-3.4,z-1.7],[a+1.25,y-3.4,z-1.7],[a+1.25,y-3.4,z],[a-1.25,y-3.4,z],'#795538',.12);
  }
  switch(kind){
    case 'rio-theatro-municipal':
      for(const side of [-1,1]){
        domeRibs(f,side*78,117,-30,25,31);
        for(const dx of [-18,18])light(f,side*78+dx,59,-61.7,1.1,91);
      }
      break;
    case 'rio-biblioteca-nacional':domeRibs(f,0,124,10,36,25);break;
    case 'rio-palacio-tiradentes':domeRibs(f,0,122,17,47,46,8);break;
    case 'rio-ccbb':domeRibs(f,0,116,17,40,29);break;
    case 'rio-palacio-catete':domeRibs(f,0,122,14,17,19);break;
    case 'rio-paco-imperial':
      for(let i=-84;i<=84;i+=21)for(const dx of [-2.3,2.3])light(f,i+dx,55,-67.6,4,8.5,cream,.68);
      break;
    case 'rio-belas-artes':
      for(let i=-88;i<=88;i+=22){
        light(f,i+9,65,-55.22,.85,39);
        for(let j=0;j<8;j++){
          const p=(t,r)=>[i+r*cos(t*Math.PI/8),73+r*sin(t*Math.PI/8),-55.8];
          f.quad(p(j,7),p(j+1,7),p(j+1,9.2),p(j,9.2),j%2?'#e5d6b3':'#ad9073',.25);
        }
        f.box(i,81,-55.5,3,4,3,'#d8bc87',.4);
      }
      break;
    case 'rio-real-gabinete':
      for(const i of [-43,0,43])for(const dx of [-7,0,7]){
        light(f,i+dx,67,-47.3,4.8,21,dx?aqua:warm,.75);
        f.tri([i+dx-2.4,77.5,-47.3],[i+dx,84,-47.3],[i+dx+2.4,77.5,-47.3],cream,.78);
      }
      break;
    case 'rio-palacio-laranjeiras':
      for(const i of [-72,72])light(f,i,85,-59.5,32,1.65);
      break;
    case 'rio-museu-nacional':
      for(const i of [-75,-96,75,96])light(f,i,95,-62.4,16,1.6);
      break;
  }
}
const churchTowers={
  'rio-candelaria':[[-53,53],116,-54,29],
  'rio-sao-bento':[[-50,50],111,-44,26],
  'rio-gloria-church':[[0],122,-38,23],
  'rio-penha-church':[[-31,31],222,-21,20],
  'rio-old-cathedral':[[48],139,-35,28],
};
function heritage(f,kind){
  if(churchTowers[kind]){
    const [centers,y,z,w]=churchTowers[kind];
    for(const x of centers){
      for(const dy of [-32,0])f.box(x,y+dy+1.4,z,w+4.4,1.4,w+4.4,cream,.72);
      for(const s of [-1,1]){
        f.box(x+s*w*.41,y-16,z-w*.5,1.4,27,1.5,warm,.64);
        f.box(x+s*w*.12,y-19,z-w*.5-1.2,w*.145,12,.7,cream,.72);
      }
    }
  }
  switch(kind){
    case 'rio-candelaria':domeRibs(f,0,113,16,34,63);break;
    case 'rio-sao-bento':
      for(const x of [-39,39])light(f,x,42,-60,1.1,70);
      break;
    case 'rio-old-cathedral':
      for(const x of [-39,-9,21])light(f,x,45,-57,21,1.3);
      break;
    case 'rio-gloria-church':
      for(const dy of [18,52,84])light(f,0,dy,-56.7,29,1.1);
      break;
    case 'rio-penha-church':
      for(let i=0;i<24;i++)light(f,0,(i+1)*5.25-.6,-98+i*3.1,24,.95,cream,.8);
      break;
    case 'rio-metropolitan-cathedral':
      for(let k=0;k<=8;k++){
        const y=8+k*21.6,r=83-(y-4)/181*58;
        ring(f,-22,y,0,r,r,1.1,k%3?aqua:cream,48);
      }
      for(const x of [82,102])light(f,x,100,5.6,1.5,188);
      break;
    case 'rio-ilha-fiscal':
      for(const x of [-87,87])for(const z of [-34,38])ring(f,x,93,z,13.5,13.5,2,cream,8);
      for(let i=-72;i<=72;i+=18){
        if(i!==0)light(f,i,28,-41.5,4.4,24,aqua,.71);
        light(f,i,58,-41.32,4.6,9,cream,.83);
      }
      for(let i=0;i<12;i++)light(f,8*cos(i*TAU/12),126+8*sin(i*TAU/12),-40.3,1.4,1.4);
      break;
    case 'rio-copacabana-fort':
      for(let i=-81;i<=81;i+=27)light(f,i,31,-38.1,12,1.3);
      break;
    case 'rio-national-history-museum':
      for(let i=-88;i<=88;i+=22)light(f,i,54,i===0?-68.5:-66,15,1.4);
      break;
    case 'rio-vista-chinesa':
      for(let i=0;i<6;i++){
        const a=i*TAU/6;
        f.box(58*cos(a),70,58*sin(a),.86,8,.86,brass);
        lantern(f,58*cos(a),66,58*sin(a),4);
      }
      break;
  }
}
function culture(f,kind){
  switch(kind){
    case 'museum-of-tomorrow':
      for(let i=0;i<26;i++){
        const x=-122+i*9.76,h=1-(x/123)**2,span=20+37*sin((i+.5)*Math.PI/26);
        for(const s of [-1,1]){
          const p=[x+2,48+17*h,s*span],q=[x+4,59+41*h,s*span*.77];
          f.quad(p,q,[q[0]+1.25,q[1],q[2]],[p[0]+1.25,p[1],p[2]],i%3?aqua:cream,.8);
        }
      }
      for(let x=-78;x<=78;x+=12)light(f,x,30,-29.5,9,14,x%5?aqua:warm,.58);
      break;
    case 'mam-rio':
      for(let i=0;i<14;i++){
        const x=-100+i*200/13;
        for(const s of [-1,1])f.quad([x-1,7,s*51],[x-1,91,s*38],[x+1,91,s*38],[x+1,7,s*51],cream,.69);
      }
      for(const y of [29,48,66])light(f,0,y,-27.5,203,1,aqua);
      break;
    case 'mar-rio':
      for(let i=0;i<28;i++){
        const p=(u,dy)=>{const x=-103+u*206/28;return [x,139+sin(x/25)*4+cos(2.5)*3+dy,-60.7];};
        f.quad(p(i,0),p(i,1.8),p(i+1,1.8),p(i+1,0),aqua,.81);
      }
      for(let x=16.5;x<=88;x+=7)for(let y=24;y<110;y+=21)light(f,x,y,-48,5.1,14,(x+y)%3<1?warm:aqua,.46);
      break;
    case 'maracana-stadium':
      for(const y of [31,65,68])ring(f,0,y,0,130,105,1.8,y===65?warm:aqua,48);
      ring(f,0,74,0,86,62,1.8,cream,48);
      for(let i=0;i<40;i++){
        const a=i*TAU/40;f.box(126*cos(a),50,101*sin(a),1.1,27,1.1,warm,.77);
      }
      break;
    case 'sambadrome':
      for(let i=0;i<36;i++){
        const p=(t,r)=>[cos(t*Math.PI/36)*r,78+sin(t*Math.PI/36)*r,59.5];
        f.quad(p(i,56),p(i,60),p(i+1,60),p(i+1,56),[aqua,cream,warm,'#ff8983'][Math.floor(i/4)%4],.85);
      }
      for(const x of [-58,58])light(f,x,41,59.5,4,74);
      for(const s of [-1,1])for(let i=0;i<5;i++)f.box(s*(58+i*9),14+i*11,-17,9.3,1.5,151,i%2?aqua:cream,.72);
      break;
    case 'selaron-steps':
      for(let i=0;i<25;i++)for(const s of [-1,1]){
        const y=7+i*3,z=-88+i*6.9;
        f.box(46*s,y+18.3,z,9,1.1,6.7,[aqua,cream,warm][i%3],.68);
      }
      break;
    case 'rio-botanical-garden':
      for(let j=0;j<24;j++){
        const p=(i,r)=>[cos(i*Math.PI/24)*(49+r),44+sin(i*Math.PI/24)*(34+r),13.5];
        f.quad(p(j,0),p(j,1.6),p(j+1,1.6),p(j+1,0),aqua,.88);
      }
      for(const x of [-16,16])f.box(x,4.6,-29,1.5,.62,80,warm,.73);
      break;
    case 'parque-lage':
      for(const z of [-31,24])f.box(0,6.4,z,92,.9,1.5,aqua,.88);
      for(const x of [-45,45])f.box(x,6.4,-3,1.5,.9,54,aqua,.88);
      light(f,0,87,-74.5,79,1.3);
      break;
    case 'central-do-brasil':
      for(const y of [184,218,235]){
        const w=y===184?62:y===218?50:40;
        f.box(0,y,8,w,2,w+2,cream,.82);
      }
      for(const s of [-1,1])for(const t of [-1,1])f.box(s*29,124,8+t*31,2,115,2,warm,.75);
      for(const x of [-19,-6,6,19])for(let y=76;y<175;y+=10)light(f,x,y,-24.3,4,6,sin(x+y)>.5?warm:aqua,.66);
      break;
    case 'copacabana-palace':
      for(let x=-99;x<=99;x+=18)for(const y of [51,76,101,125])light(f,x,y-9,Math.abs(x)>65?-60.4:-52.2,15,1.25,cream);
      for(const x of [-87,87])f.box(x,146,-7,44,1.8,112,cream,.8);
      for(let i=0;i<20;i++){
        const p=(j,r)=>[cos(j*Math.PI/20)*(36+r),135+sin(j*Math.PI/20)*(20+r),-47.6];
        f.quad(p(i,0),p(i,1.5),p(i+1,1.5),p(i+1,0),cream,.88);
      }
      break;
  }
}
function forecourt(f,item){
  const z=-item.depth/2-2,span=item.width*.81;
  f.box(0,1.75,z,span,3.5,7,'#918261');
  f.box(0,3.35,z-3.5,span,1,1, item.family==='culture'?aqua:warm,.76);
  for(const s of [-1,1]){
    const x=span*s*.48;
    f.cone(x,3,z,1.48,13,'#365253',5,.83);
    lantern(f,x,23,z,3.8);
    f.cone(x,23,z,3.7,3.1,'#445850',6,.35);
  }
}
export function addRioNight(mesh,landmarks){
  details(mesh,()=>{
    addRioShore(mesh);
    rioHills(mesh);
    for(const item of landmarks){
      const f=frame(mesh,item);
      switch(item.kind){
        case 'christ-redeemer':corcovado(f);break;
        case 'sugarloaf':paoDeAcucar(f);break;
        case 'lapa-aqueduct':arcosDaLapa(f);break;
        default:
          if(item.family==='civic')civic(f,item.kind);
          if(item.family==='heritage')heritage(f,item.kind);
          if(item.family==='culture')culture(f,item.kind);
          forecourt(f,item);
      }
    }
  });
}
