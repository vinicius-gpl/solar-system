// Entry point: trace the pixel's ray, add the photon ring and the lensed sky, then grade the image.

// Rays that ran out of steps: trust the analytic fate. Impact parameter b < 3√3/2 rs on the way in falls.
int resolveFate(Trace trace, OrbitalPlane plane) {
  if (trace.fate != FATE_NONE) return trace.fate;
  float u0 = 1.0 / plane.distance;
  float w0 = u0 * plane.cosA / plane.sinA;
  bool captured = w0 > 0.0 && w0 * w0 + u0 * u0 * (1.0 - u0) > 4.0 / 27.0;
  return captured || trace.state.y >= 0.0 ? FATE_HORIZON : FATE_ESCAPED;
}

// The critical curve b = 3√3/2 seen from distance D sits at sin α_c = sqrt(6.75 / (1 + 6.75 / D³)) / D.
float criticalAngle(float distance) {
  return asin(sqrt(6.75 / (1.0 + 6.75 / (distance * distance * distance))) / distance);
}

// Analytic photon ring: thin and bright, drawn behind the near side of the disk.
vec3 photonRing(OrbitalPlane plane, float pix, float beaming) {
  float alphaC = criticalAngle(plane.distance);
  float pxAngle = pix * plane.cosA * plane.cosA;                 // dα per pixel (gnomonic projection)
  float xr = (atan(plane.sinA, plane.cosA) - alphaC) / pxAngle;  // px from the critical curve (+ outside)
  float shadowPx = alphaC / pxAngle;
  float core = exp(-0.5 * xr * xr / (xr < 0.0 ? 0.25 : 1.2));
  float glow = xr > 0.0 ? 0.1 * exp(-xr / (0.04 * shadowPx)) + 0.04 * exp(-xr / (0.3 * shadowPx)) : 0.0;
  return (HOT * core * 1.3 + mix(WARM, HOT, 0.5) * glow) * clamp(beaming * beaming, 0.2, 2.2);
}

// Where the ray goes at infinity: the straight line through the last point plus the weak bending still
// ahead. Computed for every pixel, outside any branch, so dFdx/dFdy are valid on it.
vec3 skyDirection(Trace trace, OrbitalPlane plane) {
  vec4 s = trace.state;
  float uq = s.x * s.x + s.y * s.y;
  float impact = inversesqrt(max(uq, 1e-12));
  float ub = min(s.x * impact, 1.0);
  float phiInf = trace.phi + atan(s.x, -s.y) + (1.0 - sqrt(1.0 - ub * ub)) / impact;
  return cos(phiInf) * plane.e1 + sin(phiInf) * plane.e2;
}

// Highlights bleached to a warm white, exposure, vignette, ACES, gamma, void floor, film grain and a
// triangular dither against banding.
vec3 grade(vec3 col, vec2 uv) {
  float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
  col = mix(col, luma * vec3(1.0, 0.97, 0.9), smoothstep(0.35, 3.5, luma) * 0.6);
  col *= 1.25 * (1.0 - 0.42 * smoothstep(0.3, 1.1, length(uv)));
  col = VOID + (1.0 - VOID) * pow(aces(col), vec3(1.0 / 2.2));
  float n1 = hash12(gl_FragCoord.xy + fract(uTime * 0.61) * 341.0);
  float n2 = hash12(gl_FragCoord.yx * 1.31 + fract(uTime * 0.37) * 197.0 + 13.0);
  float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
  return col + (n1 - 0.5) * 0.06 * l * (1.0 - l) + (n1 + n2 - 1.0) / 255.0;
}

void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * uResolution) / uResolution.y;
  float pix = 1.0 / (uFocal * uResolution.y); // radians per pixel at the centre of the screen
  OrbitalPlane plane = orbitalPlane(normalize(uCamRot * vec3(uv, uFocal)));

  // The side of the disk moving toward the camera (approximate Doppler for the ring and the corona).
  vec3 approach = normalize(cross(vec3(0.0, 1.0, 0.0), plane.e1) + 1e-6);
  float beaming = 1.0 + 0.55 * DOPPLER * dot(plane.e2, approach);

  Trace trace = traceRay(plane, pix, beaming);
  int fate = resolveFate(trace, plane);
  vec3 col = trace.color + trace.ringTransmittance * photonRing(plane, pix, beaming);

  vec3 dirInf = skyDirection(trace, plane);
  mat2x3 jacobian = mat2x3(dFdx(dirInf), dFdy(dirInf));
  float starFade = 0.15 + 0.85 * smoothstep(1.0, 1.8, atan(plane.sinA, plane.cosA) / criticalAngle(plane.distance));
  if (fate == FATE_ESCAPED) col += trace.transmittance * sky(dirInf, jacobian, starFade);

  outColor = vec4(grade(col, uv), 1.0);
}
