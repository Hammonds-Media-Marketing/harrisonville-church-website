import type { Metadata } from 'next'
import { buildMetadata } from '@/lib/seo'
import { Container, Section } from '@/components/primitives/Layout'
import { PageHero } from '@/components/blocks/PageHero'
import { Surface } from '@/components/primitives/Surface'
import { SermonCard } from '@/components/blocks/cards'
import { requireApprovedMember } from '@/lib/portal/data'
import { memberSermons } from '@/lib/sermons'

export const metadata: Metadata = buildMetadata({
  title: 'Member Sermons',
  description: 'Sermons for members of the Harrisonville Church of Christ, including lessons shared only with the congregation.',
  path: '/members/sermons',
  ogTitle: 'Sermons for Members',
  ogDescription: 'Lessons shared with the congregation.',
  noindex: true,
})

/**
 * Members portal sermons: every sermon an editor published to members,
 * whether or not it is also on the public website.
 */
export default async function MemberSermonsPage() {
  const ctx = await requireApprovedMember()
  const sermons = await memberSermons(ctx.supabase)

  return (
    <>
      <PageHero eyebrow="Members" title="Sermons" lead="Lessons shared with the congregation, including some posted only for members." />
      <Section tone="light">
        <Container>
          {sermons.length ? (
            <ul className="grid list-none gap-5 p-0 md:grid-cols-2 lg:grid-cols-3">
              {sermons.map((s) => (
                <li key={s.slug}>
                  <SermonCard sermon={s} href={`/members/sermons/${s.slug}`} />
                </li>
              ))}
            </ul>
          ) : (
            <Surface tone="panel">
              <p className="m-0 text-lg text-muted">Coming soon.</p>
            </Surface>
          )}
        </Container>
      </Section>
    </>
  )
}
