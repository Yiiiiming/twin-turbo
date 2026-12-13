// Stepped hill districts outside the racing corridor. The shared height field
// anchors stucco walls to the same rock as the exposed forest ridges.
import { frame } from './london-west-end.js';

const colors=['#ab644b','#cf9153','#c57360','#42847f','#6d9590','#cd944c','#d09f79','#926975'];
const {sin,cos}=Math;

function casa(f,x,y,z,w,d,t){
  const front=z-d/2,back=z+d/2,L=x-w/2,R=x+w/2;
  const stucco=colors[Math.floor(4+3.98*sin(t*2.4))];
  const terracotta=sin(t*5)<.23,roof=terracotta?'#a0553e':'#ada28c';
  // Sloping tile roofs, flat roof decks and rendered party walls.
  for(const [a,b] of [[[L,front],[R,front]],[[R,front],[R,back]],[[R,back],[L,back]],[[L,back],[L,front]]])
    f.quad([a[0],0,a[1]],[a[0],y,a[1]],[b[0],y,b[1]],[b[0],0,b[1]],stucco,.14);
  const h=terracotta?y+w*.21:y+1;
  for(const s of [-1,1]){
    const e=x+s*(w/2+1);
    f.quad([e,y,front-2],[x,h,front-2],[x,h,back+1],[e,y,back+1],s<0?roof:terracotta?'#c07252':'#b7b19a',.19);
  }
  f.tri([L,y,front],[x,h,front],[R,y,front],stucco,.14);
  f.tri([L,y,back],[R,y,back],[x,h,back],stucco,.14);
  function strip(a,b,bottom,top,offset,c,em){
    const v=front-offset;
    f.quad([a,bottom,v],[a,top,v],[b,top,v],[b,bottom,v],c,em);
  }
  strip(L,R,y-3,y,.51,'#f5d5a9',.3);
  const stories=Math.min(3,1+Math.floor(y/47));
  for(let k=0;k<stories;k++){
    const eave=y-k*23-5;
    for(const s of [-1,1]){
      const left=x+w*(s*.225-.11),right=left+.22*w;
      const lit=sin(t*3+k*4+s)>.05;
      strip(left-1,right+1,eave-14,eave,.53,'#31514e',.06);
      strip(left+1,right-1,eave-12,eave-1,.86,lit?'#ffd892':'#527875',lit?.76:.18);
    }
  }
  if(!terracotta){
    // Projecting balcony, open rail and a roof-top water cistern.
    const d=front-5;
    f.quad([L,y-22,front],[R,y-22,front],[R,y-22,d],[L,y-22,d],'#ebd2ac');
    strip(L,R,y-23,y-20,5,'#e2c5a0',.35);
    strip(L,R,y-16,y-15,5,'#345752',.2);
    for(let i=0;i<=3;i++)strip(L+(w-1)*i/3,L+(w-1)*i/3+1,y-21,y-15,5.1,'#365a58',.22);
    if(cos(t*3.9)>.1)f.cone(x+w*.2,h-.8,z,5.8,7,'#396c79',6,5.4);
  }
}
function bairro(f,w,d,h,seed){
  const height=(u,v)=>h*Math.max(0,1-u*u-v*v)*(.73+.11*sin(u*6+seed)+.13*cos(7*v+4*u));
  const point=(i,j)=>{
    const u=i/11,v=j/6;
    return [u*w,height(u,v),v*d];
  };
  for(let i=-11;i<11;i++)for(let j=-6;j<6;j++){
    const a=point(i,j),b=point(i+1,j),c=point(i+1,j+1),e=point(i,j+1);
    if(a[1]+b[1]+c[1]+e[1]>0)f.quad(a,e,c,b,(i+j)%3?'#155446':'#1a6450',.11);
  }
  for(let i=-8;i<=8;i++)for(let j=-4;j<=0;j++){
    const t=i*17+13*j+seed,u=i*.106+.023*sin(t)+.018*cos(j*4),v=j*.174-.09+.026*cos(5*t);
    if(u*u+v*v>.94||cos(t*1.78)>.96)continue;
    const y=height(u,v)+32+18*cos(2.7*t);
    casa(f,u*w,y,v*d,(.083+.012*cos(t))*w,(.14+.015*sin(t))*d,t);
  }
}

export function rioHills(mesh){
  bairro(frame(mesh,{x:2450,z:1770}),526,345,213,11);
  bairro(frame(mesh,{x:7640,z:1710,angle:Math.PI*1.5}),545,374,295,8);
}
