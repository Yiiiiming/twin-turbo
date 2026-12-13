import { frame } from './london-west-end.js';
import { rioShoreBoundary } from './rio-layout.js';
import { TRACK } from './engine.js';

const {sin,cos}=Math,TAU=Math.PI*2;
const jade='#27ac8e',gold='#ffbf64',canvas='#ffeacc';
const colors=['#e27759','#e8b853','#2ba18f','#d8524e','#3aa0af'];

// Sway the whole trunk first, then grow alternating drooping pinnate fronds
// from its last ring. Each frond has a raised midrib catching the sea light.
function coconut(f,x,z,h,phase){
  const stem=(t,a)=>{
    const r=(.031-.013*t)*h;
    return [x+cos(phase)*h*.19*t*(1.55-t*.55)+cos(a)*r,1+t*h,z+sin(phase)*h*.078*t+r*sin(a)];
  };
  for(let k=0;k<3;k++)for(let i=0;i<5;i++){
    const a=i*TAU/5,b=(i+1)*TAU/5;
    f.quad(stem(k/3,a),stem((k+1)/3,a),stem((k+1)/3,b),stem(k/3,b),k%2?'#815c42':'#946f50',.14);
  }
  const [cx,cy,cz]=stem(1,0);
  for(let i=0;i<11;i++){
    const a=i*2.4+phase,up=i%3,reach=(.42-.07*up)*h;
    const leaf=(t,side)=>{
      const w=(.005+.049*sin(t*Math.PI))*h*side;
      return [cx+reach*cos(a)*t-w*sin(a),cy+h*t*(.29+.11*up-.48*t)-Math.abs(w)*.55,cz+reach*sin(a)*t+w*cos(a)];
    };
    for(let j=0;j<3;j++){
      const t=j/3,u=(j+1)/3;
      f.quad(leaf(t,-1),leaf(u,-1),leaf(u,0),leaf(t,0),['#1c6d54','#25815b','#43a674'][up],.19);
      f.quad(leaf(t,0),leaf(u,0),leaf(u,1),leaf(t,1),['#124c45','#17684a','#279564'][up],.14);
    }
  }
}

function parasol(f,x,z,c){
  f.cone(x,1,z,.64,19,'#b88658',6,.64);
  const p=(a,r,y)=>[x+r*cos(a),y,z+r*sin(a)];
  for(let k=0;k<12;k++){
    const a=k*TAU/12,b=(k+1)*TAU/12,color=k%2?canvas:c;
    f.tri([x,21,z],p(b,13,15),p(a,13,15),color,.26);
    f.tri(p(a,13,15),p(b,13,15),p((a+b)*.5,13,12.6),color,.28);
  }
  for(const dx of [-6,6]){
    f.quad([x+dx-3,2.8,z-1],[x+dx-3,2.8,z+13],[x+dx+3,2.8,z+13],[x+dx+3,2.8,z-1],canvas);
    f.quad([x+dx-3,2.8,z+1],[x+dx-3,7,z-4],[x+dx+3,7,z-4],[x+dx+3,2.8,z+1],c,.33);
  }
}

function sloop(f,x,z,s,c){
  const v=(u,h,d=0)=>[x+u*s,h*s,z+d*s];
  for(const side of [-1,1]){
    const q=side*8;
    f.quad(v(-23,0,q*.62),v(-27,9,q),v(26,9,q),v(19,0,q*.62),'#e1dfbe',.29);
    f.tri(v(26,9,q),v(35,9),v(19,0,q*.62),c,.34);
    f.quad(v(-27,7,q),v(-27,10,q),v(26,10,q),v(26,7,q),jade,.58);
    f.tri(v(0,69),v(0,17),v(13*side,18,5),canvas,.32);
    f.tri(v(0,69),v(13*side,18,5),v(24*side,19),c,.41);
    f.tri(v(0,69),v(24*side,19),v(8*side,58),canvas,.38);
  }
  f.box(x,9*s,z,53*s,1.3*s,16*s,canvas);
  f.box(x,13*s,z,20*s,7*s,11*s,'#254757');
  f.box(x,41*s,z,1.2*s,64*s,1.2*s,'#e6dfc5');
  f.tri(v(0,73),v(-12,70),v(0,67),gold,.9);
  for(let j=0;j<6;j++){
    const d=-10-j*4,w=28-j*3;
    f.quad(v(-w,.65,d),v(-w*.3,.65,d+1.4),v(w,.65,d+1.6),v(w*.73,.65,d),j%2?jade:canvas,.37);
  }
}

function promenade(f){
  // The curved black and cream Portuguese paving on Avenida Atlântica is
  // one continuous ribbon with shared segment edges.
  const stride=14;
  const promenadePoint=(x,k)=>{
    const wave=4.9*sin(x/19)+1.1*sin(x/9.5+.8);
    return [x,1.4,-12+k*7.8+(k===0||k===5?0:wave)];
  };
  for(let x=1380;x<6250;x+=stride)for(let k=0;k<5;k++){
    f.quad(promenadePoint(x,k),promenadePoint(x,k+1),promenadePoint(x+stride,k+1),promenadePoint(x+stride,k),k%2?'#162c32':'#dcd3b7',.18);
  }
  // Sand and three shallow swash lines taper into the ocean. They float
  // slightly above waterStart to prevent z-fighting at chase distance.
  const edge=(x,offset,y)=>[x,y,112+sin(x/166)*19+cos(x/71)*8+offset];
  for(let x=0;x<TRACK.width;x+=49){
    const b=x+49;
    f.quad([x,1,-30],edge(x,0,1),edge(b,0,1),[b,1,-30],'#c39969',.21);
    f.quad(edge(x,0,1),edge(x,16,.85),edge(b,16,.85),edge(b,0,1),'#a78266',.18);
    f.quad(edge(x,16,.85),edge(x,48,.73),edge(b,48,.73),edge(b,16,.85),'#258886',.36);
    f.quad(edge(x,48,.73),edge(x,57,.67),edge(b,57,.67),edge(b,48,.73),'#8de8d9',.49);
    if(sin(x/74)>.05)f.quad(edge(x,87,.63),edge(x,91,.62),edge(b,91,.62),edge(b,87,.63),'#aae8d4',.51);
  }
}

export function addRioShore(mesh){
  const f=frame(mesh,{x:0,z:rioShoreBoundary()});
  promenade(f);
  for(let i=0;i<23;i++){
    const x=1570+i*201+42*cos(5*i);
    coconut(f,x,30,84+16*sin(4*i),i*.87);
    if(i%3===1)coconut(f,x+36,33,63+11*sin(i),i+.71);
    if(i%3!==0){
      parasol(f,x+72,56,colors[i%5]);
      parasol(f,x+104,59,colors[(i+2)%5]);
    }
  }
  for(let i=0;i<15;i++)sloop(f,800+i*411+105*cos(i),300+420*(1+sin(i*12.9)),1.4+.62*sin(i*3.6),colors[i%5]);
}

