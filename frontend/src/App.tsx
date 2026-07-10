import { Navigate, Route, Routes } from 'react-router-dom'
import { getToken } from '@/lib/api'
import AuthPage from '@/pages/AuthPage'
import BoardPage from '@/pages/BoardPage'

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<AuthPage mode="login" />} />
      <Route path="/register" element={<AuthPage mode="register" />} />
      <Route
        path="/"
        element={getToken() ? <BoardPage /> : <Navigate to="/login" replace />}
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
