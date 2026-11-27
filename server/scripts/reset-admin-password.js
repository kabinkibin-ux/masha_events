import readline from 'node:readline/promises'
import { stdin, stdout } from 'node:process'
import bcrypt from 'bcryptjs'
import mongoose from 'mongoose'
import { getConfig } from '../src/config/env.js'
import { connectDatabase } from '../src/database.js'
import { Admin } from '../src/models/index.js'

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

async function main() {
  if (!stdin.isTTY || typeof stdin.setRawMode !== 'function') {
    throw new Error('Run this command from an interactive terminal')
  }

  const config = getConfig()
  if (!config.mongoUri) throw new Error('Set MONGODB_URI before resetting an admin password')

  const prompt = readline.createInterface({ input: stdin, output: stdout })
  const email = (await prompt.question('Admin email to reset: ')).trim().toLowerCase()
  prompt.close()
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
