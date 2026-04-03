import { useNavigate } from 'react-router-dom'
import { useEffect } from 'react'
import '../styles/Dashboard.css'

export default function Dashboard() {
  const navigate = useNavigate()
  const user = JSON.parse(localStorage.getItem('user') || '{}')
  const token = localStorage.getItem('token')

  useEffect(() => {
    // Check if logged in
    if (!token || !user.id) {
      navigate('/login')
      return
    }

    // Redirect based on role
    switch (user.role) {
      case 'admin':
        navigate('/admin')
        break
      case 'trainer':
        navigate('/trainer')
        break
      case 'member':
        navigate('/member')
        break
      default:
        navigate('/login')
    }
  }, [navigate, token, user.id, user.role])

  const handleLogout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    navigate('/login')
  }

  return (
    <div className="dashboard-container">
      <nav className="dashboard-navbar">
        <div className="nav-content">
          <h1 className="logo">💪 Zym Fitness</h1>
          <div className="user-menu">
            <span className="user-name">Welcome, {user.first_name}</span>
            <button onClick={handleLogout} className="btn-logout">
              Logout
            </button>
          </div>
        </div>
      </nav>

      <div className="dashboard-content">
        <h2>Dashboard</h2>
        <p>Welcome back, {user.first_name} {user.last_name}!</p>

        <div className="stats-grid">
          <div className="stat-card">
            <h3>Total Workouts</h3>
            <p className="stat-number">0</p>
          </div>
          <div className="stat-card">
            <h3>Calories Burned</h3>
            <p className="stat-number">0</p>
          </div>
          <div className="stat-card">
            <h3>Active Days</h3>
            <p className="stat-number">0</p>
          </div>
          <div className="stat-card">
            <h3>Current Streak</h3>
            <p className="stat-number">0</p>
          </div>
        </div>

        <div className="quick-actions">
          <h3>Quick Actions</h3>
          <div className="actions-grid">
            <button className="action-btn">Start Workout</button>
            <button className="action-btn">Log Meal</button>
            <button className="action-btn">View Plans</button>
            <button className="action-btn">Settings</button>
          </div>
        </div>
      </div>
    </div>
  )
}
