import { NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const { leadIds }: { leadIds: string[] } = await req.json()

  if (!leadIds || leadIds.length === 0) {
    return NextResponse.json({ error: 'No lead IDs provided' }, { status: 400 })
  }

  // Check if campaign has A/B enabled
  const { data: campaign } = await supabaseAdmin
    .from('campaigns')
    .select('ab_enabled')
    .eq('id', id)
    .single()

  const abEnabled = campaign?.ab_enabled ?? false

  // Shuffle for random A/B assignment
  const shuffled = [...leadIds].sort(() => Math.random() - 0.5)

  const rows = shuffled.map((leadId, index) => ({
    campaign_id: id,
    lead_id: leadId,
    status: 'pending',
    // If A/B enabled, split 50/50
    variant: abEnabled ? (index < Math.ceil(shuffled.length / 2) ? 'a' : 'b') : 'a',
  }))

  const { data, error } = await supabaseAdmin
    .from('campaign_leads')
    .upsert(rows, { onConflict: 'campaign_id,lead_id', ignoreDuplicates: true })
    .select()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ added: data?.length ?? 0 })
}
