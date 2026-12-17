const HAZE = 'absolute inset-x-0 opacity-10'
const LINE = 'absolute inset-x-0 h-px opacity-25 bg-linear-to-r from-clear via-section-line to-clear'

/** Behind a section, only to set it apart: a hairline along its top that fades
 *  out to the sides, with a breath of violet under it. `closed` mirrors both
 *  along the bottom, for a section with a plain one after it. */
export default function SectionDusk({ closed = false }: { closed?: boolean }) {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0">
      <div className={`${HAZE} top-0 ${closed ? 'h-1/2' : 'h-3/4'} bg-[radial-gradient(ellipse_55%_100%_at_50%_0%,var(--color-section-haze),var(--color-clear))]`} />
      <div className={`${LINE} top-0`} />
      {closed && (
        <>
          <div className={`${HAZE} bottom-0 h-1/2 bg-[radial-gradient(ellipse_55%_100%_at_50%_100%,var(--color-section-haze),var(--color-clear))]`} />
          <div className={`${LINE} bottom-0`} />
        </>
      )}
    </div>
  )
}
