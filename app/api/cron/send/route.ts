import { NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'
import { sendEmail, personalize } from '@/lib/email'

function isAuthorized(req: Request): boolean {
  const secret = process.env.CRON_SECRET
  if (!secret) return true
  const auth = req.headers.get('authorization')
  return auth === `Bearer ${secret}` || req.headers.get('x-vercel-cron') === '1'
}

export async function POST(req: Request) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const now = new Date()
  // Use Auckland/Wellington time for send window checks
  const currentHour = parseInt(
    new Intl.DateTimeFormat('en-NZ', { hour: 'numeric', hour12: false, timeZone: 'Pacific/Auckland' }).format(now)
  )

  const { data: campaigns, error: campaignError } = await supabaseAdmin
    .from('campaigns')
    .select('*')
    .eq('status', 'active')

  if (campaignError || !campaigns?.length) {
    return NextResponse.json({ sent: 0, message: 'No active campaigns' })
  }

  let totalSent = 0
  const results: string[] = []

  for (const campaign of campaigns) {
    // Check send window
    if (currentHour < campaign.send_start_hour || currentHour >= campaign.send_end_hour) {
      results.push(`${campaign.name}: outside send window`)
      continue
    }

    // Check send interval — has enough time passed since last batch?
    const intervalMinutes = campaign.send_interval_minutes || 60
    if (campaign.last_batch_sent_at) {
      const lastSent = new Date(campaign.last_batch_sent_at)
      const minutesSince = (now.getTime() - lastSent.getTime()) / 1000 / 60
      if (minutesSince < intervalMinutes) {
        results.push(`${campaign.name}: interval not reached (${Math.round(minutesSince)}/${intervalMinutes} min)`)
        continue
      }
    }

    // Count emails sent today (NZ midnight = start of NZ day)
    const nzMidnight = new Date(now.toLocaleDateString('en-NZ', { timeZone: 'Pacific/Auckland' }) + 'T00:00:00+12:00')
    const todayStart = nzMidnight

    const { count: sentToday } = await supabaseAdmin
      .from('email_logs')
      .select('*', { count: 'exact', head: true })
      .eq('campaign_id', campaign.id)
      .eq('status', 'sent')
      .gte('sent_at', todayStart.toISOString())

    const remaining = campaign.daily_limit - (sentToday ?? 0)

    if (remaining <= 0) {
      results.push(`${campaign.name}: daily limit reached`)
      continue
    }

    // Calculate batch size based on interval and daily limit
    const windowMinutes = (campaign.send_end_hour - campaign.send_start_hour) * 60
    const batchesPerDay = windowMinutes / intervalMinutes
    const batchSize = Math.max(1, Math.ceil(campaign.daily_limit / batchesPerDay))
    const toSendNow = Math.min(batchSize, remaining)

    // Get next pending leads
    const { data: pendingLeads } = await supabaseAdmin
      .from('campaign_leads')
      .select(`
        id, campaign_id, lead_id, variant,
        lead:leads(id, email, first_name, last_name, company, personalization, custom_fields)
      `)
      .eq('campaign_id', campaign.id)
      .eq('status', 'pending')
      .limit(toSendNow)

    if (!pendingLeads?.length) {
      results.push(`${campaign.name}: no pending leads`)
      continue
    }

    let campaignSent = 0

    for (const cl of pendingLeads) {
      const lead = (Array.isArray(cl.lead) ? cl.lead[0] : cl.lead) as {
        id: string; email: string; first_name: string; last_name: string
        company: string; personalization: string; custom_fields?: Record<string, string>
      }

      // Pick A or B variant
      const variant = cl.variant || 'a'
      const useB = campaign.ab_enabled && variant === 'b'
      const subjectTemplate = useB && campaign.subject_b ? campaign.subject_b : campaign.subject
      const bodyTemplate = useB && campaign.body_b ? campaign.body_b : campaign.body

      try {
        const subject = personalize(subjectTemplate, lead)
        const body = personalize(bodyTemplate, lead)

        const { messageId } = await sendEmail({ to: lead.email, subject, body })

        await supabaseAdmin
          .from('campaign_leads')
          .update({ status: 'sent', sent_at: new Date().toISOString(), message_id: messageId })
          .eq('id', cl.id)

        await supabaseAdmin.from('email_logs').insert({
          campaign_id: campaign.id,
          lead_id: lead.id,
          campaign_lead_id: cl.id,
          subject,
          status: 'sent',
          message_id: messageId,
        })

        campaignSent++
        totalSent++

        await new Promise(r => setTimeout(r, 2000))
      } catch (err) {
        const errorMsg = err instanceof Error ? err.message : 'Unknown error'

        await supabaseAdmin
          .from('campaign_leads')
          .update({ status: 'failed' })
          .eq('id', cl.id)

        await supabaseAdmin.from('email_logs').insert({
          campaign_id: campaign.id,
          lead_id: lead.id,
          campaign_lead_id: cl.id,
          subject: campaign.subject,
          status: 'failed',
          error_message: errorMsg,
        })
      }
    }

    // Update last batch sent time
    if (campaignSent > 0) {
      await supabaseAdmin
        .from('campaigns')
        .update({ last_batch_sent_at: new Date().toISOString() })
        .eq('id', campaign.id)
    }

    results.push(`${campaign.name}: sent ${campaignSent}`)
  }

  return NextResponse.json({ sent: totalSent, results })
}

export async function GET(req: Request) {
  return POST(req)
}
