'use client'

import { useState } from 'react'

export default function Settings() {
  const [testing, setTesting] = useState(false)
  const [testResult, setTestResult] = useState<{ ok: boolean; message: string } | null>(null)

  const testConnection = async () => {
    setTesting(true)
    setTestResult(null)
    try {
      const res = await fetch('/api/test-smtp', { method: 'POST' })
      const data = await res.json()
      setTestResult(data)
    } catch {
      setTestResult({ ok: false, message: 'Request failed' })
    }
    setTesting(false)
  }

  const envVars = [
    { key: 'NEXT_PUBLIC_SUPABASE_URL', description: 'Your Supabase project URL' },
    { key: 'NEXT_PUBLIC_SUPABASE_ANON_KEY', description: 'Supabase anon/public key' },
    { key: 'SUPABASE_SERVICE_ROLE_KEY', description: 'Supabase service role key (keep secret)' },
    { key: 'GMAIL_USER', description: 'Your sending email address' },
    { key: 'GMAIL_APP_PASSWORD', description: 'Gmail App Password (not your real password)' },
    { key: 'GMAIL_FROM_NAME', description: 'Display name on outgoing emails' },
    { key: 'CRON_SECRET', description: 'Random string to secure cron endpoints' },
  ]

  return (
    <div className="p-8 max-w-2xl">
      <div className="mb-8">
        <h1 className="text-2xl font-semibold text-gray-900">Settings</h1>
        <p className="text-gray-500 mt-1 text-sm">Configuration and connection details</p>
      </div>

      <div className="space-y-4">
        {/* SMTP Test */}
        <div className="bg-white border border-gray-100 rounded-xl shadow-card p-5">
          <h3 className="text-gray-900 font-semibold mb-1">Test SMTP Connection</h3>
          <p className="text-gray-400 text-sm mb-4">
            Verify your Gmail credentials are working
          </p>
          <button onClick={testConnection} disabled={testing}
            className="px-4 py-2 bg-accent-500 hover:bg-accent-600 disabled:opacity-50 text-white rounded-lg text-sm font-medium transition-colors shadow-sm">
            {testing ? 'Testing...' : 'Test Connection'}
          </button>
          {testResult && (
            <div className={`mt-3 px-4 py-3 rounded-lg text-sm ${testResult.ok ? 'bg-emerald-50 border border-emerald-100 text-emerald-700' : 'bg-red-50 border border-red-100 text-red-600'}`}>
              {testResult.message}
            </div>
          )}
        </div>

        {/* Sending Schedule */}
        <div className="bg-white border border-gray-100 rounded-xl shadow-card p-5">
          <h3 className="text-gray-900 font-semibold mb-1">Sending Schedule</h3>
          <div className="text-gray-500 text-sm space-y-3">
            <p>
              Emails are sent automatically by a cron job that runs <strong className="text-gray-700">once per hour</strong> when deployed on Vercel&apos;s free plan.
            </p>
            <p>
              For more frequent sending (e.g. every 5 minutes), use{' '}
              <strong className="text-gray-700">cron-job.org</strong> (free):
            </p>
            <ol className="list-decimal list-inside space-y-1.5 text-sm text-gray-500 bg-gray-50 rounded-lg p-4">
              <li>Sign up at cron-job.org</li>
              <li>Create a new cron job pointing to your deployed URL + <code className="bg-white border border-gray-200 px-1.5 py-0.5 rounded text-xs font-mono">/api/cron/send</code></li>
              <li>Set your desired schedule (e.g. <code className="bg-white border border-gray-200 px-1.5 py-0.5 rounded text-xs font-mono">*/5 * * * *</code> for every 5 min)</li>
              <li>Add a request header: <code className="bg-white border border-gray-200 px-1.5 py-0.5 rounded text-xs font-mono">Authorization: Bearer YOUR_CRON_SECRET</code></li>
            </ol>
          </div>
        </div>

        {/* Env Vars */}
        <div className="bg-white border border-gray-100 rounded-xl shadow-card p-5">
          <h3 className="text-gray-900 font-semibold mb-1">Environment Variables</h3>
          <p className="text-gray-400 text-sm mb-4">
            Set these in <code className="bg-gray-100 px-1.5 py-0.5 rounded text-xs font-mono">.env.local</code> locally,
            or in Vercel under Project Settings → Environment Variables.
          </p>
          <div className="space-y-3">
            {envVars.map(v => (
              <div key={v.key} className="flex items-start gap-3">
                <code className="text-xs bg-gray-50 border border-gray-200 text-accent-600 px-2 py-1 rounded-md font-mono shrink-0 mt-0.5">
                  {v.key}
                </code>
                <span className="text-gray-500 text-sm">{v.description}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
