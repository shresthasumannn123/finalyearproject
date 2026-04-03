import { useState } from 'react'

export function GymsManagement({ gyms, setGyms }) {
  const [showForm, setShowForm] = useState(false)
  const [formData, setFormData] = useState({
    name: '',
    address: '',
    phone: '',
    email: '',
    capacity: '',
    trainers: '',
    photoUrl: '',
  })

  const handleAddGym = () => {
    const newGym = {
      id: Date.now().toString(),
      ...formData,
      photoUrl: formData.photoUrl || null,
      capacity: parseInt(formData.capacity),
      trainers: parseInt(formData.trainers),
      status: 'active',
      createdAt: new Date().toISOString().split('T')[0],
    }
    setGyms([...gyms, newGym])
    setFormData({ name: '', address: '', phone: '', email: '', capacity: '', trainers: '', photoUrl: '' })
    setShowForm(false)
  }

  const handleDeleteGym = (id) => {
    if (window.confirm('Are you sure you want to delete this gym?')) {
      setGyms(gyms.filter((g) => g.id !== id))
    }
  }

  return (
    <div className="gyms-management">
      <div className="section-header">
        <h2>Gym Management</h2>
        <button className="btn-primary" onClick={() => setShowForm(!showForm)}>
          {showForm ? '✕ Cancel' : '+ Add New Gym'}
        </button>
      </div>

      {showForm && (
        <div className="form-card">
          <h3>Add New Gym</h3>
          <div className="form-grid">
            <input
              type="text"
              placeholder="Gym Name"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            />
            <input
              type="text"
              placeholder="Address"
              value={formData.address}
              onChange={(e) => setFormData({ ...formData, address: e.target.value })}
            />
            <input
              type="text"
              placeholder="Phone"
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
            />
            <input
              type="email"
              placeholder="Email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            />
            <input
              type="text"
              placeholder="Photo URL (optional)"
              value={formData.photoUrl}
              onChange={(e) => setFormData({ ...formData, photoUrl: e.target.value })}
            />
            <input
              type="number"
              placeholder="Capacity"
              value={formData.capacity}
              onChange={(e) => setFormData({ ...formData, capacity: e.target.value })}
            />
            <input
              type="number"
              placeholder="Number of Trainers"
              value={formData.trainers}
              onChange={(e) => setFormData({ ...formData, trainers: e.target.value })}
            />
          </div>
          <div className="form-actions">
            <button className="btn-save" onClick={handleAddGym}>
              Save Gym
            </button>
          </div>
        </div>
      )}

      <div className="gyms-grid">
        {gyms.map((gym) => (
          <div key={gym.id} className="gym-card">
            <div className="card-header">
              <h3>{gym.name}</h3>
              <span className={`status-badge ${gym.status}`}>{gym.status}</span>
            </div>
            <div className="card-body">
              {gym.photoUrl && (
                <div className="gym-photo-preview" style={{ marginBottom: 12 }}>
                  <img src={gym.photoUrl} alt={`${gym.name} photo`} style={{ width: '100%', borderRadius: 10 }} />
                </div>
              )}
              <p>
                <strong>📍 Address:</strong> {gym.address}
              </p>
              <p>
                <strong>📞 Phone:</strong> {gym.phone}
              </p>
              <p>
                <strong>📧 Email:</strong> {gym.email}
              </p>
              <p>
                <strong>👥 Capacity:</strong> {gym.capacity} members
              </p>
              <p>
                <strong>🏋️ Trainers:</strong> {gym.trainers}
              </p>
              <p>
                <strong>📅 Created:</strong> {gym.createdAt}
              </p>
            </div>
            <div className="card-actions">
              <button className="btn-edit">Edit</button>
              <button className="btn-delete" onClick={() => handleDeleteGym(gym.id)}>
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
