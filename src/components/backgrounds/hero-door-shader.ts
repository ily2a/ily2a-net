// The home hero's scene, written for this site: a glass door on a night
// horizon, cut at its top corner like the logo's "2", with the logo's small
// square floating in the gap. Light comes out of it, splits, and runs over
// dark, glittering ground towards you.

export const HERO_DOOR_FRAGMENT = `#version 300 es
precision highp float;

uniform vec2  uResolution; // drawing buffer, px
uniform float uPixel;      // drawing buffer px per CSS px
uniform float uTime;
uniform float uOpen;       // 0 shut, 1 open: the light's way out on load
uniform vec2  uPointer;    // in scene units, eased
uniform float uHover;      // 0 to 1, how close the pointer is to the door
uniform vec3  uDoor;       // x centre, height, horizon
uniform float uSweep;      // how far left the light runs
uniform vec3  uInk;
uniform vec3  uDeep;
uniform vec3  uShade;
uniform vec3  uViolet;
uniform vec3  uBrand;
uniform vec3  uCool;
uniform vec3  uLight;
out vec4 fragColor;

float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  // hash() at the four corners at once: Windows compiles it faster than four calls
  vec4 x = fract((i.x + vec4(0.0, 1.0, 0.0, 1.0)) * 0.1031);
  vec4 y = fract((i.y + vec4(0.0, 0.0, 1.0, 1.0)) * 0.1031);
  vec4 d = x * (y + 33.33) + y * (x + 33.33) + x * (x + 33.33);
  vec4 h = fract((x + y + 2.0 * d) * (x + d));
  h.xy = mix(h.xz, h.yw, f.x);
  return mix(h.x, h.y, f.y);
}
float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 3; i++) {
    v += a * noise(p);
    p = p * 2.03 + 17.1;
    a *= 0.5;
  }
  return v / 0.875;
}
float box(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

// The brand as a loop: the logo's violet, brand, light, cool, dark, and round.
vec3 ramp(float t) {
  t = fract(t) * 5.0;
  vec3 c = mix(uViolet, uBrand, smoothstep(0.0, 1.0, t));
  c = mix(c, uLight, smoothstep(1.0, 2.0, t));
  c = mix(c, mix(uCool, uBrand, 0.35), smoothstep(2.0, 3.0, t));
  c = mix(c, mix(uDeep, uViolet, 0.3), smoothstep(3.0, 4.0, t));
  return mix(c, uViolet, smoothstep(4.0, 5.0, t));
}
// Glass bends each channel by its own amount: where the ramp turns, the edge
// splits into colour.
vec3 prism(float t, float split) {
  vec3 c = ramp(t);
  return mix(c, vec3(ramp(t + split).r, c.g, ramp(t - split).b), 0.6);
}

// The door's outline with the logo's notch. x: the slab, y: the square.
vec2 slab(vec2 q, vec2 b, float lift) {
  float s = b.x * 0.30;
  float gap = b.x * 0.085;
  vec2 corner = b - s;
  float body = box(q, b, b.x * 0.05);
  body = max(body, -box(q - corner - gap, vec2(s + gap * 2.0), b.x * 0.06));
  return vec2(body, box(q - corner - vec2(0.35, 1.0) * lift * s, vec2(s), b.x * 0.09));
}

vec3 stars(vec2 p, float cells, float density) {
  vec2 g = p * cells;
  vec2 id = floor(g);
  float h = hash(id);
  if (h > density) return vec3(0.0);
  vec2 at = vec2(hash(id + 7.3), hash(id + 3.1)) * 0.7 + 0.15;
  vec2 d = fract(g) - at;
  float size = hash(id + 11.7);
  float px = cells / uResolution.y * uPixel;
  float core = smoothstep(px * (0.7 + size * 0.7), 0.0, length(d));
  float twinkle = 0.65 + 0.35 * sin(uTime * (0.4 + size) + h * 900.0);
  return mix(uCool, uLight, size) * core * twinkle * (0.25 + 0.75 * size * size);
}

void main() {
  vec2 p = (gl_FragCoord.xy - 0.5 * uResolution) / uResolution.y;
  float doorH = uDoor.y;
  float horizon = uDoor.z;
  vec2 b = vec2(doorH * 0.31, doorH * 0.5);
  vec2 drift = uPointer * 0.012;
  float doorX = uDoor.x - drift.x;
  float grain = hash(gl_FragCoord.xy + fract(uTime) * 61.0);

  // Sky
  float up = max(p.y - horizon, 0.0);
  vec3 col = mix(uInk * 0.55, uDeep * 0.95, exp(-up * 3.6));
  col += mix(uShade, uViolet, 0.45) * 0.36 * exp(-up * 8.0) * (0.55 + 0.45 * exp(-abs(p.x - doorX) * 1.6));
  vec2 sky = p + drift * 0.4;
  if (p.y > horizon) col += stars(sky, 34.0, 0.34) + stars(sky + 4.7, 13.0, 0.16) * 1.5;

  // A shooting star, once in a while
  float turn = uTime / 6.5;
  float seed = floor(turn);
  float fall = fract(turn) * 8.0;
  if (fall < 1.0 && p.y > horizon) {
    vec2 way = normalize(vec2(-1.0, -0.36 - 0.2 * hash(vec2(seed, 2.0))));
    vec2 from = vec2(mix(-0.1, 0.8, hash(vec2(seed, 5.0))), 0.30 + 0.18 * hash(vec2(seed, 9.0)));
    vec2 m = p - from - way * fall * 0.75;
    float behind = dot(m, -way);
    float across = abs(dot(m, vec2(-way.y, way.x)));
    col += uLight * exp(-across * 900.0) * exp(-max(behind, 0.0) * 11.0) * step(0.0, behind) * sin(fall * 3.14159) * 0.9;
  }

  // A thin band of split light, high in the sky
  float arc = p.y - (0.40 - 0.16 * p.x + 0.05 * sin(p.x * 2.6 + uTime * 0.22));
  if (abs(arc) < 0.22) {
    float veil = fbm(vec2(p.x * 1.6 - uTime * 0.085, arc * 9.0 + uTime * 0.05));
    float band = exp(-pow(arc / (0.035 + 0.07 * veil), 2.0)) * smoothstep(0.15, 0.75, veil);
    vec3 sheen = mix(uViolet, uLight, smoothstep(0.35, 0.8, veil) * 0.55);
    sheen = mix(sheen, uCool, smoothstep(0.0, 0.07, arc) * 0.55);
    col += sheen * band * 0.34 * uOpen;
  }

  // Far ridge
  float land = step(p.y, horizon);
  if (abs(p.y - horizon) < 0.05) {
    float ridge = horizon + 0.004 + 0.030 * pow(fbm(vec2(p.x * 2.3 + 8.0, 1.0)), 2.0);
    land = smoothstep(0.0015, -0.0015, p.y - ridge);
  }
  col = mix(col, uInk * 0.5, land);

  // Ground and the light running over it
  float foot = horizon - 0.018;
  // Measured so a short strip of ground, like a phone's, holds the whole run
  float d = (foot - p.y) * 0.3 / (horizon + 0.5);
  if (d > 0.0) {
    float depth = 1.0 / (d + 0.035);
    float reach = smoothstep(0.0, 0.42, d);
    float bend = sin(depth * 0.36 - 1.1 + 0.55 * sin(uTime * 0.42)) * (0.015 + d * 0.42)
               + sin(d * 17.0 - uTime * 1.15) * d * 0.11;
    float cx = doorX - uSweep * reach * reach * 1.15 - uSweep * d * 0.55 + bend;
    float wide = b.x * 0.60 + d * 1.15;
    float u = (p.x - cx) / wide;
    float flow = depth * 0.55 + uTime * 0.75;
    float warp = 0.5;
    float ripple = 0.0;
    float body = 0.0;
    if (abs(u) < 2.1) {
      warp = fbm(vec2(u * 1.7, flow * 0.8));
      ripple = fbm(vec2(u * 9.0 + warp * 2.0, flow * 0.5));
      body = exp(-pow(abs(u + (warp - 0.5) * 0.7), 2.0) * 2.4);
    }
    float fade = exp(-d * 1.1) * smoothstep(0.0, 0.1, uOpen * 0.62 - d);
    float light = body * (0.45 + 1.15 * ripple * ripple) * fade;
    float beat = fract(uTime * 0.21);
    float front = beat * beat * 0.46;
    light *= 1.0 + 1.5 * exp(-pow((d - front) / (0.012 + front * 0.16), 2.0)) * (1.0 - beat);
    vec3 tint = prism(u * 0.62 + warp * 0.85 + 0.02 - uTime * 0.05, 0.05 + 0.05 * abs(u));
    tint = mix(tint, uViolet * 1.15, smoothstep(0.25, 1.25, abs(u + (warp - 0.5) * 0.7)) * 0.8);

    // Glitter: fine near the light, sparse everywhere, waking by the pointer
    vec2 cell = floor(gl_FragCoord.xy / (uPixel * 1.25));
    float speck = hash(cell);
    float blink = 0.5 + 0.5 * sin(uTime * (1.2 + speck * 3.0) + hash(cell + 5.0) * 40.0);
    float dune = fbm(vec2(p.x * depth * 0.22 + 3.0, depth * 0.7));
    float near = exp(-dot(p - uPointer, p - uPointer) * 34.0) * uOpen;
    float spill = exp(-u * u * 0.55) * fade;
    float spark = smoothstep(0.972, 1.0, speck) * blink;

    vec3 ground = uInk * (0.42 + 0.35 * dune) + uDeep * 0.16 * dune;
    ground += mix(uShade, uViolet, 0.6) * spill * 0.20;
    ground += tint * light * (1.0 + 0.28 * grain);
    ground += mix(uBrand, uLight, speck) * spark * (0.10 + 0.34 * dune * dune + 0.85 * spill + 0.8 * near);
    float stand = exp(-pow((p.x - doorX) / (b.x * 0.95), 2.0)) * exp(-d * 15.0);
    if (stand > 0.01) ground += mix(uViolet, uBrand, 0.4) * stand * (0.35 + 0.5 * fbm(vec2(p.x * 8.0, d * 160.0))) * uOpen;
    col = mix(col, ground, smoothstep(0.0, 0.004, d));
  }

  // The door. It turns a little away from you, and slips in scanlines.
  vec2 q = p - vec2(doorX, foot + b.y);
  q.y -= q.x * 0.10 * (q.y / b.y * 0.5 + 0.5);
  float tick = floor(uTime * 9.0);
  float burst = step(0.86 - 0.2 * uHover, hash(vec2(floor(uTime * 0.9), 4.0)));
  float row = floor((q.y + 1.0) * 70.0);
  float slip = (hash(vec2(row, tick)) - 0.5) * step(0.80, hash(vec2(row * 0.37, tick + 9.0))) * burst * doorH / 0.42;

  vec2 shape = slab(q + vec2(slip * 0.02, 0.0), b, 0.16 + 0.16 * sin(uTime * 1.1));
  float body = shape.x;
  float square = shape.y;
  vec2 holeHalf = vec2(b.x * 0.50, b.y * 0.70);
  float hole = box(q - vec2(-b.x * 0.02, -b.y + holeHalf.y - 0.02), holeHalf + vec2(0.0, 0.02), 0.001);
  float frame = max(body, -hole);
  float aa = 1.2 * uPixel / uResolution.y;
  float above = smoothstep(-aa, aa, p.y - foot);

  // Its glow on the air, then the smear along the horizon
  float halo = exp(-max(min(body, square), 0.0) * 17.0);
  col += mix(uViolet, uBrand, 0.45) * halo * 0.26 * uOpen * mix(0.25, 1.0, above);
  float line = exp(-abs(p.y - foot) * 210.0) * exp(-abs(p.x - doorX) * 3.4);
  col += uLight * line * 0.75 * uOpen;

  // Glass: bands of split light, with dark between them
  float inFrame = smoothstep(aa, -aa, frame) * above;
  if (inFrame > 0.0) {
    float sheet = fbm(q * vec2(5.0, 3.2) / doorH * 0.55 + vec2(0.0, uTime * 0.09));
    float tilt = dot(q, vec2(0.62, 1.0)) / doorH;
    vec3 glass = prism(tilt * 1.05 + sheet * 0.75 - uTime * 0.085, 0.06);
    glass *= 0.30 + 0.95 * smoothstep(0.25, 0.8, fbm(vec2(tilt * 2.6 - uTime * 0.14, sheet * 2.0)));
    glass += uLight * 0.10 * exp(-(q.y + b.y) * 9.0);
    col = mix(col, glass, inFrame * 0.92);
  }

  // Through it, another sky: pale at the foot, where the light comes from
  float inHole = smoothstep(aa, -aa, hole) * above;
  if (inHole > 0.0) {
    float rise = clamp((q.y + b.y) / (holeHalf.y * 2.0), 0.0, 1.0);
    vec3 beyond = mix(uLight * 1.08, uBrand, smoothstep(0.0, 0.34, rise));
    beyond = mix(beyond, uViolet, smoothstep(0.22, 0.62, rise));
    beyond = mix(beyond, mix(uDeep, uViolet, 0.25), smoothstep(0.55, 1.05, rise));
    beyond += stars(q * 1.0 + 9.1, 60.0, 0.4) * smoothstep(0.45, 0.9, rise) * 1.4;
    beyond = mix(uDeep, beyond, uOpen);
    col = mix(col, beyond, inHole);
  }

  // The square
  vec3 chip = prism(dot(q, vec2(2.4, 1.8)) / doorH + 0.35 + uTime * 0.11, 0.05) * 1.15;
  col = mix(col, chip, smoothstep(aa, -aa, square) * above);
  col += uBrand * exp(-max(square, 0.0) * 60.0) * 0.16 * uOpen * above;

  // Lit edges
  float edge = exp(-abs(frame) * 1100.0) + 0.8 * exp(-abs(square) * 1100.0);
  col += uLight * edge * 0.75 * above * mix(0.4, 1.0, uOpen);

  if (above > 0.0 && abs(q.x) < b.x * 2.4 && abs(q.y) < b.y * 1.6) {
    // Ghosts of the frame, broken into scanlines
    vec2 gq = q + vec2(slip * 0.16, 0.0);
    for (int i = 1; i < 4; i++) {
      float n = fract(float(i) / 3.0 + uTime * 0.11) * 3.4;
      vec2 shift = vec2(n * 0.010 + 0.004 * sin(uTime * 0.3 + n), n * 0.006);
      float g = slab(gq - shift, b * (1.0 + n * 0.11), 0.0).x;
      float gate = smoothstep(0.42, 0.72, noise(vec2(gq.y * 46.0 + n * 13.0, uTime * 0.35 + n * 3.0)));
      float side = 0.35 + 0.65 * noise(vec2(gq.x * 22.0 + n * 5.0, uTime * 0.2));
      col += mix(uBrand, uCool, n / 3.0) * exp(-abs(g) * 1000.0) * gate * side * 1.15 * sin(n / 3.4 * 3.14159) * above * uOpen;
    }

    // Data: short rows of marks beside the door
    vec2 mq = gq - vec2(b.x * 1.36, 0.0);
    vec2 unit = vec2(0.0042, 0.0115);
    vec2 mid = floor(mq / unit);
    mid.y -= floor(uTime * 2.6);
    float block = floor(mid.y / 5.0);
    float length_ = 5.0 + floor(hash(vec2(mid.y, 2.0)) * 11.0);
    float shown = step(0.0, mid.x) * step(mid.x, length_) * step(abs(mq.y), b.y * 0.86)
                * step(0.5, hash(vec2(block, 8.0))) * step(0.5, mod(mid.y, 5.0));
    vec2 mf = fract(mq / unit);
    float glyph = step(0.34, hash(mid + floor(uTime * 0.7 + hash(mid) * 6.0) * 0.13))
                * step(0.12, mf.x) * step(mf.x, 0.80) * step(0.30, mf.y) * step(mf.y, 0.72);
    col += uCool * glyph * shown * 0.42 * uOpen * above;
  }

  // Film
  col *= 1.0 - 0.30 * smoothstep(0.55, 1.25, length(p * vec2(0.85, 1.1)));
  col += (grain - 0.5) * 0.040;
  // The ground ends in the page's own colour
  col = mix(uInk, col, smoothstep(0.0, 0.43 * (horizon + 0.5), p.y + 0.5));
  fragColor = vec4(col, 1.0);
}
`
