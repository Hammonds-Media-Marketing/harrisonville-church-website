import type { Metadata } from 'next'
import Image from 'next/image'
import { notFound } from 'next/navigation'
import { buildMetadata } from '@/lib/seo'
import { Container, Section } from '@/components/primitives/Layout'
import { Badge } from '@/components/primitives/Badge'
import { Button } from '@/components/primitives/Button'
import { SampleNotice } from '@/components/blocks/SampleNotice'
import { ArticleBody, tocFromBody } from '@/components/blog/ArticleBody'
import { TableOfContents } from '@/components/blog/TableOfContents'
import { AuthorBlock } from '@/components/blog/AuthorBlock'
import { ClockIcon } from '@/components/ui/icons'
import { formatDate } from '@/lib/format'
import { requireApprovedMember } from '@/lib/portal/data'
import { getAuthor, getMemberPost } from '@/lib/blog'

type Params = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params
  return buildMetadata({
    title: 'Article',
    description: 'A Bible study article shared with members of the Harrisonville Church of Christ.',
    path: `/members/articles/${slug}`,
    ogTitle: 'Article for Members',
    ogDescription: 'A Bible study article shared with the congregation.',
    noindex: true,
  })
}

/**
 * One article in the members portal, member-only or not. Mirrors the public
 * article layout without the share buttons, view count, or structured data,
 * since a member-only article has no public address to share.
 */
export default async function MemberArticlePage({ params }: Params) {
  const ctx = await requireApprovedMember()
  const { slug } = await params
  const post = await getMemberPost(ctx.supabase, slug)
  if (!post) notFound()
  const author = await getAuthor(post.authorSlug)
  const toc = tocFromBody(post.body)
  const revised = Boolean(post.dateModified && post.dateModified !== post.datePublished)

  return (
    <>
      <Section tone="surface" className="pb-6">
        <Container>
          <div className="mt-5 flex flex-col gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <Badge tone="primary">{post.category}</Badge>
              <span className="inline-flex items-center gap-1.5 text-sm text-muted">
                <ClockIcon className="h-4 w-4" />
                {post.readMinutes} min read
              </span>
            </div>
            <h1 className="max-w-3xl text-4xl">{post.title}</h1>
            <p className="max-w-2xl text-lg text-muted">{post.excerpt}</p>
            <p className="text-sm text-muted">
              {revised ? <>Updated {formatDate(post.dateModified as string)}</> : <>Published {formatDate(post.datePublished)}</>}
            </p>
          </div>
        </Container>
      </Section>

      {post.featureImage ? (
        <Container className="-mt-2">
          <div className="relative aspect-[16/9] overflow-hidden rounded-lg bg-surface">
            <Image src={post.featureImage} alt={post.featureImageAlt} fill priority sizes="(max-width: 1200px) 100vw, 1200px" className="object-cover" />
          </div>
        </Container>
      ) : null}

      <Section tone="light">
        <Container>
          <div className="grid gap-8 lg:grid-cols-[260px_minmax(0,1fr)]">
            <aside className="order-2 lg:order-1">
              <div className="flex flex-col gap-6 lg:sticky lg:top-32">
                <TableOfContents items={toc} />
              </div>
            </aside>

            <article className="order-1 max-w-prose lg:order-2">
              {post.sample ? <SampleNotice label="This article is a sample draft." /> : null}
              {author ? <AuthorBlock author={author} variant="compact" /> : null}
              <div className="mt-8">
                <ArticleBody body={post.body} />
              </div>

              {post.tags.length ? (
                <div className="mt-8 flex flex-wrap items-center gap-2">
                  <span className="text-sm font-semibold text-muted">Tags:</span>
                  {post.tags.map((t) => (
                    <Badge key={t} tone="neutral">
                      {t}
                    </Badge>
                  ))}
                </div>
              ) : null}

              <div className="mt-8">
                <Button href="/members/articles" variant="ghost">
                  All member articles
                </Button>
              </div>
            </article>
          </div>
        </Container>
      </Section>
    </>
  )
}
