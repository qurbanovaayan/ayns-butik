import { useEffect, useState } from 'react'
import { Link, NavLink, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { SizePick, kindOf } from './sizes'
import { add, api, closeCart, dec, logout, notify, openCart, remove, useAppDispatch, useAppSelector, useGetMeQuery, useGetProductsQuery, type Product } from './store'

export const money = (n: number) => n.toFixed(2) + ' ₼'
export const errMsg = (e: unknown) => (e as { data?: { message?: string } })?.data?.message ?? 'Xəta baş verdi, yenidən cəhd edin'
export const brandOf = (n: string) => (n[0] === '4' ? 'Visa' : /^(5[1-5]|2[2-7])/.test(n) ? 'Mastercard' : 'Kart')
export const luhn = (n: string) => {
  let s = 0, alt = false
  for (let i = n.length - 1; i >= 0; i--) { let d = +n[i]; if (alt && (d *= 2) > 9) d -= 9; s += d; alt = !alt }
  return n.length === 16 && s % 10 === 0
}

// Backend statusları dəyişmir; yalnız ekranda göstərilən adlar istifadəçiyə uyğunlaşdırılıb.
export const STATUS_FLOW = ['Yeni', 'Göndərildi', 'Çatdırıldı'] as const
export const statusLabel = (s: string) => ({ 'Yeni': 'Gözləyir', 'Göndərildi': 'Çatdırılıb (Yolda)', 'Çatdırıldı': 'Təhvil verildi', 'Ləğv edildi': 'Ləğv edildi' } as Record<string, string>)[s] ?? s
export const statusColor = (s: string) => ({ 'Yeni': '#c9892b', 'Göndərildi': '#4a7fb5', 'Çatdırıldı': '#5f8f78', 'Ləğv edildi': '#b0556b' } as Record<string, string>)[s] ?? '#888'

export function StatusBadge({ s }: { s: string }) {
  const c = statusColor(s)
  return <span className="badge border" style={{ background: c + '1a', color: c, borderColor: c + '44' }}>{statusLabel(s)}</span>
}

export function StatusTracker({ s }: { s: string }) {
  if (s === 'Ləğv edildi') return <p className="text-sm font-bold" style={{ color: statusColor(s) }}>Sifariş ləğv edilib</p>
  const at = STATUS_FLOW.indexOf(s as (typeof STATUS_FLOW)[number])
  return (
    <ol className="flex items-center gap-1 text-xs font-bold">
      {STATUS_FLOW.map((x, i) => (
        <li key={x} className="flex flex-1 items-center gap-1">
          <span className={'flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] text-white ' + (i <= at ? 'bg-sage' : 'bg-line')}>{i <= at ? '✓' : i + 1}</span>
          <span className={i <= at ? 'text-plum' : 'text-muted'}>{statusLabel(x)}</span>
          {i < 2 && <span className={'h-0.5 flex-1 ' + (i < at ? 'bg-sage' : 'bg-line')} />}
        </li>
      ))}
    </ol>
  )
}

const ic = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round' } as const
export const IconBag = () => <svg width="21" height="21" viewBox="0 0 24 24" {...ic}><path d="M6 8h12l1 12H5L6 8Z" /><path d="M9 8V6a3 3 0 0 1 6 0v2" /></svg>
export const IconHeart = ({ on }: { on?: boolean }) => <svg width="19" height="19" viewBox="0 0 24 24" {...ic} fill={on ? 'currentColor' : 'none'}><path d="M12 20.5s-8-4.8-9.5-10A5 5 0 0 1 12 7a5 5 0 0 1 9.5 3.5C20 15.7 12 20.5 12 20.5Z" /></svg>
export const IconUser = () => <svg width="21" height="21" viewBox="0 0 24 24" {...ic}><circle cx="12" cy="8" r="4" /><path d="M4 21c1-4 4-6 8-6s7 2 8 6" /></svg>
export const IconSearch = () => <svg width="19" height="19" viewBox="0 0 24 24" {...ic}><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
export const IconClose = () => <svg width="20" height="20" viewBox="0 0 24 24" {...ic}><path d="M6 6l12 12M18 6 6 18" /></svg>

export const CATEGORIES = ['Donlar', 'Ətəklər', 'Koftalar', 'Şalvarlar', 'Ayaqqabılar', 'Üst geyimi', 'Çantalar', 'Aksesuarlar']

export function Logo({ size = 40 }: { size?: number }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <img src="/logo.svg" width={size} height={size} alt="Ayn's Butik loqo" />
      <span className="font-display text-2xl font-bold text-berry">Ayn's Butik</span>
    </span>
  )
}

function Badge({ n }: { n: number }) {
  return n > 0 ? <span className="ml-1 inline-flex h-5 min-w-5 items-center justify-center rounded-md bg-berry px-1.5 text-[11px] font-extrabold text-white">{n}</span> : null
}

export function Header() {
  const user = useAppSelector(s => s.auth.user)
  const count = useAppSelector(s => s.cart.reduce((a, i) => a + i.qty, 0))
  const { data: me } = useGetMeQuery(undefined, { skip: !user })
  const { data: products = [] } = useGetProductsQuery()
  const favCount = products.filter(p => me?.favorites?.includes(p._id)).length
  const d = useAppDispatch(), nav = useNavigate()
  const [params] = useSearchParams()
  const [q, setQ] = useState(params.get('q') ?? '')
  const link = ({ isActive }: { isActive: boolean }) => 'flex items-center rounded-lg border px-2.5 py-1.5 text-sm font-bold ' + (isActive ? 'border-berry bg-blush text-berry' : 'border-line bg-white text-plum hover:border-berry')
  const search = (e: React.FormEvent) => { e.preventDefault(); nav(q.trim() ? '/?q=' + encodeURIComponent(q.trim()) : '/') }
  const cat = params.get('cat')
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-white">
      <div className="bg-plum py-1.5 text-center text-xs font-semibold tracking-wide text-white">Ayn's Butik · Zərif qadın geyimləri · Kartla və ya nağd ödənişlə sifariş</div>
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3">
        <Link to="/" className="mr-auto md:mr-0"><Logo /></Link>
        <form onSubmit={search} className="order-3 flex w-full items-center gap-2 rounded-xl border border-line bg-lilac px-3.5 md:order-none md:mx-4 md:w-auto md:flex-1">
          <IconSearch />
          <input className="w-full bg-transparent py-2 text-sm outline-none" placeholder="Kofta, ətək, don, ayaqqabı axtar..." value={q} onChange={e => setQ(e.target.value)} aria-label="Axtarış" />
        </form>
        <nav className="flex items-center gap-2 font-bold">
          <NavLink to="/favorites" className={link} aria-label="Sevimlilər"><IconHeart /><span className="ml-1 hidden sm:inline">Sevimlilər</span><Badge n={favCount} /></NavLink>
          <button onClick={() => d(openCart())} className="flex cursor-pointer items-center rounded-lg border border-line bg-white px-2.5 py-1.5 text-sm font-bold text-plum hover:border-berry" aria-label="Səbət"><IconBag /><span className="ml-1 hidden sm:inline">Səbət</span><Badge n={count} /></button>
          {user ? <NavLink to="/account" className={link} aria-label="Hesabım"><IconUser /><span className="ml-1 hidden text-sm sm:inline">{user.name.split(' ')[0]}</span></NavLink>
            : <NavLink to="/login" className={link}><IconUser /><span className="ml-1 text-sm">Giriş</span></NavLink>}
          {user?.role === 'admin' && <NavLink to="/admin" className={({ isActive }) => 'rounded-lg border px-3 py-1.5 text-sm font-extrabold ' + (isActive ? 'border-plum bg-plum text-white' : 'border-berry bg-blush text-berry')}>Admin Panel</NavLink>}
          {user && <button className="rounded-lg border border-line px-2.5 py-1.5 text-xs font-bold text-muted hover:border-berry hover:text-berry cursor-pointer" onClick={() => { d(logout()); d(api.util.resetApiState()); nav('/') }}>Çıxış</button>}
        </nav>
      </div>
      <div className="scroll-x mx-auto flex max-w-6xl gap-4 border-t border-line/60 px-4 py-2 text-sm font-bold">
        <Link to="/" className={!cat ? 'text-berry underline underline-offset-4' : 'text-plum hover:text-berry'}>Hamısı</Link>
        {CATEGORIES.map(c => <Link key={c} to={'/?cat=' + encodeURIComponent(c)} className={'whitespace-nowrap ' + (cat === c ? 'text-berry underline underline-offset-4' : 'text-plum hover:text-berry')}>{c}</Link>)}
      </div>
    </header>
  )
}

export function Footer() {
  return (
    <footer className="mt-16 border-t border-line bg-plum text-white">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 md:grid-cols-3">
        <div>
          <span className="font-display text-2xl font-bold">Ayn's Butik</span>
          <p className="mt-2 text-sm text-white/75">Qızlar və xanımlar üçün zərif geyimlər: kofta, ətək, don, şalvar, ayaqqabı, çanta və aksesuarlar.</p>
        </div>
        <div className="text-sm">
          <b>Kateqoriyalar</b>
          <div className="mt-2 grid grid-cols-2 gap-1 text-white/75">
            {CATEGORIES.map(c => <Link key={c} to={'/?cat=' + encodeURIComponent(c)} className="hover:text-white">{c}</Link>)}
          </div>
        </div>
        <div className="text-sm">
          <b>Müştəri Xidməti</b>
          <div className="mt-2 grid gap-1 text-white/75">
            <Link to="/account" className="hover:text-white">Sifarişlərim və Çatdırılma</Link>
            <Link to="/favorites" className="hover:text-white">Sevimlilər siyahısı</Link>
            <Link to="/login" className="hover:text-white">İstifadəçi və Admin girişi</Link>
          </div>
        </div>
      </div>
      <p className="border-t border-white/10 py-4 text-center text-xs text-white/60">© {new Date().getFullYear()} Ayn's Butik · Bütün hüquqlar qorunur</p>
    </footer>
  )
}

export function Guard({ admin, children }: { admin?: boolean; children: React.ReactNode }) {
  const user = useAppSelector(s => s.auth.user)
  if (!user) return <Navigate to="/login" replace />
  if (admin && user.role !== 'admin') return <Navigate to="/" replace />
  return <>{children}</>
}

export function Img({ src, alt, ratio = 'aspect-[3/4]' }: { src?: string; alt: string; ratio?: string }) {
  const [bad, setBad] = useState(false)
  useEffect(() => setBad(false), [src])
  return bad || !src
    ? <div className={ratio + ' flex w-full items-center justify-center bg-blush'} role="img" aria-label={alt}><img src="/logo.svg" alt="" className="w-1/4 opacity-35" /></div>
    : <img src={src} alt={alt} loading="lazy" referrerPolicy="no-referrer" onError={() => setBad(true)} className={ratio + ' w-full bg-blush object-cover'} />
}

// Şəkildə animasiya olmadan, səliqəli çərçivəli məhsul kartı
export function ProductCard({ p, fav, onFav, onAdd, onOpen }: { p: Product; fav: boolean; onFav: () => void; onAdd: () => void; onOpen: () => void }) {
  return (
    <article className="card flex flex-col overflow-hidden">
      <div className="relative border-b border-line bg-blush">
        <button onClick={onOpen} className="block w-full cursor-pointer" aria-label={p.title + ' haqqında'}>
          <Img src={p.image} alt={p.title} />
        </button>
        <span className="absolute left-2.5 top-2.5 rounded-md border border-line bg-white/95 px-2 py-0.5 text-[11px] font-extrabold text-plum">
          {p.category}
        </span>
        <button
          onClick={onFav}
          aria-label="Sevimlilərə əlavə et"
          title={fav ? 'Sevimlilərdən çıxar' : 'Sevimlilərə əlavə et'}
          className={'absolute right-2.5 top-2.5 flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-line bg-white ' + (fav ? 'text-berry' : 'text-plum hover:text-berry')}
        >
          <IconHeart on={fav} />
        </button>
      </div>
      <div className="flex flex-1 flex-col gap-1.5 p-3.5">
        <h3 className="text-base font-bold leading-snug text-plum">{p.title}</h3>
        {p.description && <p className="line-clamp-2 text-xs text-muted">{p.description}</p>}
        <div className="mt-auto flex items-center justify-between border-t border-line/70 pt-2.5">
          <span className="text-base font-extrabold text-berry">{money(p.price)}</span>
          <button className="btn btn-sm" onClick={onAdd}>{kindOf(p.category) ? 'Ölçü seç' : 'Səbətə at'}</button>
        </div>
      </div>
    </article>
  )
}

export function Toast() {
  const msg = useAppSelector(s => s.ui.toast), d = useAppDispatch()
  useEffect(() => { if (!msg) return; const t = setTimeout(() => d(notify('')), 2200); return () => clearTimeout(t) }, [msg, d])
  return msg ? <div role="status" className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-xl border border-white/20 bg-plum px-5 py-2.5 text-sm font-bold text-white shadow-lg">{msg}</div> : null
}

export function CartDrawer() {
  const open = useAppSelector(s => s.ui.cartOpen), items = useAppSelector(s => s.cart), d = useAppDispatch(), nav = useNavigate()
  const total = items.reduce((s, i) => s + i.price * i.qty, 0)
  useEffect(() => { document.body.style.overflow = open ? 'hidden' : ''; return () => { document.body.style.overflow = '' } }, [open])
  if (!open) return null
  const go = (to: string) => { d(closeCart()); nav(to) }
  return (
    <div className="fixed inset-0 z-40 flex justify-end bg-black/40" onClick={() => d(closeCart())}>
      <aside role="dialog" aria-label="Səbət" className="flex h-full w-full max-w-md flex-col border-l border-line bg-white" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-line p-4"><h2 className="text-xl font-bold">Səbətim ({items.reduce((a, i) => a + i.qty, 0)})</h2><button onClick={() => d(closeCart())} className="cursor-pointer" aria-label="Bağla"><IconClose /></button></div>
        {!items.length ? <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center"><IconBag /><p className="text-muted">Səbətiniz boşdur</p><button className="btn" onClick={() => go('/')}>Alış-verişə başla</button></div> : (
          <>
            <div className="flex-1 divide-y divide-line overflow-y-auto">
              {items.map(i => (
                <div key={i._id} className="flex gap-3 p-4">
                  <div className="w-20 shrink-0 overflow-hidden rounded-lg border border-line"><Img src={i.image} alt={i.title} /></div>
                  <div className="flex flex-1 flex-col"><b className="leading-snug">{i.title}</b><span className="text-sm text-muted">{i.category}</span><div className="my-1"><SizePick p={i} /></div>
                    <div className="mt-auto flex items-center gap-2">
                      <button className="btn btn-ghost btn-sm" onClick={() => d(dec(i._id))} aria-label="Azalt">−</button><span className="w-5 text-center font-bold">{i.qty}</span><button className="btn btn-ghost btn-sm" onClick={() => d(add(i))} aria-label="Artır">+</button>
                      <button className="ml-auto text-sm text-muted underline cursor-pointer" onClick={() => d(remove(i._id))}>Sil</button>
                    </div>
                  </div>
                  <b className="text-berry">{money(i.price * i.qty)}</b>
                </div>
              ))}
            </div>
            <div className="border-t border-line p-4"><div className="mb-3 flex justify-between text-lg"><b>Cəmi</b><b className="text-berry">{money(total)}</b></div>
              <button className="btn w-full" onClick={() => go('/checkout')}>Sifarişə keç</button>
              <button className="btn btn-ghost mt-2 w-full" onClick={() => go('/cart')}>Səbətə bax</button></div>
          </>
        )}
      </aside>
    </div>
  )
}