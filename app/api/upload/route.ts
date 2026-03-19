import { NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'

interface LeadRow {
  email: string
  first_name?: string
  last_name?: string
  company?: string
  personalization?: string
  custom_fields?: Record<string, string>
}

export async function POST(req: Request) {
  const { leads, lead_list_id, columns }: {
    leads: LeadRow[]
    lead_list_id?: string
    columns?: string[]
  } = await req.json()

  if (!leads || leads.length === 0) {
    return NextResponse.json({ error: 'No leads provided' }, { status: 400 })
  }

  const rows = leads.map(l => ({
    ...l,
    custom_fields: l.custom_fields || {},
    lead_list_id: lead_list_id || null,
  }))

  const { data, error } = await supabaseAdmin
    .from('leads')
    .upsert(rows, { onConflict: 'email', ignoreDuplicates: true })
    .select()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  // Save the detected columns to the lead list so campaigns can show available variables
  if (lead_list_id && columns?.length) {
    const { data: list } = await supabaseAdmin
      .from('lead_lists')
      .select('columns')
      .eq('id', lead_list_id)
      .single()

    const existing: string[] = list?.columns || []
    const merged = [...new Set([...existing, ...columns])]

    await supabaseAdmin
      .from('lead_lists')
      .update({ columns: merged })
      .eq('id', lead_list_id)
  }

  const inserted = data?.length ?? 0
  const skipped = leads.length - inserted

  return NextResponse.json({ inserted, skipped })
}
