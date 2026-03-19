import imapSimple from 'imap-simple'
import { simpleParser } from 'mailparser'

export async function checkReplies(): Promise<Array<{
  messageId: string
  inReplyTo: string
  references: string[]
  from: string
  subject: string
  date: Date
}>> {
  const config = {
    imap: {
      user: process.env.GMAIL_USER!,
      password: process.env.GMAIL_APP_PASSWORD!,
      host: 'imap.gmail.com',
      port: 993,
      tls: true,
      authTimeout: 10000,
      tlsOptions: { rejectUnauthorized: false },
    },
  }

  let connection
  const replies: Array<{
    messageId: string
    inReplyTo: string
    references: string[]
    from: string
    subject: string
    date: Date
  }> = []

  try {
    connection = await imapSimple.connect(config)
    await connection.openBox('INBOX')

    // Search for emails received in the last 48 hours
    const yesterday = new Date()
    yesterday.setHours(yesterday.getHours() - 48)

    const searchCriteria = [['SINCE', yesterday.toISOString()]]
    const fetchOptions = {
      bodies: ['HEADER', 'TEXT', ''],
      markSeen: false,
    }

    const messages = await connection.search(searchCriteria, fetchOptions)

    for (const message of messages) {
      const allParts = message.parts.find((p: { which: string }) => p.which === '')
      if (!allParts) continue

      try {
        const parsed = await simpleParser(allParts.body)

        // Only process emails that are replies (have In-Reply-To header)
        const inReplyTo = parsed.inReplyTo
        if (!inReplyTo) continue

        const references = parsed.references
          ? (Array.isArray(parsed.references) ? parsed.references : [parsed.references])
          : []

        const fromAddress =
          parsed.from?.value?.[0]?.address ||
          (typeof parsed.from?.text === 'string' ? parsed.from.text : '')

        replies.push({
          messageId: parsed.messageId || '',
          inReplyTo: inReplyTo as string,
          references,
          from: fromAddress,
          subject: parsed.subject || '',
          date: parsed.date || new Date(),
        })
      } catch {
        // Skip malformed emails
        continue
      }
    }
  } finally {
    if (connection) {
      connection.end()
    }
  }

  return replies
}
