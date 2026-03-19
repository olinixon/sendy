import { NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'
import { checkReplies } from '@/lib/imap'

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

  try {
    const replies = await checkReplies()

    if (replies.length === 0) {
      return NextResponse.json({ matched: 0, message: 'No new replies found' })
    }

    let matched = 0

    for (const reply of replies) {
      // Check In-Reply-To and References headers against our sent message IDs
      const messageIdsToCheck = [reply.inReplyTo, ...reply.references].filter(Boolean)

      for (const msgId of messageIdsToCheck) {
        const { data: campaignLead } = await supabaseAdmin
          .from('campaign_leads')
          .select('id, lead_id, status')
          .eq('message_id', msgId)
          .single()

        if (campaignLead && campaignLead.status === 'sent') {
          const repliedAt = reply.date.toISOString()

          // Update campaign_lead
          await supabaseAdmin
            .from('campaign_leads')
            .update({ status: 'replied', replied_at: repliedAt })
            .eq('id', campaignLead.id)

          // Update lead status
          await supabaseAdmin
            .from('leads')
            .update({ status: 'replied' })
            .eq('id', campaignLead.lead_id)

          matched++
          break
        }
      }
    }

    return NextResponse.json({ matched, total: replies.length })
  } catch (err) {
    const errorMsg = err instanceof Error ? err.message : 'Unknown error'
    console.error('Reply check failed:', errorMsg)
    return NextResponse.json({ error: errorMsg }, { status: 500 })
  }
}

export async function GET(req: Request) {
  return POST(req)
}
