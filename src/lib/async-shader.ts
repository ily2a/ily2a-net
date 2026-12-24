// A full-screen shader that compiles without freezing the page, for one heavy
// enough to take a second on a first visit (SceneBackground). The usual way
// reads the shader's log and link status as soon as it's built, which makes the
// browser wait for the compile. Here nothing is asked of the program until the browser
// says it's done.

/** One triangle, bigger than the canvas. It needs no vertex buffer. */
const VERTEX = `#version 300 es
void main() {
  gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4.0 - 1.0, 0.0, 1.0);
}
`

/** What draws WebGL where there's no graphics card: the processor, a few frames a second. */
const NO_CARD = /swiftshader|llvmpipe|softpipe|basic render|software/i

export function hasNoCard(gl: WebGL2RenderingContext) {
  const name = String(gl.getParameter(gl.RENDERER))
  // Chrome and Safari only give the real name to the extension; Firefox warns about the extension.
  const info = /webkit/i.test(name) ? gl.getExtension('WEBGL_debug_renderer_info') : null
  return NO_CARD.test(info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : name)
}

export type Uniforms = Record<string, { value: number | readonly number[] }>

export interface AsyncShader<U extends Uniforms> {
  gl: WebGL2RenderingContext
  /** Not on the page yet: add it once `finished()`, or an unfinished first
   *  frame holds the whole page up. */
  canvas: HTMLCanvasElement
  /** The processor draws, not a graphics card: too slow to animate. Ask once
   *  the status is "ready": sooner, the answer waits for the browser's graphics. */
  noCard: () => boolean
  /** Write `.value` to update one. Floats and vectors only. */
  uniforms: U
  /** Ask once a frame. "failed" is for good. */
  status: () => Status
  /** Draw one frame. Does nothing until the status is "ready". */
  draw: () => void
  /** Whether the last frame drawn is done, asked without waiting for it. */
  finished: () => boolean
  isContextLost: () => boolean
  /** Take the canvas off the page and release the context. */
  release: () => void
}

type Status = 'waiting' | 'ready' | 'failed'

/** Builds a program without waiting for it. Set its uniforms once the status is "ready". */
export function compileProgram(gl: WebGL2RenderingContext, fragment: string) {
  // Without it, the first status() waits for the compile.
  const parallel = gl.getExtension('KHR_parallel_shader_compile') as { COMPLETION_STATUS_KHR: number } | null
  const program = gl.createProgram()
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(type)
    if (!shader) continue
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
    gl.deleteShader(shader)
  }
  gl.linkProgram(program)

  let state: Status = 'waiting'
  const locations = new Map<string, WebGLUniformLocation | null>()
  const locate = (name: string) => {
    if (!locations.has(name)) locations.set(name, gl.getUniformLocation(program, name))
    return locations.get(name) ?? null
  }

  return {
    status(): Status {
      // A lost context answers every question wrongly; the hook rebuilds it.
      if (state !== 'waiting' || gl.isContextLost()) return state
      if (parallel && !gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR)) return state
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        console.warn('[compileProgram] the shader failed to compile:', gl.getProgramInfoLog(program))
        return (state = 'failed')
      }
      return (state = 'ready')
    },
    use: () => gl.useProgram(program),
    /** One the shader doesn't read is skipped. */
    set(name: string, value: number | readonly number[]) {
      const location = locate(name)
      if (!location) return
      if (typeof value === 'number') gl.uniform1f(location, value)
      else if (value.length === 2) gl.uniform2fv(location, value)
      else if (value.length === 3) gl.uniform3fv(location, value)
      else gl.uniform4fv(location, value)
    },
    setTexture: (name: string, unit: number) => gl.uniform1i(locate(name), unit),
  }
}

/** Throws without WebGL2, which useWebGLBackground catches. `fragment` is GLSL 300 es. */
export function createAsyncShader<U extends Uniforms>(fragment: string, uniforms: U): AsyncShader<U> {
  const canvas = document.createElement('canvas')
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false })
  if (!gl) throw new Error('WebGL2 is not available')
  const program = compileProgram(gl, fragment)
  let fence: WebGLSync | null = null

  return {
    gl,
    canvas,
    noCard: () => hasNoCard(gl),
    uniforms,
    status: program.status,
    draw() {
      if (program.status() !== 'ready') return
      gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight)
      program.use()
      for (const [name, { value }] of Object.entries(uniforms)) program.set(name, value)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
      // It marked the end of an older frame.
      gl.deleteSync(fence)
      fence = null
    },
    finished() {
      if (!fence) {
        fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
        gl.flush()
      }
      // A lost context gives no fence: never finished, and the hook rebuilds it.
      return fence !== null && gl.getSyncParameter(fence, gl.SYNC_STATUS) === gl.SIGNALED
    },
    isContextLost: () => gl.isContextLost(),
    release() {
      canvas.remove()
      // Its program goes with it.
      gl.getExtension('WEBGL_lose_context')?.loseContext()
    },
  }
}
