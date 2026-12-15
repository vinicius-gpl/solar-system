// Sky: stars (lensed through the screen-space Jacobian), the Milky Way and one distant galaxy.

// One star layer: grid cells per cube face, a seed, and the chance that a cell holds a star.
struct StarLayer {
  float cells;
  float seed;
  float chance;
};

const vec3 STAR_GOLD = vec3(1.0, 0.84, 0.58);
const vec3 STAR_WARM = vec3(1.0, 0.93, 0.84);
const vec3 STAR_WHITE = vec3(1.0);
const vec3 STAR_COOL = vec3(0.9, 0.94, 1.0);

// One-hot mask of the dominant axis of a (ties go to x, then y): picks the cube face without branching.
vec3 dominantAxis(vec3 a) {
  float isX = step(a.y, a.x) * step(a.z, a.x);
  float isY = (1.0 - isX) * step(a.z, a.y);
  return vec3(isX, isY, 1.0 - isX - isY);
}

// The star of the cube-face cell that holds direction d, and that cell's random key. Projected on the cube,
// the dominant coordinate is exactly ±1, so the 3D cell index already tells the six faces apart.
vec3 starInCell(vec3 d, StarLayer layer, out vec3 key) {
  vec3 axis = dominantAxis(abs(d));
  vec3 onCube = d / dot(abs(d), axis);
  vec3 cell = floor((onCube * 0.5 + 0.5) * layer.cells);
  key = cell + layer.seed * 31.0;
  // Kept away from the cell edge (0.2..0.8): no star is ever cut in half.
  vec3 jitter = vec3(hash13(key + 1.7), hash13(key + 4.3), hash13(key + 8.9));
  vec3 star = (cell + 0.2 + 0.6 * jitter) / layer.cells * 2.0 - 1.0;
  return normalize(mix(star, sign(onCube), axis));
}

// Colour temperature: a few gold and warm stars, most white, a few faintly cool.
vec3 starTint(float tint) {
  vec3 color = mix(STAR_GOLD, STAR_WARM, step(0.08, tint));
  color = mix(color, STAR_WHITE, step(0.25, tint));
  return mix(color, STAR_COOL, step(0.9, tint));
}

// jacobian = how much the sky direction changes from one pixel to the next, per screen axis (lens and
// perspective together). A star's offset on the sky is taken to pixels by the inverse of that Jacobian:
// far from the hole it is a round dot; near the ring, where the lens stretches, it becomes an arc.
vec3 starLayer(vec3 d, StarLayer layer, mat2x3 jacobian) {
  vec3 key;
  vec3 star = starInCell(d, layer, key);
  if (hash13(key) > layer.chance) return vec3(0.0);

  // Least squares: offset ≈ jacobian · pixels.
  mat2 normal = transpose(jacobian) * jacobian;
  if (determinant(normal) < 1e-14) return vec3(0.0);
  vec2 px = inverse(normal) * (transpose(jacobian) * (star - d));

  float bright = hash13(key + 7.1);
  float size = 0.6 + 0.45 * bright * bright;
  // Power-law magnitudes: many faint stars, very few bright ones.
  float flux = 0.1 + 1.4 * pow(bright, 7.0) + 5.0 * pow(bright, 40.0);
  return starTint(hash13(key + 9.9)) * flux * exp(-0.5 * dot(px, px) / (size * size));
}

// A tilted Milky Way: one continuous band with star clouds, a golden core and dust lanes.
vec3 milkyWay(vec3 d) {
  vec3 pole = normalize(vec3(-0.42, 0.85, 0.32));
  vec3 center = normalize(vec3(-0.6, 0.0, -0.8) - dot(vec3(-0.6, 0.0, -0.8), pole) * pole);
  float b = asin(clamp(dot(d, pole), -1.0, 1.0));
  float l = atan(dot(d, cross(pole, center)), dot(d, center));
  if (abs(b) > 0.6) return vec3(0.0);

  float core = exp(-l * l / 0.6);
  vec3 q = d * 3.0;
  float bend = 0.035 * (noise3(q * 0.6 + 17.0) - 0.5);
  float width = 0.065 + 0.06 * core;
  float z = (b - bend) / width;
  float disc = exp(-z * z);
  float clouds = smoothstep(0.32, 0.8, fbm(vec3(q.x, q.y * 2.5, q.z) * 1.4 + 2.0));
  float fine = fbm(q * 9.0 + 5.0);
  float bulge = exp(-l * l / 0.07 - b * b / 0.012);
  float light = disc * (0.12 + 1.2 * clouds * clouds) * (0.5 + 0.9 * fine * fine) + exp(-z * z * 0.12) * 0.03 * (0.4 + core);
  light += bulge * (0.5 + 0.5 * clouds);

  // Dust: one dark rift wandering along the middle of the band, thin filaments beside it.
  float rz = (b - bend - 0.006 - 0.02 * (noise3(q * 1.3 + 4.0) - 0.5)) / (width * 0.22);
  float rift = exp(-rz * rz) * smoothstep(0.3, 0.6, fbm(q * 1.2 + 11.0));
  float lane = 1.0 - abs(2.0 * fbm(vec3(q.x, q.y * 6.0, q.z) * 2.0 + 13.0) - 1.0);
  float tau = 2.2 * rift + 1.4 * disc * smoothstep(0.82, 0.97, lane);

  vec3 starlight = mix(vec3(0.8, 0.86, 1.0), vec3(1.0, 0.94, 0.84), clamp(0.3 + 0.9 * core, 0.0, 1.0));
  starlight = mix(starlight, vec3(1.0, 0.8, 0.52), clamp(1.4 * bulge, 0.0, 1.0));
  vec3 col = light * starlight * exp(-tau * vec3(1.0, 1.1, 1.25));
  float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
  return col * smoothstep(0.01, 0.05, luma) * 0.12;
}

// pixel = local angular size of a pixel: the nucleus keeps at least ~1 px and the same flux at any zoom.
vec3 galaxy(vec3 d, float pixel) {
  vec3 center = normalize(vec3(0.55, 0.32, -0.77));
  if (dot(d, center) < 0.995) return vec3(0.0);
  vec3 tx = normalize(cross(center, vec3(0.0, 1.0, 0.0)));
  vec3 ty = cross(tx, center);
  vec2 uv = rot(vec2(dot(d, tx), dot(d, ty)) / 0.035, 0.5);
  uv.y /= 0.4;
  float rad = length(uv) + 1e-4;
  float arms = 0.5 + 0.5 * cos(2.0 * (atan(uv.y, uv.x) - 3.4 * log(rad)));
  float body = exp(-rad / 0.32) * (0.3 + 1.8 * pow(arms, 3.0)) * smoothstep(1.2, 0.7, rad);
  float bulge = exp(-dot(uv, uv) / 0.02);
  float sigma = max(0.0006, 0.7 * pixel);
  vec3 o = d - center;
  float nucleus = exp(-0.5 * dot(o, o) / (sigma * sigma)) * (0.0006 * 0.0006) / (sigma * sigma);
  return vec3(0.94, 0.93, 0.91) * body * 0.025 + vec3(1.0, 0.86, 0.66) * bulge * 0.05 + vec3(1.0, 0.93, 0.82) * nucleus * 3.0;
}

// starFade < 1 near the ring: the lens multiplies the stars there and they turn into noise.
vec3 sky(vec3 d, mat2x3 jacobian, float starFade) {
  vec3 band = milkyWay(d);
  vec3 col = starLayer(d, StarLayer(34.0, 1.0, 0.16), jacobian);
  col += starLayer(d, StarLayer(86.0, 5.0, 0.12), jacobian) * 0.5;
  // Inside the band, a dust of faint 1 px stars: the Milky Way "resolved".
  float inBand = smoothstep(0.0, 0.3, dot(band, vec3(10.0)));
  if (inBand > 0.01) col += starLayer(d, StarLayer(210.0, 9.0, 0.25), jacobian) * 0.15 * inBand;
  float pixel = sqrt(length(cross(jacobian[0], jacobian[1])));
  return col * 0.8 * starFade + band + galaxy(d, pixel);
}
