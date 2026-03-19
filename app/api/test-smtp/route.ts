import { NextResponse } from 'next/server'
import { createTransporter } from '@/lib/email'

export async function POST() {
  try {
    const transporter = createTransporter()
    await transporter.verify()
    return NextResponse.json({ ok: true, message: 'SMTP connection successful! Your Gmail credentials are working.' })
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unknown error'
    return NextResponse.json({
      ok: false,
      message: `Connection failed: ${msg}. Check your GMAIL_USER and GMAIL_APP_PASSWORD in .env.local`,
    })
  }
}
