// The contact card's scene: a black hole's event horizon. The night sky bends around it into a
// thin ring, and light orbits it, faster the closer it is. Distances are CSS px from the top left.

import { SCENE_GLSL } from './scene-glsl'

export const EVENT_HORIZON_FRAGMENT = `#version 300 es
precision highp float;

uniform vec2  uResolution; // drawing buffer, px
uniform float uPixel;      // drawing buffer px per CSS px
uniform float uTime;
uniform float uOpen;       // 0 to 1, on load
uniform vec3  uRing;       // x, y, radius
uniform float uReach;      // how far the sky shows before the words
uniform vec3  uInk;
uniform vec3  uDeep;
uniform vec3  uShade;
uniform vec3  uViolet;
uniform vec3  uBrand;
uniform vec3  uCool;
uniform vec3  uLight;
out vec4 fragColor;

${SCENE_GLSL}

float fbm(vec2 p) {
  return (noise(p) * 0.5 + noise(p * 2.03 + 17.1) * 0.25 + noise(p * 4.1 + 51.0) * 0.125) / 0.875;
}

vec3 stars(vec2 s, float cell, float density, float stretch) {
  vec2 id = floor(s / cell);
  float seed = hash(id + cell);
  if (seed > density) return vec3(0.0);
  float big = hash(id + 11.7);
  vec2 at = (id + 0.2 + 0.6 * vec2(hash(id + 7.3), hash(id + 3.1))) * cell;
  float twinkle = 0.7 + 0.3 * sin(uTime * (0.3 + big * 0.6) + seed * 900.0);
  return mix(uBrand, uLight, big) * smoothstep((0.8 + big * 0.7) * stretch, 0.0, length(s - at)) * twinkle * (0.2 + 0.8 * big * big);
}

// The orbiting light: streaks along the circle. Each radius turns at its own
// speed, which would wind them up for good, so two copies take turns: one
// fades out and starts over while the other shows.
float orbit(vec2 dir, float t) {
  float speed = 0.50 / pow(max(t, 0.6), 1.5);
  float v = 0.0;
  for (int i = 0; i < 2; i++) {
    float phase = fract(uTime / 14.0 + float(i) * 0.5);
    float a = (phase - 0.5) * 14.0 * (speed - 0.36) + uTime * 0.36 + float(i) * 2.4;
    vec2 q = mat2(cos(a), -sin(a), sin(a), cos(a)) * dir;
    v += (noise(q * 2.2 + t * 21.0) * 0.6 + noise(q * 5.0 - t * 47.0 + 9.0) * 0.4) * (1.0 - abs(phase * 2.0 - 1.0));
  }
  return v;
}

// The sky behind it: a band of dust and stars, level with the ring
vec3 sky(vec2 s, float stretch) {
  vec2 q = s / uRing.z;
  float cloud = fbm(q * vec2(1.7, 3.1) + 5.0);
  float band = exp(-pow(q.y * 1.5 + (cloud - 0.5) * 0.9, 2.0));
  float dust = fbm(q * vec2(3.6, 7.5) + 20.0);
  vec3 c = mix(uDeep * 0.30, mix(uShade, uViolet, 0.55) * 0.62, band * cloud);
  c *= 1.0 - 0.62 * smoothstep(0.45, 0.75, dust) * band;
  c += uBrand * pow(band * cloud, 3.0) * 0.9;
  return c + stars(s, 15.0, 0.20, stretch) + stars(s + 400.0, 37.0, 0.30, stretch) * 1.3;
}

void main() {
  vec2 size = uResolution / uPixel;
  vec2 p = vec2(gl_FragCoord.x, uResolution.y - gl_FragCoord.y) / uPixel;
  float grain = hash(gl_FragCoord.xy + fract(uTime) * 61.0);
  float radius = uRing.z;
  float k = clamp(radius / 135.0, 0.4, 1.0); // a smaller ring gets a thinner light
  vec2 d = p - uRing.xy;
  float r = max(length(d), 0.5);
  vec2 dir = d / r;

  // A point lens: light from s reaches us at r. Inside the ring it's mirrored.
  float bent = r - radius * radius / r;
  vec2 drift = vec2(uTime * 5.0, 0.0);
  float stretch = clamp(abs(r / max(abs(bent), 0.5)) * 0.6, 1.0, 2.2);
  vec3 col = sky(dir * bent + drift, stretch);
  float t = r / radius;
  float inside = smoothstep(1.0, 0.97, t);
  // Too much sky squeezed into the middle: it goes dark instead
  col *= mix(1.0, smoothstep(0.30, 0.95, t) * 0.62, inside);
  col = mix(uInk * 0.55, col, mix(1.0, 0.25 + 0.75 * smoothstep(0.25, 0.8, t), inside));

  // The ring. Brightest at its sides, where the band runs into it.
  float angle = atan(dir.y, dir.x);
  float sides = pow(abs(dir.x), 5.0);
  float swirl = t > 0.45 && t < 2.1 ? orbit(dir, t) : 0.0;
  float streak = smoothstep(0.42, 0.78, swirl);
  // A brighter stretch going round with it
  float front = 0.5 + 0.5 * cos(angle - uTime * 0.36);
  float heat = 0.55 + 0.75 * front * front;
  float off = (t - 1.0) * radius;
  float wide = k * (1.0 + 1.1 * sides + 0.9 * front * front);
  float lap = smoothstep(0.0, 1.0, uOpen * 1.4 - 0.4 * abs(angle) / 3.1416);
  float core = exp(-pow(off / (1.5 * wide), 2.0));
  float outer = exp(-pow((off - 4.5 * wide) / (1.8 * wide), 2.0));
  float inner = exp(-pow((off + 5.0 * wide) / (2.2 * wide), 2.0));
  vec3 ring = uLight * core * (0.55 + 0.45 * heat);
  ring += mix(uViolet, uBrand, 0.25) * outer * (0.30 + 0.75 * streak) * heat;
  ring += mix(uCool, uViolet, 0.35) * inner * (0.20 + 0.65 * streak) * heat;
  ring += mix(uViolet, uBrand, streak) * exp(-abs(off) / (k * (11.0 + 12.0 * sides))) * (0.08 + 0.75 * streak * heat);
  // The wider disc, thinning outwards
  ring += mix(uViolet, uBrand, streak * 0.6) * smoothstep(1.0, 1.06, t) * exp(-(t - 1.0) * 5.5) * streak * 0.42;
  ring += uViolet * exp(-abs(off) / (radius * 0.26)) * 0.15;
  col += ring * lap;

  // Far from the ring the sky gives way to the words
  float wing = max(abs(d.x) - radius * 1.05, 0.0) / uReach;
  col = mix(uInk * 0.85, col, 0.14 + 0.86 * exp(-wing * wing * 2.2));
  // and nothing out there, a passing star included, outshines them. A soft
  // limit: a hard one would flatten the clouds
  float bright = dot(col, vec3(0.2126, 0.7152, 0.0722));
  float soft = 0.205 * (1.0 - exp(-bright / 0.205));
  col *= mix(1.0, soft / max(bright, 0.001), smoothstep(1.10, 1.40, t));

  col += (grain - 0.5) * 0.024;
  fragColor = vec4(col, 1.0);
}
`
