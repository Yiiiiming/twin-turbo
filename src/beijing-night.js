// Lighting in the city plane. A single static RGBA lookup supplies the same
// pools of light to the street, road, rooftops and both players' cameras.
// Channels are contact shade, vermilion, warm white and ice blue, respectively.
const SIZE = 1024, SCALE = 8, MARGIN = 512;
export function beijingLightField(plots, monuments, fixtures) {
  const pixels = new Uint8Array(SIZE * SIZE * 4);
  function pool(channel, x, z, width, depth, intensity, yaw = 0) {
    const c = Math.cos(yaw), s = Math.sin(yaw);
    const radius = Math.ceil(Math.max(width, depth) / SCALE);
    const u = (x + MARGIN) / SCALE - .5, v = (z + MARGIN) / SCALE - .5;
    const x0 = Math.max(0, Math.floor(u) - radius), x1 = Math.min(SIZE - 1, Math.ceil(u) + radius);
    const z0 = Math.max(0, Math.floor(v) - radius), z1 = Math.min(SIZE - 1, Math.ceil(v) + radius);
    for (let j = z0; j <= z1; j++) for (let i = x0; i <= x1; i++) {
      const a = ((i-u)*c + (j-v)*s) * SCALE/width;
      const b = ((j-v)*c - (i-u)*s) * SCALE/depth;
      const t = 1 - a*a - b*b;
      if (t <= 0) continue;
      const k = (j*SIZE+i)*4 + channel;
      pixels[k] = Math.max(pixels[k], Math.round(255*intensity*t*t));
    }
  }
  for (const {x,z,width,depth,angle,kind} of plots) {
    const garden = kind === 'beijing-garden-tree';
    pool(0,x,z,width*.78+14,depth*.86+16,garden?.82:1,angle);
    if (!garden) {
      const reach = depth*.5+7;
      pool(2,x+Math.sin(angle)*reach,z-Math.cos(angle)*reach,width*.65,45,.52,angle);
    }
  }
  for (const {x,z,angle,radius,kind,side} of monuments) {
    if (kind === 'beijing-birds-nest') continue;
    const glass = /water-cube|china-zun|cctv|ncpa|planetarium|capital-museum/.test(kind);
    const flipped = side<0 && ['palace-gate','beijing-paifang'].includes(kind);
    const yaw = flipped ? angle+Math.PI : angle;
    pool(0,x,z,radius*1.35,radius,1,yaw);
    for (const flank of [-1,1]) {
      const dx = flank * radius * .65, dz = radius * .52;
      pool(glass?3:2,x+dx*Math.cos(yaw)+dz*Math.sin(yaw),
        z+dx*Math.sin(yaw)-dz*Math.cos(yaw),radius*.91,radius*.85,.91,yaw);
    }
  }
  for (const {x,z,angle,kind} of fixtures) {
    if (kind === 'silk') {
      pool(1,x,z,52,47,.99,angle);
      pool(2,x,z,29,25,.75,angle);
    } else if (kind === 'stadium') {
      pool(3,x,z,130,185,.96,angle);
    } else {
      pool(2,x,z,72,105,.74,angle);
      pool(3,x,z,51,57,.43,angle);
    }
  }
  return {pixels, size:SIZE};
}

export function uploadBeijingLighting(gl, plots, monuments, fixtures) {
  const {pixels,size} = beijingLightField(plots,monuments,fixtures);
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,size,size,0,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
  for (const wrap of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])
    gl.texParameteri(gl.TEXTURE_2D,wrap,gl.CLAMP_TO_EDGE);
  for (const filter of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])
    gl.texParameteri(gl.TEXTURE_2D,filter,gl.LINEAR);
  return texture;
}

// Reconstruct a world-space ray from the actual camera lens. The moon stays
// fixed against the distant ridges through the fly-in, turns and boost zoom.
export const BEIJING_SKY_GLSL = /* glsl */ `
uniform vec3 uBeijingLens;
vec3 beijingSky(vec3 curtains, vec2 uv) {
  vec2 p = (uv*2.-1.) * vec2(uAspect,1.) * uBeijingLens.y;
  float pitch = uBeijingLens.x, yaw = uBeijingLens.z;
  vec2 front = vec2(cos(yaw), sin(yaw));
  vec2 horiz = front*(cos(pitch)-p.y*sin(pitch))+vec2(-front.y,front.x)*p.x;
  vec3 dir = normalize(vec3(horiz.x,sin(pitch)+p.y*cos(pitch),horiz.y));
  float h = dir.y;
  float a = atan(dir.z,dir.x);
  vec3 sky = mix(vec3(.86,.275,.232),vec3(.305,.12,.26),smoothstep(-.13,.115,h));
  sky = mix(sky,vec3(.036,.06,.17),smoothstep(.04,.315,h));
  sky = mix(sky,vec3(.008,.018,.075),smoothstep(.22,.65,h));
  sky += curtains*vec3(.63,.49,.72)*smoothstep(.015,.15,h);
  vec3 moon = normalize(vec3(-.48,.196,-1.));
  float d = length(dir-moon);
  sky += vec3(1.,.59,.27)*(.034/(.047+14.*d*d)+.2*exp(-6.*d));
  sky = mix(sky,vec3(1.,.964,.804),1.-smoothstep(.037,.039,d));
  float w = h-.025*sin(6.*a+.7)-.008*sin(14.*a);
  float veil = .52+.37*sin(11.*a)+.11*cos(37.*a);
  float wisps = (1.-smoothstep(.0,.045,abs(w-.116)))*.13 + (1.-smoothstep(.001,.008,abs(w-.14)))*.21;
  sky = mix(sky,vec3(1.,.58,.39),wisps*veil);
  float m = .028*sin(7.*a)+.013*cos(17.*a)+.007*sin(41.*a)+.003*sin(93.*a);
  float distant = 1.-smoothstep(.075,.079,h-m-.02*sin(9.*a));
  float nearHills = 1.-smoothstep(.033,.037,h+m*.48-.018*cos(12.*a));
  sky = mix(sky,vec3(.34,.16,.25),distant*.88);
  return mix(sky,vec3(.165,.109,.196),nearHills);
}
`;

export const BEIJING_SCENE_GLSL = /* glsl */ `
uniform sampler2D uBeijingLight;
vec3 beijingScene(vec3 current, vec3 raw, vec3 normal, float mode, float glow, float range) {
  if (uHologramLine>.5) return current*.71+vec3(.105,.018,.012);
  if (mode>4.5 && mode<5.5) return current;
  vec3 n = faceforward(normal,vPosition-uEye,normal);
  vec3 eye = normalize(uEye-vPosition);
  vec4 light = texture2D(uBeijingLight,(vPosition.xz+${MARGIN}.0)/${SIZE*SCALE}.0);
  vec3 pools = vec3(.525,.06,.019)*light.g+vec3(.237,.142,.069)*light.b+vec3(.075,.167,.31)*light.a;
  float h = vPosition.y;
  float near = 1.-smoothstep(125.,650.,range);
  if (mode>3.5 && mode<4.5) {
    if (raw.g>.66 || raw.r<.115 || n.y<.6) return current;
    float across = abs((glow-.5)/.375);
    float edge = smoothstep(.54,.96,across);
    if (raw.r>.8) return current*vec3(1.,.77,.72) + vec3(.18,.051,.007)*light.b;
    float stadium = smoothstep(.41,.49,raw.r);
    float grazing = 1.-abs(dot(eye,n));
    // Elongate lamp reflections towards the viewer rather than painting
    // round hot spots in the direction of travel. The lamp map is static.
    vec2 along = (vPosition.xz-uEye.xz) / max(1.,range);
    vec4 glint = texture2D(uBeijingLight,(vPosition.xz+along*51.+${MARGIN}.0)/${SIZE*SCALE}.0);
    vec3 color = current + pools*(.24+.54*edge+.15*grazing);
    color += (vec3(.089,.045,.022)*glint.b+vec3(.20,.016,.014)*glint.g)*grazing;
    color += light.b*light.b*vec3(.11,.069,.042)*(.9+.1*cos(across*30.));
    color += vec3(.033,.042,.081)*grazing + vec3(.045,.012,.026)*stadium;
    // A hairline brass inlay inside the white racing edge.
    float fillet = 1.-smoothstep(.005,.021,abs(across-.867));
    return color + near*fillet*vec3(.52,.226,.055)*(1.-stadium);
  }
  if (mode>.5 && mode<1.5) {
    vec2 paving = vPosition.xz / vec2(32.,16.);
    paving.x += .5*mod(floor(paving.y),2.);
    vec2 joint = min(fract(paving),1.-fract(paving))*vec2(2.,1.);
    float grout = 1.-smoothstep(.002,.062,min(joint.x,joint.y));
    vec3 slab = mix(vec3(.118,.106,.178),vec3(.21,.186,.242),step(.24,h));
    slab += .008*sin(dot(floor(paving),vec2(1.79,4.31)))*near;
    vec3 city = (slab+pools*.86)*(1.-near*.36*grout);
    return city*(1.-.73*light.r);
  }
  // Suite glazing belongs to the stadium concourse. A single curtain
  // wall carries the window pattern, avoiding a second coplanar sheet.
  if (mode<.5 && abs(glow-.417)<.0004 && raw.g<.18 && h>=94. && h<=136.) {
    float along = dot(vPosition.xz,vec2(n.z,-n.x));
    float pane = smoothstep(.07,.145,abs(sin(along*.172)));
    float slot = smoothstep(100.,102.,h)*(1.-smoothstep(122.,124.,h));
    float bar = 1.-smoothstep(.25,1.22,abs(h-115.));
    float roofShadow = smoothstep(123.,135.,h);
    vec3 window = mix(vec3(.15,.116,.19),vec3(.87,.47,.22),.5+.38*cos(floor(along*.054)*3.));
    vec3 wall = mix(raw*.85,vec3(.225,.082,.13),roofShadow);
    return mix(wall,window,slot*pane*(1.-bar)*(.38+.62*near));
  }
  bool neighborhood = mode>5.5;
  bool furniture = mode>2.5 && mode<3.5;
  // Keep the original glow for arrowheads, timing and safety equipment.
  if (furniture && glow>.59 && glow<.81 && raw.r>.97 && raw.b>.5) return current;
  float up = max(0.,n.y);
  float rim = pow(1.-clamp(dot(eye,n),0.,1.),3.);
  float key = max(dot(n,vec3(-.51,.697,-.50)),0.);
  float bounce = max(dot(n,vec3(.77,.26,.58)),0.);
  vec3 fill = vec3(.50,.48,.565) + vec3(.46,.39,.28)*key
    + vec3(.138,.177,.235)*up + vec3(.21,.078,.063)*bounce;
  float ground = 1.-smoothstep(0.,110.,h);
  vec3 surface = raw*fill*(1.-.47*(1.-smoothstep(.1,21.,h)));
  surface += ground*pools*(raw+.08)*.82;
  if (neighborhood) {
    surface *= vec3(.64,.56,.70);
    float wall = 1.-smoothstep(.18,.56,up);
    surface += current * vec3(.33,.18,.19) * wall;
    surface += vec3(.15,.017,.035)*(.46+rim*.76+ground*.63);
  }
  if (furniture && glow<.01 && raw.g>raw.r && raw.b>raw.g)
    surface = mix(surface,vec3(.055,.055,.117),.63);
  float glass = smoothstep(.057,.17,raw.b-raw.r)*smoothstep(.035,.10,raw.g-raw.r);
  vec3 reflected = reflect(-eye,n);
  if (furniture && raw.g>raw.r && raw.r<.36 && glow<.05) {
    // Cool wooded folds down the slopes at the foot of the wall.
    float ridge = smoothstep(32.,122.,h);
    float fold = sin(vPosition.x*.038+vPosition.z*.031+sin(h*.048));
    surface = mix(surface,raw*vec3(.44,.50,.61)*(.85+.15*fold)+vec3(.028,.014,.041),ridge);
    glass *= .12;
  }
  float stripe = pow(max(0.,dot(reflected,normalize(vec3(-.45,.19,-.9)))),8.);
  surface += glass*(vec3(.016,.061,.115)+vec3(.20,.28,.37)*rim+stripe*vec3(.28,.23,.16));
  surface += vec3(.085,.07,.062)*rim*(.6+.4*up);
  vec3 lit = mix(surface,raw*(1.12+.25*glow),glow)+raw*glow*glow*.13;
  if (neighborhood) {
    float panes = (1.-smoothstep(.01,.12,abs(glow-.42)))*near;
    float vertical = abs(sin(.44*dot(vPosition.xz,vec2(n.z,-n.x))));
    float bars = (1.-smoothstep(.055,.20,vertical));
    lit *= 1.-panes*(.21+.38*bars+.115*sin(h*.55));
  }
  if(mode<.5&&glow<.39){
    // Subtle mortar and deep eave shadow on dressed masonry. Attenuate
    // the pattern before it shrinks to a pixel in the driving camera.
    float block = smoothstep(.48,.68,raw.r)*(1.-smoothstep(.10,.22,abs(raw.r-raw.g)));
    float across = dot(vPosition.xz,vec2(n.z,-n.x));
    vec2 tile = vec2(across/12.+.5*mod(floor(h/5.),2.),h/5.);
    vec2 cuts = min(fract(tile),1.-fract(tile))*vec2(2.4,1.);
    float seam=1.-smoothstep(.008,.083,min(cuts.x,cuts.y));
    lit *= 1.-.21*block*seam*(1.-up)*near;
    float metal = smoothstep(.39,.66,raw.g)*smoothstep(.08,.24,raw.r-raw.b);
    lit += metal*stripe*vec3(.196,.119,.035);
  }
  return lit;
}
`;
