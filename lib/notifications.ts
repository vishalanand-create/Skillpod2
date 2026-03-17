import webpush from 'web-push'

// ─── Web Push setup ───────────────────────────────────────────────
if (process.env.VAPID_PRIVATE_KEY && process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY) {
  webpush.setVapidDetails(
    process.env.VAPID_SUBJECT || 'mailto:admin@jobhunt.app',
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY,
    process.env.VAPID_PRIVATE_KEY
  )
}

// ─── Email via Resend ─────────────────────────────────────────────
export interface JobEmailData {
  userEmail: string
  userName: string
  jobs: {
    title: string
    company: string | null
    location: string | null
    apply_url: string
    match_score: number | null
    posted_at: string | null
  }[]
}

export async function sendJobDigestEmail(data: JobEmailData) {
  const { Resend } = await import('resend')
  const resend = new Resend(process.env.RESEND_API_KEY)

  const jobRows = data.jobs
    .slice(0, 10)
    .map(
      (j) => `
      <tr style="border-bottom: 1px solid #1e293b;">
        <td style="padding: 12px 8px;">
          <strong style="color:#e2e8f0">${j.title}</strong><br/>
          <span style="color:#94a3b8;font-size:13px">${j.company ?? 'Unknown'} · ${j.location ?? ''}</span>
        </td>
        <td style="padding: 12px 8px; text-align:center;">
          <span style="background:#0ea5e9;color:#fff;border-radius:12px;padding:2px 10px;font-size:12px;">
            ${j.match_score ?? 0}%
          </span>
        </td>
        <td style="padding: 12px 8px; text-align:right;">
          <a href="${j.apply_url}" style="background:#0284c7;color:#fff;padding:6px 14px;border-radius:6px;text-decoration:none;font-size:13px;">Apply</a>
        </td>
      </tr>`
    )
    .join('')

  const html = `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"></head>
<body style="background:#0a0a0f;color:#e2e8f0;font-family:'Helvetica Neue',sans-serif;margin:0;padding:0;">
  <div style="max-width:600px;margin:0 auto;padding:32px 16px;">
    <h1 style="color:#38bdf8;font-size:22px;margin-bottom:4px;">🎯 Job Hunt — Daily Digest</h1>
    <p style="color:#94a3b8;margin-top:0;">Hi ${data.userName}, here are your top job matches today</p>
    <table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;background:#111118;border-radius:12px;overflow:hidden;">
      <thead>
        <tr style="background:#18181f;">
          <th style="padding:10px 8px;text-align:left;color:#64748b;font-size:12px;text-transform:uppercase;">Job</th>
          <th style="padding:10px 8px;text-align:center;color:#64748b;font-size:12px;text-transform:uppercase;">Match</th>
          <th style="padding:10px 8px;text-align:right;color:#64748b;font-size:12px;text-transform:uppercase;">Apply</th>
        </tr>
      </thead>
      <tbody>${jobRows}</tbody>
    </table>
    <p style="text-align:center;margin-top:24px;">
      <a href="${process.env.NEXT_PUBLIC_APP_URL}/jobs" style="color:#38bdf8;text-decoration:none;font-size:14px;">View all jobs →</a>
    </p>
    <p style="color:#334155;font-size:11px;text-align:center;margin-top:32px;">
      You're receiving this because you enabled email notifications.<br/>
      <a href="${process.env.NEXT_PUBLIC_APP_URL}/settings" style="color:#475569;">Manage preferences</a>
    </p>
  </div>
</body>
</html>`

  const result = await resend.emails.send({
    from:    process.env.RESEND_FROM_EMAIL || 'noreply@jobhunt.app',
    to:      data.userEmail,
    subject: `🎯 ${data.jobs.length} new job matches for you today`,
    html,
  })

  return result
}

// ─── Browser Push Notification ────────────────────────────────────
export async function sendPushNotification(
  subscription: PushSubscription,
  payload: { title: string; body: string; url?: string }
) {
  try {
    await webpush.sendNotification(
      subscription as any,
      JSON.stringify({
        title: payload.title,
        body:  payload.body,
        icon:  '/icons/icon-192x192.png',
        badge: '/icons/badge-72x72.png',
        data:  { url: payload.url ?? '/jobs' },
      })
    )
    return { success: true }
  } catch (err: any) {
    // 410 Gone = subscription expired, caller should remove it
    return { success: false, expired: err?.statusCode === 410 }
  }
}
