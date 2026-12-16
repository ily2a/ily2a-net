import { Renderer, Program, Mesh, Triangle, type OGLRenderingContext, type RendererOptions } from 'ogl'

// The GL plumbing every WebGL background but the hero's shares (ContactBg,
// TestimonialsVeil, NotFoundPasswordBg; HeroDoor uses async-shader.ts): an ogl renderer, one full-screen
// triangle drawn with the background's shader, its canvas in the container,
// and the teardown. Each background keeps its own uniforms, resize and frame
// logic; useWebGLBackground runs the lifecycle (pausing, reduced motion,
// context loss).

/** The device-pixel cap. On a DPR-3 phone a full-screen shader would
 *  otherwise render 9× the pixels, which saturates the GPU and hurts INP. */
export const MAX_DPR = 1.5

type Uniforms = Record<string, { value: unknown }>

export interface ShaderCanvas<U extends Uniforms> {
  renderer: Renderer
  gl: OGLRenderingContext
  canvas: HTMLCanvasElement
  /** The program's own uniforms object: write `.value` to update one. */
  uniforms: U
  /** Draw one frame. */
  draw: () => void
  isContextLost: () => boolean
  /** Take the canvas out of the container, free the program and geometry,
   *  and release the context (ogl's Renderer has no destroy()) instead of
   *  waiting for GC. */
  release: () => void
}

interface ShaderCanvasOptions<U extends Uniforms> {
  /** Renderer options. `dpr` defaults to the device's, capped at MAX_DPR. */
  renderer?: Partial<RendererOptions>
  vertex: string
  fragment: string
  /** Built once the context exists, so they can read the drawing buffer.
   *  Typed by the object returned, so a misspelled uniform fails typecheck. */
  uniforms: (gl: OGLRenderingContext) => U
  /** Drop the triangle's uv attribute, for a vertex shader that doesn't read it. */
  noUv?: boolean
}

export function createShaderCanvas<U extends Uniforms>(
  container: HTMLElement,
  { renderer: rendererOptions, vertex, fragment, uniforms: buildUniforms, noUv = false }: ShaderCanvasOptions<U>,
): ShaderCanvas<U> {
  const renderer = new Renderer({ dpr: Math.min(window.devicePixelRatio || 1, MAX_DPR), ...rendererOptions })
  const gl = renderer.gl
  const uniforms = buildUniforms(gl)
  const geometry = new Triangle(gl)
  if (noUv) delete geometry.attributes.uv
  const program = new Program(gl, { vertex, fragment, uniforms })
  const mesh = new Mesh(gl, { geometry, program })
  container.appendChild(gl.canvas)

  return {
    renderer,
    gl,
    canvas: gl.canvas,
    uniforms,
    draw: () => renderer.render({ scene: mesh }),
    isContextLost: () => gl.isContextLost(),
    release() {
      if (gl.canvas.parentNode === container) container.removeChild(gl.canvas)
      program.remove()
      geometry.remove()
      gl.getExtension('WEBGL_lose_context')?.loseContext()
    },
  }
}
