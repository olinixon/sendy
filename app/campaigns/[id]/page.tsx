'use client'

import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'

interface Lead {
  id: string; email: string; first_name: string; last_name: string
  company: string; personalization: string; lead_list_id?: string
}
interface LeadList { id: string; name: string }
interface CampaignLead {
  id: string; status: string; variant: string
  sent_at: string | null; replied_at: string | null; lead: Lead
}
interface Campaign {
  id: string; name: string; subject: string; body: string
  subject_b: string; body_b: string; status: string
  daily_limit: number; send_start_hour: number; send_end_hour: number
  send_interval_minutes: number; ab_enabled: boolean
}

const statusConfig: Record<string, { color: string; dot: string }> = {
  pending:  { color: 'text-gray-500 bg-gray-100', dot: 'bg-gray-400' },
  sent:     { color: 'text-blue-700 bg-blue-50',  dot: 'bg-blue-500' },
  replied:  { color: 'text-emerald-700 bg-emerald-50', dot: 'bg-emerald-500' },
  failed:   { color: 'text-red-700 bg-red-50',    dot: 'bg-red-500' },
}

export default function CampaignDetail() {
  const { id } = useParams()
  const [campaign, setCampaign] = useState<Campaign | null>(null)
  const [campaignLeads, setCampaignLeads] = useState<CampaignLead[]>([])
  const [allLeads, setAllLeads] = useState<Lead[]>([])
  const [leadLists, setLeadLists] = useState<LeadList[]>([])
  const [loading, setLoading] = useState(true)
  const [addingLeads, setAddingLeads] = useState(false)
  const [selectedLeads, setSelectedLeads] = useState<Set<string>>(new Set())
  const [showAddLeads, setShowAddLeads] = useState(false)
  const [filterListId, setFilterListId] = useState<string>('all')

  const updateStatus = async (status: string) => {
    await fetch(`/api/campaigns/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    })
    setCampaign(prev => prev ? { ...prev, status } : prev)
  }

  const fetchData = async () => {
    const [cRes, lRes, listRes] = await Promise.all([
      fetch(`/api/campaigns/${id}`),
      fetch('/api/leads'),
      fetch('/api/lead-lists'),
    ])
    const cData = await cRes.json()
    const lData = await lRes.json()
    const listData = await listRes.json()
    setCampaign(cData.campaign)
    setCampaignLeads(cData.campaignLeads || [])
    setAllLeads(lData.leads || [])
    setLeadLists(listData.lists || [])
    setLoading(false)
  }

  useEffect(() => { fetchData() }, [id])

  const enrolledIds = new Set(campaignLeads.map(cl => cl.lead.id))
  const availableLeads = allLeads
    .filter(l => !enrolledIds.has(l.id))
    .filter(l => filterListId === 'all' || l.lead_list_id === filterListId)

  const toggleLead = (leadId: string) => {
    setSelectedLeads(prev => {
      const next = new Set(prev)
      next.has(leadId) ? next.delete(leadId) : next.add(leadId)
      return next
    })
  }

  const addLeads = async () => {
    if (selectedLeads.size === 0) return
    setAddingLeads(true)
    await fetch(`/api/campaigns/${id}/leads`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ leadIds: Array.from(selectedLeads) }),
    })
    setSelectedLeads(new Set())
    setShowAddLeads(false)
    await fetchData()
    setAddingLeads(false)
  }

  if (loading) return <div className="p-8 text-gray-400 text-sm">Loading...</div>
  if (!campaign) return <div className="p-8 text-gray-400 text-sm">Campaign not found</div>

  const stats = {
    total: campaignLeads.length,
    pending: campaignLeads.filter(cl => cl.status === 'pending').length,
    sent: campaignLeads.filter(cl => cl.status === 'sent' || cl.status === 'replied').length,
    replied: campaignLeads.filter(cl => cl.status === 'replied').length,
  }
  const aLeads = campaignLeads.filter(cl => cl.variant === 'a')
  const bLeads = campaignLeads.filter(cl => cl.variant === 'b')
  const abStats = {
    a: { sent: aLeads.filter(cl => cl.status === 'sent' || cl.status === 'replied').length, replied: aLeads.filter(cl => cl.status === 'replied').length, total: aLeads.length },
    b: { sent: bLeads.filter(cl => cl.status === 'sent' || cl.status === 'replied').length, replied: bLeads.filter(cl => cl.status === 'replied').length, total: bLeads.length },
  }
  const rr = (r: number, s: number) => s > 0 ? `${((r / s) * 100).toFixed(1)}%` : '—'

  return (
    <div className="p-8">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 mb-8 text-sm">
        <Link href="/campaigns" className="text-gray-400 hover:text-gray-600 transition-colors">Campaigns</Link>
        <span className="text-gray-300">/</span>
        <span className="text-gray-700 font-medium">{campaign.name}</span>
      </div>

      {/* Header */}
      <div className="flex items-start justify-between mb-6">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">{campaign.name}</h1>
          <p className="text-gray-400 text-sm mt-1">
            Every {campaign.send_interval_minutes} min · {campaign.send_start_hour}:00–{campaign.send_end_hour}:00 · {campaign.daily_limit}/day
          </p>
        </div>
        <div className="flex items-center gap-3">
          {campaign.status !== 'completed' && (
            <div className="flex items-center gap-2">
              <span className="text-xs text-gray-400">{campaign.status === 'active' ? 'Active' : 'Paused'}</span>
              <button
                onClick={() => updateStatus(campaign.status === 'active' ? 'paused' : 'active')}
                className={`relative w-10 h-5 rounded-full transition-colors ${campaign.status === 'active' ? 'bg-emerald-500' : 'bg-gray-200'}`}
              >
                <span className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full shadow-sm transition-transform ${campaign.status === 'active' ? 'translate-x-5' : ''}`} />
              </button>
            </div>
          )}
          <button
            onClick={() => setShowAddLeads(!showAddLeads)}
            className="px-4 py-2 bg-accent-500 hover:bg-accent-600 text-white rounded-lg text-sm font-medium transition-colors shadow-sm"
          >
            + Add Leads
          </button>
        </div>
      </div>

      {/* Overall stats */}
      <div className="grid grid-cols-4 gap-3 mb-5">
        {[
          { label: 'Total', value: stats.total, color: 'text-gray-900' },
          { label: 'Pending', value: stats.pending, color: 'text-gray-500' },
          { label: 'Sent', value: stats.sent, color: 'text-blue-600' },
          { label: 'Replied', value: stats.replied, color: 'text-emerald-600' },
        ].map(s => (
          <div key={s.label} className="bg-white border border-gray-100 rounded-xl shadow-card p-4 text-center">
            <div className={`text-2xl font-bold ${s.color}`}>{s.value}</div>
            <div className="text-gray-400 text-xs mt-0.5">{s.label}</div>
          </div>
        ))}
      </div>

      {/* A/B stats */}
      {campaign.ab_enabled && (
        <div className="grid grid-cols-2 gap-3 mb-5">
          {(['a', 'b'] as const).map(v => (
            <div key={v} className={`bg-white border rounded-xl shadow-card p-4 ${v === 'a' ? 'border-blue-100' : 'border-purple-100'}`}>
              <div className={`text-xs font-semibold mb-1 ${v === 'a' ? 'text-blue-500' : 'text-purple-500'}`}>
                Version {v.toUpperCase()}
              </div>
              <div className="text-gray-600 text-xs mb-3 truncate">
                {v === 'a' ? campaign.subject : (campaign.subject_b || 'No subject')}
              </div>
              <div className="grid grid-cols-3 gap-2 text-center">
                <div>
                  <div className="text-gray-900 font-semibold">{abStats[v].total}</div>
                  <div className="text-gray-400 text-xs">leads</div>
                </div>
                <div>
                  <div className="text-blue-600 font-semibold">{abStats[v].sent}</div>
                  <div className="text-gray-400 text-xs">sent</div>
                </div>
                <div>
                  <div className={`font-semibold ${abStats[v].replied > 0 ? 'text-emerald-600' : 'text-gray-900'}`}>
                    {rr(abStats[v].replied, abStats[v].sent)}
                  </div>
                  <div className="text-gray-400 text-xs">reply rate</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add Leads Panel */}
      {showAddLeads && (
        <div className="bg-white border border-gray-100 rounded-xl shadow-card p-5 mb-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-gray-900 font-medium text-sm">Add Leads to Campaign</h3>
            <div className="flex items-center gap-3">
              {leadLists.length > 0 && (
                <select value={filterListId} onChange={e => { setFilterListId(e.target.value); setSelectedLeads(new Set()) }}
                  className="bg-gray-50 border border-gray-200 text-gray-600 text-xs rounded-lg px-3 py-1.5 focus:outline-none">
                  <option value="all">All leads ({allLeads.filter(l => !enrolledIds.has(l.id)).length})</option>
                  {leadLists.map(list => (
                    <option key={list.id} value={list.id}>
                      {list.name} ({allLeads.filter(l => !enrolledIds.has(l.id) && l.lead_list_id === list.id).length})
                    </option>
                  ))}
                </select>
              )}
              <button onClick={() => setSelectedLeads(new Set(availableLeads.map(l => l.id)))}
                className="text-xs text-accent-600 hover:text-accent-500 font-medium">
                Select all
              </button>
              <span className="text-gray-400 text-xs">{selectedLeads.size} selected</span>
            </div>
          </div>

          {availableLeads.length === 0 ? (
            <p className="text-gray-400 text-sm">No available leads. Import more from the Leads page.</p>
          ) : (
            <>
              <div className="max-h-60 overflow-y-auto space-y-0.5 mb-4 border border-gray-100 rounded-lg p-2">
                {availableLeads.map(lead => (
                  <label key={lead.id} className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-gray-50 cursor-pointer">
                    <input type="checkbox" checked={selectedLeads.has(lead.id)}
                      onChange={() => toggleLead(lead.id)} className="accent-indigo-500 w-4 h-4" />
                    <span className="text-sm text-gray-800">{lead.email}</span>
                    <span className="text-xs text-gray-400">
                      {[lead.first_name, lead.last_name].filter(Boolean).join(' ')}
                      {lead.company ? ` · ${lead.company}` : ''}
                    </span>
                  </label>
                ))}
              </div>
              <button onClick={addLeads} disabled={selectedLeads.size === 0 || addingLeads}
                className="px-4 py-2 bg-accent-500 hover:bg-accent-600 disabled:opacity-40 text-white rounded-lg text-sm font-medium transition-colors shadow-sm">
                {addingLeads ? 'Adding...' : `Add ${selectedLeads.size} Lead${selectedLeads.size !== 1 ? 's' : ''}`}
              </button>
            </>
          )}
        </div>
      )}

      {/* Leads table */}
      {campaignLeads.length === 0 ? (
        <div className="bg-white border border-gray-100 rounded-xl shadow-card p-12 text-center">
          <div className="text-gray-400 font-medium">No leads added yet</div>
          <div className="text-gray-300 text-sm mt-1">Click &quot;Add Leads&quot; to enrol leads in this campaign</div>
        </div>
      ) : (
        <div className="bg-white border border-gray-100 rounded-xl shadow-card overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50/50">
                <th className="text-left px-4 py-3 text-gray-500 font-medium text-xs">Lead</th>
                {campaign.ab_enabled && <th className="text-left px-4 py-3 text-gray-500 font-medium text-xs">Variant</th>}
                <th className="text-left px-4 py-3 text-gray-500 font-medium text-xs">Status</th>
                <th className="text-left px-4 py-3 text-gray-500 font-medium text-xs">Sent</th>
                <th className="text-left px-4 py-3 text-gray-500 font-medium text-xs">Replied</th>
              </tr>
            </thead>
            <tbody>
              {campaignLeads.map((cl, i) => {
                const sc = statusConfig[cl.status] || statusConfig.pending
                return (
                  <tr key={cl.id} className={`border-b border-gray-50 hover:bg-gray-50/50 transition-colors ${i === campaignLeads.length - 1 ? 'border-0' : ''}`}>
                    <td className="px-4 py-3">
                      <div className="text-gray-800 font-medium">{cl.lead.email}</div>
                      <div className="text-gray-400 text-xs mt-0.5">
                        {[cl.lead.first_name, cl.lead.last_name].filter(Boolean).join(' ')}
                        {cl.lead.company ? ` · ${cl.lead.company}` : ''}
                      </div>
                    </td>
                    {campaign.ab_enabled && (
                      <td className="px-4 py-3">
                        <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${cl.variant === 'b' ? 'text-purple-600 bg-purple-50' : 'text-blue-600 bg-blue-50'}`}>
                          {cl.variant?.toUpperCase() || 'A'}
                        </span>
                      </td>
                    )}
                    <td className="px-4 py-3">
                      <div className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium ${sc.color}`}>
                        <div className={`w-1.5 h-1.5 rounded-full ${sc.dot}`} />
                        {cl.status}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-gray-400 text-xs">{cl.sent_at ? new Date(cl.sent_at).toLocaleDateString() : '—'}</td>
                    <td className="px-4 py-3 text-gray-400 text-xs">{cl.replied_at ? new Date(cl.replied_at).toLocaleDateString() : '—'}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
