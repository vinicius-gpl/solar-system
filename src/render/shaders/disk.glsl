// Accretion disk: sheared filament texture, thin-disk flux, observed colour and opacity.

// One octave of the sheared noise: radial cells per unit of log r, angular cells around the circle, seed.
struct NoiseGrid {
  float density;
  float cells;
  float seed;
};

// A point of the disk as one ray sees it.
struct DiskPoint {
  float r;
  float angle;
  float shift;     // g = ν_observed / ν_emitted
  float graze;     // |sine| of the grazing angle with the plane
  float footprint; // the pixel's size in log r (from the Jacobi field)
};

// One row of the angular grid: P cells around the circle, seamless at ±π.
float ringRow(float row, float y, float cells) {
  float j = floor(y);
  float g = y - j;
  g = g * g * (3.0 - 2.0 * g);
  return mix(hash12(vec2(row, mod(j, cells))), hash12(vec2(row, mod(j + 1.0, cells))), g);
}

// Value noise on (log r, angle). Every radial row of the grid is a thin ring of gas that turns rigidly at
// its own Keplerian rate (ω ∝ r^-1.5): rings slide past each other like real shear, yet the pattern never
// winds up, so it needs no reset and no cross-fade.
float shearNoise(float lr, float ang, NoiseGrid grid) {
  float x = lr * grid.density;
  float i = floor(x);
  float f = x - i;
  f = f * f * (3.0 - 2.0 * f);
  float y = ang * grid.cells / TAU;
  float a = ringRow(i + grid.seed, y - fract(uSpin * exp(-1.5 * i / grid.density)) * grid.cells, grid.cells);
  float b = ringRow(i + 1.0 + grid.seed, y - fract(uSpin * exp(-1.5 * (i + 1.0) / grid.density)) * grid.cells, grid.cells);
  return mix(a, b, f);
}

// fpl = the pixel's footprint in log r at the disk point (from the Jacobi field).
// Returns (filament density, large clumps).
vec2 diskTexture(float r, float ang, float fpl) {
  float lr = log(r);
  // Two warp layers bend the filaments: sheared streaks near the hole, turbulent wisps further out.
  float turbulence = 0.5 + 0.9 * smoothstep(3.5, 10.0, r);
  float warpA = shearNoise(lr, ang, NoiseGrid(4.0, 3.0, 91.0)) - 0.5;
  float warpB = (shearNoise(lr, ang, NoiseGrid(11.0, 7.0, 53.0)) - 0.5) * visible(fpl * 11.0);
  lr += (0.1 * warpA + 0.045 * warpB) * turbulence;
  ang += (0.75 * warpA + 0.4 * warpB) * turbulence;

  // Ridged octaves: each one turns into thin bright threads.
  float sum = 0.0;
  float total = 0.0;
  float amp = 1.0;
  float density = 12.0;
  float cells = 8.0;
  for (int o = 0; o < 4; o++) {
    float ridge = 1.0 - abs(2.0 * shearNoise(lr, ang, NoiseGrid(density, cells, float(o) * 37.0)) - 1.0);
    sum += amp * mix(0.4, ridge * ridge * ridge, visible(fpl * density));
    total += amp;
    amp *= 0.6;
    density *= 2.3;
    cells *= 2.0;
  }
  sum /= total;

  // Fine radial grain: the grooves between neighbouring rings.
  float grain = mix(0.5, noise1(lr * 55.0), visible(fpl * 55.0)) * 0.6
              + mix(0.5, noise1(lr * 150.0 + 7.0), visible(fpl * 150.0)) * 0.4;
  float clumps = shearNoise(lr, ang, NoiseGrid(2.5, 3.0, 17.0));
  return vec2(sum * (0.7 + 0.6 * grain) * (0.25 + 1.5 * clumps * clumps), clumps);
}

// Observed temperature (0..~1.5) -> dark gold, gold, warm white, white.
vec3 palette(float t) {
  vec3 c = mix(GOLD * 0.3, GOLD, smoothstep(0.0, 0.3, t));
  c = mix(c, WARM, smoothstep(0.25, 0.65, t));
  return mix(c, HOT, smoothstep(0.6, 1.1, t));
}

// Thin-disk flux (simplified Novikov-Thorne): F ∝ r⁻³ (1 - sqrt(r_in / r)), zero at the inner edge and
// peaking at r ≈ 4.08 rs. Normalized so the peak is 1.
float diskFlux(float r) {
  return max(pow(r, -3.0) * (1.0 - sqrt(RIN / r)) / 0.0021, 0.0);
}

// Premultiplied colour + opacity of the disk at one point.
vec4 shadeDisk(DiskPoint point) {
  vec2 tex = diskTexture(point.r, point.angle, point.footprint);
  float aa = point.footprint * point.r + 0.01;
  float inner = smoothstep(RIN - aa, RIN + 0.3 + aa, point.r);
  // A ragged outer rim: the clumps reach in and out.
  float outer = 1.0 - smoothstep(ROUT * 0.35, ROUT, point.r * (0.8 + 0.45 * tex.y));
  float density = smoothstep(0.05, 0.75, tex.x);
  float flux = diskFlux(point.r);

  // Temperature ∝ F^¼, seen multiplied by g; bolometric intensity ∝ g⁴.
  float temp = 0.78 * pow(flux, 0.25) * point.shift;
  float intensity = (0.15 + flux) * (0.06 + 2.0 * density * density) * pow(point.shift, 4.0) * 1.6;
  float tau = inner * outer * (0.25 + 1.9 * density) / max(point.graze, 0.05);
  float alpha = 1.0 - exp(-tau);
  return vec4(palette(temp) * intensity * alpha, alpha);
}

// Frequency shift g = ν_observed / ν_emitted for gas on a circular orbit at radius r, seen along the
// tracing direction t (the real photon travels along -t). Local speed β = sqrt(M / (r - 2M)), M = 1/2,
// times the gravitational shift between the gas and the camera.
float diskShift(vec3 radial, float r, vec3 t, float cameraDistance) {
  vec3 orbitDir = normalize(vec3(-radial.z, 0.0, radial.x));
  float beta = sqrt(0.5 / (r - 1.0)) * DOPPLER;
  float doppler = sqrt(1.0 - beta * beta) / (1.0 + beta * dot(orbitDir, t));
  return doppler * sqrt(1.0 - 1.0 / r) / sqrt(1.0 - 1.0 / cameraDistance);
}
