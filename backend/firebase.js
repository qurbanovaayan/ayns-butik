import 'dotenv/config'
import { initializeApp, cert, getApps } from 'firebase-admin/app'
import { readFileSync } from 'node:fs'
import { getFirestore, Timestamp } from 'firebase-admin/firestore'

const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON
const path = process.env.FIREBASE_SERVICE_ACCOUNT_PATH
if (!raw && !path) throw new Error('FIREBASE_SERVICE_ACCOUNT_JSON və ya FIREBASE_SERVICE_ACCOUNT_PATH təyin edilməyib')
let serviceAccount
try {
  serviceAccount = path ? JSON.parse(readFileSync(path, 'utf8')) : JSON.parse(raw)
  if (serviceAccount.private_key) serviceAccount.private_key = serviceAccount.private_key.replace(/\\n/g, '\n')
} catch {
  throw new Error('FIREBASE_SERVICE_ACCOUNT_JSON düzgün JSON formatında deyil')
}
if (!getApps().length) initializeApp({ credential: cert(serviceAccount), projectId: process.env.FIREBASE_PROJECT_ID || serviceAccount.project_id })
export const db = getFirestore()
export { Timestamp }
export const now = () => Timestamp.now()
export const iso = value => value?.toDate ? value.toDate().toISOString() : value instanceof Date ? value.toISOString() : value || null
export const withId = (doc, extra = {}) => ({ _id: doc.id, ...doc.data(), ...extra })
