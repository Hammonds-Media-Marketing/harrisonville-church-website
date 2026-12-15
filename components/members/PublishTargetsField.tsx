import { CheckboxField } from '@/components/primitives/Field'
import { Badge } from '@/components/primitives/Badge'

/**
 * The two independent publish switches on the sermon and article editors.
 * "Publish to website" posts the `published` field (the public site);
 * "Publish to members" posts `members_published` (the members portal tabs).
 * Members-only content is members on, website off. Both off is a draft.
 */
export function PublishTargetsField({
  idPrefix,
  kind,
  website,
  members,
}: {
  idPrefix: string
  kind: 'sermon' | 'article'
  website: boolean
  members: boolean
}) {
  const where = kind === 'sermon' ? 'the public sermon library and homepage' : 'the public blog and feed'
  const tab = kind === 'sermon' ? 'Sermons' : 'Articles'
  return (
    <fieldset className="flex flex-col gap-3 border-0 p-0" aria-describedby={`${idPrefix}-publish-helper`}>
      <legend className="mb-1 font-semibold text-heading">Publishing</legend>
      <p id={`${idPrefix}-publish-helper`} className="m-0 text-sm text-muted">
        Choose where this {kind} appears. Check only “Publish to members” for members-only content. Leave both unchecked to keep it as a draft.
      </p>
      <CheckboxField
        id={`${idPrefix}-published`}
        name="published"
        label="Publish to website"
        helper={`Shows on ${where} for everyone.`}
        defaultChecked={website}
      />
      <CheckboxField
        id={`${idPrefix}-members-published`}
        name="members_published"
        label="Publish to members"
        helper={`Shows in the members portal under ${tab}, for signed-in approved members.`}
        defaultChecked={members}
      />
    </fieldset>
  )
}

/**
 * The list-row status for a sermon or article: Draft when neither switch is
 * on, Members only when only the members switch is on, Website only when only
 * the website switch is on. Both on shows nothing, the normal case.
 * `members` is undefined on a database without the members migration yet.
 */
export function PublishStatusBadge({ website, members }: { website: boolean; members?: boolean }) {
  const toMembers = members ?? website
  if (!website && !toMembers) return <Badge tone="sample">Draft</Badge>
  if (!website) return <Badge tone="accent">Members only</Badge>
  if (!toMembers) return <Badge tone="neutral">Website only</Badge>
  return null
}
