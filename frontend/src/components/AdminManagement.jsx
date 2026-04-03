import { useState } from 'react'

export function AdminManagement({ admins, setAdmins, gyms }) {
  const [showForm, setShowForm] = useState(false)
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    role: 'gym_admin',
    gymId: '',
  })

  const handleAddAdmin = () => {
    if (!formData.name || !formData.email) {
      alert('Please fill all fields')
      return
    }

    const newAdmin = {
      id: Date.now().toString(),
      ...formData,
      status: 'active',
      createdAt: new Date().toISOString().split('T')[0],
    }
    setAdmins([...admins, newAdmin])
    setFormData({ name: '', email: '', role: 'gym_admin', gymId: '' })
    setShowForm(false)
  }

  const handleDeleteAdmin = (id) => {
    if (window.confirm('Are you sure you want to delete this admin?')) {
      setAdmins(admins.filter((a) => a.id !== id))
    }
  }

  return (
    <div className="admin-management">
      <div className="section-header">
        <h2>Admin Management</h2>
        <button className="btn-primary" onClick={() => setShowForm(!showForm)}>
          {showForm ? '✕ Cancel' : '+ Add New Admin'}
        </button>
      </div>

      {showForm && (
        <div className="form-card">
          <h3>Add New Admin</h3>
          <div className="form-grid">
            <input
              type="text"
              placeholder="Admin Name"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            />
            <input
              type="email"
              placeholder="Email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            />
            <select
              value={formData.role}
              onChange={(e) => setFormData({ ...formData, role: e.target.value })}
            >
              <option value="super_admin">Super Admin</option>
              <option value="gym_admin">Gym Admin</option>
            </select>
            {formData.role === 'gym_admin' && (
              <select
                value={formData.gymId}
                onChange={(e) => setFormData({ ...formData, gymId: e.target.value })}
              >
                <option value="">Select Gym</option>
                {gyms.map((gym) => (
                  <option key={gym.id} value={gym.id}>
                    {gym.name}
                  </option>
                ))}
              </select>
            )}
          </div>
          <div className="form-actions">
            <button className="btn-save" onClick={handleAddAdmin}>
              Save Admin
            </button>
          </div>
        </div>
      )}

      <div className="table-container">
        <table className="admins-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Role</th>
              <th>Gym</th>
              <th>Status</th>
              <th>Created</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {admins.map((admin) => (
              <tr key={admin.id}>
                <td>{admin.name}</td>
                <td>{admin.email}</td>
                <td>
                  <span className="role-badge">{admin.role.replace('_', ' ')}</span>
                </td>
                <td>
                  {admin.gymId ? gyms.find((g) => g.id === admin.gymId)?.name : '-'}
                </td>
                <td>
                  <span className={`status-badge ${admin.status}`}>{admin.status}</span>
                </td>
                <td>{admin.createdAt}</td>
                <td>
                  <button className="btn-action btn-edit">Edit</button>
                  <button
                    className="btn-action btn-delete"
                    onClick={() => handleDeleteAdmin(admin.id)}
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
