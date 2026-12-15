#version 300 es
precision highp float;

// Schwarzschild black hole in geometric units: rs = 2GM/c² = 1.
//
// Every pixel traces its photon backwards from the camera inside the photon's own orbital plane (every
// Schwarzschild geodesic is planar). With u = 1/r and φ the angle in that plane, the Binet equation
//   u'' = (3/2) u² - u
// is integrated with RK4 together with the Jacobi field j = ∂u/∂α (α = the ray's angle from the hole's
// direction). The Jacobi field tells how much the lens stretches the image there: it filters the disk
// texture so it never shimmers.

uniform vec2 uResolution;
uniform float uTime;
uniform float uSpin;   // accumulated turns of the gas at r = 1 (each ring turns at uSpin · r^-1.5)
uniform float uFocal;
uniform vec3 uCamPos;
uniform mat3 uCamRot;
uniform vec4 uPlanets[8]; // xyz = position, w = radius
uniform vec3 uColors[8];
uniform vec3 uRingNormal;
uniform int uRingPlanet;

out vec4 outColor;

#define PI 3.14159265
#define TAU 6.28318531

const float RIN = 3.0;             // ISCO: innermost stable circular orbit = 3 rs
const float ROUT = 14.0;
const float U_ESCAPE = 1.0 / 95.0; // past the planets the remaining bending is added analytically
const int MAX_STEPS = 240;
const float DOPPLER = 1.0;         // 0 turns Doppler off (a symmetric disk, as in the film)

// Palette in linear light: gold in the cool parts, warm white, white where it is hottest.
const vec3 GOLD = vec3(0.672, 0.356, 0.048);
const vec3 WARM = vec3(0.830, 0.776, 0.672);
const vec3 HOT = vec3(1.0);
const vec3 VOID = vec3(0.0157);

const int FATE_NONE = 0;
const int FATE_ESCAPED = 1;
const int FATE_HORIZON = 2;
const int FATE_PLANET = 3;
