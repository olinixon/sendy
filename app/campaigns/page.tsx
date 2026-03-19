'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'

interface Campaign {
  id: string
  name: string
  subject: string
  status: string
  daily_limit: number
  ab_enabled: boolean
  send_interval_minutes: number
  created_at: string
  _count?: { sent: number; replied: number; pending: number }
}

const statusConfig: Record<string, { label: string; color: string; dot: string }> = {
  draft:     { label: 'Draft',     color: 'text-gray-500 bg-gray-100',       dot: 'bg-gray-400' },
  active:    { label: 'Active',    color: 'text-emerald-700 bg-emerald-50',   dot: 'bg-emerald-500' },
  paused:    { label: 'Paused',    color: 'text-amber-700 bg-amber-50',       dot: 'bg-amber-400' },
  completed: { label: 'Completed', color: 'text-blue-700 bg-blue-50',         dot: 'bg-blue-500' },
}

export default function Campaigns() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/campaigns')
      .then(r => r.json())
      .then(data => { setCampaigns(data.campaigns || []); setLoading(false) })
  }, [])

  const updateStatus = async (id: string, status: string) => {
    await fetch(`/api/campaigns/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    })
    setCampaigns(prev => prev.map(c => c.id === id ? { ...c, status } : c))
  }

  const deleteCampaign = async (id: string) => {
    if (!confirm('Delete this campaign? This cannot be undone.')) return
    await fetch(`/api/campaigns/${id}`, { method: 'DELETE' })
    setCampaigns(prev => prev.filter(c => c.id !== id))
  }

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Campaigns</h1>
          <p className="text-gray-500 mt-1 text-sm">{campaigns.length} total</p>
        </div>
        <Link
          href="/campaigns/new"
          className="px-4 py-2 bg-accent-500 hover:bg-accent-600 text-white rounded-lg text-sm font-medium transition-colors shadow-sm"
        >
          + New Campaign
        </Link>
      </div>

      {loading ? (
        <div className="text-gray-400 text-sm">Loading...</div>
      ) : campaigns.length === 0 ? (
        <div className="bg-white border border-gray-100 rounded-xl shadow-card p-16 text-center">
          <div className="w-12 h-12 bg-accent-50 rounded-xl flex items-center justify-center mx-auto mb-4">
            <svg width="22" height="22" fill="none" stroke="#6366f1" strokeWidth="1.75" viewBox="0 0 24 24">
              <path d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
            </svg>
          </div>
          <div className="text-gray-800 font-medium">No campaigns yet</div>
          <div className="text-gray-400 text-sm mt-1">Create your first campaign to start sending</div>
          <Link
            href="/campaigns/new"
            className="inline-block mt-5 px-5 py-2.5 bg-accent-500 hover:bg-accent-600 text-white rounded-lg text-sm font-medium transition-colors"
          >
            Create Campaign
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {campaigns.map(campaign => {
            const s = statusConfig[campaign.status] || statusConfig.draft
            const replyRate = (campaign._count?.sent ?? 0) > 0
              ? `${(((campaign._count?.replied ?? 0) / (campaign._count?.sent ?? 1)) * 100).toFixed(1)}%`
              : '—'

            return (
              <div key={campaign.id} className="bg-white border border-gray-100 rounded-xl shadow-card p-5 hover:shadow-card-hover transition-shadow">
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3 mb-1">
                      <div className={`flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium ${s.color}`}>
                        <div className={`w-1.5 h-1.5 rounded-full ${s.dot}`} />
                        {s.label}
                      </div>
                      {campaign.ab_enabled && (
                        <span className="px-2 py-0.5 bg-purple-50 text-purple-600 text-xs font-medium rounded-full">A/B</span>
                      )}
                    </div>
                    <h3 className="text-gray-900 font-semibold text-base truncate mt-1">{campaign.name}</h3>
                    <p className="text-gray-400 text-sm truncate mt-0.5">Subject: {campaign.subject}</p>

                    <div className="flex items-center gap-5 mt-3">
                      <div className="text-center">
                        <div className="text-gray-900 font-semibold text-sm">{campaign._count?.sent ?? 0}</div>
                        <div className="text-gray-400 text-xs">sent</div>
                      </div>
                      <div className="w-px h-6 bg-gray-100" />
                      <div className="text-center">
                        <div className="text-emerald-600 font-semibold text-sm">{campaign._count?.replied ?? 0}</div>
                        <div className="text-gray-400 text-xs">replied</div>
                      </div>
                      <div className="w-px h-6 bg-gray-100" />
                      <div className="text-center">
                        <div className="text-gray-900 font-semibold text-sm">{replyRate}</div>
                        <div className="text-gray-400 text-xs">reply rate</div>
                      </div>
                      <div className="w-px h-6 bg-gray-100" />
                      <div className="text-center">
                        <div className="text-gray-900 font-semibold text-sm">{campaign._count?.pending ?? 0}</div>
                        <div className="text-gray-400 text-xs">pending</div>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 ml-4 shrink-0">
                    {campaign.status !== 'completed' && (
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-gray-400">
                          {campaign.status === 'active' ? 'Active' : 'Paused'}
                        </span>
                        <button
                          onClick={() => updateStatus(campaign.id, campaign.status === 'active' ? 'paused' : 'active')}
                          className={`relative w-10 h-5 rounded-full transition-colors ${campaign.status === 'active' ? 'bg-emerald-500' : 'bg-gray-200'}`}
                        >
                          <span className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full shadow-sm transition-transform ${campaign.status === 'active' ? 'translate-x-5' : ''}`} />
                        </button>
                      </div>
                    )}
                    <Link
                      href={`/campaigns/${campaign.id}`}
                      className="px-3 py-1.5 bg-gray-50 hover:bg-gray-100 text-gray-600 rounded-lg text-xs font-medium transition-colors"
                    >
                      View
                    </Link>
                    <button
                      onClick={() => deleteCampaign(campaign.id)}
                      className="px-3 py-1.5 bg-gray-50 hover:bg-red-50 text-gray-400 hover:text-red-500 rounded-lg text-xs font-medium transition-colors"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
