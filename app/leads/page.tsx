'use client'

import { useEffect, useState, useRef } from 'react'
import Papa from 'papaparse'

interface Lead {
  id: string; email: string; first_name: string; last_name: string
  company: string; personalization: string; status: string
  lead_list_id: string | null; created_at: string
}
interface LeadList { id: string; name: string }

const statusConfig: Record<string, { color: string; dot: string }> = {
  active:       { color: 'text-emerald-700 bg-emerald-50', dot: 'bg-emerald-500' },
  replied:      { color: 'text-blue-700 bg-blue-50',       dot: 'bg-blue-500' },
  unsubscribed: { color: 'text-gray-500 bg-gray-100',      dot: 'bg-gray-400' },
  bounced:      { color: 'text-red-700 bg-red-50',         dot: 'bg-red-500' },
}

export default function Leads() {
  const [leads, setLeads] = useState<Lead[]>([])
  const [leadLists, setLeadLists] = useState<LeadList[]>([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [message, setMessage] = useState('')
  const [filterList, setFilterList] = useState<string>('all')
  const [newListName, setNewListName] = useState('')
  const [selectedListForUpload, setSelectedListForUpload] = useState<string>('')
  const [showNewList, setShowNewList] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  const fetchData = () => {
    Promise.all([
      fetch('/api/leads').then(r => r.json()),
      fetch('/api/lead-lists').then(r => r.json()),
    ]).then(([leadsData, listsData]) => {
      setLeads(leadsData.leads || [])
      setLeadLists(listsData.lists || [])
      setLoading(false)
    })
  }

  useEffect(() => { fetchData() }, [])

  const createList = async () => {
    if (!newListName.trim()) return
    const res = await fetch('/api/lead-lists', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: newListName.trim() }),
    })
    const data = await res.json()
    if (data.list) {
      setLeadLists(prev => [data.list, ...prev])
      setSelectedListForUpload(data.list.id)
      setNewListName('')
      setShowNewList(false)
    }
  }

  const deleteList = async (id: string) => {
    if (!confirm('Delete this list? Leads will not be deleted, just unassigned.')) return
    await fetch('/api/lead-lists', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id }),
    })
    setLeadLists(prev => prev.filter(l => l.id !== id))
    if (filterList === id) setFilterList('all')
  }

  const handleCSV = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    setMessage('')

    // Column aliases that map to standard fields
    const knownAliases = new Set([
      'email', 'email address',
      'first_name', 'firstname', 'first name',
      'last_name', 'lastname', 'last name',
      'company', 'company name', 'organization',
      'personalization', 'personalization line', 'custom line',
    ])

    // Normalize a column name to a valid variable key (spaces → underscores)
    const toKey = (col: string) =>
      col.toLowerCase().trim().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '')

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: async (results) => {
        const rows = results.data as Record<string, string>[]

        // Collect all unique normalized column keys for this CSV
        const allColumns = [...new Set(
          rows.flatMap(row => Object.keys(row).map(k => toKey(k)))
        )].filter(Boolean)

        const normalised = rows.map(row => {
          const lower: Record<string, string> = {}
          Object.keys(row).forEach(k => { lower[k.toLowerCase().trim()] = row[k] })

          // Standard fields (with alias support)
          const email = lower.email || lower['email address'] || ''
          const first_name = lower.first_name || lower.firstname || lower['first name'] || ''
          const last_name = lower.last_name || lower.lastname || lower['last name'] || ''
          const company = lower.company || lower['company name'] || lower.organization || ''
          const personalization = lower.personalization || lower['personalization line'] || lower['custom line'] || ''

          // Everything else → custom_fields (normalized keys)
          const custom_fields: Record<string, string> = {}
          Object.entries(lower).forEach(([k, v]) => {
            if (!knownAliases.has(k)) {
              const key = toKey(k)
              if (key) custom_fields[key] = v
            }
          })

          return { email, first_name, last_name, company, personalization, custom_fields }
        }).filter(r => r.email.includes('@'))

        const res = await fetch('/api/upload', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            leads: normalised,
            lead_list_id: selectedListForUpload || null,
            columns: allColumns,
          }),
        })
        const data = await res.json()
        setMessage(`Imported ${data.inserted} leads (${data.skipped} duplicates skipped)`)
        setUploading(false)
        fetchData()
        if (fileRef.current) fileRef.current.value = ''
      },
    })
  }

  const deleteLead = async (id: string) => {
    await fetch(`/api/leads/${id}`, { method: 'DELETE' })
    setLeads(leads.filter(l => l.id !== id))
  }

  const filteredLeads = filterList === 'all' ? leads : leads.filter(l => l.lead_list_id === filterList)

  return (
    <div className="p-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Leads</h1>
          <p className="text-gray-500 mt-1 text-sm">{leads.length} total · {leadLists.length} lists</p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={selectedListForUpload}
            onChange={e => setSelectedListForUpload(e.target.value)}
            className="bg-white border border-gray-200 text-gray-600 text-sm rounded-lg px-3 py-2 focus:outline-none focus:border-accent-500 shadow-sm"
          >
            <option value="">No list</option>
            {leadLists.map(list => <option key={list.id} value={list.id}>{list.name}</option>)}
          </select>
          <label className={`cursor-pointer px-4 py-2 rounded-lg text-sm font-medium transition-colors shadow-sm ${uploading ? 'bg-gray-100 text-gray-400' : 'bg-accent-500 hover:bg-accent-600 text-white'}`}>
            {uploading ? 'Importing...' : 'Import CSV'}
            <input ref={fileRef} type="file" accept=".csv" className="hidden" onChange={handleCSV} disabled={uploading} />
          </label>
        </div>
      </div>

      {/* Lead Lists */}
      <div className="bg-white border border-gray-100 rounded-xl shadow-card p-4 mb-5">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Lead Lists</span>
          <button onClick={() => setShowNewList(!showNewList)}
            className="text-xs text-accent-600 hover:text-accent-500 font-medium">
            + New list
          </button>
        </div>

        {showNewList && (
          <div className="flex gap-2 mb-3">
            <input type="text" value={newListName} onChange={e => setNewListName(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && createList()}
              placeholder="e.g. SaaS Founders March"
              className="flex-1 bg-gray-50 border border-gray-200 rounded-lg px-3 py-1.5 text-gray-800 placeholder-gray-300 text-sm focus:outline-none focus:border-accent-500"
              autoFocus />
            <button onClick={createList}
              className="px-3 py-1.5 bg-accent-500 hover:bg-accent-600 text-white rounded-lg text-sm font-medium">
              Create
            </button>
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          <button onClick={() => setFilterList('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${filterList === 'all' ? 'bg-accent-50 text-accent-600' : 'bg-gray-50 text-gray-500 hover:text-gray-800'}`}>
            All leads ({leads.length})
          </button>
          {leadLists.map(list => (
            <div key={list.id} className="flex items-center gap-1">
              <button onClick={() => setFilterList(list.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${filterList === list.id ? 'bg-accent-50 text-accent-600' : 'bg-gray-50 text-gray-500 hover:text-gray-800'}`}>
                {list.name} ({leads.filter(l => l.lead_list_id === list.id).length})
              </button>
              <button onClick={() => deleteList(list.id)} className="text-gray-300 hover:text-red-400 text-sm px-1 transition-colors">×</button>
            </div>
          ))}
        </div>
      </div>

      {message && (
        <div className="mb-4 px-4 py-3 rounded-lg bg-emerald-50 border border-emerald-100 text-emerald-700 text-sm">
          {message}
        </div>
      )}

      <p className="text-xs text-gray-400 mb-4">
        CSV columns: <span className="font-mono text-gray-500">email, first_name, last_name, company, personalization</span> — email is required
      </p>

      {loading ? (
        <div className="text-gray-400 text-sm">Loading...</div>
      ) : filteredLeads.length === 0 ? (
        <div className="bg-white border border-gray-100 rounded-xl shadow-card p-16 text-center">
          <div className="w-12 h-12 bg-gray-50 rounded-xl flex items-center justify-center mx-auto mb-4">
            <svg width="22" height="22" fill="none" stroke="#9ca3af" strokeWidth="1.75" viewBox="0 0 24 24">
              <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" /><circle cx="9" cy="7" r="4" />
              <path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75" />
            </svg>
          </div>
          <div className="text-gray-600 font-medium">No leads here</div>
          <div className="text-gray-400 text-sm mt-1">Import a CSV to get started</div>
        </div>
      ) : (
        <div className="bg-white border border-gray-100 rounded-xl shadow-card overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50/50">
                <th className="text-left px-4 py-3 text-gray-500 font-medium text-xs">Email</th>
                <th className="text-left px-4 py-3 text-gray-500 font-medium text-xs">Name</th>
                <th className="text-left px-4 py-3 text-gray-500 font-medium text-xs">Company</th>
                <th className="text-left px-4 py-3 text-gray-500 font-medium text-xs">Personalisation</th>
                <th className="text-left px-4 py-3 text-gray-500 font-medium text-xs">Status</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {filteredLeads.map((lead, i) => {
                const sc = statusConfig[lead.status] || statusConfig.active
                return (
                  <tr key={lead.id} className={`border-b border-gray-50 hover:bg-gray-50/50 transition-colors ${i === filteredLeads.length - 1 ? 'border-0' : ''}`}>
                    <td className="px-4 py-3 text-gray-800 font-medium">{lead.email}</td>
                    <td className="px-4 py-3 text-gray-600">{[lead.first_name, lead.last_name].filter(Boolean).join(' ') || '—'}</td>
                    <td className="px-4 py-3 text-gray-400">{lead.company || '—'}</td>
                    <td className="px-4 py-3 text-gray-400 max-w-xs">
                      <span className="truncate block text-xs" title={lead.personalization}>{lead.personalization || '—'}</span>
                    </td>
                    <td className="px-4 py-3">
                      <div className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium ${sc.color}`}>
                        <div className={`w-1.5 h-1.5 rounded-full ${sc.dot}`} />
                        {lead.status}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button onClick={() => deleteLead(lead.id)}
                        className="text-gray-300 hover:text-red-400 text-xs transition-colors">
                        Delete
                      </button>
                    </td>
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
