import { useSyncExternalStore } from 'react'

export const CLOTHES = ['36', '38', '40', '42', '44']
export const SHOES = ['35', '36', '37', '38', '39', '40', '41']
export type SizeKind = 'clothes' | 'shoes' | null

export function kindOf(category?: string): SizeKind {
  const c = (category || '').toLocaleLowerCase('az')
  if (/ayaqqab/.test(c)) return 'shoes'
  if (/çanta|canta|aksesuar/.test(c)) return null
  return 'clothes'
}

const KEY = 'ayns-sizes'
function load(): Record<string, string> {
  try { return JSON.parse(localStorage.getItem(KEY) || '{}') } catch { return {} }
}
let map: Record<string, string> = load()
const subs = new Set<() => void>()
const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f) } }

export function setSize(id: string, size: string) {
  map = { ...map, [id]: size }
  try { localStorage.setItem(KEY, JSON.stringify(map)) } catch { /* ignore */ }
  subs.forEach(f => f())
}
export const useSizes = () => useSyncExternalStore(subscribe, () => map)

export function SizePick({ p }: { p: { _id: string; category: string } }) {
  const sizes = useSizes(), kind = kindOf(p.category)
  if (!kind) return null
  const list = kind === 'shoes' ? SHOES : CLOTHES
  return (
    <select className="inp w-auto py-1 text-sm" value={sizes[p._id] ?? ''} onChange={e => setSize(p._id, e.target.value)} aria-label="Ölçü">
      <option value="">Ölçü seç</option>
      {list.map(s => <option key={s} value={s}>{s}</option>)}
    </select>
  )
}