import { useState } from 'react'

export function MemberManagement({ gyms }) {
  const [selectedGym, setSelectedGym] = useState(gyms.length > 0 ? gyms[0].id : '')
  const [members, setMembers] = useState([
    {
      id: '1',
      name: 'John Doe',
      email: 'john@example.com',
      phone: '123-456-7890',
      gymId: '1',
      membershipStatus: 'active',
      joinDate: '2024-01-15',
    },
    {
      id: '2',
      name: 'Jane Smith',
      email: 'jane@example.com',
      phone: '987-654-3210',
      gymId: '1',
      membershipStatus: 'active',
      joinDate: '2024-02-20',
    },
  ])

  const currentGym = gyms.find((g) => g.id === selectedGym)
  const gymMembers = members.filter((m) => m.gymId === selectedGym)

  const handleDeleteMember = (id) => {
    if (window.confirm('Are you sure you want to delete this member?')) {
      setMembers(members.filter((m) => m.id !== id))
    }
  }

  return (
    <div className="member-management">
      <div className="section-header">
        <h2>Member Management</h2>
        <div className="gym-selector">
          <label>Select Gym:</label>
          <select value={selectedGym} onChange={(e) => setSelectedGym(e.target.value)}>
            {gyms.map((gym) => (
              <option key={gym.id} value={gym.id}>
                {gym.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {currentGym && (
        <div className="gym-info-card">
          <h3>{currentGym.name}</h3>
          <div className="gym-stats">
            <div className="stat">
              <span className="stat-label">Total Members</span>
              <span className="stat-value">{gymMembers.length}</span>
            </div>
            <div className="stat">
              <span className="stat-label">Capacity</span>
              <span className="stat-value">{currentGym.capacity}</span>
            </div>
            <div className="stat">
              <span className="stat-label">Trainers</span>
              <span className="stat-value">{currentGym.trainers}</span>
            </div>
            <div className="stat">
              <span className="stat-label">Occupancy</span>
              <span className="stat-value">{((gymMembers.length / currentGym.capacity) * 100).toFixed(1)}%</span>
            </div>
          </div>
        </div>
      )}

      <div className="table-container">
        <table className="members-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Phone</th>
              <th>Status</th>
              <th>Join Date</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {gymMembers.map((member) => (
              <tr key={member.id}>
                <td>{member.name}</td>
                <td>{member.email}</td>
                <td>{member.phone}</td>
                <td>
                  <span className={`status-badge ${member.membershipStatus}`}>
                    {member.membershipStatus}
                  </span>
                </td>
                <td>{member.joinDate}</td>
                <td>
                  <button className="btn-action btn-edit">View</button>
                  <button
                    className="btn-action btn-delete"
                    onClick={() => handleDeleteMember(member.id)}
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
