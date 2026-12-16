// A black hole over a glittering plain, from ily2a/ui (LIBRARY_URL). Light is
// bent for real (a ray per pixel, pulled in step by step), so the far side of
// the disc arches over the top. The disc's rim is made of little interface
// cards being dragged in.

import { SCENE_GLSL } from './scene-glsl'

export const BLACK_HOLE_FRAGMENT = `#version 300 es
precision highp float;
precision highp int;

uniform vec2  uResolution; // drawing buffer, px
uniform float uPixel;      // drawing buffer px per CSS px
uniform float uTime;
uniform float uOpen;       // 0 to 1 over the first seconds
uniform vec2  uPointer;    // scene units, eased
uniform float uAwake;      // 0 until the pointer first moves, then 1
uniform vec4  uText;       // the hero's text box: left, bottom, right, top
uniform vec4  uPlace;      // x, y, size, horizon
uniform vec3  uInk;
uniform vec3  uDeep;
uniform vec3  uShade;
uniform vec3  uViolet;
uniform vec3  uBrand;
uniform vec3  uCool;
uniform vec3  uLight;
out vec4 fragColor;

#define TAU 6.2831853
${SCENE_GLSL}
float fbm(vec2 p) {
  return (noise(p) * 0.5 + noise(p * 2.03 + 17.1) * 0.25 + noise(p * 4.12 + 41.7) * 0.125) / 0.875;
}
mat2 turn(float a) {
  float c = cos(a);
  float s = sin(a);
  return mat2(c, s, -s, c);
}

// px: how much of a cell one CSS pixel covers
vec3 starField(vec2 g, float density, float px) {
  vec2 id = floor(g);
  float h = hash(id);
  if (h > density) return vec3(0.0);
  vec2 at = vec2(hash(id + 7.3), hash(id + 3.1)) * 0.7 + 0.15;
  vec2 d = fract(g) - at;
  float size = hash(id + 11.7);
  float core = smoothstep(px * (0.7 + size * 0.8), 0.0, length(d));
  float twinkle = 0.65 + 0.35 * sin(uTime * (0.6 + size * 1.5) + h * 900.0);
  return mix(uCool, uLight, size) * core * twinkle * (0.25 + 0.75 * size * size);
}
// Someone in a long coat with their back to you, feet at 0, one unit tall
float person(vec2 q) {
  float x = abs(q.x);
  float y = q.y;
  float wide = mix(0.048, 0.066, smoothstep(0.02, 0.40, y));
  wide = mix(wide, mix(0.108, 0.082, smoothstep(0.36, 0.62, y)), smoothstep(0.350, 0.362, y));
  wide = mix(wide, 0.118, smoothstep(0.58, 0.76, y));
  wide *= sqrt(clamp((0.862 - y) / 0.085, 0.0, 1.0));
  float d = max(max(x - wide, -y), y - 0.862);
  d = max(d, 0.010 - x - step(0.36, y));
  d = min(d, box(q - vec2(0.0, 0.86), vec2(0.027, 0.05), 0.02));
  return min(d, (length((q - vec2(0.0, 0.932)) * vec2(1.16, 1.0)) - 0.066) * 0.9);
}

// Where the hero's words are, so a scene can hold back behind them
float behindText(vec2 p) {
  vec2 mid = (uText.xy + uText.zw) * 0.5;
  vec2 reach = (uText.zw - uText.xy) * 0.5;
  return smoothstep(0.26, -0.05, box(p - mid, reach * vec2(0.92, 0.8), 0.12));
}

void finish(vec3 col, vec2 p, float grain, float melt) {
  col *= 1.0 - 0.30 * smoothstep(0.55, 1.25, length(p * vec2(0.85, 1.1)));
  col += (grain - 0.5) * 0.040;
  // The scene ends in the page's own colour
  col = mix(uInk, col, smoothstep(0.0, melt, p.y + 0.5));
  fragColor = vec4(col, 1.0);
}

const float DISTANCE = 15.0;
const float INNER = 2.3;
const float OUTER = 11.5;

// One ring of the disc at its own speed, so it never winds itself into mush
float ring(float row, float angle, float per, float cells) {
  float r = max(row / per, 1.0);
  float x = (angle / TAU + uTime * 0.36 / pow(r, 1.5) + hash(vec2(row, 3.0))) * cells;
  float j = floor(x);
  float f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(hash(vec2(mod(j, cells), row)), hash(vec2(mod(j + 1.0, cells), row)), f);
}
float streak(float r, float angle, float per, float cells) {
  float row = floor(r * per);
  float f = fract(r * per);
  return mix(ring(row, angle, per, cells), ring(row + 1.0, angle, per, cells), f * f * (3.0 - 2.0 * f));
}

// Light and opacity where a ray meets the disc
vec4 disc(vec3 at, vec3 ray) {
  float r = length(at.xz);
  float angle = atan(at.z, at.x);
  float inside = smoothstep(INNER, INNER + 0.5, r) * smoothstep(OUTER, OUTER * 0.5, r);
  float broad = streak(r, angle, 1.6, 7.0);
  float fine = streak(r, angle, 7.0, 16.0);
  float heat = pow(INNER / r, 1.25);
  float matter = inside * (0.16 + 1.25 * broad * broad) * (0.35 + 0.95 * fine);

  vec3 tint = prism(0.34 - r * 0.075 + broad * 0.42 + uTime * 0.02, 0.06);
  tint = mix(tint, uLight, smoothstep(0.45, 1.0, heat) * 0.75);
  // The side coming at you burns brighter
  float toward = dot(normalize(vec3(-at.z, 0.0, at.x)), normalize(ray));
  float beam = pow(1.0 - 0.52 * toward, 2.0);
  vec3 light = tint * matter * (0.35 + 2.6 * heat) * beam;

  // Cards, drifting in
  float lane = r / 0.62 + uTime * 0.10;
  float id = floor(lane);
  float count = floor(26.0 + 16.0 * hash(vec2(id, 1.0)));
  float along = (angle / TAU + uTime * (0.010 + 0.014 * hash(vec2(id, 2.0)))) * count;
  vec2 cell = vec2(mod(floor(along), count), id);
  vec2 q = (vec2(fract(along), fract(lane)) - 0.5) * vec2(TAU * r / count / 0.62, 1.0);
  float kind = hash(cell + 3.0);
  vec2 size = vec2(0.30 + 0.34 * hash(cell + 9.0), 0.17 + 0.15 * kind);
  float card = box(q, size, 0.07);
  float here = step(0.50, hash(cell)) * smoothstep(4.3, 6.0, r) * smoothstep(OUTER + 1.0, OUTER - 2.0, r);
  float face = smoothstep(0.03, -0.03, card) * here;
  float lines = smoothstep(0.03, -0.01, box(q - vec2(-size.x * 0.25, size.y * 0.35), vec2(size.x * 0.5, 0.035), 0.02))
              + smoothstep(0.03, -0.01, box(q - vec2(size.x * 0.45, -size.y * 0.45), vec2(size.x * 0.3, 0.06), 0.04));
  vec3 skin = ramp(hash(cell + 5.0) * 0.62) * (0.32 + 0.6 * kind * kind);
  skin = mix(skin, uLight, clamp(lines, 0.0, 1.0) * 0.5);
  skin += uLight * smoothstep(0.05, 0.0, abs(card)) * 0.35;
  light = mix(light, skin * beam, face * 0.9);
  return vec4(light, clamp(matter * 0.9 + face, 0.0, 1.0));
}

void main() {
  vec2 p = (gl_FragCoord.xy - 0.5 * uResolution) / uResolution.y;
  float grain = hash(gl_FragCoord.xy + fract(uTime) * 61.0);
  vec2 centre = uPlace.xy - uPointer * 0.012;
  float size = uPlace.z;
  float horizon = uPlace.w;
  vec3 col = vec3(0.0);

  if (p.y > horizon - 0.002) {
    // The camera: a little above the disc, head tipped, nudged by the pointer
    float tip = 0.40 + 0.02 * sin(uTime * 0.13);
    float above = 0.135 + 0.02 * sin(uTime * 0.17) + uPointer.y * 0.05;
    vec2 s = turn(tip) * (p - centre) * (2.6 / (DISTANCE * size));
    vec3 ray = normalize(vec3(s, 1.0));
    vec3 at = vec3(0.0, 0.0, -DISTANCE);
    mat2 lean = turn(above);
    ray.yz = lean * ray.yz;
    at.yz = lean * at.yz;

    vec3 spun = cross(at, ray);
    float pull = dot(spun, spun);
    float through = 1.0;
    bool fell = false;
    for (int i = 0; i < 64; i++) {
      float r2 = dot(at, at);
      float r = sqrt(r2);
      if (r < 1.02) { fell = true; break; }
      if (r > DISTANCE + 2.0 && dot(at, ray) > 0.0) break;
      float stride = clamp((r - 0.7) * 0.17, 0.06, 1.8);
      ray += -1.5 * pull * at / (r2 * r2 * r) * stride;
      vec3 next = at + ray * stride;
      if (next.y * at.y < 0.0) {
        vec3 hit = mix(at, next, at.y / (at.y - next.y));
        float far = length(hit.xz);
        if (far > INNER && far < OUTER + 1.0) {
          vec4 d = disc(hit, ray);
          col += d.rgb * through;
          through *= 1.0 - d.a * 0.85;
        }
      }
      at = next;
      if (through < 0.03) break;
    }
    float reach = length(p - centre) / size;
    if (!fell) {
      vec3 dir = normalize(ray);
      vec2 sky = vec2(atan(dir.x, dir.z), asin(clamp(dir.y, -1.0, 1.0))) * 2.2;
      float px = uPixel / uResolution.y;
      vec3 behind = starField(sky * 34.0, 0.34, 34.0 * px * 1.2) + starField(sky * 13.0 + 4.7, 0.18, 13.0 * px * 1.3) * 1.5;
      float up = max(p.y - horizon, 0.0);
      behind += mix(uInk * 0.5, uDeep * 0.8, exp(-up * 4.0));
      behind += mix(uShade, uViolet, 0.5) * 0.26 * exp(-up * 8.0);
      col += behind * through;
      // Its glow on the air
      col += mix(uViolet, uBrand, 0.4) * 0.22 * exp(-max(reach - 1.0, 0.0) * 1.2);
    }
    col *= mix(0.15, 1.0, uOpen);
  }

  // The plain
  float d = horizon - p.y;
  if (d > -0.002) {
    float depth = 1.0 / (max(d, 0.0) + 0.03);
    float lit = exp(-pow((p.x - centre.x) / (0.34 + d * 1.6), 2.0));
    float dune = fbm(vec2((p.x - centre.x) * depth * 0.20 + 9.0, depth * 0.55));
    vec2 cell = floor(gl_FragCoord.xy / (uPixel * 1.25));
    float speck = hash(cell);
    float blink = 0.5 + 0.5 * sin(uTime * (1.2 + speck * 3.0) + hash(cell + 5.0) * 40.0);
    float spark = smoothstep(0.93, 1.0, speck) * blink;
    float near = exp(-dot(p - uPointer, p - uPointer) * 34.0) * uAwake;
    vec3 ground = uInk * (0.45 + 0.4 * dune);
    vec3 spill = prism((p.x - centre.x) * 1.1 + dune * 0.6 + uTime * 0.04, 0.07);
    ground += spill * lit * (0.10 + 0.42 * dune * dune) * exp(-d * 3.5) * uOpen;
    ground += mix(spill, uLight, speck) * spark * (0.06 + 0.9 * lit * dune + 0.7 * near) * uOpen;
    ground += uLight * exp(-max(d, 0.0) * 190.0) * lit * 0.5 * uOpen;
    col = mix(col, ground, smoothstep(-0.0012, 0.0012, d));
  }

  // Someone, watching
  float tall = size * 0.62;
  vec2 who = (p - vec2(centre.x - size * 0.9, horizon - tall * 0.07)) / tall;
  float soft = uPixel / uResolution.y / tall;
  float shadow = exp(-abs(who.x + who.y * 0.25) * 9.0) * smoothstep(0.02, -0.02, who.y) * exp(min(who.y, 0.0) * 1.6);
  col *= 1.0 - 0.6 * shadow;
  col = mix(col, uInk * 0.25, smoothstep(soft, -soft, person(who)));

  col *= 1.0 - 0.62 * behindText(p);
  finish(col, p, grain, 0.5 * (horizon + 0.5));
}
`
