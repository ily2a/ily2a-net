// A shader that writes light instead of colour (EventHorizon). Each frame looks from a slightly
// different spot in the pixel and blends into the ones before it, so grain and jagged edges average
// out, then what's bright gets a glow. Same contract as createAsyncShader, for SceneBackground.
//
// On top of the scene's own uniforms, the fragment reads `uNoise`, 256 by 256 random dots, and
// `uShake`, this frame's nudge (px) and seed. `uOpen` fades the picture in here.

import { compileProgram, hasNoCard, type AsyncShader, type Uniforms } from './async-shader'

const SOFTEN = `#version 300 es
precision highp float;
uniform sampler2D uFrom; uniform vec2 uStep; uniform float uFirst; out vec4 c;
uniform vec2 uSize;

void main() { vec2 u=gl_FragCoord.xy/uSize; vec3 s=vec3(0);
  for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){float w=float((2-abs(x))*(2-abs(y)))/16.0;s+=texture(uFrom,u+vec2(x,y)*uStep).rgb*w;}
  if(uFirst>0.5){float l=max(s.r,max(s.g,s.b));s*=smoothstep(0.35,1.3,l);}
  c=vec4(s,1); }`

const FINISH = `#version 300 es
precision highp float;
uniform sampler2D uFrom, uGlow; uniform vec2 uSize; uniform float uTime, uOpen; out vec4 c;
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){ vec2 u=gl_FragCoord.xy/uSize;
  vec3 s=texture(uFrom,u).rgb+texture(uGlow,u).rgb*0.30;
  // Rolls off to white by brightness, so violet stays violet
  float l=max(s.r,max(s.g,s.b)); float m=1.0-exp(-l*1.15);
  s=mix(s*m/max(l,1e-4),vec3(m),smoothstep(1.4,6.0,l)*0.6);
  c=vec4(s*uOpen+(hash(gl_FragCoord.xy+fract(uTime)*61.0)-0.5)*0.022,1); }`

/** The glow is built from smaller and smaller copies, each half the one before. */
const COPIES = 5
/** Seconds a frame lingers. Longer smears the shards, shorter leaves grain. */
const LINGER = 0.09
/** Held still, this many frames average into one. */
const MOST_AVERAGED = 32

interface Target { texture: WebGLTexture; frame: WebGLFramebuffer; width: number; height: number }

/** The same dots every time. */
function createDots(gl: WebGL2RenderingContext) {
  const bytes = new Uint8Array(256 * 256)
  let n = 7
  for (let i = 0; i < bytes.length; i++) {
    n = (Math.imul(n, 1664525) + 1013904223) >>> 0
    bytes[i] = n >>> 24
  }
  const texture = gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D, texture)
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, 256, 256, 0, gl.RED, gl.UNSIGNED_BYTE, bytes)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  return texture
}

/** Spreads evenly over 0 to 1, whatever the count (Halton). */
function spread(count: number, base: number) {
  let share = 1
  let at = 0
  for (let i = count + 1; i > 0; i = Math.floor(i / base)) {
    share /= base
    at += share * (i % base)
  }
  return at
}

/** Throws without WebGL2, which useWebGLBackground catches. `fragment` is GLSL 300 es. */
export function createGlowShader<U extends Uniforms>(fragment: string, uniforms: U): AsyncShader<U> {
  const canvas = document.createElement('canvas')
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false })
  if (!gl) throw new Error('WebGL2 is not available')
  // Light past 1, and blending in steps too fine for 8 bits. Without it, neither.
  const fine = Boolean(gl.getExtension('EXT_color_buffer_float') ?? gl.getExtension('EXT_color_buffer_half_float'))

  const scene = compileProgram(gl, fragment)
  const soften = compileProgram(gl, SOFTEN)
  const finish = compileProgram(gl, FINISH)
  const programs = [scene, soften, finish]
  const dots = createDots(gl)

  let targets: Target[] = []
  let count = 0
  let averaged = 0
  let lastTime = 0
  let fence: WebGLSync | null = null

  const createTarget = (width: number, height: number): Target => {
    const texture = gl.createTexture()
    const frame = gl.createFramebuffer()
    gl.bindTexture(gl.TEXTURE_2D, texture)
    if (fine) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, width, height, 0, gl.RGBA, gl.HALF_FLOAT, null)
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame)
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0)
    return { texture, frame, width, height }
  }

  /** The full-size light and its smaller copies, made again when the canvas changes size. */
  const fit = () => {
    const width = gl.drawingBufferWidth
    const height = gl.drawingBufferHeight
    if (targets[0]?.width === width && targets[0].height === height) return
    for (const target of targets) {
      gl.deleteTexture(target.texture)
      gl.deleteFramebuffer(target.frame)
    }
    targets = Array.from({ length: COPIES + 1 }, (_, i) => createTarget(Math.max(2, width >> i), Math.max(2, height >> i)))
    averaged = 0
  }

  const into = (target: Target | null, from: WebGLTexture) => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, target?.frame ?? null)
    gl.viewport(0, 0, target?.width ?? gl.drawingBufferWidth, target?.height ?? gl.drawingBufferHeight)
    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(gl.TEXTURE_2D, from)
  }
  const triangle = () => gl.drawArrays(gl.TRIANGLES, 0, 3)

  const drawScene = (light: Target) => {
    const time = uniforms.uTime?.value as number
    const passed = time - lastTime
    lastTime = time
    // Time stands still: an even average. It runs: the older, the fainter.
    const share = averaged === 0 || !fine ? 1 : passed > 0 ? 1 - Math.exp(-passed / LINGER) : 1 / Math.min(averaged + 1, MOST_AVERAGED)
    averaged = passed > 0 ? 1 : averaged + 1
    count = (count + 1) % 64
    gl.enable(gl.BLEND)
    gl.blendColor(0, 0, 0, share)
    gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE_MINUS_CONSTANT_ALPHA)
    scene.use()
    into(light, dots)
    scene.setTexture('uNoise', 0)
    for (const [name, { value }] of Object.entries(uniforms)) scene.set(name, value)
    scene.set('uShake', fine ? [spread(count, 2) - 0.5, spread(count, 3) - 0.5, count / 64] : [0, 0, 0.5])
    triangle()
    gl.disable(gl.BLEND)
  }

  const copy = (from: Target, to: Target, first: boolean) => {
    into(to, from.texture)
    soften.set('uSize', [to.width, to.height])
    soften.set('uStep', [1 / from.width, 1 / from.height])
    soften.set('uFirst', first ? 1 : 0)
    triangle()
  }

  return {
    gl,
    canvas,
    noCard: () => hasNoCard(gl),
    uniforms,
    status() {
      const all = programs.map((program) => program.status())
      return all.includes('failed') ? 'failed' : all.includes('waiting') ? 'waiting' : 'ready'
    },
    draw() {
      if (programs.some((program) => program.status() !== 'ready')) return
      fit()
      const [light, ...copies] = targets
      const [half] = copies
      if (!light || !half) return
      drawScene(light)

      // The glow: down to the smallest copy, then back up, adding each to the next
      soften.use()
      soften.setTexture('uFrom', 0)
      copies.forEach((to, i) => copy(i === 0 ? light : copies[i - 1] as Target, to, i === 0))
      gl.enable(gl.BLEND)
      gl.blendFunc(gl.ONE, gl.ONE)
      for (let i = copies.length - 1; i > 0; i--) copy(copies[i] as Target, copies[i - 1] as Target, false)
      gl.disable(gl.BLEND)

      finish.use()
      into(null, light.texture)
      gl.activeTexture(gl.TEXTURE1)
      gl.bindTexture(gl.TEXTURE_2D, half.texture)
      finish.setTexture('uFrom', 0)
      finish.setTexture('uGlow', 1)
      finish.set('uSize', [gl.drawingBufferWidth, gl.drawingBufferHeight])
      finish.set('uTime', uniforms.uTime?.value ?? 0)
      finish.set('uOpen', uniforms.uOpen?.value ?? 1)
      triangle()
      // It marked the end of an older frame.
      gl.deleteSync(fence)
      fence = null
    },
    finished() {
      if (!fence) {
        fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
        gl.flush()
      }
      return fence !== null && gl.getSyncParameter(fence, gl.SYNC_STATUS) === gl.SIGNALED
    },
    isContextLost: () => gl.isContextLost(),
    release() {
      canvas.remove()
      // Its programs and textures go with it.
      gl.getExtension('WEBGL_lose_context')?.loseContext()
    },
  }
}
