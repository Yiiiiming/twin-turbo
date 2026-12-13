// World-space night lighting shares the same lamp/shadow atlas format as Beijing.
// A separate district ID lets the two violet cities keep different skylines.
import { TRACK, trackPoint } from './engine.js';
import { frame, details } from './london-west-end.js';
import { pane } from './night-streets.js';

export const DISTRICTS = Object.freeze({
  london:   {id:1,fog:[.165,.138,.277],trim:'#c9a7ff',key:'#8be1ff'},
  shanghai: {id:2,fog:[.096,.191,.282],trim:'#93eaff',key:'#dee9ff'},
  rio:      {id:3,fog:[.047,.219,.217],trim:'#82ffca',key:'#ffda64'},
  austin:   {id:4,fog:[.247,.135,.145],trim:'#ff8a3d',key:'#ffe092'},
  paris:    {id:5,fog:[.218,.142,.285],trim:'#cca4ff',key:'#ffcc7e'},
});

export function cityFixtures(lamps){
  if(!DISTRICTS[TRACK.theme])return null;
  const lights=[];
  for(const {s,angle,lens:{position:[x,,z]}} of lamps){
    lights.push({kind:'street',x,z,angle});
    for(const side of [-1,1]){
      const p=trackPoint(s+64,side*(TRACK.roadWidth*.5+9));
      lights.push({kind:'silk',x:p.x,z:p.y,angle:p.angle});
    }
  }
  return lights;
}
export function districtPlots(plots){
  return plots.map(item=>({...item,angle:item.angle+(item.side<0?Math.PI:0)}));
}

// Facing the grid, local -Z points upstream. Keep the original checkerboard
// below the crest and the whole span above the overhead clearance plane.
export function addNightGantry(mesh,start,half){
  const city=TRACK.theme,{trim,key}=DISTRICTS[city];
  const f=frame(mesh,{x:start.x,z:start.y,angle:start.angle-Math.PI/2,elevation:start.elevation});
  const ink='#192139',metal='#6c7998';
  const bar=(x,y,w,h,color,g=.7)=>pane(f,x,y,-10.6,w,h,color,g);
  const link=(a,b,w,c,g=.76,z=-11.5)=>{
    const dx=b[0]-a[0],dy=b[1]-a[1],k=w*.5/Math.hypot(dx,dy);
    const p=(q,d)=>[q[0]+d*k*dy,q[1]-d*k*dx,z];
    f.quad(p(a,1),p(b,1),p(b,-1),p(a,-1),c,g);
  };
  details(mesh,()=>{
    for(const s of [-1,1]){
      f.box(0,120,0,2*half+10,3,18,ink);
      f.box(s*half,67,-6.4,12,106,1.4,ink);
      for(const v of [-4,4])pane(f,s*half+v,67,-7.4,1.35,104,trim,.94);
      for(let j=0;j<6;j++)pane(f,s*half,99+3*j,-7.7,4.5,1.4,key,.83);
      f.box(s*half,137,0,14,4,18,metal);
      for(const y of [16,114,135])f.box(s*half,y,0,14,2,15,trim,.88);
    }
    bar(0,121,2*half+6,1.6,key);
    bar(0,135,2*half+4,2,trim);
    for(let i=-5;i<=5;i++)bar(i*11,127,6,1.3,key,.75);
    if(city==='austin'){
      for(let i=0;i<6;i++)bar(0,138+i*2.7,2*half,1,trim,.45);
      for(let i=0;i<10;i++){
        const tip=j=>{const t=j*Math.PI/5,r=j%2?8:20;return [r*Math.sin(t),147+r*Math.cos(t),-12.5];};
        f.tri([0,147,-12.5],tip(i),tip(i+1),i%2?key:'#ff762b',.89);
      }
    }else if(city==='rio'){
      for(let i=0;i<19;i++){
        const t=i*Math.PI/18,p=r=>[Math.cos(t)*r*1.38,137+r*Math.sin(t)];
        link(p(10),p(i%2?20:26),2.5,i%2?trim:key);
      }
      for(let i=0;i<20;i++){
        const p=j=>[13*Math.cos(j*Math.PI/20),137+13*Math.sin(j*Math.PI/20),-11];
        f.tri([0,137,-11],p(i),p(i+1),key,.93);
      }
    }else if(city==='shanghai'){
      for(const s of [-1,1])for(let j=0;j<4;j++){
        const q=j*3.6;
        link([s*75,137+q],[s*28,137+q],1.9,j===0?key:trim);
        link([s*28,137+q],[s*10,146+q],1.9,trim);
        link([s*9,145+q],[0,139+q],1.5,key);
      }
    }else{
      for(const s of [-1,1]){
        for(let j=0;j<2;j++)for(let i=0;i<24;i++){
          const p=k=>{const u=k/24;
            if(city==='london')return [s*(10+65*u),137+18*u*u+5*j];
            const a=u*Math.PI*2.28,r=12-10*u;
            return [s*(23+30*j+r*Math.cos(a)),148+r*Math.sin(a)];
          };
          link(p(i),p(i+1),1.55,j?trim:key);
        }
        if(city==='london'){
          f.box(s*half,151,0,4,25,5,metal);
          for(let x=20;x<=70;x+=10)bar(s*x,137+8*((x-10)/65)**2,1.5,5+16*((x-10)/65)**2,trim);
        }
        link([0,135],[s*9,146],2.7,key);link([s*9,146],[0,161],2.7,key);
      }
    }
  });
}

export const CITY_SKY_GLSL = /* glsl */ `
uniform float uDistrict;
vec3 districtSky(vec3 curtains,vec2 uv){
  vec2 p=(uv*2.-1.)*vec2(uAspect,1.)*uBeijingLens.y;
  float pitch=uBeijingLens.x,yaw=uBeijingLens.z;
  vec2 face=vec2(cos(yaw),sin(yaw));
  vec2 horizontal=face*(cos(pitch)-p.y*sin(pitch))+vec2(-face.y,face.x)*p.x;
  vec3 dir=normalize(vec3(horizontal.x,sin(pitch)+p.y*cos(pitch),horizontal.y));
  float a=atan(dir.z,dir.x),h=dir.y;
  bool bund=uDistrict==2.,rio=uDistrict==3.,texas=uDistrict==4.,paris=uDistrict==5.;
  vec3 sunset=bund?vec3(.63,.74,.96):rio?vec3(.97,.674,.46):texas?vec3(1.,.486,.183):
                paris?vec3(1.,.555,.51):vec3(.66,.49,.95);
  vec3 haze=bund?vec3(.122,.325,.53):rio?vec3(.045,.39,.378):
            texas?vec3(.463,.163,.178):paris?vec3(.38,.171,.412):vec3(.236,.159,.438);
  vec3 sky=mix(sunset,haze,smoothstep(-.052,.151,h));
  sky=mix(sky,vec3(.034,.048,.16),smoothstep(.03,.356,h));
  sky=mix(sky,vec3(.009,.019,.062),smoothstep(.25,.76,h));
  sky+=curtains*vec3(.61,.61,.74)*smoothstep(.01,.145,h);
  vec3 disc=normalize(vec3(cos(1.79*uDistrict),texas?.145:.226,sin(1.79*uDistrict)));
  float d=length(dir-disc);
  vec3 sun=texas?vec3(1.,.77,.43):mix(sunset,vec3(1.),.83);
  sky+=sun*(.046/(.081+14.*d*d)+.12*exp(-6.*d));
  sky=mix(sky,sun,1.-smoothstep(.037,.039,d));
  float drift=h-.016*sin(4.*a+.3)-.008*cos(22.*a);
  float veil=(1.-smoothstep(.0,.024,abs(drift-.122)))+.67*(1.-smoothstep(.0,.009,abs(drift-.158)));
  sky=mix(sky,sunset,veil*(.122+.106*cos(13.*a)));
  // Distant granite domes, Texas hill country or a layered city skyline.
  float wave=.028*sin(7.*a)+.014*cos(19.*a)+.006*sin(43.*a)+.003*sin(91.*a);
  float ridge=.017+wave*.44;
  if(rio){
    ridge=.035+.112*pow(.5+.5*sin(6.*a),2.)+wave*.73;
  }else if(texas){
    ridge=.031+wave;
  }else{
    float b=(a+3.141593)*38.197186;
    float r=sin(17.37*floor(b))*.5+.5;
    float height=.016+.039*r*r+.011*cos(7.*a);
    float top=abs(fract(b)-.5);
    ridge+=height*(bund?1.16:.61)*(1.-.28*smoothstep(.32,.36,top));
  }
  sky=mix(sky,mix(haze,sunset,.22),.68*(1.-smoothstep(.045,.049,h-ridge*.92)));
  sky=mix(sky,haze*.67+vec3(.021,.05,.063),1.-smoothstep(.003,.006,h-ridge));
  // Below the horizon the silhouettes gradually merge with the scene fog.
  vec3 horizon=bund?vec3(.096,.191,.282):rio?vec3(.047,.219,.217):texas?vec3(.247,.135,.145):
               paris?vec3(.218,.142,.285):vec3(.165,.138,.277);
  sky=mix(horizon,sky,smoothstep(-.135,.032,h));
  return mix(sky,curtains,uMagic);
}
`;

export const CITY_SCENE_GLSL = /* glsl */ `
uniform float uDistrict;
vec3 districtScene(vec3 current,vec3 raw,vec3 normal,float mode,float glow,float range){
  if(uHologramLine>.5) return current*.59+uAccent*.076;
  if(mode>4.5 && mode<5.5)return current;
  bool bund=uDistrict==2.,rio=uDistrict==3.,texas=uDistrict==4.,paris=uDistrict==5.;
  vec3 warm=bund?vec3(.86,.88,1.):rio?vec3(1.,.82,.48):vec3(1.,.652,.317);
  vec3 n=faceforward(normal,vPosition-uEye,normal);
  vec3 eye=normalize(uEye-vPosition);
  float grazing=1.-clamp(dot(n,eye),0.,1.);
  float rim=grazing*grazing*grazing;
  float local=1.-smoothstep(120.,675.,range);
  float h=vPosition.y;
  vec2 uv=(vPosition.xz+512.)/8192.;
  vec4 light=texture2D(uBeijingLight,uv);
  vec3 pools=uAccent*.46*light.g+warm*.32*light.b+uRimLight*.245*light.a;
  if(mode>3.5&&mode<4.5){
      if(raw.g>.66||raw.r<.115||n.y<.6)return current;
      float across=abs((glow-.5)/.375);
      if(raw.r>.8)return current+light.b*warm*.086;
      vec2 dir=(vPosition.xz-uEye.xz)/max(1.,range);
      vec4 echo=texture2D(uBeijingLight,uv+dir*.0065);
      float inlay=1.-smoothstep(.004,.015,abs(across-.862));
      vec3 wash=pools*(.17+.45*smoothstep(.44,1.,across)+.14*grazing);
      wash+=grazing*(warm*.09*echo.b+uAccent*.175*echo.g+vec3(.034,.044,.073));
      return current+wash+local*inlay*(warm*.31+uAccent*.21);
  }
  if(mode>1.5&&mode<2.5){
    vec2 p=vPosition.xz;
    if(bund)p=mat2(-.5,.866025,-.866025,-.5)*p;
    float ripple=.6*sin(p.y*.43+p.x*.027)+.24*cos(p.y*.87-p.x*.044);
    float stroke=.5+.5*sin(p.x*.029+.7*ripple);
    float streak=pow(stroke,9.)*(.6+.4*sin(p.x*.061));
    vec3 dark=mix(vec3(.023,.047,.112),uAccent*.24,.52);
    vec3 lake=dark+uAccent*.113*rim+uRimLight*.054*(.5+.5*ripple);
    lake+=mix(warm,uAccent,.5+.5*sin(.016*p.x))*streak*(.25+.18*ripple);
    return lake+warm*max(0.,glow-.27)*.84;
  }
  if(mode>.5&&mode<1.5){
    vec2 tile=vPosition.xz/(bund?vec2(42.,21.):vec2(28.,14.));
    tile.x+=.5*mod(floor(tile.y),2.);
    vec2 joint=min(fract(tile),1.-fract(tile))*vec2(2.,1.);
    float line=1.-smoothstep(.006,.06,min(joint.x,joint.y));
    float path=smoothstep(.2,.47,h);
    vec3 paving=mix(vec3(.072,.077,.125),vec3(.14,.14,.192),path);
    paving+=uAccent*(.079+path*.055)+warm*.016*sin(dot(floor(tile),vec2(3.68,2.13)))*local;
    if(rio&&path>.2)paving+=raw*.23;
    return (paving+pools*.83)*(1.-local*.33*line)*(1.-.78*light.r);
  }
  bool prop=mode>2.5&&mode<3.5;
  bool street=mode>5.5;
  if(prop&&glow>.59&&raw.r>.97&&raw.b>.5)return current;
  float key=max(0.,dot(n,normalize(vec3(-.65,.75,-.43))));
  float back=max(0.,dot(n,normalize(vec3(.7,.22,.59))));
  float up=max(0.,n.y);
  float foot=1.-smoothstep(0.,102.,h);
  vec3 fill=vec3(.421,.452,.552)+vec3(.47,.395,.298)*key+vec3(.129,.178,.215)*up+uAccent*.25*back;
  vec3 surface=raw*fill*(1.-.44*(1.-smoothstep(0.,18.,h)));
  surface+=(pools*.92+warm*.085)*foot*(raw+.075);
  if(street)surface=surface*.69+current*.24+uAccent*(.043+.113*rim);
  if(prop&&raw.g>raw.r&&raw.b<raw.g&&glow<.01)surface*=.75;
  float glass=smoothstep(.06,.17,raw.b-raw.r)*smoothstep(.04,.105,raw.g-raw.r);
  vec3 ref=reflect(-eye,n);
  float sheen=pow(max(0.,dot(ref,normalize(vec3(.31,.21,-.72)))),8.);
  surface+=glass*(uRimLight*(.067+.102*sin(h*.039)+.22*rim)+warm*.29*sheen);
  // Curved observation decks and curtain walls pick up horizontal room bands.
  if(bund&&h>92.&&glass>.03&&mode<.5){
    float stripe=1.-smoothstep(.05,.17,abs(fract(h*.09)-.5));
    surface+=vec3(.21,.36,.45)*stripe*glass*(1.-smoothstep(700.,2350.,range));
  }
  surface+=vec3(.088,.078,.095)*rim*(.62+.41*up);
  // Fine, world-anchored stone and brick courses. Suppress relief on
  // glass, lettering, painted metal and grazing/distant surfaces.
  if((street||mode<.5)&&abs(n.y)<.2&&glow<.24){
    float masonry=smoothstep(.29,.56,raw.r)*(1.-smoothstep(.08,.24,raw.g-raw.r));
    float brick=street?1.-smoothstep(.08,.2,raw.g-raw.r+.24):.0;
    vec2 cell=mix(vec2(15.,7.5),vec2(8.,3.8),brick);
    float tangent=dot(vPosition.xz,vec2(n.z,-n.x));
    vec2 tile=vec2(tangent,h)/cell;
    tile.x+=.5*mod(floor(tile.y),2.);
    vec2 edge=min(fract(tile),1.-fract(tile))*vec2(2.,1.);
    float joint=1.-smoothstep(.008,.07,min(edge.x,edge.y));
    float variation=.023*sin(dot(floor(tile),vec2(1.96,3.71)));
    float close=local*masonry*(1.-.9*grazing)*(1.-glass);
    surface*=1.+close*(variation-.196*joint);
    surface+=warm*.031*close*(1.-smoothstep(.013,.074,abs(fract(tile.y)-.095)));
  }
  vec3 lit=mix(surface,raw*(1.16+.18*glow),glow);
  return mix(lit,current,uMagic);
}
`;
