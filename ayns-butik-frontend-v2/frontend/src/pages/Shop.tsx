import { useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { IconHeart, Img, ProductCard, money, CATEGORIES } from '../ui'
import { HERO_IMAGES } from '../catalog'
import { CLOTHES, SHOES, kindOf, setSize, useSizes } from '../sizes'
import { add, notify, useAppDispatch, useAppSelector, useGetMeQuery, useGetProductsQuery, useToggleFavMutation, type Product } from '../store'

function useShop() {
  const user = useAppSelector(s => s.auth.user)
  const { data: me } = useGetMeQuery(undefined, { skip: !user })
  const { data: products = [] } = useGetProductsQuery()
  const [toggle] = useToggleFavMutation()
  const d = useAppDispatch(), nav = useNavigate()
  const [sel, setSel] = useState<Product | null>(null)
  const favIds = me?.favorites ?? user?.favorites ?? []
  const favProducts = products.filter(p => favIds.includes(p._id))
  const fav = (id: string) => (user ? toggle(id) : nav('/login'))
  const isFav = (id: string) => favIds.includes(id)
  const addDirect = (p: Product) => { d(add(p)); d(notify('Səbətə əlavə olundu')) }
  // Ölçüsü olan məhsulda əvvəlcə ölçü seçmək üçün pəncərə açılır
  const addToCart = (p: Product) => (kindOf(p.category) ? setSel(p) : addDirect(p))
  return { me, d, fav, isFav, favIds, favProducts, addToCart, addDirect, sel, setSel }
}

function Modal({ p, onClose, fav, onFav, onAdd }: { p: Product; onClose: () => void; fav: boolean; onFav: () => void; onAdd: () => void }) {
  const kind = kindOf(p.category), sizes = useSizes()
  const [size, setSz] = useState(sizes[p._id] ?? ''), [warn, setWarn] = useState(false)
  const list = kind === 'shoes' ? SHOES : CLOTHES
  const submit = () => {
    if (kind && !size) return setWarn(true)
    if (kind) setSize(p._id, size)
    onAdd(); onClose()
  }
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
      <div role="dialog" aria-label={p.title} className="card grid max-h-[92vh] w-full max-w-3xl overflow-auto md:grid-cols-2" onClick={e => e.stopPropagation()}>
        <div className="border-b border-line md:border-b-0 md:border-r">
          <Img src={p.image} alt={p.title} />
        </div>
        <div className="flex flex-col gap-3 p-6">
          <span className="w-fit rounded-md border border-line bg-blush px-2.5 py-0.5 text-xs font-extrabold uppercase tracking-wider text-berry">{p.category}</span>
          <h2 className="text-3xl font-bold leading-tight">{p.title}</h2>
          <span className="text-2xl font-extrabold text-berry">{money(p.price)}</span>
          <p className="text-muted">{p.description || 'Rahat və zərif model.'}</p>
          {kind && (
            <div>
              <div className="mb-1.5 flex justify-between text-sm"><b>Ölçü ({kind === 'shoes' ? 'ayaqqabı' : 'geyim'})</b>{warn && <span role="alert" className="font-bold text-berry">Ölçünü seçin</span>}</div>
              <div className="flex flex-wrap gap-2">{list.map(x => <button key={x} type="button" className={'chip ' + (size === x ? 'chip-on' : '')} onClick={() => { setSz(x); setWarn(false) }}>{x}</button>)}</div>
            </div>
          )}
          <div className="mt-auto grid gap-2">
            <button className="btn" onClick={submit}>Səbətə at</button>
            <button className="btn btn-ghost" onClick={onFav}><IconHeart on={fav} /> {fav ? 'Sevimlilərdən çıxar' : 'Sevimlilərə əlavə et'}</button>
            <button className="text-sm text-muted underline cursor-pointer" onClick={onClose}>Bağla</button>
          </div>
        </div>
      </div>
    </div>
  )
}

function Hero({ products }: { products: Product[] }) {
  const imgs = products.length >= 3 ? products.slice(0, 3).map(p => p.image) : HERO_IMAGES
  return (
    <section className="mb-8 grid overflow-hidden rounded-2xl border border-line bg-blush md:grid-cols-2">
      <div className="flex flex-col justify-center gap-4 p-8 md:p-12">
        <span className="w-fit rounded-md border border-berry/30 bg-white px-3 py-1 text-xs font-extrabold uppercase tracking-[.2em] text-berry">Ayn's Butik · Yeni Kolleksiya</span>
        <h1 className="text-4xl font-bold leading-tight md:text-5xl">Zərif geyimlər, sənin üslubun</h1>
        <p className="max-w-md text-muted">Kofta, ətək, don, şalvar, ayaqqabı və çantalar. Bəyəndiyini sevimlilərə əlavə et, rahatlıqla sifariş ver.</p>
        <div className="flex flex-wrap gap-2">
          <a href="#products" className="btn">Kolleksiyaya bax</a>
          <Link to="/login" className="btn btn-ghost">Hesaba daxil ol</Link>
        </div>
      </div>
      {/* Telefonda şəkillər sabit nisbətlə, geniş ekranda isə kartın tam hündürlüyünü doldurur (boş ağ zolaq qalmır) */}
      <div className="grid grid-cols-3 gap-3 p-4">
        {imgs.map((s, i) => (
          <div key={i} className={'overflow-hidden rounded-xl border border-line bg-blush ' + (i === 1 ? 'mt-5' : '')}>
            <Img src={s} alt="Ayn's Butik geyim" ratio="aspect-[3/5] md:aspect-auto md:h-full" />
          </div>
        ))}
      </div>
    </section>
  )
}

export default function Shop() {
  const { data: products = [], isLoading, isError } = useGetProductsQuery()
  const { me, fav, isFav, addToCart, addDirect, sel, setSel } = useShop()
  const [params, setParams] = useSearchParams()
  const q = params.get('q') ?? '', cat = params.get('cat') ?? 'Hamısı'
  const [sort, setSort] = useState('new'), [favOnly, setFavOnly] = useState(false)
  const setCat = (c: string) => { const n = new URLSearchParams(params); c === 'Hamısı' ? n.delete('cat') : n.set('cat', c); setParams(n) }
  const cats = useMemo(() => ['Hamısı', ...new Set([...CATEGORIES.filter(c => products.some(p => p.category === c)), ...products.map(p => p.category)])], [products])
  const list = useMemo(() => {
    const l = products.filter(p => (cat === 'Hamısı' || p.category === cat) && p.title.toLowerCase().includes(q.toLowerCase()) && (!favOnly || isFav(p._id)))
    return sort === 'lo' ? [...l].sort((a, b) => a.price - b.price) : sort === 'hi' ? [...l].sort((a, b) => b.price - a.price) : l
  }, [products, q, cat, sort, favOnly, me])
  const tiles = cats.slice(1, 9).map(c => ({ c, p: products.find(p => p.category === c && p.image) }))
  const home = cat === 'Hamısı' && !q

  return (
    <>
      {home && <Hero products={products} />}
      {home && tiles.length > 0 && (
        <section className="mb-10">
          <h2 className="mb-3 text-2xl font-bold">Kateqoriyalar</h2>
          <div className="scroll-x flex gap-3">
            {tiles.map(({ c, p }) => (
              <button key={c} onClick={() => setCat(c)} className="w-36 shrink-0 cursor-pointer text-left sm:w-44">
                <div className="overflow-hidden rounded-xl border border-line bg-white">
                  <Img src={p?.image} alt={c} ratio="aspect-square" />
                </div>
                <span className="mt-2 block font-bold text-plum hover:text-berry">{c}</span>
              </button>
            ))}
          </div>
        </section>
      )}
      <div id="products" className="mb-4 flex flex-wrap items-center gap-2 scroll-mt-40">
        <h2 className="mr-auto text-2xl font-bold">{q ? `“${q}” üzrə nəticələr` : cat === 'Hamısı' ? 'Bütün məhsullar' : cat}</h2>
        <select className="inp w-auto" value={sort} onChange={e => setSort(e.target.value)} aria-label="Sıralama">
          <option value="new">Yenilər</option><option value="lo">Qiymət: ucuzdan bahaya</option><option value="hi">Qiymət: bahadan ucuza</option>
        </select>
        {me && <button className={'chip ' + (favOnly ? 'chip-on' : '')} onClick={() => setFavOnly(!favOnly)}>♥ Sevimlilər</button>}
      </div>
      <div className="scroll-x mb-5 flex gap-2">{cats.map(c => <button key={c} onClick={() => setCat(c)} className={'chip ' + (c === cat ? 'chip-on' : '')}>{c}</button>)}</div>
      {isLoading && <p>Yüklənir...</p>}
      {isError && <p>Məhsullar yüklənmədi. Serverin işlədiyini yoxlayın.</p>}
      {!isLoading && !isError && !products.length && <div className="card p-8 text-center"><p className="font-bold">Mağazada hələ məhsul yoxdur.</p><p className="mt-1 text-sm text-muted">Admin hesabı ilə Admin Panel → Məhsullar bölməsində “Nümunə kolleksiyanı yüklə” düyməsini basın.</p></div>}
      {!isLoading && !isError && !!products.length && !list.length && <p>Heç nə tapılmadı. Axtarışı və ya filtri dəyişin.</p>}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
        {list.map(p => <ProductCard key={p._id} p={p} fav={isFav(p._id)} onFav={() => fav(p._id)} onAdd={() => addToCart(p)} onOpen={() => setSel(p)} />)}
      </div>
      {sel && <Modal p={sel} onClose={() => setSel(null)} fav={isFav(sel._id)} onFav={() => fav(sel._id)} onAdd={() => addDirect(sel)} />}
    </>
  )
}

export function Favorites() {
  const { isLoading } = useGetProductsQuery()
  const { favProducts, fav, isFav, addToCart, addDirect, sel, setSel } = useShop()
  return (
    <>
      <h1 className="mb-4 text-3xl font-bold">Sevimlilərim ({favProducts.length})</h1>
      {isLoading && <p>Yüklənir...</p>}
      {!isLoading && !favProducts.length && <div className="card p-8 text-center"><p className="font-bold">Hələ sevimli məhsul yoxdur</p><p className="mt-1 text-sm text-muted">Bəyəndiyin məhsulda ürək işarəsinə bas.</p><Link to="/" className="btn mt-4">Məhsullara bax</Link></div>}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
        {favProducts.map(p => <ProductCard key={p._id} p={p} fav={isFav(p._id)} onFav={() => fav(p._id)} onAdd={() => addToCart(p)} onOpen={() => setSel(p)} />)}
      </div>
      {sel && <Modal p={sel} onClose={() => setSel(null)} fav={isFav(sel._id)} onFav={() => fav(sel._id)} onAdd={() => addDirect(sel)} />}
    </>
  )
}