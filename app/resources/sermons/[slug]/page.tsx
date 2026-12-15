import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { buildMetadata } from '@/lib/seo'
import { JsonLd, breadcrumbSchema } from '@/lib/jsonld'
import { Container, Section } from '@/components/primitives/Layout'
import { PageHero } from '@/components/blocks/PageHero'
import { SampleNotice } from '@/components/blocks/SampleNotice'
import { SermonDetail } from '@/components/sermons/SermonDetail'
import { getSermon, recentSermons } from '@/lib/sermons'
import { LAUNCHED } from '@/lib/site'

export const revalidate = 3600

type Params = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params
  const sermon = await getSermon(slug)
  if (!sermon) return { title: 'Sermon not found' }
  return buildMetadata({
    title: sermon.title,
    description: sermon.summary,
    path: `/resources/sermons/${sermon.slug}`,
    ogTitle: `${sermon.title} | ${sermon.scripture}`,
    ogDescription: `A lesson from ${sermon.speaker} at the Harrisonville Church of Christ.`,
    // Hidden from navigation and search until sermons launch (lib/site.ts).
    noindex: !LAUNCHED.sermons,
  })
}

/** One sermon on the public site. The body is shared with the members portal. */
export default async function SermonPage({ params }: Params) {
  const { slug } = await params
  const sermon = await getSermon(slug)
  if (!sermon) notFound()

  const breadcrumbs = [
    { name: 'Home', path: '/' },
    { name: 'Resources', path: '/resources' },
    { name: 'Sermons', path: '/resources/sermons' },
    { name: sermon.title, path: `/resources/sermons/${sermon.slug}` },
  ]

  return (
    <>
      <JsonLd data={[breadcrumbSchema(breadcrumbs)]} />

      <PageHero eyebrow={sermon.series ?? 'Sermon'} title={sermon.title} lead={sermon.scripture} />

      <Section tone="light">
        <Container className="max-w-4xl">
          {sermon.sample ? <SampleNotice label="This sermon is a placeholder." /> : null}

          <SermonDetail sermon={sermon} backHref="/resources/sermons" backLabel="All sermons" />
        </Container>
      </Section>
    </>
  )
}

/** Prerender the published sermons; new ones render on demand. */
export async function generateStaticParams() {
  const sermons = await recentSermons()
  return sermons.map((s) => ({ slug: s.slug }))
}
