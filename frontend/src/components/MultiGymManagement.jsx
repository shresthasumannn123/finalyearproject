export function MultiGymManagement({ gyms, setGyms, admins, setAdmins }) {
  return (
    <div className="multi-gym-management">
      <div className="dashboard-header">
        <h2>Dashboard Overview</h2>
        <p>Zym Fitness Network Management</p>
      </div>

      <div className="dashboard-grid">
        {/* Stats Cards */}
        <div className="stats-section">
          <div className="stat-card primary">
            <div className="stat-icon">🏋️</div>
            <div className="stat-content">
              <span className="stat-label">Total Gyms</span>
              <span className="stat-number">{gyms.length}</span>
            </div>
          </div>

          <div className="stat-card secondary">
            <div className="stat-icon">👤</div>
            <div className="stat-content">
              <span className="stat-label">Total Admins</span>
              <span className="stat-number">{admins.length}</span>
            </div>
          </div>

          <div className="stat-card success">
            <div className="stat-icon">✅</div>
            <div className="stat-content">
              <span className="stat-label">Active Gyms</span>
              <span className="stat-number">{gyms.filter((g) => g.status === 'active').length}</span>
            </div>
          </div>

          <div className="stat-card warning">
            <div className="stat-icon">👥</div>
            <div className="stat-content">
              <span className="stat-label">Total Capacity</span>
              <span className="stat-number">{gyms.reduce((sum, g) => sum + g.capacity, 0)}</span>
            </div>
          </div>
        </div>

        {/* Gyms Overview */}
        <div className="section-card">
          <div className="section-title">
            <h3>Gyms Overview</h3>
          </div>
          <div className="gyms-list">
            {gyms.map((gym) => (
              <div key={gym.id} className="gym-overview-item">
                <div className="gym-header">
                  <h4>{gym.name}</h4>
                  <span className={`status-badge ${gym.status}`}>{gym.status}</span>
                </div>
                <div className="gym-details">
                  <div className="detail">
                    <span className="label">Location:</span>
                    <span className="value">{gym.address}</span>
                  </div>
                  <div className="detail">
                    <span className="label">Capacity:</span>
                    <span className="value">{gym.capacity} members</span>
                  </div>
                  <div className="detail">
                    <span className="label">Trainers:</span>
                    <span className="value">{gym.trainers}</span>
                  </div>
                  <div className="detail">
                    <span className="label">Established:</span>
                    <span className="value">{gym.createdAt}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Admins Overview */}
        <div className="section-card">
          <div className="section-title">
            <h3>Admin Staff</h3>
          </div>
          <div className="admins-list">
            {admins.map((admin) => (
              <div key={admin.id} className="admin-overview-item">
                <div className="admin-header">
                  <h4>{admin.name}</h4>
                  <span className={`role-badge ${admin.role}`}>
                    {admin.role.replace('_', ' ')}
                  </span>
                </div>
                <div className="admin-details">
                  <div className="detail">
                    <span className="label">Email:</span>
                    <span className="value">{admin.email}</span>
                  </div>
                  <div className="detail">
                    <span className="label">Status:</span>
                    <span className={`status-badge ${admin.status}`}>{admin.status}</span>
                  </div>
                  <div className="detail">
                    <span className="label">Joined:</span>
                    <span className="value">{admin.createdAt}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Quick Stats */}
        <div className="section-card">
          <div className="section-title">
            <h3>Network Statistics</h3>
          </div>
          <div className="network-stats">
            <div className="stat-row">
              <span className="label">Average Gym Capacity</span>
              <span className="value">
                {(gyms.reduce((sum, g) => sum + g.capacity, 0) / (gyms.length || 1)).toFixed(0)} members
              </span>
            </div>
            <div className="stat-row">
              <span className="label">Total Network Trainers</span>
              <span className="value">{gyms.reduce((sum, g) => sum + g.trainers, 0)}</span>
            </div>
            <div className="stat-row">
              <span className="label">Super Admins</span>
              <span className="value">
                {admins.filter((a) => a.role === 'super_admin').length}
              </span>
            </div>
            <div className="stat-row">
              <span className="label">Gym Admins</span>
              <span className="value">
                {admins.filter((a) => a.role === 'gym_admin').length}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
