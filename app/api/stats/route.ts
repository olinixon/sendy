import { NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const campaignId = searchParams.get('campaign') // optional filter

  const now = new Date()
  const today = new Date(now.toLocaleDateString('en-NZ', { timeZone: 'Pacific/Auckland' }) + 'T00:00:00+12:00')

  if (campaignId) {
    // Stats for a single campaign
    const [
      { data: campaign },
      { count: sentToday },
      { count: sentTotal },
      { count: replies },
      { count: totalLeads },
    ] = await Promise.all([
      supabaseAdmin.from('campaigns').select('id, name, daily_limit, status').eq('id', campaignId).single(),
      supabaseAdmin.from('email_logs').select('*', { count: 'exact', head: true }).eq('campaign_id', campaignId).eq('status', 'sent').gte('sent_at', today.toISOString()),
      supabaseAdmin.from('email_logs').select('*', { count: 'exact', head: true }).eq('campaign_id', campaignId).eq('status', 'sent'),
      supabaseAdmin.from('campaign_leads').select('*', { count: 'exact', head: true }).eq('campaign_id', campaignId).eq('status', 'replied'),
      supabaseAdmin.from('campaign_leads').select('*', { count: 'exact', head: true }).eq('campaign_id', campaignId),
    ])

    const replyRate = sentTotal && sentTotal > 0
      ? `${(((replies ?? 0) / sentTotal) * 100).toFixed(1)}%`
      : '0%'

    return NextResponse.json({
      totalLeads: totalLeads ?? 0,
      activeCampaigns: campaign?.status === 'active' ? 1 : 0,
      dailyLimit: campaign?.daily_limit ?? 0,
      sentToday: sentToday ?? 0,
      sentTotal: sentTotal ?? 0,
      replies: replies ?? 0,
      replyRate,
    })
  }

  // All campaigns
  const [
    { count: totalLeads },
    { data: activeCampaignRows },
    { count: sentToday },
    { count: sentTotal },
    { count: replies },
  ] = await Promise.all([
    supabaseAdmin.from('leads').select('*', { count: 'exact', head: true }),
    supabaseAdmin.from('campaigns').select('id, daily_limit').eq('status', 'active'),
    supabaseAdmin.from('email_logs').select('*', { count: 'exact', head: true }).eq('status', 'sent').gte('sent_at', today.toISOString()),
    supabaseAdmin.from('email_logs').select('*', { count: 'exact', head: true }).eq('status', 'sent'),
    supabaseAdmin.from('campaign_leads').select('*', { count: 'exact', head: true }).eq('status', 'replied'),
  ])

  const activeCampaigns = activeCampaignRows?.length ?? 0
  const dailyLimit = activeCampaignRows?.reduce((sum, c) => sum + (c.daily_limit ?? 0), 0) ?? 0

  const replyRate = sentTotal && sentTotal > 0
    ? `${(((replies ?? 0) / sentTotal) * 100).toFixed(1)}%`
    : '0%'

  return NextResponse.json({
    totalLeads: totalLeads ?? 0,
    activeCampaigns,
    dailyLimit,
    sentToday: sentToday ?? 0,
    sentTotal: sentTotal ?? 0,
    replies: replies ?? 0,
    replyRate,
  })
}
