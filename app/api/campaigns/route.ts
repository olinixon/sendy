import { NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'

export async function GET() {
  const { data: campaigns, error } = await supabaseAdmin
    .from('campaigns')
    .select('*')
    .order('created_at', { ascending: false })

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  const enriched = await Promise.all(
    (campaigns || []).map(async (campaign) => {
      const { data: counts } = await supabaseAdmin
        .from('campaign_leads')
        .select('status, variant')
        .eq('campaign_id', campaign.id)

      const sent = counts?.filter(c => c.status === 'sent' || c.status === 'replied').length ?? 0
      const replied = counts?.filter(c => c.status === 'replied').length ?? 0
      const pending = counts?.filter(c => c.status === 'pending').length ?? 0

      return { ...campaign, _count: { sent, replied, pending } }
    })
  )

  return NextResponse.json({ campaigns: enriched })
}

export async function POST(req: Request) {
  const body = await req.json()
  const {
    name, subject, body: emailBody,
    daily_limit, send_start_hour, send_end_hour,
    send_interval_minutes,
    ab_enabled, subject_b, body_b,
  } = body

  if (!name || !subject || !emailBody) {
    return NextResponse.json({ error: 'name, subject, and body are required' }, { status: 400 })
  }

  const { data, error } = await supabaseAdmin
    .from('campaigns')
    .insert({
      name, subject, body: emailBody,
      daily_limit, send_start_hour, send_end_hour,
      send_interval_minutes: send_interval_minutes || 60,
      ab_enabled: ab_enabled || false,
      subject_b: subject_b || '',
      body_b: body_b || '',
    })
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ campaign: data })
}
