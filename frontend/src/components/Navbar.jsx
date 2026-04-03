export function Navbar({ currentView, setCurrentView }) {
  const handleLogout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    window.location.href = '/login'
  }

  return (
    <nav className="navbar">
      <div className="navbar-brand">
        <span className="navbar-logo">💪</span>
        <h1 className="navbar-title">Zym Fitness Admin</h1>
      </div>

      <div className="navbar-nav">
        <button
          className={`nav-button ${currentView === 'multivendor' ? 'active' : ''}`}
          onClick={() => setCurrentView('multivendor')}
        >
          📊 Dashboard
        </button>
        <button
          className={`nav-button ${currentView === 'gyms' ? 'active' : ''}`}
          onClick={() => setCurrentView('gyms')}
        >
          🏋️ Gyms
        </button>
        <button
          className={`nav-button ${currentView === 'admins' ? 'active' : ''}`}
          onClick={() => setCurrentView('admins')}
        >
          👤 Admins
        </button>
        <button
          className={`nav-button ${currentView === 'members' ? 'active' : ''}`}
          onClick={() => setCurrentView('members')}
        >
          👥 Members
        </button>
      </div>

      <div className="navbar-actions">
        <button onClick={handleLogout} className="logout-btn">
          Logout
        </button>
      </div>
    </nav>
  )
}
