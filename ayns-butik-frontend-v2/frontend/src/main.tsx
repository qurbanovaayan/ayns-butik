import { StrictMode } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { Provider } from 'react-redux'
import { BrowserRouter, Route, Routes, Link, useLocation } from 'react-router-dom'
import { useEffect } from 'react'
import './index.css'
import { store } from './store'
import { CartDrawer, Footer, Guard, Header, Toast } from './ui'
import Shop, { Favorites } from './pages/Shop'
import { Cart, Checkout } from './pages/Checkout'
import Account from './pages/Account'
import Auth from './pages/Auth'
import Admin from './pages/Admin'

function ScrollTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}

// Vite faylı yenidən yükləyəndə eyni root təkrar istifadə olunur (createRoot xəbərdarlığı çıxmır)
const hot = (import.meta as unknown as { hot?: { data: { root?: Root } } }).hot
const root = hot?.data.root ?? createRoot(document.getElementById('root')!)
if (hot) hot.data.root = root

root.render(
  <StrictMode>
    <Provider store={store}>
      <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <ScrollTop />
        <Header />
        <main className="mx-auto max-w-6xl px-4 py-6">
          <Routes>
            <Route path="/" element={<Shop />} />
            <Route path="/favorites" element={<Guard><Favorites /></Guard>} />
            <Route path="/cart" element={<Cart />} />
            <Route path="/checkout" element={<Guard><Checkout /></Guard>} />
            <Route path="/account" element={<Guard><Account /></Guard>} />
            <Route path="/admin" element={<Guard admin><Admin /></Guard>} />
            <Route path="/login" element={<Auth />} />
            <Route path="*" element={<p>Səhifə tapılmadı. <Link className="text-berry underline" to="/">Mağazaya qayıt</Link></p>} />
          </Routes>
        </main>
        <Footer />
        <CartDrawer />
        <Toast />
      </BrowserRouter>
    </Provider>
  </StrictMode>
)