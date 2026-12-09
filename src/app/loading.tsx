export default function Loading() {
  return (
    <main aria-busy="true" aria-label="Loading page content">
      <p className="sr-only">Loading, please wait…</p>
      {/* ── Hero skeleton ── */}
      {/* Same placement and gaps as HeroSection: top-aligned on phones, centred
          in the top two-thirds from md. Bars match each line's height. */}
      <section className="min-h-screen flex items-start pt-30 px-4 pb-7 md:items-center-safe md:pt-0 md:pb-[calc(100vh/3)] md:px-10 lg:px-16">
        <div className="w-full flex justify-center">
          <div className="w-full max-w-170 flex flex-col">
            <div className="skeleton h-9 w-40 md:h-11 md:w-48 lg:h-14 lg:w-56 rounded-skeleton" />
            <div className="skeleton h-6 w-36 md:w-40 lg:h-8 lg:w-48 rounded-skeleton mt-4 md:mt-3.5 lg:mt-2.75" />
            <div className="flex flex-col gap-3 mt-5.5 md:mt-5">
              <div className="skeleton h-7 w-full rounded-skeleton" />
              <div className="skeleton h-7 w-full rounded-skeleton" />
              <div className="skeleton h-7 w-2/3 rounded-skeleton" />
            </div>
            <div className="flex gap-3 mt-7 md:mt-6.75 lg:mt-7">
              <div className="skeleton h-11 w-28 lg:w-30 rounded-skeleton" />
              <div className="skeleton h-11 w-40 lg:w-44 rounded-skeleton" />
            </div>
          </div>
        </div>
      </section>

      {/* ── Craft section skeleton ── */}
      <section className="w-full flex justify-center px-4 py-7 tab:px-10 tab:py-8 desk:px-14 desk:py-10 xl:px-20">
        <div className="w-full max-w-column flex flex-col gap-5 tab:gap-8 tab:max-w-none xl:max-w-page">
          <div className="skeleton h-6 w-24 rounded-skeleton" />
          <div className="grid grid-cols-1 gap-4 mobile:grid-cols-2">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="skeleton w-full rounded-card aspect-16/10" />
            ))}
          </div>
        </div>
      </section>
    </main>
  )
}
