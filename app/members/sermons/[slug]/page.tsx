import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { buildMetadata } from '@/lib/seo'
import { Container, Section } from '@/components/primitives/Layout'
import { PageHero } from '@/components/blocks/PageHero'
import { SampleNotice } from '@/components/blocks/SampleNotice'
import { SermonDetail } from '@/components/sermons/SermonDetail'
import { requireApprovedMember } from '@/lib/portal/data'
import { getMemberSermon } from '@/lib/sermons'

type Params = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params
  return buildMetadata({
    title: 'Sermon',
    description: 'A sermon shared with members of the Harrisonville Church of Christ.',
    path: `/members/sermons/${slug}`,
    ogTitle: 'Sermon for Members',
    ogDescription: 'A lesson shared with the congregation.',
    noindex: true,
  })
}

/** One sermon in the members portal, member-only or not. */
export default async function MemberSermonPage({ params }: Params) {
  const ctx = await requireApprovedMember()
  const { slug } = await params
  const sermon = await getMemberSermon(ctx.supabase, slug)
  if (!sermon) notFound()

  return (
    <>
      <PageHero eyebrow={sermon.series ?? 'Sermon'} title={sermon.title} lead={sermon.scripture} />
      <Section tone="light">
        <Container className="max-w-4xl">
          {sermon.sample ? <SampleNotice label="This sermon is a placeholder." /> : null}
          <SermonDetail sermon={sermon} backHref="/members/sermons" backLabel="All member sermons" />
        </Container>
      </Section>
    </>
  )
}
