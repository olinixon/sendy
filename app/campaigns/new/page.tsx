'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

const STANDARD_VARS = ['{{first_name}}', '{{last_name}}', '{{company}}', '{{email}}', '{{personalization}}']

export default function NewCampaign() {
  const router = useRouter()
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [abEnabled, setAbEnabled] = useState(false)
  const [availableVars, setAvailableVars] = useState<string[]>(STANDARD_VARS)
  const [form, setForm] = useState({
    name: '',
    subject: '',
    body: '',
    subject_b: '',
    body_b: '',
    daily_limit: 50,
    send_start_hour: 9,
    send_end_hour: 17,
    send_interval_minutes: 60,
  })

  useEffect(() => {
    fetch('/api/lead-lists')
      .then(r => r.json())
      .then(data => {
        const lists: { columns?: string[] }[] = data.lists || []
        const customCols = [...new Set(lists.flatMap(l => l.columns || []))]
          .filter(col => {
            const v = `{{${col}}}`
            return !STANDARD_VARS.includes(v)
          })
          .map(col => `{{${col}}}`)
        setAvailableVars([...STANDARD_VARS, ...customCols])
      })
  }, [])

  const set = (field: string, value: string | number | boolean) =>
    setForm(prev => ({ ...prev, [field]: value }))

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.name || !form.subject || !form.body) {
      setError('Please fill in name, subject, and email body')
      return
    }
    if (abEnabled && (!form.subject_b || !form.body_b)) {
      setError('Please fill in both A/B variants')
      return
    }
    setSaving(true)
    setError('')

    const res = await fetch('/api/campaigns', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...form, ab_enabled: abEnabled }),
    })
    const data = await res.json()

    if (data.campaign?.id) {
      router.push(`/campaigns/${data.campaign.id}`)
    } else {
      setError(data.error || 'Failed to create campaign')
      setSaving(false)
    }
  }

  const insertVar = (field: 'body' | 'body_b', v: string) =>
    set(field, (form[field] || '') + v)

  const intervalOptions = [
    { value: 5, label: 'Every 5 min' },
    { value: 10, label: 'Every 10 min' },
    { value: 15, label: 'Every 15 min' },
    { value: 30, label: 'Every 30 min' },
    { value: 60, label: 'Every hour' },
    { value: 120, label: 'Every 2 hours' },
  ]

  const inputClass = "w-full bg-white border border-gray-200 rounded-lg px-4 py-2.5 text-gray-900 placeholder-gray-300 text-sm focus:outline-none focus:border-accent-500 focus:ring-1 focus:ring-accent-500/20 transition-colors"
  const labelClass = "block text-sm font-medium text-gray-700 mb-1.5"

  return (
    <div className="p-8 max-w-2xl">
      <div className="flex items-center gap-2 mb-8 text-sm">
        <Link href="/campaigns" className="text-gray-400 hover:text-gray-600 transition-colors">Campaigns</Link>
        <span className="text-gray-300">/</span>
        <span className="text-gray-700 font-medium">New Campaign</span>
      </div>

      <h1 className="text-2xl font-semibold text-gray-900 mb-8">Create Campaign</h1>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Name */}
        <div>
          <label className={labelClass}>Campaign Name</label>
          <input
            type="text"
            value={form.name}
            onChange={e => set('name', e.target.value)}
            placeholder="e.g. SaaS Founders Outreach March"
            className={inputClass}
          />
        </div>

        {/* A/B Toggle */}
        <div className="flex items-center justify-between bg-white border border-gray-200 rounded-xl px-4 py-3.5">
          <div>
            <div className="text-sm font-medium text-gray-800">A/B Testing</div>
            <div className="text-xs text-gray-400 mt-0.5">Write two versions — leads are split 50/50 automatically</div>
          </div>
          <button
            type="button"
            onClick={() => setAbEnabled(!abEnabled)}
            className={`relative w-11 h-6 rounded-full transition-colors ${abEnabled ? 'bg-accent-500' : 'bg-gray-200'}`}
          >
            <span className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow-sm transition-transform ${abEnabled ? 'translate-x-5' : ''}`} />
          </button>
        </div>

        {/* Version A */}
        <div className="space-y-4">
          {abEnabled && (
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-1 bg-blue-50 text-blue-600 text-xs font-semibold rounded-full">Version A</span>
            </div>
          )}

          <div>
            <label className={labelClass}>Subject Line {abEnabled ? 'A' : ''}</label>
            <input
              type="text"
              value={form.subject}
              onChange={e => set('subject', e.target.value)}
              placeholder="e.g. Quick question about {{company}}"
              className={inputClass}
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className={labelClass.replace('mb-1.5', '')}>Email Body {abEnabled ? 'A' : ''}</label>
              <div className="flex gap-1.5 flex-wrap justify-end">
                {availableVars.map(v => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => insertVar('body', v)}
                    className="text-xs text-accent-600 hover:text-accent-500 bg-accent-50 hover:bg-accent-100 px-2 py-0.5 rounded-md transition-colors font-mono"
                  >
                    {v}
                  </button>
                ))}
              </div>
            </div>
            <textarea
              value={form.body}
              onChange={e => set('body', e.target.value)}
              rows={10}
              placeholder={`Hi {{first_name}},\n\n{{personalization}}\n\nWould you be open to a quick chat?\n\nBest,\nOli`}
              className={`${inputClass} resize-none font-mono text-xs leading-relaxed`}
            />
          </div>
        </div>

        {/* Version B */}
        {abEnabled && (
          <div className="space-y-4 border border-purple-100 rounded-xl p-5 bg-purple-50/30">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-1 bg-purple-50 text-purple-600 text-xs font-semibold rounded-full">Version B</span>
            </div>
            <div>
              <label className={labelClass}>Subject Line B</label>
              <input
                type="text"
                value={form.subject_b}
                onChange={e => set('subject_b', e.target.value)}
                placeholder="Alternative subject..."
                className={inputClass.replace('focus:border-accent-500 focus:ring-accent-500/20', 'focus:border-purple-400 focus:ring-purple-400/20')}
              />
            </div>
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className={labelClass.replace('mb-1.5', '')}>Email Body B</label>
                <div className="flex gap-1.5 flex-wrap justify-end">
                  {availableVars.map(v => (
                    <button key={v} type="button" onClick={() => insertVar('body_b', v)}
                      className="text-xs text-purple-600 bg-purple-50 hover:bg-purple-100 px-2 py-0.5 rounded-md transition-colors font-mono">
                      {v}
                    </button>
                  ))}
                </div>
              </div>
              <textarea
                value={form.body_b}
                onChange={e => set('body_b', e.target.value)}
                rows={10}
                placeholder="Alternative email copy..."
                className={`${inputClass} resize-none font-mono text-xs leading-relaxed`}
              />
            </div>
          </div>
        )}

        {/* Send Settings */}
        <div className="bg-white border border-gray-200 rounded-xl p-5">
          <h3 className="text-sm font-semibold text-gray-800 mb-4">Send Settings</h3>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1.5">Daily Limit</label>
              <input type="number" min={1} max={50} value={form.daily_limit}
                onChange={e => set('daily_limit', parseInt(e.target.value))}
                className={inputClass} />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1.5">Send Interval</label>
              <select value={form.send_interval_minutes}
                onChange={e => set('send_interval_minutes', parseInt(e.target.value))}
                className={inputClass}>
                {intervalOptions.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1.5">Send From (hour)</label>
              <input type="number" min={0} max={23} value={form.send_start_hour}
                onChange={e => set('send_start_hour', parseInt(e.target.value))}
                className={inputClass} />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1.5">Send Until (hour)</label>
              <input type="number" min={0} max={23} value={form.send_end_hour}
                onChange={e => set('send_end_hour', parseInt(e.target.value))}
                className={inputClass} />
            </div>
          </div>
          {form.send_interval_minutes < 60 && (
            <p className="text-xs text-amber-600 mt-3 bg-amber-50 px-3 py-2 rounded-lg">
              For intervals under 60 min, set up cron-job.org after deploying — see the Settings page.
            </p>
          )}
        </div>

        {error && (
          <div className="px-4 py-3 rounded-lg bg-red-50 border border-red-100 text-red-600 text-sm">
            {error}
          </div>
        )}

        <div className="flex gap-3 pt-2">
          <button type="submit" disabled={saving}
            className="px-6 py-2.5 bg-accent-500 hover:bg-accent-600 disabled:opacity-50 text-white rounded-lg text-sm font-medium transition-colors shadow-sm">
            {saving ? 'Creating...' : 'Create Campaign'}
          </button>
          <Link href="/campaigns"
            className="px-6 py-2.5 bg-white hover:bg-gray-50 text-gray-600 border border-gray-200 rounded-lg text-sm font-medium transition-colors">
            Cancel
          </Link>
        </div>
      </form>
    </div>
  )
}
