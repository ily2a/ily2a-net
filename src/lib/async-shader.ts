// A full-screen shader that compiles without freezing the page, for one heavy
// enough to take a second on a first visit (HeroDoor). ogl's Program reads the
// shader's log and link status as soon as it's built, which makes the browser
// wait for the compile. Here nothing is asked of the program until the browser
// says it's done. The lighter backgrounds use createShaderCanvas.

/** One triangle, bigger than the canvas. It needs no vertex buffer. */
const VERTEX = `#version 300 es
void main() {
  gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4.0 - 1.0, 0.0, 1.0);
}
`

type Uniforms = Record<string, { value: number | readonly number[] }>

export interface AsyncShader<U extends Uniforms> {
  gl: WebGL2RenderingContext
  canvas: HTMLCanvasElement
  /** Write `.value` to update one. Floats and vectors only. */
  uniforms: U
  /** Ask once a frame. "failed" is for good. */
  status: () => 'waiting' | 'ready' | 'failed'
  /** Draw one frame. Does nothing until the status is "ready". */
  draw: () => void
  isContextLost: () => boolean
  /** Take the canvas out of the container and release the context. */
  release: () => void
}

/** Throws without WebGL2, which useWebGLBackground catches. `fragment` is GLSL 300 es. */
export function createAsyncShader<U extends Uniforms>(container: HTMLElement, fragment: string, uniforms: U): AsyncShader<U> {
  const canvas = document.createElement('canvas')
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false })
  if (!gl) throw new Error('WebGL2 is not available')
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
  container.appendChild(canvas)

  let state: 'waiting' | 'ready' | 'failed' = 'waiting'
  const locations = new Map<string, WebGLUniformLocation>()

  return {
    gl,
    canvas,
    uniforms,
    status() {
      // A lost context answers every question wrongly; the hook rebuilds it.
      if (state !== 'waiting' || gl.isContextLost()) return state
      if (parallel && !gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR)) return state
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        console.warn('[createAsyncShader] the shader failed to compile:', gl.getProgramInfoLog(program))
        return (state = 'failed')
      }
      for (const name of Object.keys(uniforms)) {
        const location = gl.getUniformLocation(program, name)
        if (location) locations.set(name, location)
      }
      return (state = 'ready')
    },
    draw() {
      if (state !== 'ready') return
      gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight)
      gl.useProgram(program)
      for (const [name, location] of locations) {
        const value = uniforms[name]?.value
        if (value === undefined) continue
        if (typeof value === 'number') gl.uniform1f(location, value)
        else if (value.length === 2) gl.uniform2fv(location, value)
        else if (value.length === 3) gl.uniform3fv(location, value)
        else gl.uniform4fv(location, value)
      }
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    },
    isContextLost: () => gl.isContextLost(),
    release() {
      canvas.remove()
      gl.deleteProgram(program)
      gl.getExtension('WEBGL_lose_context')?.loseContext()
    },
  }
}
