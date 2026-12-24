// The contact card's scene: a black hole in three dimensions. Each pixel sends a ray that gravity
// bends (Schwarzschild, horizon radius 1), through a disc with real thickness and a belt of solid
// shards, out to the stars. No meshes: they couldn't show the far side of the disc lifted over the
// hole. It writes light, which can pass 1: createGlowShader turns that into the picture.

export const EVENT_HORIZON_FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 uResolution; // drawing buffer, px
uniform float uPixel;     // drawing buffer px per CSS px
uniform float uTime;
uniform vec3 uRing;       // x, y and radius of the shadow, CSS px from the top left
uniform float uReach;     // how far it shows before the words, in radii
uniform vec3 uShake;   // this frame's nudge inside the pixel, and its seed
uniform sampler2D uNoise;
uniform vec3 uInk, uDeep, uShade, uViolet, uBrand, uCool, uLight;
out vec4 fragColor;

// Where the eye stands: round the hole, over the disc, how far, and how tilted
const float AROUND = 0.5;
const float ABOVE = 0.22;
const float AWAY = 15.0;
const float ROLL = -0.55;
const vec3 EYE = AWAY * vec3(cos(ABOVE) * sin(AROUND), sin(ABOVE), cos(ABOVE) * cos(AROUND));
const vec3 AHEAD = -EYE / AWAY;
const vec3 LEVEL = vec3(cos(AROUND), 0.0, -sin(AROUND));
const vec3 UPRIGHT = cross(LEVEL, AHEAD);
const vec3 SIDE = LEVEL * cos(ROLL) + UPRIGHT * sin(ROLL);
const vec3 UP = UPRIGHT * cos(ROLL) - LEVEL * sin(ROLL);

const float FAR = 10.2;    // past this, light runs straight
const float INNER = 2.35;  // the disc
const float OUTER = 7.4;
const float SECTORS = 30.0; // one shard in each
const float TAU = 6.2831853;

float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
vec3 hash3(vec3 p) {
  p = fract(p * vec3(0.1031, 0.1030, 0.0973));
  p += dot(p, p.yxz + 33.33);
  return fract((p.xxy + p.yxx) * p.zyx);
}
// Read from a small picture of random dots: one look, where working it out takes four
float noise(vec2 p) {
  vec2 i = floor(p), f = p - i;
  return textureLod(uNoise, (i + f * f * (3.0 - 2.0 * f) + 0.5) / 256.0, 0.0).r;
}
mat2 turn(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }

// Gas on its orbit, the inside faster. Two copies take turns, or it would wind up for good.
float gas(vec2 p, float r) {
  float speed = 1.9 / pow(r, 1.5), v = 0.0;
  vec2 dir = p / r;
  for (int i = 0; i < 2; i++) {
    float phase = fract(uTime / 16.0 + float(i) * 0.5);
    vec2 q = turn(-(phase - 0.5) * 16.0 * (speed - 0.16) - uTime * 0.16 - float(i) * 2.4) * dir;
    float n = noise(q * 2.4 + r * 3.1) * 0.42 + noise(q * 4.0 + vec2(r * 9.0, -r * 7.0)) * 0.34 + noise(q * 5.0 + vec2(-r * 26.0, r * 21.0)) * 0.24;
    v += n * (1.0 - abs(phase * 2.0 - 1.0));
  }
  return v;
}

// The area under a bell curve, up to x
float under(float x) { return x / sqrt(1.0 + x * x); }

vec3 heat(float t) {
  vec3 c = mix(uDeep, uViolet, smoothstep(0.0, 0.42, t));
  c = mix(c, mix(uViolet, uBrand, 0.72), smoothstep(0.36, 0.78, t));
  return mix(c, uLight, smoothstep(0.7, 1.15, t));
}

// One splinter to a sector: a stretched, uneven octahedron, tumbling
float shard(vec3 p, out float edge, out vec3 face) {
  float turned = uTime * 0.075;
  float a = atan(p.z, p.x) + turned;
  float id = floor(a / TAU * SECTORS);
  vec3 rnd = hash3(vec3(mod(id, SECTORS), 3.7, 9.1));
  float mid = (id + 0.5) / SECTORS * TAU - turned;
  float r = 6.3 + rnd.x * 3.0;
  vec3 q = p - vec3(cos(mid) * r, (rnd.y - 0.5) * 0.9, sin(mid) * r);
  mat2 one = turn(rnd.z * 6.0 + uTime * (0.1 + rnd.x * 0.22)), two = turn(rnd.x * 6.0 + uTime * (0.08 + rnd.y * 0.2));
  q.xz *= one;
  q.xy *= two;
  float size = 0.06 + 0.20 * rnd.z * rnd.z * rnd.z;
  q += vec3(0.12, 0.05, 0.0) * size;
  // The way this face looks, turned back with the splinter
  face = sign(q) / vec3(0.55, 1.9, 0.8);
  face.xy = two * face.xy;
  face.xz = one * face.xz;
  q = abs(q) / vec3(0.55, 1.9, 0.8);
  // 0 on an edge, where two faces meet
  edge = min(q.x, min(q.y, q.z)) / size;
  return (q.x + q.y + q.z - size) * 0.42;
}

vec3 stars(vec3 d) {
  vec3 c = vec3(0.0);
  for (int i = 0; i < 2; i++) {
    float n = i == 0 ? 34.0 : 15.0;
    vec3 cell = floor(d * n), r = hash3(cell + float(i) * 71.0);
    if (r.x > 0.16) continue;
    vec3 at = normalize(cell + 0.25 + 0.5 * hash3(cell + 19.0));
    float big = r.y * r.y;
    float wide = (0.0015 + 0.0011 * big) * (i == 0 ? 1.0 : 1.5);
    c += mix(uBrand, uLight, r.z) * (0.12 + big) * exp(-pow(length(d - at) / wide, 2.0));
  }
  return c;
}
vec3 sky(vec3 d) {
  vec2 q = vec2(d.x * 2.6 + d.z * 1.7, d.y * 5.0 + d.z * 2.1);
  float cloud = noise(q * 1.3 + 4.0) * 0.55 + noise(q * 2.9 + 11.0) * 0.3 + noise(q * 6.1 + 23.0) * 0.15;
  float band = exp(-pow(d.y * 2.6 + (cloud - 0.5) * 1.1, 2.0));
  return uInk * 0.32 + mix(uShade, uViolet, 0.55) * 0.34 * pow(band * cloud, 1.8) + stars(d) * 1.5;
}

void main() {
  vec2 at = (vec2(gl_FragCoord.x, uResolution.y - gl_FragCoord.y) + uShake.xy) / uPixel;
  vec2 uv = (at - uRing.xy) / uRing.z * vec2(1.0, -1.0); // in shadow radii
  float unit = tan(asin(2.598 / sqrt(1.0 + 6.75 / (AWAY * AWAY * AWAY)) / AWAY));
  vec3 vel = normalize(AHEAD + (SIDE * uv.x + UP * uv.y) * unit);
  vec3 pos = EYE;

  // Straight up to where the pull starts to matter
  float along = dot(pos, vel), gap = along * along - dot(pos, pos) + FAR * FAR;
  bool near = gap > 0.0;
  if (near) pos += vel * (-along - sqrt(gap));

  vec3 light = vec3(0.0);
  float clear = 1.0;      // what still gets through
  float nearest = 1e3, aim = 1e3;
  bool fell = false, hit = false;
  float seam = 1.0;
  vec3 face = vec3(0.0);
  if (near) {
    vec3 spin = cross(pos, vel);
    float h2 = dot(spin, spin);
    aim = sqrt(h2 / max(1.0 - h2 / pow(length(pos), 3.0), 1e-3));
    float jitter = hash(gl_FragCoord.xy + uShake.z * 61.0);
    for (int i = 0; i < 120; i++) {
      float r = length(pos);
      nearest = min(nearest, r);
      if (r < 1.02) { fell = true; break; }
      if (r > FAR + 0.05 && dot(pos, vel) > 0.0) break;
      if (clear < 0.02) break;
      float go = r * mix(0.085, 0.14, smoothstep(2.0, 6.0, r));
      if (abs(pos.y) > 1.6) go *= 1.5;
      // Shorter steps in the gas
      float level = length(pos.xz);
      if (level < OUTER + 0.5) go = min(go, 0.22 + abs(pos.y) * 0.6);
      if (i == 0) go *= 0.88 + 0.12 * jitter;
      // and up to the shards
      if (abs(pos.y) < 1.1 && level > 5.8 && level < 9.9) {
        float d = shard(pos, seam, face);
        // Found: painted once, after the loop
        if (d < 0.004) { hit = true; break; }
        go = min(go, max(d, 0.008));
      }
      // Half the drift, the pull, the other half: true to the path in long steps
      vec3 halfway = pos + vel * go * 0.5;
      float hh = dot(halfway, halfway);
      vel += halfway * (-1.5 * h2 * go / (hh * hh * sqrt(hh)));
      vec3 next = halfway + vel * go * 0.5;

      // The gas between here and there, its height summed exactly: no slices show
      vec3 m = abs(next.y - pos.y) > 1e-4 ? mix(pos, next, clamp(-pos.y / (next.y - pos.y), 0.0, 1.0)) : pos;
      // Where it stays to one side of the middle, look at a random point on the way
      if (pos.y * next.y > 0.0) m = mix(pos, next, fract(jitter + float(i) * 0.618));
      float s = length(m.xz);
      if (s > INNER - 0.3 && s < OUTER) {
        float tall = 0.035 + 0.022 * s;
        float a = pos.y / tall, b = next.y / tall;
        float dy = b - a;
        float amount = abs(dy) > 1e-3 ? (under(b) - under(a)) / dy : pow(1.0 + a * a, -1.5);
        amount *= length(next - pos) / tall;
        if (amount > 0.002) {
          float g = gas(m.xz, s);
          float streak = smoothstep(0.30, 0.74, g);
          float edge = smoothstep(INNER - 0.25, INNER + 0.35, s) * pow(smoothstep(OUTER, INNER, s), 1.35);
          // Coming at us it's brighter, going away dimmer
          vec3 flow = vec3(m.z, 0.0, -m.x) / s;
          float beta = sqrt(0.5 / (s - 1.0));
          float shift = sqrt(1.0 - 1.5 / s) / (1.0 + beta * dot(flow, normalize(vel)) * 0.62);
          float dense = amount * edge * (0.10 + 1.5 * streak * streak);
          float hot = pow(INNER / s, 0.8) * (0.55 + 0.6 * streak) * shift * 1.35;
          float solid = 1.0 - exp(-dense * 0.85);
          light += clear * solid * heat(hot) * hot * hot * 1.9;
          clear *= 1.0 - solid * 0.82;
        }
      }
      pos = next;
    }
  }
  if (hit) {
    vec3 n = normalize(face), hot = normalize(-pos);
    float lit = max(dot(n, hot), 0.0);
    float rim = 1.0 - abs(dot(n, normalize(vel)));
    float shine = pow(max(dot(reflect(normalize(vel), n), hot), 0.0), 14.0);
    light += clear * (uInk * 0.35 + mix(uViolet, uBrand, 0.6) * lit * lit * 0.95 + uLight * shine * 1.6 + mix(uCool, uViolet, 0.4) * rim * rim * rim * 0.25
      + mix(uBrand, uLight, lit) * (1.0 - smoothstep(0.02, 0.07, seam)) * (0.16 + 0.8 * lit));
    clear = 0.0;
  }
  if (!fell && clear > 0.02) {
    // Light that wound right round the hole is squeezed too thin to show stars
    light += clear * sky(normalize(vel)) * smoothstep(1.45, 2.6, nearest);
  }
  // The edge of the shadow, where light circles before it leaves
  float thin = max(0.016, 2.0 / (uRing.z * uPixel));
  light += mix(uBrand, uLight, 0.6) * 0.8 * exp(-pow((aim - 2.62) / thin, 2.0)) * clear;

  // Towards the words it gives way
  float wing = max(abs(uv.x) - 1.6, 0.0) / uReach;
  light = mix(uInk * 0.5, light, 0.10 + 0.90 * exp(-wing * wing * 1.8));
  fragColor = vec4(min(light, vec3(6.0)), 1.0);
}
`
