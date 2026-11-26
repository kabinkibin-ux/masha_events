import readline from 'node:readline/promises'
import { stdin, stdout } from 'node:process'
import bcrypt from 'bcryptjs'
import { getConfig } from '../src/config/env.js'
import { connectDatabase } from '../src/database.js'
import { Admin } from '../src/models/index.js'

async function askPassword(prompt) {
  if (!stdin.isTTY || typeof stdin.setRawMode !== 'function') {
    const secret = process.env.ADMIN_PASSWORD
    if (!secret) throw new Error('Use an interactive terminal or provide ADMIN_PASSWORD for one-time setup')
    return secret
  }
  stdout.write(prompt)
  stdin.setRawMode(true)
  stdin.resume()
  stdin.setEncoding('utf8')
  return new Promise((resolve, reject) => {
    let value = ''
    const finish = (error) => {
      stdin.setRawMode(false)
      stdin.pause()
      stdin.removeListener('data', handleData)
      stdout.write('\n')
      if (error) reject(error)
      else resolve(value)
    }
    const handleData = (key) => {
      if (key === '\u0003') return finish(new Error('Setup interrupted'))
      if (key === '\r' || key === '\n') return finish()
      if (key === '\u007f' || key === '\b') {
        value = value.slice(0, -1)
        return
      }
      if (key >= ' ' && key.length === 1 && value.length < 200) {
        value += key
        stdout.write('*')
      }
    }
    stdin.on('data', handleData)
  })
}

async function main() {
  const config = getConfig()
  if (!config.mongoUri) throw new Error('Set MONGODB_URI before creating an admin')
  if (!(await connectDatabase(config))) throw new Error('Could not connect to MongoDB; no admin was created')
  const existing = await Admin.countDocuments({})
  if (existing > 0) throw new Error('An admin already exists; initial setup is one-time only')

  let email = process.env.ADMIN_EMAIL || ''
  if (!email && stdin.isTTY) {
    const prompt = readline.createInterface({ input: stdin, output: stdout })
    email = await prompt.question('Admin email: ')
    prompt.close()
  }
  email = email.trim().toLowerCase()
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Enter a valid admin email address')

  const password = await askPassword('Admin password (12+ characters): ')
  if (password.length < 12 || password.length > 200) throw new Error('Password must contain 12-200 characters')
  await Admin.create({ email, passwordHash: await bcrypt.hash(password, 12) })
  console.info(`Admin "${email}" created. Remove ADMIN_EMAIL and ADMIN_PASSWORD from the environment if set.`)
}

main()
  .catch((error) => {
    console.error(`Admin setup failed: ${error.message}`)
    process.exitCode = 1
  })
  .finally(async () => {
    const mongoose = await import('mongoose')
    if (mongoose.default.connection.readyState) await mongoose.default.disconnect()
  })
