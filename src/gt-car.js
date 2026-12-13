import { addGTWheels } from './gt-wheels.js';

// The body is lofted along local +X. The last component of a car vertex
// selects a finish within the existing car material, without extra draws.
const PAINT=0, GLASS=.15, CARBON=.30, RUBBER=.45, METAL=.60, LIGHT=.80;
const dark='#111927', glass='#0b1a2a', trim='#263343', alloy='#91a5b5';
const subtract=(a,b)=>a.map((v,i)=>v-b[i]);
function unitCross([x,y,z],[a,b,c],side) {
  const v=[y*c-z*b,z*a-x*c,x*b-y*a], length=Math.hypot(...v)||1;
  return v.map(n=>n*side/length);
}

// Sampled cross sections share their normals, including along the centre
// seam. Split the grid at real creases (wheel lips, sills and wing).
function loft(m,rows,side,finish,mirrorSeam=false) {
  const normals=rows.map((row,i)=>row.map((p,j)=>{
    const along=subtract(rows[Math.min(i+1,rows.length-1)][j],rows[Math.max(i-1,0)][j]);
    const across=mirrorSeam&&j===0?[0,0,side]:subtract(row[Math.min(j+1,row.length-1)],row[Math.max(j-1,0)]);
    return unitCross(across,along,side);
  }));
  for(let i=0;i<rows.length-1;i++)for(let j=0;j<rows[i].length-1;j++){
    const [color,tag]=finish(i,j);
    for(const [a,b] of [[i,j],[i+1,j],[i+1,j+1],[i,j],[i+1,j+1],[i,j+1]])
      m.vertex(rows[a][b],normals[a][b],color,tag);
  }
}

// Longitudinal keys: x, half width, centre height, shoulder height.
// Rounded corners turn each fender into the front/rear fascia.
const body=[
  [-23,13.1,12.3,12.7],[-21,14.7,13.0,13.5],[-17,15.4,13.0,14.25],
  [-14,15.5,12.9,14.55],[-10,15.0,12.6,13.95],[-6,14.1,12,12.9],
  [1,13.8,11.8,12.25],[7,14.25,11.65,12.65],[14,15.2,10.85,14.28],
  [18,15.0,10.5,13.75],[21,14.6,10.1,12.3],[24,12.8,9.0,10.4],
];
function section(x) {
  let i=0;
  while(i<body.length-2&&body[i+1][0]<x)i++;
  const a=body[Math.max(0,i-1)],b=body[i],c=body[i+1],d=body[Math.min(body.length-1,i+2)];
  const span=c[0]-b[0],t=(x-b[0])/span;
  return [1,2,3].map(k=>{
    const left=(c[k]-a[k])/(c[0]-a[0]),right=(d[k]-b[k])/(d[0]-b[0]);
    return b[k]+(c[k]-b[k])*t*t*(3-2*t)+span*t*(1-t)*((1-t)*left-t*right);
  });
}
const edgeX=(x,t)=>x+1.48*t*t*t*(Math.max(0,(-x-21)/2)-Math.max(0,(x-21)/3));
function shell(m,side,paint,simple) {
  const samples=[[-23,0],[-22,0]];
  for(const axle of [-14,14]){
    const n=simple?3:11;
    for(let i=0;i<=n;i++){
      const a=Math.PI*i/n;
      samples.push([axle-6.86*Math.cos(a),6.35+6.86*Math.sin(a)]);
    }
    if(axle<0)samples.push([-5,0],[0,0],[5,0]);
  }
  samples.push([22,0],[24,0]);
  const rows=samples.map(([x,arch])=>{
    const [w,deck,h]=section(x),bottom=arch||6.35;
    const p=(t,y)=>[edgeX(x,t),y,side*w*t];
    const points=[p(0,deck),p(.47,deck-.11),
      p(.66,Math.max(deck*.44+h*.56,arch+.1)),p(.83,h),p(.94,h-.11),
      p(.992,h-.49),p(1,bottom)];
    return simple?[points[0],points[3],points[6]]:points;
  });
  loft(m,rows,side,()=>[paint,PAINT],true);
  // The dark inner liner closes the gap between the wheel and its lip.
  for(let i=0;i<rows.length-1;i++){
    const p=rows[i].at(-1),q=rows[i+1].at(-1);
    if(samples[i][1]&&samples[i+1][1]){
      if(!simple)m.quad(p,q,[q[0],q[1],side*10],[p[0],p[1],side*10],dark,RUBBER,[0,-1,0]);
    }else{
      const low=v=>[v[0],2.2,v[2]*.95];
      m.quad(p,q,low(q),low(p),paint,PAINT,[0,-.15,side*.989]);
    }
  }
  if(simple)return;
  // Floating sill, undercut intake and the return around the door.
  const flank=(x,y,z)=>[x,y,z*side];
  const panel=(points,color,tag)=>m.quad(...points.map(p=>flank(...p)),color,tag,[0,0,side]);
  panel([[-7.05,2.1,13.7],[7,2.1,13.8],[6.3,3.55,14.1],[-6.8,4.5,14.2]],dark,CARBON);
  panel([[-6.9,3.1,14.15],[7,2.4,14.05],[6.6,2.9,14.23],[-6.8,3.75,14.26]],paint,PAINT);
  panel([[-6.85,4.4,14.45],[2.5,6.5,13.95],[-3.8,10.45,14.35],[-6.35,11.2,14.65]],dark,CARBON);
  panel([[-6.86,4.35,14.5],[3.2,6.6,14],[.9,6.75,14.05],[-6.86,5.6,14.58]],paint,PAINT);
  panel([[-5.35,10.45,14.51],[-3.9,10.2,14.48],[-5.5,5.9,14.54],[-6,5.8,14.57]],trim,METAL);
  panel([[-2,11.5,14], [.25,11.6,14],[.25,11.2,14],[-2,11.1,14]],trim,CARBON);
}

function canopy(m,side,paint,simple) {
  // Backlight, short painted roof and raked windscreen, one continuous buck.
  let keys=[[-16.8,12.55,8.8],[-14,13.95,9.4],[-10,16.15,9.55],[-7,17.85,9.55],
    [-5.4,18.52,9.48],[-3,18.92,9.42],[.7,19,9.35],[2.85,18.67,9.4],
    [4,18.25,9.5],[7,16.6,9.74],[11,13.7,9.74],[13.5,11.65,9.55],[14.5,10.3,9.35]];
  if(simple)keys=[keys[0],keys[3],keys[6],keys[8],keys[12]];
  const rows=keys.map(([x,h,w])=>{
    const floor=section(x)[1]-.53;
    const p=(t,f)=>[x,floor+(h-floor)*f,side*w*t];
    return simple?[p(0,1),p(.78,.9),p(1.13,0)]:
      [p(0,1),p(.39,.98),p(.69,.915),p(.77,.87),p(.84,.78),p(1.067,.16),p(1.12,0)];
  });
  loft(m,rows,side,(i,j)=>{
    const roof=i>=4&&i<8,window=i>=3&&i<=9;
    if((j<=2&&!roof)||(j===4&&window&&i!==4))return [glass,GLASS];
    if(j===5||j===0&&roof)return [trim,CARBON];
    return [paint,PAINT];
  },true);
  if(simple)return;
  // Aero mirrors on short cantilever arms.
  m.box(7.6,13.75,side*11.75,1.2,.62,4.4,dark,side*.22,CARBON);
  const mirror=[[6.25,1.05],[6.7,1.42],[8.3,1.31],[9,.32]].map(([x,r])=>
    Array.from({length:9},(_,i)=>[x,14.4+Math.cos(i*Math.PI/4)*r*.59,side*(14.15+Math.sin(i*Math.PI/4)*r)]));
  loft(m,mirror,side,(_,j)=>j<2||j>5?[paint,PAINT]:[dark,CARBON]);
  for(let i=0;i<8;i++)m.triangle([6.25,14.4,side*14.15],mirror[0][i],mirror[0][i+1],alloy,METAL,[-1,0,0]);
}

function fascia(m,side,paint,rear,simple) {
  const x=rear?-23:24, sign=rear?-1:1, width=section(x)[0];
  const steps=simple?[0,1]:[0,.15,.38,.64,.81,.94,1];
  const point=(t,h,offset=0)=>[edgeX(x,t)+sign*offset,h,side*width*t];
  const band=(a,b,low,high,offset,color,tag)=>{
    const at=(f,t)=>typeof f==='function'?f(t):f;
    const normal=[sign,.05,side*.33*(a+b)*.5],l=Math.hypot(...normal);
    m.quad(point(a,at(low,a),offset),point(b,at(low,b),offset),point(b,at(high,b),offset),
      point(a,at(high,a),offset),color,tag,normal.map(n=>n/l));
  };
  for(let i=0;i<steps.length-1;i++){
    const a=steps[i],b=steps[i+1];
    const h=t=>rear?11.86+.42*t:8.6+1.22*t;
    const low=t=>rear?8.7+.62*t:6.5-.95*t;
    if(simple){band(a,b,2.1,h,0,paint,PAINT);continue;}
    band(a,b,1.85,low,0,dark,CARBON);
    band(a,b,low,h,0,rear?'#180e1a':paint,rear?CARBON:PAINT);
    // Close the seam under the rolled edge of the hood and rear deck.
    band(a,b,h,t=>h(t)+(rear?.4:.25),.05,paint,PAINT);
    m.quad(point(a,h(a),.04),point(b,h(b),.04),point(b,h(b)+.58,-.48),
      point(a,h(a)+.58,-.48),paint,PAINT,[sign*.68,.733,0]);
    band(a,b,1.55,2.2,.32,trim,METAL);
    if(rear){
      // Split, tapered light guide with a narrow luminous centre.
      const line=t=>10.92+.76*t*t;
      band(a,b,t=>line(t)-.17-.7*t,t=>line(t)+.18,.14,'#ff0b34',LIGHT);
      band(a,b,t=>line(t)-.05-.2*t,t=>line(t)+.095,.18,'#ffb0a5',LIGHT);
      if(i>=2&&i<5)band(a,b,t=>9.4+.48*t,t=>9.68+.54*t,.16,'#ff1233',LIGHT);
      band(a,b,t=>8.13+.61*t,low,.12,paint,PAINT);
      if(i>=4)band(a,b,3.1,t=>8.25+.61*t,.1,paint,PAINT);
    }else{
      if(i>=2){
        band(a,b,t=>h(t)-1.85,t=>h(t)-.25,.09,dark,CARBON);
        band(a,b,t=>h(t)-.86,t=>h(t)-.36,.15,'#dbffff',LIGHT);
        if(i===4)band(a,b,t=>h(t)-1.86,t=>h(t)-1.48,.15,'#76dfff',LIGHT);
      }
      if(i===2||i===5)band(a,b,2.3,low,.03,paint,PAINT);
    }
  }
  if(simple||!rear)return;
  // Titanium collars share the centres of the two physical charge trails.
  const port=(a,r,d)=>[-22.95-d,7.2+Math.cos(a)*r,side*6+Math.sin(a)*r];
  for(let k=0;k<18;k++){
    const a=k*Math.PI/9,b=(k+1)*Math.PI/9;
    m.quad(port(a,1.74,-.95),port(b,1.74,-.95),port(b,1.59,.56),port(a,1.59,.56),
      trim,METAL,[0,Math.cos(a),Math.sin(a)]);
    m.quad(port(a,1.59,.56),port(b,1.59,.56),port(b,1.29,.53),port(a,1.29,.53),alloy,METAL,[-1,0,0]);
    m.triangle(port(a,1.29,.53),port(b,1.29,.53),port(a,0,.28),'#03050a',RUBBER,[-1,0,0]);
  }
  for(const z of [1.6,4.1,8.85,11.25]){
    const p=(x,y,t)=>[x,y,side*(z+t)];
    const rearX=edgeX(-23,z/width);
    m.quad(p(-21,1.35,0),p(rearX-1.45,1.25,0),p(rearX-.14,4.7,0),p(-21,5.4,0),dark,CARBON,[0,0,side]);
    m.quad(p(rearX-1.45,1.25,0),p(rearX-1.45,1.25,.28),p(rearX-.14,4.7,.28),p(rearX-.14,4.7,0),trim,METAL,[-1,.1,0]);
  }
  // A paired T insignia on the centre panel.
  m.box(-23.19,7.04,side*.86,.25,.36,1.44,alloy,0,METAL);
  m.box(-23.19,6.42,side*.86,.25,.91,.35,alloy,0,METAL);
}
function aerofoil(m,side,paint,simple) {
  const rows=(simple?[0,1]:[0,.27,.55,.72,.9,1]).map(t=>{
    const x=-19.9+1.55*t*t,y=17.03+.94*t*t,z=15.3*t*side;
    return [[x-2.4,y+.78,z],[x+.2,y+.05,z],[x+2.3,y,z],[x+2.5,y-.37,z],
      [x+.3,y-.59,z],[x-2.4,y+.23,z],[x-2.4,y+.78,z]];
  });
  if(simple){m.quad(rows[0][0],rows[1][0],rows[1][3],rows[0][3],trim,CARBON);return;}
  loft(m,rows,-side,(_,j)=>j===5?[paint,PAINT]:[trim,CARBON]);
  const p=(x,y,z)=>[x,y,side*z];
  m.quad(p(-19.3,12.8,6.9),p(-17.2,12.8,6.9),p(-18.8,17.1,6.9),p(-20.2,17.1,6.9),dark,CARBON,[0,0,side]);
  m.quad(p(-19.3,12.8,6.9),p(-19.3,12.8,6.33),p(-20.2,17.1,6.33),p(-20.2,17.1,6.9),trim,CARBON,[-1,0,0]);
  m.quad(p(-20.7,16.51,15.3),p(-16,17.12,15.3),p(-15.5,18.41,15.3),p(-21,19.48,15.3),dark,CARBON,[0,0,side]);
  m.quad(p(-21,19.48,15.3),p(-21,19.48,14.88),p(-15.5,18.41,14.88),p(-15.5,18.41,15.3),paint,PAINT,[.12,.99,0]);
}

export function addGT(m,color,simple=false) {
  for(const side of [-1,1]){
    shell(m,side,color,simple);
    canopy(m,side,color,simple);
    fascia(m,side,color,true,simple);
    fascia(m,side,color,false,simple);
    aerofoil(m,side,color,simple);
  }
  if(simple){
    for(const z of [-14.8,14.8])for(const x of [-14,14])for(let i=0;i<8;i++){
      const p=k=>[x+6.35*Math.cos(k*Math.PI/4),6.35+6.35*Math.sin(k*Math.PI/4),z];
      m.triangle([x,6.35,z],p(i),p(i+1),dark);
    }
  }else{
    m.box(0,2.1,0,45,.7,21,dark,0,CARBON);
    addGTWheels(m);
  }
  return m;
}

// An analytic night environment: broad illuminated sky, city canopies and
// a warm horizon. Specular bands sweep the panels with the car's orientation.
export const GT_GLSL = /* glsl */ `
vec3 gtFinish(vec3 source, vec3 n, vec3 view, float finish, vec3 accent) {
  if (finish > .7) return source;
  float facing = clamp(dot(view,n),0.,1.);
  float fresnel = pow(1.-facing,3.);
  float top = smoothstep(-.23,.94,n.y);
  float light = max(0.,dot(n,vec3(-.491,.79,.366)));
  float shade = .25 + .33*top + .29*light;
  if (finish > .39 && finish < .53)
    return source * (.34 + .42*top + .41*light) + vec3(.06,.071,.105)*fresnel;
  vec3 r=reflect(-view,n);
  float horizon = r.y - .12*r.x*r.z;
  float white = 1. - smoothstep(.01,.17,abs(horizon-.37-.15*r.x));
  float sky = smoothstep(.12,.81,horizon);
  float red = 1.-smoothstep(.02,.24,abs(horizon+.052));
  float glint = pow(max(0.,dot(r,vec3(-.611,.742,.274))),24.);
  vec3 env = vec3(.036,.053,.102) + vec3(.27,.38,.57)*sky
    + vec3(.84,.91,1.)*(.84*white+glint)
    + accent*.78*red*(.56+.44*r.z*r.z);
  if(finish < .08) {
    vec3 lacquer = mix(vec3(.0,.86,.93),vec3(1.,.39,.082),step(source.b,source.r));
    if(source.g<.3)return source*(.8+.3*light);
    float gloss=pow(max(0.,1.-abs(horizon-.73-.15*r.z)),18.);
    return lacquer * shade + env*(.29+.47*fresnel) + source*(.095+.27*fresnel)+vec3(.5,.73,.81)*gloss*.75;
  }
  if (finish < .22) return source*.44 + env*(.38+.5*fresnel) + vec3(.05,.11,.15)*smoothstep(.31,.9,r.y);
  if (finish < .39) return source*shade + env*(.113+.25*fresnel);
  return source*(.34+.54*light+.33*top) + env*.48;
}
`;
