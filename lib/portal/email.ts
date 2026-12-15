import { SITE_URL, site } from '@/lib/site'
import { formatWhen } from '@/lib/portal/time'

/**
 * Member portal email. Delivery goes through Resend's REST API with a plain
 * fetch, so no SDK is needed. `sendEmail` and `sendEmailBatch` are the
 * generic senders; the welcome email (sent once when an admin approves a
 * member) and the event reminder email are built on them. When
 * RESEND_API_KEY or the from address is unset a send reports
 * "not_configured" and whatever triggered it still succeeds.
 */

export type WelcomeEmailStatus = 'sent' | 'not_configured' | 'invalid_recipient' | 'rejected' | 'network_error'

/** Why Resend refused a send, when it said. Carried to the admin as a hint. */
export type EmailFailureReason = 'api_key' | 'domain' | 'testing_only' | 'from' | 'rate_limit' | 'other'

export type WelcomeEmailResult = { status: WelcomeEmailStatus; messageId?: string; reason?: EmailFailureReason }

const FAILURE_REASONS: EmailFailureReason[] = ['api_key', 'domain', 'testing_only', 'from', 'rate_limit', 'other']

export function parseFailureReason(value: string | null | undefined): EmailFailureReason | undefined {
  return FAILURE_REASONS.find((r) => r === value)
}

/**
 * Map a Resend error response to a reason. Resend answers with
 * { statusCode, name, message }; the message is the most specific part
 * (it names an unverified domain, or the testing-only restriction).
 */
export function classifyResendError(status: number, body: { name?: string; message?: string }): EmailFailureReason {
  const name = String(body.name ?? '').toLowerCase()
  const message = String(body.message ?? '').toLowerCase()
  if (status === 429 || name.includes('rate_limit')) return 'rate_limit'
  if (message.includes('testing emails') || message.includes('own email address')) return 'testing_only'
  if (message.includes('domain') && (message.includes('not verified') || message.includes('verify'))) return 'domain'
  if (status === 401 || name.includes('api_key') || message.includes('api key')) return 'api_key'
  if (name.includes('from') || message.includes('`from`') || message.includes('from field') || message.includes('from address')) return 'from'
  return 'other'
}

/** One plain sentence on what to fix in Resend or Vercel for each reason. */
export function failureReasonHint(reason: EmailFailureReason | undefined): string {
  switch (reason) {
    case 'api_key':
      return 'Resend did not accept the API key. Check RESEND_API_KEY in Vercel: it should be a key with sending access, copied whole, with no quotes or spaces.'
    case 'domain':
      return 'The sending domain is not verified in Resend. Finish verifying it under Resend > Domains, or change WELCOME_EMAIL_FROM to an address on a domain that is verified.'
    case 'testing_only':
      return 'Resend is in testing mode and only sends to the account owner. Verify the church domain in Resend and send from an address on it.'
    case 'from':
      return 'Resend did not accept the from address. Set WELCOME_EMAIL_FROM in Vercel to Name <address@verified-domain> with no surrounding quotes.'
    case 'rate_limit':
      return 'Resend is limiting how fast emails go out. Wait a minute and try again.'
    case 'other':
      return 'Resend refused the email. The exact reason is in the Vercel logs and under Logs in Resend.'
    default:
      return ''
  }
}

export const TEST_EMAIL_LIMIT = { limit: 5, windowMs: 10 * 60 * 1000 }

const EMAIL_PATTERN = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/

export function normalizeRecipientEmail(value: string | null | undefined): string | null {
  const email = String(value ?? '').trim().toLowerCase()
  if (!email || email.length > 254 || /[\r\n,;]/.test(email) || !EMAIL_PATTERN.test(email)) return null
  return email
}

export function welcomeEmailSubject(): string {
  return `Welcome to the ${site.name} members area`
}

function escapeHtml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

export function displayName(profile: { full_name?: string | null; email?: string | null }): string {
  return (profile.full_name ?? '').trim() || (profile.email ?? '').trim() || 'Member'
}

/**
 * Table-based HTML so it renders the same in Outlook, Gmail, and Apple
 * Mail. Colors are the brand tokens written out as hex, because email
 * clients do not read CSS variables.
 */
export function renderWelcomeEmail(profile: { full_name?: string | null; email?: string | null }): { html: string; text: string } {
  const name = escapeHtml(displayName(profile))
  const membersUrl = `${SITE_URL}/members`
  const guideUrl = `${SITE_URL}/members/getting-started`
  const profileUrl = `${SITE_URL}/members/profile`
  const step = (n: string, title: string, body: string) => `
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-top:12px;border:1px solid #c3d4dc;border-radius:12px;">
      <tr>
        <td style="width:44px;padding:16px 0 16px 16px;vertical-align:top;">
          <div style="height:30px;width:30px;border-radius:999px;background:#015f84;color:#ffffff;text-align:center;line-height:30px;font-weight:700;font-size:14px;">${n}</div>
        </td>
        <td style="padding:16px 16px 16px 10px;">
          <div style="font-size:15px;font-weight:700;color:#0a1f31;">${escapeHtml(title)}</div>
          <div style="margin-top:4px;font-size:14px;line-height:1.6;color:#4c5f70;">${escapeHtml(body)}</div>
        </td>
      </tr>
    </table>`

  const html = `<!doctype html>
<html>
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>${escapeHtml(welcomeEmailSubject())}</title>
  </head>
  <body style="margin:0;background:#f1f6f9;font-family:Helvetica,Arial,sans-serif;color:#16293b;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f1f6f9;padding:24px 12px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:640px;background:#ffffff;border:1px solid #c3d4dc;border-radius:16px;overflow:hidden;">
            <tr>
              <td style="background:#0b2538;padding:28px;color:#eef5f9;">
                <div style="font-size:12px;letter-spacing:0.18em;text-transform:uppercase;font-weight:700;color:#ffcf5e;">${escapeHtml(site.name)}</div>
                <h1 style="margin:12px 0 0;font-size:28px;line-height:1.2;font-weight:600;color:#ffffff;">Welcome, ${name}</h1>
                <p style="margin:12px 0 0;font-size:15px;line-height:1.6;color:#a7c3d4;">Your members area access has been approved.</p>
              </td>
            </tr>
            <tr>
              <td style="padding:28px;">
                <p style="margin:0;font-size:16px;line-height:1.7;color:#16293b;">The members area is where the church family keeps up between assemblies: announcements, the directory, the calendar, group chat, and sign-ups for events and communion preparation.</p>
                <table role="presentation" cellspacing="0" cellpadding="0" style="margin:24px 0;">
                  <tr>
                    <td style="border-radius:999px;background:#ffcf5e;">
                      <a href="${membersUrl}" style="display:inline-block;padding:14px 22px;color:#281f04;text-decoration:none;font-size:15px;font-weight:700;">Open the members area</a>
                    </td>
                    <td style="width:12px;"></td>
                    <td style="border-radius:999px;border:1px solid #5d7280;background:#ffffff;">
                      <a href="${guideUrl}" style="display:inline-block;padding:13px 20px;color:#015f84;text-decoration:none;font-size:15px;font-weight:700;">Getting started</a>
                    </td>
                  </tr>
                </table>
                <h2 style="margin:0 0 4px;font-size:20px;line-height:1.3;color:#0a1f31;">Three quick steps</h2>
                ${step('1', 'Add it to your phone', 'Open the members area in Safari or Chrome and choose Add to Home Screen. It then opens like an app.')}
                ${step('2', 'Complete your profile', 'Add a phone number, birthday, and photo so the church family can recognize and reach you. You choose what the directory shows.')}
                ${step('3', 'Say hello in chat', 'The Congregation chat is open to every member. Direct messages reach one person.')}
                <p style="margin:24px 0 0;font-size:14px;line-height:1.6;color:#4c5f70;">Questions? Reply to this email or speak with one of the elders on Sunday. Your profile: <a href="${profileUrl}" style="color:#0a6c8c;">${profileUrl}</a></p>
              </td>
            </tr>
          </table>
          <p style="margin:16px 0 0;font-size:12px;color:#4c5f70;">${escapeHtml(site.name)} · ${escapeHtml(site.address.street)}, ${escapeHtml(site.address.city)}, ${escapeHtml(site.address.region)} ${escapeHtml(site.address.postalCode)}</p>
        </td>
      </tr>
    </table>
  </body>
</html>`

  const text = [
    `Welcome, ${displayName(profile)}`,
    '',
    `Your ${site.name} members area access has been approved.`,
    '',
    `Open the members area: ${membersUrl}`,
    `Getting started: ${guideUrl}`,
    '',
    'Three quick steps:',
    '1. Add it to your phone: open the members area in Safari or Chrome and choose Add to Home Screen.',
    '2. Complete your profile: add a phone number, birthday, and photo.',
    '3. Say hello in chat: the Congregation chat is open to every member.',
    '',
    `Questions? Reply to this email or speak with one of the elders on Sunday.`,
  ].join('\n')

  return { html, text }
}

// ---------------------------------------------------------------------------
// Event reminder
// ---------------------------------------------------------------------------

export type EventReminderInput = {
  title: string
  startsAt: string
  endsAt: string | null
  allDay: boolean
  location: string | null
  /** Site path such as /members/events/<id>; made absolute here. */
  path: string
  type: '1d' | '2d'
  recipientName?: string | null
}

/** The church building, for events with no location of their own. */
export function churchBuildingAddress(): string {
  return `${site.address.street}, ${site.address.city}, ${site.address.region} ${site.address.postalCode}`
}

export function eventReminderSubject(input: Pick<EventReminderInput, 'title' | 'type'>): string {
  return input.type === '1d' ? `Tomorrow: ${input.title}` : `In two days: ${input.title}`
}

/**
 * "Remember, we have singing at the building" as an email: event title,
 * when (church time), where (the church building when no location is set),
 * a link, and how to turn these emails off. Same table layout and brand
 * colors as the welcome email.
 */
export function renderEventReminderEmail(input: EventReminderInput): { subject: string; html: string; text: string } {
  const subject = eventReminderSubject(input)
  const when = formatWhen(input.startsAt, input.endsAt, input.allDay)
  const where = input.location?.trim() || `the church building, ${churchBuildingAddress()}`
  const url = `${SITE_URL}${input.path.startsWith('/') ? input.path : `/${input.path}`}`
  const settingsUrl = `${SITE_URL}/members/profile?tab=notifications`
  const lead = input.type === '1d' ? 'This is a friendly reminder that this is coming up tomorrow.' : 'This is a friendly reminder that this is coming up in two days.'
  const greeting = input.recipientName?.trim() ? `Hello ${input.recipientName.trim().split(/\s+/)[0]},` : 'Hello,'

  const html = `<!doctype html>
<html>
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>${escapeHtml(subject)}</title>
  </head>
  <body style="margin:0;background:#f1f6f9;font-family:Helvetica,Arial,sans-serif;color:#16293b;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f1f6f9;padding:24px 12px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:640px;background:#ffffff;border:1px solid #c3d4dc;border-radius:16px;overflow:hidden;">
            <tr>
              <td style="background:#0b2538;padding:28px;color:#eef5f9;">
                <div style="font-size:12px;letter-spacing:0.18em;text-transform:uppercase;font-weight:700;color:#ffcf5e;">${escapeHtml(site.name)}</div>
                <h1 style="margin:12px 0 0;font-size:26px;line-height:1.25;font-weight:600;color:#ffffff;">${escapeHtml(input.title)}</h1>
                <p style="margin:12px 0 0;font-size:15px;line-height:1.6;color:#a7c3d4;">${escapeHtml(input.type === '1d' ? 'Tomorrow' : 'In two days')}</p>
              </td>
            </tr>
            <tr>
              <td style="padding:28px;">
                <p style="margin:0;font-size:16px;line-height:1.7;color:#16293b;">${escapeHtml(greeting)}</p>
                <p style="margin:8px 0 0;font-size:16px;line-height:1.7;color:#16293b;">${escapeHtml(lead)}</p>
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-top:20px;border:1px solid #c3d4dc;border-radius:12px;">
                  <tr>
                    <td style="padding:16px;">
                      <div style="font-size:12px;letter-spacing:0.12em;text-transform:uppercase;font-weight:700;color:#4c5f70;">When</div>
                      <div style="margin-top:4px;font-size:16px;line-height:1.5;color:#0a1f31;">${escapeHtml(when)}</div>
                      <div style="margin-top:14px;font-size:12px;letter-spacing:0.12em;text-transform:uppercase;font-weight:700;color:#4c5f70;">Where</div>
                      <div style="margin-top:4px;font-size:16px;line-height:1.5;color:#0a1f31;">${escapeHtml(where)}</div>
                    </td>
                  </tr>
                </table>
                <table role="presentation" cellspacing="0" cellpadding="0" style="margin:24px 0 0;">
                  <tr>
                    <td style="border-radius:999px;background:#ffcf5e;">
                      <a href="${escapeHtml(url)}" style="display:inline-block;padding:14px 22px;color:#281f04;text-decoration:none;font-size:15px;font-weight:700;">See the details</a>
                    </td>
                  </tr>
                </table>
                <p style="margin:24px 0 0;font-size:13px;line-height:1.6;color:#4c5f70;">Times are church time (Central). You are getting this because you are a member of ${escapeHtml(site.name)}. To stop reminder emails, turn off "Email me event reminders" in <a href="${escapeHtml(settingsUrl)}" style="color:#0a6c8c;">your notification settings</a>.</p>
              </td>
            </tr>
          </table>
          <p style="margin:16px 0 0;font-size:12px;color:#4c5f70;">${escapeHtml(site.name)} · ${escapeHtml(churchBuildingAddress())}</p>
        </td>
      </tr>
    </table>
  </body>
</html>`

  const text = [
    greeting,
    '',
    lead,
    '',
    input.title,
    `When: ${when}`,
    `Where: ${where}`,
    '',
    `Details: ${url}`,
    '',
    'Times are church time (Central).',
    `To stop reminder emails, turn off "Email me event reminders" in your notification settings: ${settingsUrl}`,
  ].join('\n')

  return { subject, html, text }
}

// ---------------------------------------------------------------------------
// Password reset
// ---------------------------------------------------------------------------

/** How long Supabase keeps a recovery link valid (the project default). */
export const PASSWORD_RESET_LINK_HOURS = 1

export function passwordResetSubject(): string {
  return `Reset your ${site.name} member password`
}

/** The page a reset email links to. The token is checked only when the
 *  member submits a new password, so a mail scanner opening the link first
 *  does not use it up. */
export function passwordResetUrl(tokenHash: string): string {
  return `${SITE_URL}/members/reset-password?token_hash=${encodeURIComponent(tokenHash)}`
}

export function renderPasswordResetEmail(input: { resetUrl: string; fullName?: string | null }): { subject: string; html: string; text: string } {
  const subject = passwordResetSubject()
  const first = input.fullName?.trim().split(/\s+/)[0]
  const greeting = first ? `Hello ${first},` : 'Hello,'
  const url = escapeHtml(input.resetUrl)
  const html = `<!doctype html>
<html>
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>${escapeHtml(subject)}</title>
  </head>
  <body style="margin:0;background:#f1f6f9;font-family:Helvetica,Arial,sans-serif;color:#16293b;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f1f6f9;padding:24px 12px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:640px;background:#ffffff;border:1px solid #c3d4dc;border-radius:16px;overflow:hidden;">
            <tr>
              <td style="background:#0b2538;padding:28px;color:#eef5f9;">
                <div style="font-size:12px;letter-spacing:0.18em;text-transform:uppercase;font-weight:700;color:#ffcf5e;">${escapeHtml(site.name)}</div>
                <h1 style="margin:12px 0 0;font-size:26px;line-height:1.25;font-weight:600;color:#ffffff;">Choose a new password</h1>
              </td>
            </tr>
            <tr>
              <td style="padding:28px;">
                <p style="margin:0;font-size:16px;line-height:1.7;color:#16293b;">${escapeHtml(greeting)}</p>
                <p style="margin:8px 0 0;font-size:16px;line-height:1.7;color:#16293b;">Someone asked to reset the password for your members area account. Use the button below to choose a new one. The link works once and expires in ${PASSWORD_RESET_LINK_HOURS} hour.</p>
                <table role="presentation" cellspacing="0" cellpadding="0" style="margin:24px 0;">
                  <tr>
                    <td style="border-radius:999px;background:#ffcf5e;">
                      <a href="${url}" style="display:inline-block;padding:14px 22px;color:#281f04;text-decoration:none;font-size:15px;font-weight:700;">Choose a new password</a>
                    </td>
                  </tr>
                </table>
                <p style="margin:0;font-size:13px;line-height:1.6;color:#4c5f70;">If the button does not work, copy this address into your browser:<br><a href="${url}" style="color:#0a6c8c;word-break:break-all;">${url}</a></p>
                <p style="margin:20px 0 0;font-size:13px;line-height:1.6;color:#4c5f70;">If you did not ask for this, you can ignore this email. Your password stays the same.</p>
              </td>
            </tr>
          </table>
          <p style="margin:16px 0 0;font-size:12px;color:#4c5f70;">${escapeHtml(site.name)} · ${escapeHtml(churchBuildingAddress())}</p>
        </td>
      </tr>
    </table>
  </body>
</html>`

  const text = [
    greeting,
    '',
    'Someone asked to reset the password for your members area account.',
    `Choose a new password here (the link works once and expires in ${PASSWORD_RESET_LINK_HOURS} hour):`,
    input.resetUrl,
    '',
    'If you did not ask for this, you can ignore this email. Your password stays the same.',
  ].join('\n')

  return { subject, html, text }
}

function withHint(message: string, reason: EmailFailureReason | undefined): string {
  const hint = failureReasonHint(reason)
  return hint ? `${message} ${hint}` : message
}

export function approvalFeedback(status: WelcomeEmailStatus, reason?: EmailFailureReason): string {
  switch (status) {
    case 'sent':
      return 'Member approved. A welcome email is on its way.'
    case 'not_configured':
      return 'Member approved. Welcome emails are not configured yet, so none was sent.'
    case 'invalid_recipient':
      return 'Member approved. Their email address did not look valid, so no welcome email was sent.'
    default:
      return withHint('Member approved, but the welcome email could not be sent.', reason)
  }
}

/** Feedback for the Send / Resend welcome email button on an approved member. */
export function welcomeSendFeedback(status: WelcomeEmailStatus, reason?: EmailFailureReason): string {
  switch (status) {
    case 'sent':
      return 'Welcome email sent.'
    case 'not_configured':
      return 'Nothing was sent: email is not set up. Add RESEND_API_KEY and WELCOME_EMAIL_FROM in Vercel, then redeploy.'
    case 'invalid_recipient':
      return 'Nothing was sent: this member\'s email address does not look valid.'
    case 'network_error':
      return 'Nothing was sent: the site could not reach Resend. Try again in a minute.'
    default:
      return withHint('Nothing was sent.', reason)
  }
}

export function testEmailFeedback(status: WelcomeEmailStatus, email: string, reason?: EmailFailureReason): string {
  if (status === 'sent') return `Test welcome email sent to ${email}.`
  if (status === 'not_configured') return 'Email delivery is not configured. Add RESEND_API_KEY and WELCOME_EMAIL_FROM to send email.'
  return withHint('The test email could not be sent.', reason)
}

export type EmailMessage = { to: string; subject: string; html: string; text: string }

export type SendOptions = { fetchImpl?: typeof fetch; apiKey?: string; from?: string }

function resendConfig(opts: SendOptions): { apiKey: string; from: string } | null {
  const apiKey = (opts.apiKey ?? process.env.RESEND_API_KEY ?? '').trim()
  const from = (opts.from ?? process.env.WELCOME_EMAIL_FROM ?? '').trim()
  return apiKey && from ? { apiKey, from } : null
}

/**
 * Send one email through Resend. Never throws; every failure maps to a
 * status. The from address defaults to WELCOME_EMAIL_FROM, the church's
 * verified sender for all member email.
 */
export async function sendEmail(message: EmailMessage, opts: SendOptions = {}): Promise<WelcomeEmailResult> {
  const config = resendConfig(opts)
  if (!config) return { status: 'not_configured' }
  const to = normalizeRecipientEmail(message.to)
  if (!to) return { status: 'invalid_recipient' }
  const doFetch = opts.fetchImpl ?? fetch
  try {
    const response = await doFetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${config.apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: config.from, to: [to], subject: message.subject, html: message.html, text: message.text }),
    })
    if (!response.ok) {
      const body = (await response.json().catch(() => ({}))) as { name?: string; message?: string }
      const reason = classifyResendError(response.status, body)
      console.error(`[email] Resend refused the send (${response.status} ${body.name ?? ''}): ${body.message ?? 'no message'}`)
      return { status: 'rejected', reason }
    }
    const data = (await response.json().catch(() => ({}))) as { id?: string }
    return { status: 'sent', messageId: typeof data.id === 'string' ? data.id : undefined }
  } catch {
    return { status: 'network_error' }
  }
}

/** Resend's batch endpoint takes at most 100 emails per request. */
export const EMAIL_BATCH_SIZE = 100

/**
 * Send many individual emails (each recipient sees only their own address)
 * through Resend's batch endpoint, 100 per request. Returns one status per
 * message, in order. Never throws.
 */
export async function sendEmailBatch(messages: EmailMessage[], opts: SendOptions = {}): Promise<WelcomeEmailStatus[]> {
  const statuses: WelcomeEmailStatus[] = messages.map(() => 'not_configured')
  const config = resendConfig(opts)
  if (!config || messages.length === 0) return statuses
  const doFetch = opts.fetchImpl ?? fetch

  const valid: Array<{ index: number; to: string; message: EmailMessage }> = []
  messages.forEach((message, index) => {
    const to = normalizeRecipientEmail(message.to)
    if (to) valid.push({ index, to, message })
    else statuses[index] = 'invalid_recipient'
  })

  for (let i = 0; i < valid.length; i += EMAIL_BATCH_SIZE) {
    const chunk = valid.slice(i, i + EMAIL_BATCH_SIZE)
    let status: WelcomeEmailStatus
    try {
      const response = await doFetch('https://api.resend.com/emails/batch', {
        method: 'POST',
        headers: { Authorization: `Bearer ${config.apiKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(chunk.map(({ to, message }) => ({ from: config.from, to: [to], subject: message.subject, html: message.html, text: message.text }))),
      })
      status = response.ok ? 'sent' : 'rejected'
      if (!response.ok) {
        const body = (await response.json().catch(() => ({}))) as { name?: string; message?: string }
        console.error(`[email] Resend refused a batch (${response.status} ${body.name ?? ''}): ${body.message ?? 'no message'}`)
      }
    } catch {
      status = 'network_error'
    }
    for (const { index } of chunk) statuses[index] = status
  }
  return statuses
}

/** Send the welcome email. Never throws; every failure maps to a status. */
export async function sendWelcomeEmail(
  recipient: { email: string | null | undefined; full_name?: string | null },
  opts: SendOptions = {}
): Promise<WelcomeEmailResult> {
  if (!resendConfig(opts)) return { status: 'not_configured' }
  const to = normalizeRecipientEmail(recipient.email)
  if (!to) return { status: 'invalid_recipient' }
  const { html, text } = renderWelcomeEmail(recipient)
  return sendEmail({ to, subject: welcomeEmailSubject(), html, text }, opts)
}

/** Tiny in-memory rate limiter for the admin test-send button. */
const buckets = new Map<string, number[]>()

export function takeRateLimitSlot(key: string, limit = TEST_EMAIL_LIMIT.limit, windowMs = TEST_EMAIL_LIMIT.windowMs, now = Date.now()): boolean {
  const recent = (buckets.get(key) ?? []).filter((t) => now - t < windowMs)
  if (recent.length >= limit) {
    buckets.set(key, recent)
    return false
  }
  recent.push(now)
  buckets.set(key, recent)
  return true
}
