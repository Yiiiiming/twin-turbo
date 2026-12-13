// Each city's light is reflected in graphite rather than tinting the whole
// carriageway. Use the ribbon's cross-section so light follows bends, ramps
// and stacked roads independently, including the seam at the finish.
export const GT_ROAD_GLSL = /* glsl */ `
vec3 gtRoad(vec3 source, vec3 world, vec3 normal, vec3 eye, float across, vec3 accent, vec3 rimLight) {
  float lateral = abs(across);
  // Identify the existing paint before shading the road. White lane markings
  // and checker cells keep their own contrast even under a bright reflection.
  if (source.g > .68) {
    if (source.b > .94) return vec3(.96, .935, .905);  // finish
    if (source.g > .93) return mix(vec3(.83,.85,.89),rimLight,.28);   // porcelain curb
    if (source.r > .89) return vec3(.79, .605, .535);  // stadium lanes
    if (source.b > .80) return rimLight*.67+vec3(.36);    // edge light
    return vec3(.73, .69, .72);                         // centre dashes
  }
  if (source.r < .10) return vec3(.021, .020, .041);
  if (source.r > .80) {
    float bevel = 1.0 - smoothstep(.0, .12, abs(lateral - 1.025));
    return accent*(.57+.24*bevel);
  }
  if (abs(normal.y) < .5 || source.r < .16) return vec3(.086, .072, .115);

  // Bound the vector before normalizing to avoid mediump overflow on WebGL 1.
  vec3 view = eye - world;
  float extent = max(.01, max(abs(view.y), max(abs(view.x), abs(view.z))));
  view = normalize(view / extent);
  float incidence = clamp(abs(dot(normal, view)), 0.0, 1.0);
  float glancing = 1.0 - incidence;
  float nearRoad = 1.0 - smoothstep(370.0, 1100.0, extent);
  // One broad sky lobe, softened at the horizon. The highlight travels across
  // the surface with the camera instead of staying painted on the centreline.
  vec3 reflected = reflect(-view, normal);
  float lobe = dot(reflected.xz, vec2(.80, -.60));
  float sky = (.34 + .66 * lobe * lobe) * glancing * glancing;
  vec3 sheen = vec3(.085, .105, .148) * sky;
  float rail = abs(lateral - .934);
  float pool = 1.0 - smoothstep(.02, .55, rail);
  float rim = 1.0 - smoothstep(.0, .112, rail);
  vec3 spill = accent * (.144 * pool * pool + .18 * rim * rim) + rimLight * .074 * rim * rim;
  spill *= (.55 + .45 * nearRoad) * (.80 + .30 * glancing);
  if (source.r > .42) {
    // Muted rubber and a darker apron inside the stadium.
    vec3 rubber = source.g > .30 ? vec3(.115, .047, .075) : vec3(.245, .069, .090);
    return rubber + sheen * .51 + spill * .26;
  }
  if (source.g > .31) return vec3(.082, .079, .123) + sheen * .65 + spill * .61;

  // The old segmented skid strips and the asphalt intentionally share this
  // continuous finish. A soft burnished path replaces the alternating bars.
  float wear = 1.0 - smoothstep(.022, .166, abs(lateral - .36));
  vec3 graphite = mix(vec3(.076, .071, .111), vec3(.090, .078, .115), lateral);
  return (graphite + sheen) * (1.0 - .17 * wear * nearRoad) + spill;
}
`;
