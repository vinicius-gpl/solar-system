// The photon's path: its orbital plane, the RK4 march and what it meets on the way (corona, disk, planets).

// The ray's orbital plane: e1 points from the hole to the camera, e2 completes the plane.
struct OrbitalPlane {
  vec3 e1;
  vec3 e2;
  float distance; // camera distance D
  float cosA;     // cos α, α = angle between the ray and the hole's direction
  float sinA;
};

// One RK4 step of the march: the state before and after, and the step in φ.
struct Segment {
  vec4 from;
  vec4 to;
  float step;
};

// Where the ray crosses the disk plane inside a segment: the angle and the fraction of the step.
struct Crossing {
  float phi;
  float fraction;
};

// Everything gathered front to back along one ray.
struct Trace {
  vec3 color;
  float transmittance;
  float ringTransmittance; // transmittance at periapsis: where the photon ring lives (-1 = not yet)
  int fate;
  vec4 state;              // (u, du/dφ, j, dj/dφ) at the end of the march
  float phi;
};

OrbitalPlane orbitalPlane(vec3 dir) {
  OrbitalPlane plane;
  plane.distance = length(uCamPos);
  plane.e1 = uCamPos / plane.distance;
  plane.cosA = -dot(dir, plane.e1);
  vec3 perp = dir + plane.cosA * plane.e1;
  float sinA = length(perp);
  vec3 fallback = normalize(cross(plane.e1, abs(plane.e1.y) < 0.9 ? vec3(0, 1, 0) : vec3(1, 0, 0)));
  plane.e2 = sinA > 1e-6 ? perp / sinA : fallback;
  plane.sinA = max(sinA, 1e-4);
  return plane;
}

// Binet with its Jacobi field: u'' = 1.5u² - u and j'' = (3u - 1) j.
vec4 binet(vec4 s) {
  return vec4(s.y, s.x * (1.5 * s.x - 1.0), s.w, (3.0 * s.x - 1.0) * s.z);
}

vec4 rk4(vec4 s, float step) {
  vec4 k1 = binet(s);
  vec4 k2 = binet(s + 0.5 * step * k1);
  vec4 k3 = binet(s + 0.5 * step * k2);
  vec4 k4 = binet(s + step * k3);
  return s + step / 6.0 * (k1 + 2.0 * (k2 + k3) + k4);
}

vec3 planePoint(OrbitalPlane plane, float phi, float u) {
  return (cos(phi) * plane.e1 + sin(phi) * plane.e2) / max(u, 1e-4);
}

// Corona: a Gaussian luminous sheet around the disk, integrated analytically in y along the segment
// (no sampling, so no banding however long the step).
vec3 corona(vec3 a, vec3 b, float beaming) {
  if (a.y * b.y >= 0.0 && min(abs(a.y), abs(b.y)) >= 2.5) return vec3(0.0);
  vec3 mid = 0.5 * (a + b);
  float rho = length(mid.xz);
  float k = 0.70710678 / (0.14 + 0.06 * rho);
  float dy = b.y - a.y;
  float avg = abs(dy) * k > 0.02 ? (erfApprox(b.y * k) - erfApprox(a.y * k)) / (dy * k) * 0.8862 : exp(-mid.y * mid.y * k * k);
  float profile = smoothstep(RIN * 0.8, RIN * 1.15, rho) * pow(RIN / max(rho, RIN), 3.2) * (1.0 - smoothstep(6.0, ROUT, rho));
  return mix(WARM, HOT, 0.4) * 0.22 * beaming * profile * avg * length(b - a);
}

// u at fraction f of a segment, by cubic Hermite on (u, du/dφ) at both ends.
float hermiteU(Segment segment, float f) {
  float f2 = f * f;
  float f3 = f2 * f;
  return (2.0 * f3 - 3.0 * f2 + 1.0) * segment.from.x + (f3 - 2.0 * f2 + f) * segment.step * segment.from.y
       + (3.0 * f2 - 2.0 * f3) * segment.to.x + (f3 - f2) * segment.step * segment.to.y;
}

// The disk where the ray crosses y = 0 inside a segment: u by cubic Hermite, exact angle.
// Returns premultiplied colour + opacity.
vec4 diskCrossing(OrbitalPlane plane, Segment segment, Crossing crossing, float pix) {
  float uc = hermiteU(segment, crossing.fraction);
  if (uc <= 1.0 / ROUT || uc >= 1.0 / (RIN * 0.9)) return vec4(0.0);

  float rc = 1.0 / uc;
  float wc = mix(segment.from.y, segment.to.y, crossing.fraction);
  float jc = mix(segment.from.z, segment.to.z, crossing.fraction);
  float cp = cos(crossing.phi);
  float sp = sin(crossing.phi);
  vec3 radial = cp * plane.e1 + sp * plane.e2;
  vec3 t = normalize(-wc * radial + uc * (-sp * plane.e1 + cp * plane.e2)); // tracing direction there
  float g = diskShift(radial, rc, t, plane.distance);
  // Pixel footprint in log r: in-plane part from the Jacobi field, out-of-plane part from tilting the
  // orbital plane (seen at a grazing angle it grows a lot, which filters the texture).
  float graze = max(abs(t.y), 0.05);
  float inPlane = abs(jc) / uc;
  float outOfPlane = length(radial * rc - uCamPos) / (rc * graze);
  float footprint = pix * sqrt(inPlane * inPlane + outOfPlane * outOfPlane) + 1e-4;
  return shadeDisk(DiskPoint(rc, atan(radial.z, radial.x), g, graze, footprint));
}

void composite(inout Trace trace, vec4 layer) {
  trace.color += trace.transmittance * layer.rgb;
  trace.transmittance *= 1.0 - layer.a;
}

Trace traceRay(OrbitalPlane plane, float pix, float beaming) {
  float u0 = 1.0 / plane.distance;
  // Initial state: u = 1/D, du/dφ = u·cot α; j = 0, dj/dφ = -u / sin² α.
  vec4 start = vec4(u0, u0 * plane.cosA / plane.sinA, 0.0, -u0 / (plane.sinA * plane.sinA));
  Trace trace = Trace(vec3(0.0), 1.0, -1.0, FATE_NONE, start, 0.0);
  // The ray crosses the disk plane when cos φ e1.y + sin φ e2.y = 0, every π.
  float phiCross = mod(atan(-plane.e1.y, plane.e2.y), PI);
  if (phiCross < 1e-4) phiCross += PI;
  vec3 a = uCamPos;

  for (int i = 0; i < MAX_STEPS; i++) {
    vec4 s = trace.state;
    // Adaptive step: ~10% of r of path, at most 0.1 rad of orbit.
    float step = min(0.1, 0.1 * s.x * inversesqrt(s.x * s.x + s.y * s.y));
    vec4 n = rk4(s, step);
    float phiN = trace.phi + step;
    vec3 b = planePoint(plane, phiN, n.x);

    float tHit;
    int planet = nearestPlanet(a, b, tHit);
    trace.color += trace.transmittance * corona(a, b, beaming);
    if (trace.ringTransmittance < 0.0 && s.y > 0.0 && n.y <= 0.0) trace.ringTransmittance = trace.transmittance;
    if (phiCross <= phiN) {
      float f = (phiCross - trace.phi) / step;
      if (f < tHit) composite(trace, diskCrossing(plane, Segment(s, n, step), Crossing(phiCross, f), pix));
      phiCross += PI;
    }
    composite(trace, planetRing(a, b, tHit));
    if (planet >= 0) {
      composite(trace, vec4(shadePlanet(planet, mix(a, b, tHit), normalize(b - a)), 1.0));
      trace.fate = FATE_PLANET;
      break;
    }

    trace.state = n;
    trace.phi = phiN;
    a = b;
    if (n.x >= 1.0) {
      trace.fate = FATE_HORIZON;
      break;
    }
    if (n.y < 0.0 && n.x < U_ESCAPE) {
      trace.fate = FATE_ESCAPED;
      break;
    }
  }
  if (trace.ringTransmittance < 0.0) trace.ringTransmittance = trace.transmittance;
  return trace;
}
