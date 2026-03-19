import nodemailer from 'nodemailer'

export function createTransporter() {
  return nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 587,
    secure: false,
    auth: {
      user: process.env.GMAIL_USER,
      pass: process.env.GMAIL_APP_PASSWORD,
    },
  })
}

export function personalize(template: string, lead: {
  first_name?: string
  last_name?: string
  company?: string
  email?: string
  personalization?: string
  custom_fields?: Record<string, string>
}): string {
  let result = template
    .replace(/\{\{first_name\}\}/gi, lead.first_name || '')
    .replace(/\{\{last_name\}\}/gi, lead.last_name || '')
    .replace(/\{\{company\}\}/gi, lead.company || '')
    .replace(/\{\{email\}\}/gi, lead.email || '')
    .replace(/\{\{personalization\}\}/gi, lead.personalization || '')

  if (lead.custom_fields) {
    for (const [key, value] of Object.entries(lead.custom_fields)) {
      result = result.replace(new RegExp(`\\{\\{${key}\\}\\}`, 'gi'), value || '')
    }
  }

  return result
}

export async function sendEmail({
  to,
  subject,
  body,
  fromName,
}: {
  to: string
  subject: string
  body: string
  fromName?: string
}): Promise<{ messageId: string }> {
  const transporter = createTransporter()

  const fromAddress = process.env.GMAIL_USER
  const displayName = fromName || process.env.GMAIL_FROM_NAME || fromAddress

  const info = await transporter.sendMail({
    from: `"${displayName}" <${fromAddress}>`,
    to,
    subject,
    text: body,
    html: body.replace(/\n/g, '<br>'),
  })

  return { messageId: info.messageId }
}
