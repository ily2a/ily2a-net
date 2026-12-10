import type { Metadata } from 'next'
import Link from 'next/link'
import NotFoundPasswordBg from '@/components/backgrounds/NotFoundPasswordBg'
import { MessagePage } from '@/components/errors/MessagePage'
import { SITE_NAME } from '@/constants/site'
import { TextLink } from '@/components/ui/TextLink'

export const metadata: Metadata = {
  title: `404 — Page not found | ${SITE_NAME}`,
  description: 'The page you tried to reach does not exist. Head back to the homepage.',
  robots: { index: false },
}

export default function NotFound() {
  return (
    <MessagePage
      title={<>This page faded into the digital ether.<br />Hit the homepage and keep exploring.</>}
      background={<NotFoundPasswordBg />}
    >
      <TextLink as={Link} href="/" variant="action">
        Back home
      </TextLink>
    </MessagePage>
  )
}
