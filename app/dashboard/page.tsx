'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'

interface Stats {
  totalLeads: number
  activeCampaigns: number
  dailyLimit: number
  sentToday: number
  sentTotal: number
  replies: number
  replyRate: string
}

interface Campaign {
  id: string
  name: string
  status: string
}

export default function Dashboard() {
  const [stats, setStats] = useState<Stats | null>(null)
  const [campaigns, setCampaigns] = useState<Campaign[]>([])
  const [selectedCampaign, setSelectedCampaign] = useState<string>('all')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/campaigns')
      .then(r => r.json())
      .then(data => setCampaigns(data.campaigns || []))
  }, [])

  useEffect(() => {
    setLoading(true)
    const url = selectedCampaign === 'all' ? '/api/stats' : `/api/stats?campaign=${selectedCampaign}`
    fetch(url)
      .then(r => r.json())
      .then(data => { setStats(data); setLoading(false) })
      .catch(() => setLoading(false))
  }, [selectedCampaign])

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center h-64">
        <div className="text-gray-400 text-sm">Loading...</div>
      </div>
    )
  }

  const cards = [
    {
      label: 'Sent Today',
      value: stats?.sentToday ?? 0,
      sub: stats?.dailyLimit ? `of ${stats.dailyLimit} daily limit` : 'no active campaigns',
      icon: '📤',
      color: 'text-indigo-600',
      bg: 'bg-indigo-50',
    },
    {
      label: 'Total Sent',
      value: stats?.sentTotal ?? 0,
      sub: 'all time',
      icon: '✉️',
      color: 'text-blue-600',
      bg: 'bg-blue-50',
    },
    {
      label: 'Replies',
      value: stats?.replies ?? 0,
      sub: `${stats?.replyRate ?? '0%'} reply rate`,
      icon: '💬',
      color: 'text-emerald-600',
      bg: 'bg-emerald-50',
    },
    {
      label: 'Total Leads',
      value: stats?.totalLeads ?? 0,
      sub: selectedCampaign === 'all' ? 'in database' : 'in this campaign',
      icon: '👥',
      color: 'text-orange-600',
      bg: 'bg-orange-50',
    },
  ]

  const sentToday = stats?.sentToday ?? 0
  const dailyLimit = stats?.dailyLimit ?? 0
  const progress = dailyLimit > 0 ? Math.min(100, (sentToday / dailyLimit) * 100) : 0

  return (
    <div className="p-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Dashboard</h1>
          <p className="text-gray-500 mt-1 text-sm">Overview of your outreach activity</p>
        </div>
        <select
          value={selectedCampaign}
          onChange={e => setSelectedCampaign(e.target.value)}
          className="bg-white border border-gray-200 text-gray-600 text-sm rounded-lg px-3 py-2 focus:outline-none focus:border-accent-500 shadow-sm"
        >
          <option value="all">All campaigns</option>
          {campaigns.map(c => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 gap-4 mb-6 lg:grid-cols-4">
        {cards.map(card => (
          <div key={card.label} className="bg-white rounded-xl border border-gray-100 shadow-card p-5">
            <div className={`w-9 h-9 ${card.bg} rounded-lg flex items-center justify-center text-lg mb-4`}>
              {card.icon}
            </div>
            <div className={`text-3xl font-bold ${card.color}`}>{card.value}</div>
            <div className="text-gray-800 text-sm font-medium mt-1">{card.label}</div>
            <div className="text-gray-400 text-xs mt-0.5">{card.sub}</div>
          </div>
        ))}
      </div>

      {/* Bottom row */}
      <div className="grid grid-cols-2 gap-4">
        {/* Daily progress */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-card p-5">
          <h3 className="text-gray-900 font-medium text-sm mb-4">Daily Progress</h3>
          <div className="mb-3">
            <div className="flex justify-between text-xs text-gray-400 mb-2">
              <span>{sentToday} sent today</span>
              <span>{dailyLimit > 0 ? `${dailyLimit} limit` : 'no limit set'}</span>
            </div>
            <div className="bg-gray-100 rounded-full h-2">
              <div
                className="bg-accent-500 rounded-full h-2 transition-all"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
          <div className="text-gray-400 text-xs">
            {dailyLimit > 0 ? `${dailyLimit - sentToday} remaining today` : 'No active campaigns'}
          </div>
        </div>

        {/* Active campaigns */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-card p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-gray-900 font-medium text-sm">Active Campaigns</h3>
            <Link
              href="/campaigns/new"
              className="text-xs text-accent-600 hover:text-accent-500 font-medium"
            >
              + New
            </Link>
          </div>
          <div className="text-4xl font-bold text-gray-900">{stats?.activeCampaigns ?? 0}</div>
          <div className="text-gray-400 text-xs mt-1">campaigns currently running</div>
        </div>
      </div>
    </div>
  )
}
