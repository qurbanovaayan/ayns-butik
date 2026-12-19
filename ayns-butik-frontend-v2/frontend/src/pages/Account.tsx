import { useState } from 'react'
import { StatusBadge, StatusTracker, errMsg, money } from '../ui'
import { useGetMeQuery, useGetOrdersQuery, useUpdateMeMutation } from '../store'

export const payLabel = (p?: { method: string; brand?: string; last4?: string }) =>
  p?.method === 'card' ? `${p.brand} •••• ${p.last4}` : p?.method === 'cash' ? 'Nağd' : 'Köçürmə'

export default function Account() {
  const { data: me } = useGetMeQuery(), { data: orders = [] } = useGetOrdersQuery()
  const [save, { isLoading }] = useUpdateMeMutation()
  const [f, setF] = useState<{ name?: string; phone?: string; address?: string; currentPassword?: string; newPassword?: string }>({})
  const [msg, setMsg] = useState('')
  if (!me) return <p>Yüklənir...</p>
  const v = (k: 'name' | 'phone' | 'address') => f[k] ?? me[k] ?? ''
  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    try { await save({ name: v('name'), phone: v('phone'), address: v('address'), ...(f.newPassword && { currentPassword: f.currentPassword, newPassword: f.newPassword }) }).unwrap(); setMsg('Yadda saxlanıldı'); setF({}) }
    catch (x) { setMsg(errMsg(x)) }
  }
  return (
    <div className="grid gap-6 md:grid-cols-2">
      <form onSubmit={submit} className="card grid h-fit gap-3 p-4">
        <h2 className="text-xl font-bold">Profil</h2>
        <input className="inp" aria-label="Ad" value={v('name')} onChange={e => setF({ ...f, name: e.target.value })} />
        <input className="inp" aria-label="Telefon" placeholder="Telefon" value={v('phone')} onChange={e => setF({ ...f, phone: e.target.value })} />
        <input className="inp" aria-label="Ünvan" placeholder="Ünvan" value={v('address')} onChange={e => setF({ ...f, address: e.target.value })} />
        <input className="inp" type="password" aria-label="Cari şifrə" placeholder="Cari şifrə (şifrəni dəyişmək üçün)" onChange={e => setF({ ...f, currentPassword: e.target.value })} />
        <input className="inp" type="password" aria-label="Yeni şifrə" placeholder="Yeni şifrə" onChange={e => setF({ ...f, newPassword: e.target.value })} />
        {msg && <p role="status" className="text-sm text-violet">{msg}</p>}
        <button className="btn" disabled={isLoading}>Yadda saxla</button>
      </form>
      <section>
        <h2 className="mb-3 text-xl font-bold">Sifarişlərim</h2>
        {!orders.length && <p>Hələ sifariş yoxdur.</p>}
        <div className="grid gap-3">
          {orders.map(o => (
            <div key={o._id} className="card p-4">
              <div className="flex justify-between"><b>#{o._id.slice(-6).toUpperCase()}</b><StatusBadge s={o.status} /></div>
              <p className="text-sm text-muted">{new Date(o.createdAt).toLocaleDateString('az')} · {payLabel(o.payment)} · {o.payment?.status}</p>
              <p className="text-sm">{o.items.map(i => `${i.title} × ${i.qty}`).join(', ')}</p>
              <div className="my-2"><StatusTracker s={o.status} /></div>
              <b className="text-berry">{money(o.total)}</b>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
