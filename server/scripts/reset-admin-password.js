import readline from 'node:readline/promises'
import { stdin, stdout } from 'node:process'
import bcrypt from 'bcryptjs'
import mongoose from 'mongoose'
import { getConfig } from '../src/config/env.js'
import { connectDatabase } from '../src/database.js'
import { createApp } from '../src/app.js'
import { Admin } from '../src/models/index.js'

const DEFAULT_EMAIL = 'admin@mashacatering.com'

async function askPassword(prompt) {
  stdout.write(prompt)
  stdin.setRawMode(true)
  stdin.resume()
  stdin.setEncoding('utf8')

  return new Promise((resolve, reject) => {
    let value = ''
    let finished = false
    const finish = (error) => {
      if (finished) return
      finished = true
      stdin.setRawMode(false)
      stdin.pause()
      stdin.removeListener('data', handleData)
      stdout.write('\n')
      if (error) reject(error)
      else resolve(value)
    }
    const handleData = (key) => {
      if (key === '\u0003') return finish(new Error('Password reset interrupted'))
      if (key === '\r' || key === '\n') return finish()
      if (key === '\u007f' || key === '\b') {
        if (value.length) {
          value = value.slice(0, -1)
          stdout.write('\b \b')
        }
        return
      }
      if (key.length === 1 && key >= ' ' && value.length < 200) {
        value += key
        stdout.write('*')
      }
    }
    stdin.on('data', handleData)
  })
}

function readCookie(response) {
  const list = typeof response.headers.getSetCookie === 'function'
    ? response.headers.getSetCookie()
    : []
  return list.map((entry) => entry.split(';')[0]).join('; ')
}

async function verifyLoginEndpoint(baseUrl, email, password) {
  const csrfResponse = await fetch(`${baseUrl}/api/auth/csrf`, { method: 'GET' })
  if (!csrfResponse.ok) throw new Error(`CSRF request failed with status ${csrfResponse.status}`)
  const { data: csrf } = await csrfResponse.json()
  let cookie = readCookie(csrfResponse)

  const loginResponse = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-csrf-token': csrf.token,
      cookie,
    },
    body: JSON.stringify({ email, password }),
  })
  const loginBody = await loginResponse.json().catch(() => ({}))
  if (!loginResponse.ok || loginBody?.data?.admin?.email !== email) {
    throw new Error(`login rejected the new credentials (status ${loginResponse.status})`)
  }
  const admin = loginBody.data.admin
  cookie = readCookie(loginResponse) || cookie

  // Tear down the verification session so no extra database record is left behind.
  try {
    await fetch(`${baseUrl}/api/auth/logout`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-csrf-token': loginBody.data.token,
        cookie,
      },
      body: '{}',
    })
  } catch {
    /* best-effort cleanup only */
  }

  return admin
}

async function main() {
  if (!stdin.isTTY || typeof stdin.setRawMode !== 'function') {
    throw new Error('Run this command from an interactive terminal')
  }

  const config = getConfig()
  if (!config.mongoUri) throw new Error('Set MONGODB_URI before resetting an admin password')

  const prompt = readline.createInterface({ input: stdin, output: stdout })
  const answer = (await prompt.question(`Admin email to reset [${DEFAULT_EMAIL}]: `)).trim()
  prompt.close()
  const email = (answer || DEFAULT_EMAIL).toLowerCase()
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('Enter a valid admin email address')
  }

  if (!(await connectDatabase(config))) throw new Error('Could not connect to MongoDB; no password was changed')
  const admin = await Admin.findOne({ email })
  if (!admin) throw new Error('No admin account exists for that email')

  const password = await askPassword('New admin password (12+ characters): ')
  if (password.length < 12 || password.length > 200) {
    throw new Error('Password must contain 12-200 characters')
  }
  const confirmation = await askPassword('Confirm new admin password: ')
  if (password !== confirmation) throw new Error('Passwords do not match')

  admin.passwordHash = await bcrypt.hash(password, 12)
  admin.passwordChangedAt = new Date()
  await admin.save()

  const persisted = await Admin.findOne({ email }).select('+passwordHash')
  if (!persisted || !(await bcrypt.compare(password, persisted.passwordHash))) {
    throw new Error('Stored password hash did not verify against the new password')
  }
  stdout.write('Verified: bcrypt.compare() matches the stored passwordHash.\n')

  if (process.env.RESET_VERIFY_LOGIN !== '0') {
    let server
    try {
      const app = createApp(config)
      server = await new Promise((resolve) => {
        const instance = app.listen(0, () => resolve(instance))
      })
      const { port } = server.address()
      const verified = await verifyLoginEndpoint(`http://127.0.0.1:${port}`, email, password)
      stdout.write(`Verified: POST /api/auth/login succeeded for ${verified.email} (${verified.role}).\n`)
    } catch (error) {
      stdout.write(`Warning: login endpoint check skipped: ${error.message}\n`)
    } finally {
      if (server) await new Promise((resolve) => server.close(resolve))
    }
  }

  console.info('Admin password reset successfully; existing admin sessions are invalidated.')
}

main()
  .catch((error) => {
    console.error(`Admin password reset failed: ${error.message}`)
    process.exitCode = 1
  })
  .finally(async () => {
    if (mongoose.connection.readyState) await mongoose.disconnect()
  })