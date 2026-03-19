/** @type {import('next').NextConfig} */
const nextConfig = {
  serverExternalPackages: ['nodemailer', 'imap-simple', 'mailparser'],
}

module.exports = nextConfig
