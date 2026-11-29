import type { ReactNode } from 'react'

interface GlassSurfaceProps {
  children?: ReactNode
  className?: string
}

// Navbar glass recipe (denser than the card glass in globals.css). Sizing comes
// from the caller via className; height and radius are fixed by the recipe.
const GlassSurface = ({ children, className = '' }: GlassSurfaceProps) => (
  <div className={`relative overflow-hidden h-16 rounded-glass bg-surface/35 backdrop-blur-[20px] backdrop-saturate-300 shadow-glass-edge ${className}`}>
    <div className="relative z-[1] flex items-center justify-center w-full h-full">
      {children}
    </div>
  </div>
)

export default GlassSurface
