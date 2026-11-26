import nodemailer from 'nodemailer'

export function createNotifier(config, logger = console) {
  const smtp = config.smtp
  const enabled = Boolean(smtp.host && smtp.from && smtp.recipient)
  const transporter = enabled ? nodemailer.createTransport({
    host: smtp.host,
    port: smtp.port,
    secure: smtp.secure,
    auth: smtp.user ? { user: smtp.user, pass: smtp.pass } : undefined,
  }) : null

  return {
    enabled,
    async notify(subject, text) {
      if (!transporter) return false
      try {
        await transporter.sendMail({ from: smtp.from, to: smtp.recipient, subject, text })
        return true
      } catch {
        logger.error('Notification email could not be sent')
        return false
      }
    },
  }
}
