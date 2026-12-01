'use client'

import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, m } from 'motion/react'
import { SPRING_SNAP } from '@/constants/animations'
import type { ListSection } from '../data'
import { Checkbox, MaskIcon, PrimaryButton, TabBar } from '../ui'
import { BackButton, ScreenHeader } from './Picker'

// The finished list (Figma › Food planner › Food diares shopping list 3):
// every picked dish's ingredients merged and grouped by aisle, each group
// collapsible (DS "Category Container"). Ticking an item off greys it out;
// Share copies the list as text.

const BUILD_MS = 900
const COPIED_MS = 2000

// Hugeicons copy-01 / tick-02 (Stroke, Standard), exported from the BARE file.
// Swapped with the same snap as the portfolio's copy-email button.
const COPY_PATH = 'M15.002 1.25781C16.52 1.25889 17.75 2.48979 17.75 4.00781V8.25488L20.002 8.25684C21.5198 8.25791 22.7497 9.48806 22.75 11.0059V19.999C22.7498 21.5176 21.5186 22.749 20 22.749H11C9.48136 22.749 8.25023 21.5176 8.25 19.999V17.749H4C2.48136 17.749 1.25023 16.5176 1.25 14.999V4C1.25 2.48047 2.48242 1.24894 4.00195 1.25L15.002 1.25781ZM11.001 9.75C10.3103 9.74951 9.75 10.3093 9.75 11V19.999C9.75023 20.6892 10.3098 21.249 11 21.249H20C20.6902 21.249 21.2498 20.6892 21.25 19.999V11.0059C21.2497 10.3161 20.6908 9.75737 20.001 9.75684L11.001 9.75ZM4.00098 2.75C3.31028 2.74952 2.75 3.3093 2.75 4V14.999C2.75023 15.6892 3.30978 16.249 4 16.249H8.25V11C8.25 9.48046 9.48241 8.24893 11.002 8.25L16.25 8.25391V4.00781C16.25 3.31783 15.6909 2.75835 15.001 2.75781L4.00098 2.75Z'
const TICK_PATH = 'M19.4473 5.49316C19.7272 5.18791 20.2015 5.1674 20.5068 5.44727C20.8121 5.72717 20.8326 6.20153 20.5527 6.50684L9.55273 18.5068C9.41458 18.6575 9.22097 18.7455 9.0166 18.75C8.81209 18.7544 8.61438 18.6749 8.46973 18.5303L3.96973 14.0303C3.67684 13.7374 3.67683 13.2626 3.96973 12.9697C4.26262 12.6768 4.73738 12.6768 5.03027 12.9697L8.97656 16.916L19.4473 5.49316Z'
const ICON_MOTION = {
  initial: { opacity: 0, scale: 0.6 },
  animate: { opacity: 1, scale: 1 },
  exit: { opacity: 0, scale: 0.6 },
  transition: SPRING_SNAP,
}
const LABEL_MOTION = {
  initial: { opacity: 0, y: 6 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -6 },
  transition: SPRING_SNAP,
}

const toText = (sections: ListSection[]) =>
  ['BARE shopping list', ...sections.flatMap(s => ['', s.label, ...s.items.map(i => `- ${i.name}: ${i.qty}`)])].join('\n')

export function List({ sections, onBack }: { sections: ListSection[]; onBack: () => void }) {
  const [building, setBuilding] = useState(true)
  const [collapsed, setCollapsed] = useState<ReadonlySet<string>>(new Set())
  const [got, setGot] = useState<ReadonlySet<string>>(new Set())
  const [copied, setCopied] = useState(false)
  const total = useMemo(() => sections.reduce((n, s) => n + s.items.length, 0), [sections])

  useEffect(() => {
    const t = setTimeout(() => setBuilding(false), BUILD_MS)
    return () => clearTimeout(t)
  }, [])
  useEffect(() => {
    if (!copied) return
    const t = setTimeout(() => setCopied(false), COPIED_MS)
    return () => clearTimeout(t)
  }, [copied])

  const flip = (set: ReadonlySet<string>, id: string) => {
    const next = new Set(set)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    return next
  }

  const share = () => {
    navigator.clipboard?.writeText(toText(sections)).then(() => setCopied(true), () => {})
  }

  return (
    <div className="absolute inset-0 flex flex-col bg-(--bare-bg-screen) pt-11">
      <div className="flex flex-1 flex-col gap-6 overflow-y-auto overscroll-contain px-4 pb-5">
        <ScreenHeader>
          <BackButton onClick={onBack} />
          <div className="flex flex-col">
            <h2 tabIndex={-1} className="text-[18px] leading-7 font-semibold">Shopping list</h2>
            {!building && (
              <p aria-live="polite" className="text-[12px] leading-[18px] text-(--bare-text-brand)">
                {got.size} of {total} items in your basket
              </p>
            )}
          </div>
        </ScreenHeader>

        <AnimatePresence mode="wait" initial={false}>
          {building ? (
            <m.div key="building" role="status" className="flex flex-1 flex-col items-center justify-center gap-4 pb-20"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <m.span
                aria-hidden
                className="size-12 rounded-full border-4 border-(--bare-button-terciary) border-t-(--bare-brand)"
                animate={{ rotate: 360 }}
                transition={{ repeat: Infinity, duration: 0.8, ease: 'linear' }}
              />
              <p className="text-center text-[16px] leading-6 font-medium text-(--bare-text-brand)">
                Adding up your ingredients…
              </p>
            </m.div>
          ) : (
            <m.div key="list" className="flex flex-col gap-6" initial="hidden" animate="shown"
              variants={{ shown: { transition: { staggerChildren: 0.06 } } }}>
              {sections.map(section => {
                const open = !collapsed.has(section.id)
                return (
                  <m.section
                    key={section.id}
                    aria-label={section.label}
                    className="flex flex-col gap-4"
                    variants={{ hidden: { opacity: 0, y: 10 }, shown: { opacity: 1, y: 0 } }}
                  >
                    <button
                      type="button"
                      aria-expanded={open}
                      onClick={() => setCollapsed(c => flip(c, section.id))}
                      className="flex w-full items-center justify-between text-left"
                    >
                      <h3 className="truncate text-[16px] leading-6 font-semibold">{section.label}</h3>
                      <m.span className="flex size-6 items-center justify-center" animate={{ rotate: open ? 180 : 0 }}
                        transition={{ type: 'spring', stiffness: 500, damping: 34 }}>
                        <MaskIcon src="icon-chevron.svg" width={13.5} height={7.5} className="text-(--bare-text-primary)" />
                      </m.span>
                    </button>
                    <AnimatePresence initial={false}>
                      {open && (
                        <m.ul
                          className="flex flex-col gap-2 overflow-hidden"
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ type: 'spring', stiffness: 420, damping: 40 }}
                        >
                          {section.items.map(item => {
                            const done = got.has(item.id)
                            return (
                              <li key={item.id} className="flex h-12 items-center justify-between gap-2 rounded-[10px] bg-(--bare-bg-surface) pr-2 pl-3">
                                <div className="flex min-w-0 items-center gap-3">
                                  <Checkbox state={done ? 'checked' : 'unchecked'} label={item.name} onToggle={() => setGot(g => flip(g, item.id))} />
                                  <span className={`truncate text-[14px] leading-5 transition-colors duration-200 ${
                                    done ? 'text-(--bare-text-muted) line-through' : 'text-(--bare-text-primary)'
                                  }`}>
                                    {item.name}
                                  </span>
                                </div>
                                <span className={`shrink-0 rounded-[10px] bg-(--bare-bg-subtle) p-2 text-[14px] leading-5 font-medium transition-opacity duration-200 ${done ? 'opacity-50' : ''}`}>
                                  {item.qty}
                                </span>
                              </li>
                            )
                          })}
                        </m.ul>
                      )}
                    </AnimatePresence>
                  </m.section>
                )
              })}
            </m.div>
          )}
        </AnimatePresence>
      </div>

      <div className="flex flex-col items-center gap-4 bg-(--bare-bg-surface) pt-4">
        <div className="w-full px-4">
          {/* DS button's left icon slot: copy, then a tick for two seconds once
              the list is on the clipboard; the label swaps with it. */}
          <PrimaryButton disabled={building} onClick={share}>
            <svg width={24} height={24} viewBox="0 0 24 24" fill="currentColor" aria-hidden className="shrink-0">
              <AnimatePresence mode="wait" initial={false}>
                {copied
                  ? <m.path key="tick" d={TICK_PATH} {...ICON_MOTION} />
                  : <m.path key="copy" d={COPY_PATH} {...ICON_MOTION} />}
              </AnimatePresence>
            </svg>
            <AnimatePresence mode="wait" initial={false}>
              <m.span key={copied ? 'copied' : 'share'} {...LABEL_MOTION}>
                {copied ? 'Copied to clipboard' : 'Share shopping list'}
              </m.span>
            </AnimatePresence>
          </PrimaryButton>
          <span className="sr-only" aria-live="polite">{copied ? 'Shopping list copied to your clipboard' : ''}</span>
        </div>
        <TabBar />
      </div>
    </div>
  )
}
