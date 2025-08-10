import { BrowserRouter, Routes, Route, Navigate, Link } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import './index.css'
import TasksPage from './pages/Tasks'

const queryClient = new QueryClient()

function Home() {
  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold">Dashboard</h1>
      <p className="text-slate-600">Welcome to the MERN app.</p>
    </div>
  )
}

function Signin() {
  return (
    <div className="min-h-screen grid place-items-center p-6">
      <div className="w-full max-w-sm space-y-4">
        <h1 className="text-xl font-semibold">Sign In</h1>
        {/* TODO: form */}
      </div>
    </div>
  )
}

function AppLayout() {
  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white border-b">
        <div className="max-w-6xl mx-auto px-4 h-14 flex items-center gap-4">
          <Link to="/" className="font-semibold">MERNApp</Link>
          <div className="ml-auto flex items-center gap-4">
            <Link to="/tasks" className="hover:underline">Tasks</Link>
            <Link to="/wallet" className="hover:underline">Wallet</Link>
            <Link to="/notifications" className="hover:underline">Notifications</Link>
            <Link to="/support" className="hover:underline">Support</Link>
          </div>
        </div>
      </nav>
      <main className="max-w-6xl mx-auto p-4">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/signin" element={<Signin />} />
          <Route path="/tasks" element={<TasksPage />} />
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </main>
    </div>
  )
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AppLayout />
      </BrowserRouter>
    </QueryClientProvider>
  )
}
