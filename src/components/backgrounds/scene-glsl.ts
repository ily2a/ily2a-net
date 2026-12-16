// What the scene shaders share (the hero's door, the black hole): the noise, a
// rounded box, and the brand as light. Goes after the colour uniforms.

export const SCENE_GLSL = `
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
`
