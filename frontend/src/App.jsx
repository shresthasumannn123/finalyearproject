import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { useState, useEffect } from 'react'
import Login from './pages/Login'
import Register from './pages/Register'
import Home from './pages/Home'
import AdminDashboard from './pages/AdminDashboard'
import MemberDashboard from './pages/MemberDashboard'
import TrainerDashboard from './pages/TrainerDashboard'
import EsewaSuccess from './pages/EsewaSuccess'
import EsewaFailure from './pages/EsewaFailure'
import './App.css'
import './styles/AdminDashboard.css'
import './styles/MemberDashboard.css'
import './styles/TrainerDashboard.css'

function AppRoutes() {
  const location = useLocation()
  const [isAuthenticated, setIsAuthenticated] = useState(!!localStorage.getItem('token'))
  const [user, setUser] = useState(JSON.parse(localStorage.getItem('user') || '{}'))

  useEffect(() => {
    setIsAuthenticated(!!localStorage.getItem('token'))
    setUser(JSON.parse(localStorage.getItem('user') || '{}'))
  }, [location])

  const getDashboard = () => {
    if (!isAuthenticated) return <Navigate to="/login" />
    
    if (user.role === 'admin') return <AdminDashboard />
    if (user.role === 'trainer') return <TrainerDashboard />
    if (user.role === 'member') return <MemberDashboard />
    
    return <Navigate to="/login" />
  }

  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/login" element={isAuthenticated ? <Navigate to="/dashboard" /> : <Login />} />
      <Route path="/register" element={isAuthenticated ? <Navigate to="/dashboard" /> : <Register />} />
      <Route path="/dashboard" element={getDashboard()} />
      <Route path="/esewa/success" element={<EsewaSuccess />} />
      <Route path="/esewa/failure" element={<EsewaFailure />} />
    </Routes>
  )
}

function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  )
}

export default App
