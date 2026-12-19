import { configureStore, createSlice, type PayloadAction } from '@reduxjs/toolkit'
import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react'
import { useDispatch, useSelector } from 'react-redux'

export type Product = { _id: string; title: string; price: number; category: string; image?: string; description?: string }
export type User = { id: string; name: string; role: 'user' | 'admin'; email?: string; phone?: string; address?: string; favorites?: string[] }
export type Session = { token: string; user: User }
export type CartItem = Product & { qty: number }
export type Order = {
  _id: string; items: { title: string; price: number; qty: number; image?: string }[]; total: number
  address: string; phone: string; status: string; createdAt: string; user?: { name: string }
  payment?: { method: 'cash' | 'card' | 'transfer'; status: string; brand?: string; last4?: string }
}
export type AdminUser = { _id: string; name: string; email: string; role: 'user' | 'admin'; phone?: string; createdAt: string }
export type Stats = { users: number; products: number; orders: number; pending: number; revenue: number; monthly?: { _id: { year: number; month: number }; total: number }[] }
export type NewOrder = { address: string; phone: string; items: { id: string; qty: number }[]; payment: { method: string; brand?: string; last4?: string } }

const load = <T>(k: string, d: T): T => {
  try {
    const raw = localStorage.getItem(k)
    if (!raw) return d
    return (JSON.parse(raw) as T) ?? d
  } catch {
    return d
  }
}

type AuthState = { token: string | null; user: User | null }

export const api = createApi({
  reducerPath: 'api',
  baseQuery: fetchBaseQuery({
    baseUrl: import.meta.env.VITE_API_URL ?? 'http://localhost:4000/api',
    prepareHeaders: (h, { getState }) => {
      const t = (getState() as { auth: AuthState }).auth.token
      if (t) h.set('authorization', 'Bearer ' + t)
      return h
    }
  }),
  tagTypes: ['Products', 'Me', 'Orders', 'Users', 'Stats'],
  endpoints: b => ({
    getProducts: b.query<Product[], void>({ query: () => 'products', providesTags: ['Products'] }),
    login: b.mutation<Session, { email: string; password: string }>({ query: body => ({ url: 'login', method: 'POST', body }) }),
    register: b.mutation<Session, { name: string; email: string; password: string }>({ query: body => ({ url: 'register', method: 'POST', body }) }),
    getMe: b.query<User, void>({ query: () => 'me', providesTags: ['Me'] }),
    updateMe: b.mutation<User, Partial<User> & { currentPassword?: string; newPassword?: string }>({ query: body => ({ url: 'me', method: 'PUT', body }), invalidatesTags: ['Me'] }),
    toggleFav: b.mutation<User, string>({
      query: id => ({ url: 'favorites/' + encodeURIComponent(id), method: 'POST' }),
      invalidatesTags: ['Me']
    }),
    saveProduct: b.mutation<Product, Partial<Product>>({
      query: ({ _id, ...body }) => ({ url: _id ? 'products/' + _id : 'products', method: _id ? 'PUT' : 'POST', body }),
      invalidatesTags: ['Products', 'Stats']
    }),
    deleteProduct: b.mutation<unknown, string>({ query: id => ({ url: 'products/' + id, method: 'DELETE' }), invalidatesTags: ['Products', 'Stats'] }),
    createOrder: b.mutation<Order, NewOrder>({ query: body => ({ url: 'orders', method: 'POST', body }), invalidatesTags: ['Orders', 'Stats'] }),
    getOrders: b.query<Order[], void>({ query: () => 'orders', providesTags: ['Orders'] }),
    updateOrder: b.mutation<Order, { id: string; status: string }>({ query: ({ id, status }) => ({ url: 'orders/' + id, method: 'PUT', body: { status } }), invalidatesTags: ['Orders', 'Stats'] }),
    getUsers: b.query<AdminUser[], void>({ query: () => 'users', providesTags: ['Users'] }),
    updateUser: b.mutation<AdminUser, { id: string; role: string }>({ query: ({ id, role }) => ({ url: 'users/' + id, method: 'PUT', body: { role } }), invalidatesTags: ['Users'] }),
    deleteUser: b.mutation<unknown, string>({ query: id => ({ url: 'users/' + id, method: 'DELETE' }), invalidatesTags: ['Users', 'Stats'] }),
    getStats: b.query<Stats, void>({ query: () => 'stats', providesTags: ['Stats'] })
  })
})

const auth = createSlice({
  name: 'auth',
  initialState: load<AuthState>('auth', { token: null, user: null }),
  reducers: {
    login: (_, a: PayloadAction<Session>) => a.payload,
    logout: () => ({ token: null, user: null })
  },
  extraReducers: builder => {
    builder
      .addMatcher(api.endpoints.getMe.matchFulfilled, (state, action) => {
        if (state.token) state.user = action.payload
      })
      .addMatcher(api.endpoints.toggleFav.matchFulfilled, (state, action) => {
        if (state.token) state.user = action.payload
      })
      .addMatcher(api.endpoints.updateMe.matchFulfilled, (state, action) => {
        if (state.token) state.user = action.payload
      })
  }
})

const cart = createSlice({
  name: 'cart',
  initialState: load<CartItem[]>('cart', []),
  reducers: {
    add: (s, a: PayloadAction<Product>) => {
      const x = s.find(i => i._id === a.payload._id)
      x ? void (x.qty = Math.min(x.qty + 1, 99)) : void s.push({ ...a.payload, qty: 1 })
    },
    dec: (s, a: PayloadAction<string>) => {
      const x = s.find(i => i._id === a.payload)
      if (x && --x.qty < 1) return s.filter(i => i._id !== a.payload)
    },
    remove: (s, a: PayloadAction<string>) => s.filter(i => i._id !== a.payload),
    clear: () => []
  }
})

type UiState = { cartOpen: boolean; toast: string }
const ui = createSlice({
  name: 'ui',
  initialState: { cartOpen: false, toast: '' } as UiState,
  reducers: {
    openCart: s => { s.cartOpen = true },
    closeCart: s => { s.cartOpen = false },
    notify: (s, a: PayloadAction<string>) => { s.toast = a.payload }
  }
})

export const { openCart, closeCart, notify } = ui.actions
export const { login, logout } = auth.actions
export const { add, dec, remove, clear } = cart.actions

export const {
  useGetProductsQuery, useLoginMutation, useRegisterMutation, useGetMeQuery, useUpdateMeMutation, useToggleFavMutation,
  useSaveProductMutation, useDeleteProductMutation, useCreateOrderMutation, useGetOrdersQuery, useUpdateOrderMutation,
  useGetUsersQuery, useUpdateUserMutation, useDeleteUserMutation, useGetStatsQuery
} = api

export const store = configureStore({
  reducer: { auth: auth.reducer, cart: cart.reducer, ui: ui.reducer, [api.reducerPath]: api.reducer },
  middleware: gd => gd().concat(api.middleware)
})

store.subscribe(() => {
  const s = store.getState()
  try {
    localStorage.setItem('auth', JSON.stringify(s.auth))
    localStorage.setItem('cart', JSON.stringify(s.cart))
  } catch { /* storage bağlıdır */ }
})

export type RootState = ReturnType<typeof store.getState>
export type AppDispatch = typeof store.dispatch
export const useAppDispatch = useDispatch.withTypes<AppDispatch>()
export const useAppSelector = useSelector.withTypes<RootState>()