import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import { Logo, Img, errMsg } from '../ui'
import { HERO_IMAGES } from '../catalog'
import { login, useAppDispatch, useAppSelector, useLoginMutation, useRegisterMutation } from '../store'

export default function Auth() {
  const user = useAppSelector(s => s.auth.user), d = useAppDispatch()
  const [mode, setMode] = useState<'in' | 'up'>('in')
  const [f, setF] = useState({ name: '', email: '', password: '' }), [err, setErr] = useState('')
  const [doLogin, a] = useLoginMutation(), [doReg, b] = useRegisterMutation()
  if (user) return <Navigate to="/" replace />
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setErr('')
    try { d(login(await (mode === 'in' ? doLogin(f) : doReg(f)).unwrap())) } catch (x) { setErr(errMsg(x)) }
  }
  return (
    <div className="card mx-auto grid max-w-3xl overflow-hidden md:grid-cols-2">
      <div className="hidden border-r border-line md:block">
        <Img src={HERO_IMAGES[0]} alt="Ayn's Butik" ratio="h-full min-h-[420px]" />
      </div>
      <form onSubmit={submit} className="grid content-center gap-3 p-8">
        <div className="text-center"><Logo /></div>
        <h1 className="text-center text-xl font-bold">{mode === 'in' ? 'Daxil ol' : 'Qeydiyyat'}</h1>
        {mode === 'up' && <input className="inp" placeholder="Ad Soyad (məs: Aysel Məmmədova)" aria-label="Ad" value={f.name} onChange={e => setF({ ...f, name: e.target.value })} />}
        <input className="inp" type="email" placeholder="Email" aria-label="Email" value={f.email} onChange={e => setF({ ...f, email: e.target.value })} />
        <input className="inp" type="password" placeholder="Şifrə (ən az 6 simvol)" aria-label="Şifrə" value={f.password} onChange={e => setF({ ...f, password: e.target.value })} />
        {err && <p role="alert" className="text-sm text-berry">{err}</p>}
        <button className="btn" disabled={a.isLoading || b.isLoading}>{mode === 'in' ? 'Daxil ol' : 'Qeydiyyatdan keç'}</button>
        <button type="button" className="text-sm text-violet underline cursor-pointer" onClick={() => setMode(mode === 'in' ? 'up' : 'in')}>
          {mode === 'in' ? 'Hesabın yoxdur? Qeydiyyatdan keç' : 'Hesabın var? Daxil ol'}
        </button>
      </form>
    </div>
  )
}
