import { Fragment, useMemo, useState } from 'react'
import { CATEGORIES, Img, StatusBadge, errMsg, money, statusColor, statusLabel } from '../ui'
import { payLabel } from './Account'
import { CATALOG } from '../catalog'
import {
  useDeleteProductMutation, useDeleteUserMutation, useGetOrdersQuery, useGetProductsQuery, useGetUsersQuery,
  useSaveProductMutation, useUpdateOrderMutation, useUpdateUserMutation, useAppSelector, type Order, type Product
} from '../store'

const tabs = ['Panel', 'Sifarişlər', 'Məhsullar', 'İstifadəçilər'] as const
const statuses = ['Yeni', 'Göndərildi', 'Çatdırıldı', 'Ləğv edildi']
const empty = { title: '', price: '', category: '', image: '', description: '' }

type Mode = 'day' | 'week' | 'month'
type Bucket = { start: Date; label: string; paid: number; pending: number }
const isSale = (o: Order) => o.status !== 'Ləğv edildi'
const isPaid = (o: Order) => o.status !== 'Ləğv edildi' && o.payment?.status === 'Ödənilib'
const isPending = (o: Order) => o.status !== 'Ləğv edildi' && o.payment?.status !== 'Ödənilib'
const sod = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate())
const mondayOf = (d: Date) => { const x = sod(d); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x }

function makeBuckets(orders: Order[], mode: Mode): Bucket[] {
  const now = new Date(), n = mode === 'day' ? 14 : 12, out: Bucket[] = []
  for (let i = n - 1; i >= 0; i--) {
    let start: Date, label: string
    if (mode === 'day') { start = sod(now); start.setDate(start.getDate() - i); label = start.toLocaleDateString('az', { day: 'numeric', month: 'short' }) }
    else if (mode === 'week') { start = mondayOf(now); start.setDate(start.getDate() - i * 7); label = start.toLocaleDateString('az', { day: 'numeric', month: 'short' }) }
    else { start = new Date(now.getFullYear(), now.getMonth() - i, 1); label = start.toLocaleDateString('az', { month: 'short' }) }
    out.push({ start, label, paid: 0, pending: 0 })
  }
  for (const o of orders) {
    const t = new Date(o.createdAt).getTime()
    if (Number.isNaN(t) || t < out[0].start.getTime()) continue
    let k = out.length - 1
    while (k > 0 && out[k].start.getTime() > t) k--
    if (isPaid(o)) out[k].paid += o.total; else if (isPending(o)) out[k].pending += o.total
  }
  return out
}

function niceMax(v: number) { if (v <= 0) return 100; const p = 10 ** Math.floor(Math.log10(v)), m = v / p; return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * p }

function RevenueChart({ orders }: { orders: Order[] }) {
  const [mode, setMode] = useState<Mode>('day'), [hover, setHover] = useState<number | null>(null)
  const data = useMemo(() => makeBuckets(orders, mode), [orders, mode])
  const W = 720, H = 280, L = 52, B = 30, T = 12
  const max = niceMax(Math.max(...data.map(b => b.paid + b.pending)))
  const bw = (W - L) / data.length, y = (v: number) => T + (H - T - B) * (1 - v / max)
  const sel = hover !== null ? data[hover] : null
  const paidTotal = data.reduce((s, b) => s + b.paid, 0)
  const salesTotal = data.reduce((s, b) => s + b.paid + b.pending, 0)
  const modes: [Mode, string][] = [['day', 'Günlük'], ['week', 'Həftəlik'], ['month', 'Aylıq']]
  return (
    <section className="card p-5">
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <div className="mr-auto"><h2 className="text-lg font-bold">Gəlir qrafiki</h2><p className="text-sm text-muted">{sel ? `${sel.label}: satış ${money(sel.paid + sel.pending)} · ödənilib ${money(sel.paid)} · gözləyir ${money(sel.pending)}` : `Seçilmiş dövrdə satış: ${money(salesTotal)} · ödənilib: ${money(paidTotal)}`}</p></div>
        {modes.map(([k, l]) => <button key={k} className={'chip ' + (mode === k ? 'chip-on' : '')} onClick={() => setMode(k)}>{l}</button>)}
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Gəlir qrafiki" onMouseLeave={() => setHover(null)}>
        {[0, 1, 2, 3, 4].map(i => { const v = max * i / 4; return <g key={i}><line x1={L} x2={W} y1={y(v)} y2={y(v)} stroke="#eaded8" strokeDasharray={i ? '3 4' : ''} /><text x={L - 8} y={y(v) + 4} textAnchor="end" fontSize="11" fill="#8a797c">{Math.round(v)}</text></g> })}
        {data.map((b, i) => {
          const x = L + i * bw + bw * .18, w = bw * .64, hp = y(b.paid), ht = y(b.paid + b.pending)
          return (
            <g key={i} onMouseEnter={() => setHover(i)} onClick={() => setHover(i)}>
              <rect x={L + i * bw} y={T} width={bw} height={H - T - B} fill={hover === i ? '#a84f6811' : 'transparent'} />
              <rect x={x} y={hp} width={w} height={Math.max(0, H - B - hp)} rx="4" fill="#a84f68" />
              <rect x={x} y={ht} width={w} height={Math.max(0, hp - ht)} rx="4" fill="#a84f6840" />
              {(data.length <= 12 || i % 2 === 0) && <text x={L + i * bw + bw / 2} y={H - 10} textAnchor="middle" fontSize="11" fill="#8a797c">{b.label}</text>}
              <title>{`${b.label}: ${money(b.paid + b.pending)}`}</title>
            </g>
          )
        })}
      </svg>
      <div className="mt-2 flex gap-4 text-xs text-muted"><span><i className="mr-1 inline-block h-2.5 w-2.5 rounded-sm bg-berry" />Ödənilib</span><span><i className="mr-1 inline-block h-2.5 w-2.5 rounded-sm bg-berry/25" />Ödəniş gözləyir</span></div>
    </section>
  )
}

function Kpi({ label, value, note, tone }: { label: string; value: string | number; note?: string; tone?: 'up' | 'down' }) {
  return <div className="card p-4"><div className="text-sm text-muted">{label}</div><b className="font-display text-2xl text-plum md:text-3xl">{value}</b>{note && <div className={'mt-1 text-xs font-bold ' + (tone === 'down' ? 'text-berry' : tone === 'up' ? 'text-sage' : 'text-muted')}>{note}</div>}</div>
}

// Şəkli indiki məhsuldan götürür, tapılmasa sifarişdəkini göstərir
function TopImg({ title, image }: { title: string; image?: string }) {
  const { data: products = [] } = useGetProductsQuery()
  const current = products.find(p => p.title === title)?.image
  return <Img src={current || image} alt={title} />
}

function Dashboard({ orders, usersCount, productsCount }: { orders: Order[]; usersCount: number; productsCount: number }) {
  const s = useMemo(() => {
    const now = new Date(), today = sod(now), wk = mondayOf(now), mo = new Date(now.getFullYear(), now.getMonth(), 1), pmo = new Date(now.getFullYear(), now.getMonth() - 1, 1)
    const sumBy = (pred: (o: Order) => boolean, f: (d: Date) => boolean) => orders.filter(o => pred(o) && f(new Date(o.createdAt))).reduce((a, o) => a + o.total, 0)
    const sales = (f: (d: Date) => boolean) => sumBy(isSale, f)
    const paid = (f: (d: Date) => boolean) => sumBy(isPaid, f)
    const month = sales(d => d >= mo), prev = sales(d => d >= pmo && d < mo)
    const saleOrders = orders.filter(isSale)
    const total = saleOrders.reduce((a, o) => a + o.total, 0)
    const paidTotal = orders.filter(isPaid).reduce((a, o) => a + o.total, 0)
    const byStatus = statuses.map(k => ({ k, n: orders.filter(o => o.status === k).length }))
    const prod = new Map<string, { title: string; image?: string; qty: number; sum: number }>()
    for (const o of orders) if (o.status !== 'Ləğv edildi') for (const i of o.items) { const x = prod.get(i.title) ?? { title: i.title, image: i.image, qty: 0, sum: 0 }; x.qty += i.qty; x.sum += i.qty * i.price; prod.set(i.title, x) }
    return {
      dayV: sales(d => d >= today), dayP: paid(d => d >= today),
      weekV: sales(d => d >= wk), weekP: paid(d => d >= wk),
      month, monthP: paid(d => d >= mo),
      change: prev > 0 ? Math.round((month - prev) / prev * 100) : null,
      total, paidTotal, pending: orders.filter(isPending).reduce((a, o) => a + o.total, 0),
      avg: saleOrders.length ? total / saleOrders.length : 0,
      byStatus, top: [...prod.values()].sort((a, b) => b.qty - a.qty).slice(0, 5)
    }
  }, [orders])
  const maxN = Math.max(1, ...s.byStatus.map(x => x.n))
  return (
    <div className="grid gap-4">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Kpi label="Bu gün (satış)" value={money(s.dayV)} note={`Ödənilib: ${money(s.dayP)}`} />
        <Kpi label="Bu həftə (satış)" value={money(s.weekV)} note={`Ödənilib: ${money(s.weekP)}`} />
        <Kpi label="Bu ay (satış)" value={money(s.month)} note={s.change === null ? `Ödənilib: ${money(s.monthP)}` : `${s.change >= 0 ? '▲' : '▼'} ${Math.abs(s.change)}% keçən aya görə · Ödənilib: ${money(s.monthP)}`} tone={s.change === null ? undefined : s.change >= 0 ? 'up' : 'down'} />
        <Kpi label="Ümumi satış" value={money(s.total)} note={`Ödənilib: ${money(s.paidTotal)} · Gözlənilən: ${money(s.pending)}`} />
      </div>
      <RevenueChart orders={orders} />
      <div className="grid gap-4 md:grid-cols-2">
        <section className="card p-5">
          <h2 className="mb-3 text-lg font-bold">Çatdırılma vəziyyəti</h2>
          <div className="grid gap-3">{s.byStatus.map(x => (
            <div key={x.k}><div className="mb-1 flex justify-between text-sm"><span className="font-bold">{statusLabel(x.k)}</span><span className="text-muted">{x.n}</span></div>
              <div className="h-2.5 rounded-full bg-line"><div className="h-full rounded-full" style={{ width: `${x.n / maxN * 100}%`, background: statusColor(x.k) }} /></div></div>
          ))}</div>
          <div className="mt-4 grid grid-cols-3 gap-2 border-t border-line pt-3 text-center text-sm"><div><b className="block text-xl">{orders.length}</b><span className="text-muted">Sifariş</span></div><div><b className="block text-xl">{usersCount}</b><span className="text-muted">İstifadəçi</span></div><div><b className="block text-xl">{productsCount}</b><span className="text-muted">Məhsul</span></div></div>
          <p className="mt-3 text-xs text-muted">Orta sifariş məbləği: {money(s.avg)}</p>
        </section>
        <section className="card p-5">
          <h2 className="mb-3 text-lg font-bold">Ən çox satılanlar</h2>
          {!s.top.length && <p className="text-sm text-muted">Hələ satış yoxdur.</p>}
          <div className="grid gap-3">{s.top.map((p, i) => (
            <div key={p.title} className="flex items-center gap-3"><span className="w-4 text-sm font-bold text-muted">{i + 1}</span><div className="w-10 shrink-0 overflow-hidden rounded-lg border border-line"><TopImg title={p.title} image={p.image} /></div><div className="mr-auto text-sm"><b>{p.title}</b><br /><span className="text-muted">{p.qty} ədəd</span></div><b className="text-berry">{money(p.sum)}</b></div>
          ))}</div>
        </section>
      </div>
      <section className="card p-5">
        <h2 className="mb-3 text-lg font-bold">Son sifarişlər</h2>
        {!orders.length && <p className="text-sm text-muted">Hələ sifariş yoxdur.</p>}
        <div className="divide-y divide-line">{orders.slice(0, 6).map(o => (
          <div key={o._id} className="flex flex-wrap items-center gap-3 py-2 text-sm"><b>#{o._id.slice(-6).toUpperCase()}</b><span className="mr-auto">{o.user?.name ?? '-'}</span><span className="text-muted">{new Date(o.createdAt).toLocaleDateString('az')}</span><StatusBadge s={o.status} /><b className="w-20 text-right text-berry">{money(o.total)}</b></div>
        ))}</div>
      </section>
    </div>
  )
}

export default function Admin() {
  const [tab, setTab] = useState<(typeof tabs)[number]>('Panel')
  const { data: orders = [] } = useGetOrdersQuery()
  const { data: products = [] } = useGetProductsQuery(), { data: users = [] } = useGetUsersQuery()
  const [setStatus] = useUpdateOrderMutation(), [setRole] = useUpdateUserMutation(), [delUser] = useDeleteUserMutation()
  const [saveP, sp] = useSaveProductMutation(), [delP] = useDeleteProductMutation()
  const meId = useAppSelector(s => s.auth.user?.id)
  const [form, setForm] = useState<typeof empty & { _id?: string }>(empty), [err, setErr] = useState('')
  const [filter, setFilter] = useState('Hamısı'), [open, setOpen] = useState<string | null>(null)
  const [seeding, setSeeding] = useState(''), [seedMsg, setSeedMsg] = useState('')
  const edit = (p: Product) => setForm({ _id: p._id, title: p.title, price: String(p.price), category: p.category, image: p.image ?? '', description: p.description ?? '' })
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setErr('')
    try { await saveP({ ...form, price: Number(form.price) }).unwrap(); setForm(empty) } catch (x) { setErr(errMsg(x)) }
  }
  const seed = async () => {
    const have = new Set(products.map(p => p.title)), todo = CATALOG.filter(c => !have.has(c.title)); let n = 0
    setSeedMsg('')
    try {
      for (const c of todo) { setSeeding(`${++n} / ${todo.length}`); await saveP({ title: c.title, price: c.price, category: c.category, image: c.image, description: c.description }).unwrap() }
      setSeedMsg(todo.length ? `${todo.length} real geyim məhsulu əlavə olundu` : 'Nümunə kolleksiya artıq yüklənib')
    } catch (x) { setSeedMsg(errMsg(x)) }
    setSeeding('')
  }
  const shown = orders.filter(o => filter === 'Hamısı' || o.status === filter)
  const cats = [...new Set(products.map(p => p.category))]
  return (
    <>
      <div className="mb-5 flex flex-wrap items-end gap-3">
        <div className="mr-auto"><h1 className="text-3xl font-bold">Ayn's Butik — İdarəetmə Paneli</h1><p className="text-sm text-muted">Gəlir hesabatı, sifarişlər, məhsullar və istifadəçilər</p></div>
        <div className="flex flex-wrap gap-2">{tabs.map(t => <button key={t} onClick={() => setTab(t)} className={'chip ' + (t === tab ? 'chip-on' : '')}>{t}</button>)}</div>
      </div>
      {tab === 'Panel' && <Dashboard orders={orders} usersCount={users.length} productsCount={products.length} />}
      {tab === 'Sifarişlər' && (
        <>
          <div className="scroll-x mb-3 flex gap-2">{['Hamısı', ...statuses].map(s => <button key={s} className={'chip ' + (filter === s ? 'chip-on' : '')} onClick={() => setFilter(s)}>{s === 'Hamısı' ? s : statusLabel(s)} ({s === 'Hamısı' ? orders.length : orders.filter(o => o.status === s).length})</button>)}</div>
          <div className="card overflow-x-auto"><table className="w-full min-w-[720px] text-left text-sm">
            <thead className="text-muted"><tr><th className="p-3">№</th><th>Müştəri</th><th>Tarix</th><th>Məbləğ</th><th>Ödəniş</th><th>Çatdırılma</th></tr></thead>
            <tbody>{shown.map(o => (
              <Fragment key={o._id}>
                <tr className="cursor-pointer border-t border-line hover:bg-blush/40" onClick={() => setOpen(open === o._id ? null : o._id)}>
                  <td className="p-3 font-bold">#{o._id.slice(-6).toUpperCase()}</td><td>{o.user?.name ?? '-'}</td><td>{new Date(o.createdAt).toLocaleDateString('az')}</td><td className="font-bold text-berry">{money(o.total)}</td>
                  <td>{payLabel(o.payment)} <small className="text-muted">({o.payment?.status})</small></td>
                  <td onClick={e => e.stopPropagation()}><select className="inp w-auto py-1" style={{ color: statusColor(o.status), fontWeight: 800 }} value={o.status} onChange={e => setStatus({ id: o._id, status: e.target.value })} aria-label="Status">{statuses.map(s => <option key={s} value={s}>{statusLabel(s)}</option>)}</select></td>
                </tr>
                {open === o._id && <tr className="bg-lilac"><td colSpan={6} className="p-4"><div className="grid gap-1 text-sm"><span>{o.items.map(i => `${i.title} × ${i.qty}`).join(', ')}</span><span className="text-muted">Ünvan: {o.address} · Telefon: {o.phone}</span></div></td></tr>}
              </Fragment>
            ))}</tbody></table>{!shown.length && <p className="p-4 text-muted">Sifariş tapılmadı.</p>}</div>
        </>
      )}
      {tab === 'Məhsullar' && (
        <div className="grid gap-6 md:grid-cols-[320px_1fr]">
          <div className="grid h-fit gap-4">
            <form onSubmit={submit} className="card grid gap-2 p-4">
              <h2 className="text-lg font-bold">{form._id ? 'Məhsulu redaktə et' : 'Yeni məhsul'}</h2>
              {(['title', 'price', 'category', 'image', 'description'] as const).map(k => (
                <input key={k} className="inp" placeholder={{ title: 'Ad', price: 'Qiymət (₼)', category: 'Kateqoriya', image: 'Şəkil linki', description: 'Təsvir' }[k]} aria-label={k} list={k === 'category' ? 'cats' : undefined}
                  type={k === 'price' ? 'number' : 'text'} value={form[k]} onChange={e => setForm({ ...form, [k]: e.target.value })} />
              ))}
              <datalist id="cats">{[...new Set([...cats, ...CATEGORIES])].map(c => <option key={c} value={c} />)}</datalist>
              {form.image && <div className="w-24 overflow-hidden rounded-lg border border-line"><Img src={form.image} alt="Önizləmə" /></div>}
              {err && <p role="alert" className="text-sm text-berry">{err}</p>}
              <button className="btn" disabled={sp.isLoading}>Yadda saxla</button>
              {form._id && <button type="button" className="btn btn-ghost" onClick={() => setForm(empty)}>Ləğv et</button>}
            </form>
            <div className="card p-4"><h2 className="mb-1 text-lg font-bold">Nümunə kolleksiya</h2><p className="mb-3 text-sm text-muted">Real paltar şəkilləri ilə {CATALOG.length} məhsul əlavə edir (olanları təkrarlamır).</p>
              <button className="btn btn-dark w-full" onClick={seed} disabled={!!seeding}>{seeding ? `Yüklənir ${seeding}` : 'Nümunə kolleksiyanı yüklə'}</button>{seedMsg && <p role="status" className="mt-2 text-sm text-violet">{seedMsg}</p>}</div>
          </div>
          <div className="grid content-start gap-2">{products.map(p => (
            <div key={p._id} className="card flex items-center gap-3 p-2.5">
              <div className="w-12 shrink-0 overflow-hidden rounded-lg border border-line"><Img src={p.image} alt={p.title} /></div>
              <div className="mr-auto"><b>{p.title}</b><br /><small className="text-muted">{p.category} · {money(p.price)}</small></div>
              <button className="btn btn-ghost btn-sm" onClick={() => edit(p)}>Dəyiş</button>
              <button className="btn btn-ghost btn-sm" onClick={() => confirm('Silinsin?') && delP(p._id)}>Sil</button>
            </div>))}</div>
        </div>
      )}
      {tab === 'İstifadəçilər' && (
        <div className="card overflow-x-auto"><table className="w-full min-w-[640px] text-left text-sm">
          <thead className="text-muted"><tr><th className="p-3">Ad</th><th>Email</th><th>Qeydiyyat</th><th>Rol</th><th></th></tr></thead>
          <tbody>{users.map(u => (
            <tr key={u._id} className="border-t border-line">
              <td className="p-3 font-bold">{u.name}</td><td>{u.email}</td><td>{new Date(u.createdAt).toLocaleDateString('az')}</td>
              <td><select disabled={u._id === meId} className="inp w-auto py-1" value={u.role} onChange={e => setRole({ id: u._id, role: e.target.value })} aria-label="Rol"><option value="user">İstifadəçi</option><option value="admin">Admin</option></select></td>
              <td>{u._id !== meId && <button className="btn btn-ghost btn-sm" onClick={() => confirm('İstifadəçi silinsin?') && delUser(u._id)}>Sil</button>}</td>
            </tr>))}</tbody></table></div>
      )}
    </>
  )
}