import type { Metadata } from 'next'
import { buildMetadata } from '@/lib/seo'
import { Container, Section } from '@/components/primitives/Layout'
import { PageHero } from '@/components/blocks/PageHero'
import { Surface } from '@/components/primitives/Surface'
import { PostCard } from '@/components/blocks/cards'
import { requireApprovedMember } from '@/lib/portal/data'
import { getAllAuthors, memberPosts } from '@/lib/blog'

export const metadata: Metadata = buildMetadata({
  title: 'Member Articles',
  description: 'Bible study articles for members of the Harrisonville Church of Christ, including articles shared only with the congregation.',
  path: '/members/articles',
  ogTitle: 'Articles for Members',
  ogDescription: 'Bible study articles shared with the congregation.',
  noindex: true,
})

/**
 * Members portal articles: every article an editor published to members,
 * whether or not it is also on the public blog.
 */
export default async function MemberArticlesPage() {
  const ctx = await requireApprovedMember()
  const [posts, authors] = await Promise.all([memberPosts(ctx.supabase), getAllAuthors()])
  const authorBySlug = new Map(authors.map((a) => [a.slug, a]))

  return (
    <>
      <PageHero eyebrow="Members" title="Articles" lead="Bible study articles shared with the congregation, including some posted only for members." />
      <Section tone="light">
        <Container>
          {posts.length ? (
            <ul className="grid list-none gap-5 p-0 md:grid-cols-2 lg:grid-cols-3">
              {posts.map((p) => (
                <li key={p.slug}>
                  <PostCard post={p} author={authorBySlug.get(p.authorSlug)} href={`/members/articles/${p.slug}`} />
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
