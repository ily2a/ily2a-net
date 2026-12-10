'use client'

import { useEffect, useSyncExternalStore } from 'react'
import { m } from 'motion/react'
import Navbar from '@/components/nav/Navbar'
import { useWindowWidth } from '@/hooks/useWindowWidth'
import { useHeroIntroPlayed } from '@/hooks/useHeroIntroPlayed'
import { HERO_NAV_DELAY, NAV_HIDDEN_Y, SPRING_NAV } from '@/constants/animations'
import { BREAKPOINTS } from '@/constants/tokens'

// Whether the nav has slid up already in this JS session: client-side
// navigations then mount it in place. A full page load starts over.
let navEntered = false
const subscribe         = (): (() => void) => () => {}
const getNavEntered     = (): boolean => navEntered
const getServerSnapshot = (): boolean => false

/**
 * `afterHeroIntro` (home): the slide-up is the hero intro's last beat,
 * HERO_NAV_DELAY in, so it plays exactly when the intro does. On every other
 * page the nav slides up on the first page of a visit only.
 */
export default function FloatingNav({ afterHeroIntro = false }: { afterHeroIntro?: boolean }) {
  const introPlayed = useHeroIntroPlayed()
  const entered     = useSyncExternalStore(subscribe, getNavEntered, getServerSnapshot)
  const skip        = afterHeroIntro ? introPlayed : entered
  const width    = useWindowWidth()
  const isMobile = width > 0 && width < BREAKPOINTS.MOBILE

  useEffect(() => { navEntered = true }, [])

  return (
    <div className="fixed bottom-6 left-0 right-0 z-float flex justify-center pointer-events-none">
      <m.div
        className="pointer-events-auto"
        initial={skip ? false : { y: NAV_HIDDEN_Y }}
        animate={{ y: 0 }}
        transition={{ ...SPRING_NAV, delay: !skip && afterHeroIntro ? HERO_NAV_DELAY : 0 }}
      >
        <Navbar isMobile={isMobile} />
      </m.div>
    </div>
  )
}
