import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Img, brandOf, errMsg, luhn, money } from '../ui'
import { SizePick, kindOf, useSizes } from '../sizes'
import { add, clear, dec, remove, useAppDispatch, useAppSelector, useCreateOrderMutation, useGetMeQuery } from '../store'

export function Cart() {
  const items = useAppSelector(s => s.cart), d = useAppDispatch()
  const total = items.reduce((s, i) => s + i.price * i.qty, 0)
  if (!items.length) return <div className="card mx-auto max-w-md p-8 text-center"><h1 className="text-2xl font-bold">Səbət boşdur</h1><p className="mt-1 text-muted">Bəyəndiyin məhsulları səbətə əlavə et.</p><Link className="btn mt-4" to="/">Məhsullara bax</Link></div>
  return (
    <>
      <h1 className="mb-4 text-3xl font-bold">Səbətim</h1>
      <div className="grid gap-6 md:grid-cols-[1fr_320px]">
        <div className="card divide-y divide-line">
          {items.map(i => (
            <div key={i._id} className="flex items-center gap-4 p-4">
              <div className="w-20 shrink-0 overflow-hidden rounded-xl"><Img src={i.image} alt={i.title} /></div>
              <div className="mr-auto"><b>{i.title}</b><br /><span className="text-sm text-muted">{i.category} · {money(i.price)}</span><div className="mt-1"><SizePick p={i} /></div></div>
              <button className="btn btn-ghost btn-sm" onClick={() => d(dec(i._id))} aria-label="Azalt">−</button>
              <span className="w-5 text-center font-bold">{i.qty}</span>
              <button className="btn btn-ghost btn-sm" onClick={() => d(add(i))} aria-label="Artır">+</button>
              <b className="hidden w-20 text-right text-berry sm:block">{money(i.price * i.qty)}</b>
              <button className="text-sm text-muted underline" onClick={() => d(remove(i._id))}>Sil</button>
            </div>
          ))}
        </div>
        <aside className="card h-fit p-5">
          <h2 className="mb-3 text-xl font-bold">Sifariş xülasəsi</h2>
          <div className="flex justify-between text-sm text-muted"><span>Məhsullar</span><span>{money(total)}</span></div>
          <div className="mt-2 flex justify-between border-t border-line pt-3 text-lg"><b>Cəmi</b><b className="text-berry">{money(total)}</b></div>
          <Link to="/checkout" className="btn mt-4 w-full">Sifarişə keç</Link>
          <Link to="/" className="mt-3 block text-center text-sm text-muted underline">Alış-verişə davam et</Link>
        </aside>
      </div>
    </>
  )
}

type Method = 'card' | 'cash'
const methods: [Method, string, string, string][] = [
  ['card', '💳', 'Bank kartı', 'Visa və Mastercard'],
  ['cash', '💵', 'Qapıda nağd', 'Çatdırılanda ödəyin']
]

export function Checkout() {
  const items = useAppSelector(s => s.cart), d = useAppDispatch(), nav = useNavigate()
  const { data: me } = useGetMeQuery()
  const [createOrder, { isLoading }] = useCreateOrderMutation()
  const [address, setAddress] = useState(''), [phone, setPhone] = useState('')
  const [method, setMethod] = useState<Method>('card')
  const [num, setNum] = useState(''), [holder, setHolder] = useState(''), [exp, setExp] = useState(''), [cvv, setCvv] = useState('')
  const [err, setErr] = useState(''), [done, setDone] = useState<{ id: string; total: number } | null>(null)
  const total = items.reduce((s, i) => s + i.price * i.qty, 0)
  const sizes = useSizes()
  const sizeNote = items.filter(i => kindOf(i.category) && sizes[i._id]).map(i => `${i.title} (${sizes[i._id]})`).join(', ')
  const addr = address || me?.address || '', tel = phone || me?.phone || ''
  const shown = (num + '________________').slice(0, 16).replace(/(.{4})/g, '$1 ').trim()

  async function submit() {
    setErr('')
    if (addr.trim().length < 5 || tel.trim().length < 7) return setErr('Ünvan və telefonu yazın')
    const missing = items.filter(i => kindOf(i.category) && !sizes[i._id])
    if (missing.length) return setErr('Ölçünü seçin: ' + missing.map(i => i.title).join(', '))
    if (method === 'card') {
      const [mm, yy] = exp.split('/').map(Number)
      if (!luhn(num)) return setErr('Kart nömrəsi yanlışdır')
      if (!holder.trim()) return setErr('Kartdakı adı yazın')
      if (!(mm >= 1 && mm <= 12) || yy === undefined || (2000 + yy) * 12 + mm < new Date().getFullYear() * 12 + new Date().getMonth() + 1) return setErr('Kartın bitmə tarixi yanlışdır')
      if (!/^\d{3}$/.test(cvv)) return setErr('CVV 3 rəqəm olmalıdır')
    }
    try {
      // Demo: tam kart nömrəsi və CVV serverə göndərilmir. Real ödəniş üçün PSP inteqrasiyası lazımdır.
      const o = await createOrder({
        address: sizeNote ? `${addr} | Ölçülər: ${sizeNote}` : addr, phone: tel, items: items.map(i => ({ id: i._id, qty: i.qty })),
        payment: method === 'card' ? { method, brand: brandOf(num), last4: num.slice(-4) } : { method }
      }).unwrap()
      d(clear()); setDone({ id: o._id.slice(-6).toUpperCase(), total: o.total })
    } catch (e) { setErr(errMsg(e)) }
  }

  if (done) return (
    <div className="card mx-auto max-w-md p-8 text-center">
      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-sage text-3xl text-white">✓</div><h2 className="mt-2 text-2xl font-bold">Təşəkkürlər!</h2>
      <p className="mt-2">Sifariş <b>#{done.id}</b> qəbul olundu. Cəmi: <b className="text-berry">{money(done.total)}</b></p>
      <p className="text-sm text-muted">{method === 'card' ? 'Kart forması demo rejimində yoxlanıldı. Real bank ödənişi hələ qoşulmayıb; sifariş ödəniş gözləyir.' : 'Çatdırılanda nağd ödəyəcəksiniz.'}</p>
      <button className="btn mt-4" onClick={() => nav('/account')}>Sifarişlərimə bax</button>
    </div>
  )
  if (!items.length) return <p>Səbət boşdur. <Link className="text-berry underline" to="/">Məhsullara bax</Link></p>

  return (
    <>
    <h1 className="mb-4 text-3xl font-bold">Sifarişi tamamla</h1>
    <div className="grid gap-6 md:grid-cols-[1fr_320px]">
      <div className="grid gap-4">
        <section className="card grid gap-3 p-4">
          <h2 className="text-xl font-bold">Çatdırılma</h2>
          <input className="inp" placeholder="Ünvan" value={addr} onChange={e => setAddress(e.target.value)} aria-label="Ünvan" />
          <input className="inp" placeholder="Telefon" value={tel} onChange={e => setPhone(e.target.value)} aria-label="Telefon" />
        </section>
        <section className="card grid gap-3 p-4">
          <h2 className="text-xl font-bold">Ödəniş üsulu</h2>
          {methods.map(([k, ic, t, s]) => (
            <label key={k} className={'flex cursor-pointer items-center gap-3 rounded-xl border p-3 ' + (method === k ? 'border-berry bg-berry/10' : 'border-line')}>
              <input type="radio" name="pm" checked={method === k} onChange={() => setMethod(k)} />
              <span className="text-xl">{ic}</span><span><b>{t}</b><br /><small className="text-muted">{s}</small></span>
            </label>
          ))}
          {method === 'card' && (
            <div className="grid gap-3 md:grid-cols-2">
              <div className="flex aspect-[1.6] max-w-sm flex-col justify-between rounded-2xl bg-gradient-to-br from-violet to-berry p-4 text-white" aria-hidden>
                <div className="flex justify-between font-bold"><span>Ayn's Butik</span><span>{brandOf(num)}</span></div>
                <div className="font-mono text-xl tracking-widest">{shown}</div>
                <div className="flex justify-between font-bold"><span>{holder.toUpperCase() || 'AD SOYAD'}</span><span>{exp || 'AA/İİ'}</span></div>
              </div>
              <div className="grid content-start gap-2">
                <input className="inp" inputMode="numeric" placeholder="Kart nömrəsi" aria-label="Kart nömrəsi" autoComplete="cc-number" value={num.replace(/(.{4})/g, '$1 ').trim()} onChange={e => setNum(e.target.value.replace(/\D/g, '').slice(0, 16))} />
                <input className="inp" placeholder="Kartdakı ad" aria-label="Kartdakı ad" autoComplete="cc-name" value={holder} onChange={e => setHolder(e.target.value)} />
                <div className="grid grid-cols-2 gap-2">
                  <input className="inp" placeholder="AA/İİ" aria-label="Bitmə tarixi" autoComplete="cc-exp" maxLength={5} value={exp} onChange={e => { const v = e.target.value.replace(/\D/g, '').slice(0, 4); setExp(v.length > 2 ? v.slice(0, 2) + '/' + v.slice(2) : v) }} />
                  <input className="inp" type="password" inputMode="numeric" placeholder="CVV" aria-label="CVV" autoComplete="cc-csc" value={cvv} onChange={e => setCvv(e.target.value.replace(/\D/g, '').slice(0, 3))} />
                </div>
                <p className="text-xs text-muted">Təhlükəsizlik üçün yalnız kartın markası və son 4 rəqəmi saxlanır.</p>
              </div>
            </div>
          )}
        </section>
      </div>
      <aside className="card h-fit p-4">
        <h2 className="mb-2 text-xl font-bold">Sifariş</h2>
        {items.map(i => <div key={i._id} className="py-1 text-sm"><div className="flex justify-between"><span>{i.title} × {i.qty}</span><span>{money(i.price * i.qty)}</span></div>{kindOf(i.category) && <div className="mt-1"><SizePick p={i} /></div>}</div>)}
        <div className="mt-2 flex justify-between border-t border-line pt-2 text-lg"><b>Cəmi</b><b className="text-berry">{money(total)}</b></div>
        {err && <p role="alert" className="mt-2 text-sm text-berry">{err}</p>}
        <button className="btn mt-3 w-full" disabled={isLoading} onClick={submit}>{isLoading ? 'Göndərilir...' : 'Sifarişi təsdiqlə'}</button>
      </aside>
    </div>
    </>
  )
}