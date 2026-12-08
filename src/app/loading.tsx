export default function Loading() {
  return (
    <main aria-busy="true" aria-label="Loading page content">
      <p className="sr-only">Loading, please wait…</p>
      {/* ── Hero skeleton ── */}
      <section className="h-screen">
        <div className="flex justify-center pt-30 px-4 pb-7 md:pt-22 md:px-10 md:pb-6 lg:px-16 lg:pb-16">
          <div className="flex flex-col gap-6 w-full max-w-170">
            <div className="skeleton h-14 w-64 rounded-skeleton" />
            <div className="flex flex-col gap-3">
              <div className="skeleton h-7 w-full rounded-skeleton" />
              <div className="skeleton h-5 w-3/4 rounded-skeleton" />
            </div>
            <div className="flex gap-3">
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
