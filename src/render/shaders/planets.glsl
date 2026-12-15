// Planets: spheres hit by the chord of each march step, lit by the disk at the centre, and Saturn's ring.

// Parameter (0..1) along a→b of the first hit on sphere s, or -1.
float segmentSphere(vec3 a, vec3 b, vec4 s) {
  vec3 d = b - a;
  float len = length(d);
  d /= len;
  vec3 oc = a - s.xyz;
  float bb = dot(oc, d);
  float c = dot(oc, oc) - s.w * s.w;
  float disc = bb * bb - c;
  if (disc < 0.0) return -1.0;
  float t = -bb - sqrt(disc);
  if (t < 0.0 || t > len) return -1.0;
  return t / len;
}

// Index of the nearest planet hit along a→b (or -1); writes its parameter in tHit (2.0 when none).
int nearestPlanet(vec3 a, vec3 b, out float tHit) {
  tHit = 2.0;
  int planet = -1;
  float chord = length(b - a);
  for (int k = 0; k < 8; k++) {
    vec4 s = uPlanets[k];
    if (length(0.5 * (a + b) - s.xyz) > 0.5 * chord + s.w) continue;
    float t = segmentSphere(a, b, s);
    if (t >= 0.0 && t < tHit) {
      tHit = t;
      planet = k;
    }
  }
  return planet;
}

// Lit by the disk at the centre; a faint rim of disk glow keeps the night side from vanishing into the sky.
vec3 shadePlanet(int k, vec3 hit, vec3 viewDir) {
  vec3 c = uPlanets[k].xyz;
  vec3 n = normalize(hit - c);
  float diff = max(dot(n, normalize(-c)), 0.0);
  float bands = 0.8 + 0.2 * sin(n.y * 18.0 + fbm(n * 3.0 + float(k)) * 4.0);
  float rim = pow(1.0 - abs(dot(n, viewDir)), 3.0) * 0.12;
  return uColors[k] * bands * (0.015 + diff * 0.9) + WARM * rim;
}

// Saturn's ring in its own equatorial plane: premultiplied colour + opacity where a→b crosses it.
vec4 planetRing(vec3 a, vec3 b, float tHit) {
  vec4 ring = uPlanets[uRingPlanet];
  float da = dot(a - ring.xyz, uRingNormal);
  float db = dot(b - ring.xyz, uRingNormal);
  if (da * db >= 0.0) return vec4(0.0);
  float t = da / (da - db);
  float dist = length(mix(a, b, t) - ring.xyz) / ring.w;
  if (t >= tHit || dist < 1.35 || dist > 2.3) return vec4(0.0);
  float alpha = 0.55 * (0.6 + 0.4 * sin(dist * 40.0)) * smoothstep(2.3, 2.1, dist);
  float lit = max(dot(uRingNormal, normalize(-ring.xyz)), 0.0) * 0.5 + 0.1;
  return vec4(vec3(0.85, 0.78, 0.6) * lit * alpha, alpha);
}
