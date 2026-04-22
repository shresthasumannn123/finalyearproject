import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { TrainerWorkoutForm } from '../components/TrainerWorkoutForm'
import '../styles/TrainerDashboard.css'

const API = 'http://localhost:8000/api'

function getToken() {
  return localStorage.getItem('token')
}

function authHeaders() {
  return {
    'Authorization': `Bearer ${getToken()}`,
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  }
}

function Modal({ title, onClose, children }) {
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>{title}</h3>
          <button className="modal-close" onClick={onClose}>&times;</button>
        </div>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  )
}

export default function TrainerDashboard() {
  const [user, setUser] = useState(null)
  const [activeTab, setActiveTab] = useState('overview')
  const navigate = useNavigate()

  const [stats, setStats] = useState({})
  const [members, setMembers] = useState([])
  const [attendance, setAttendance] = useState([])
  const [workoutPlans, setWorkoutPlans] = useState([])
  const [progress, setProgress] = useState([])
  const [selectedMember, setSelectedMember] = useState(null)
  const [showWorkoutForm, setShowWorkoutForm] = useState(false)

  const [showModal, setShowModal] = useState(null)
  const [editItem, setEditItem] = useState(null)
  const [formData, setFormData] = useState({})
  const [profileForm, setProfileForm] = useState({ first_name: '', last_name: '', email: '', phone: '', address: '', specialization: '', experience: '' })
  const [profileSaving, setProfileSaving] = useState(false)

  const attendanceGroups = attendance.reduce((groups, record) => {
    const memberId = record.user?.id ?? `unknown-${record.id}`
    const memberName = [record.user?.first_name, record.user?.last_name].filter(Boolean).join(' ') || 'Unknown Member'

    if (!groups[memberId]) {
      groups[memberId] = {
        memberId,
        memberName,
        records: [],
      }
    }

    groups[memberId].records.push(record)
    return groups
  }, {})

  const attendanceGroupList = Object.values(attendanceGroups)

  const applyUserProfile = (userData) => {
    if (!userData) return
    setUser(userData)
    localStorage.setItem('user', JSON.stringify(userData))
    setProfileForm({
      first_name: userData.first_name || '',
      last_name: userData.last_name || '',
      email: userData.email || '',
      phone: userData.phone || '',
      address: userData.address || '',
      specialization: userData.specialization || '',
      experience: userData.experience || '',
    })
  }

  useEffect(() => {
    const userData = JSON.parse(localStorage.getItem('user') || '{}')
    applyUserProfile(userData)
    fetchStats()
    fetchMembers()
    fetchCurrentUser()
  }, [])

  useEffect(() => {
    if (activeTab === 'attendance') fetchAttendance()
    if (activeTab === 'workouts') fetchWorkoutPlans()
    if (activeTab === 'progress') fetchProgress()
  }, [activeTab])

  // ─── API Calls ──────────────────────────────────────────
  const fetchStats = async () => {
    try {
      const res = await fetch(`${API}/trainer/dashboard-stats`, { headers: authHeaders(), credentials: 'include' })
      if (res.ok) {
        const data = await res.json()
        setStats(data.data || data)
      }
    } catch (e) { console.error(e) }
  }

  const fetchCurrentUser = async () => {
    try {
      const res = await fetch(`${API}/user`, { headers: authHeaders(), credentials: 'include' })
      if (res.ok) {
        const data = await res.json()
        applyUserProfile(data.user || data.data)
      }
    } catch (e) { console.error(e) }
  }

  const fetchMembers = async () => {
    try {
      const res = await fetch(`${API}/trainer/members`, { headers: authHeaders(), credentials: 'include' })
      if (res.ok) {
        const data = await res.json()
        // Handle both array and object response formats
        setMembers(Array.isArray(data) ? data : (data.data || data.members || []))
      }
    } catch (e) { console.error(e) }
  }

  const fetchAttendance = async () => {
    try {
      const res = await fetch(`${API}/trainer/attendance`, { headers: authHeaders(), credentials: 'include' })
      if (res.ok) {
        const data = await res.json()
        setAttendance(Array.isArray(data) ? data : (data.data || data.attendance || []))
      }
    } catch (e) { console.error(e) }
  }

  const fetchWorkoutPlans = async () => {
    try {
      const res = await fetch(`${API}/trainer/workout-plans`, { headers: authHeaders(), credentials: 'include' })
      if (res.ok) {
        const data = await res.json()
        setWorkoutPlans(Array.isArray(data) ? data : (data.data || data.workout_plans || []))
      }
    } catch (e) { console.error(e) }
  }

  const fetchProgress = async () => {
    try {
      const res = await fetch(`${API}/trainer/progress`, { headers: authHeaders(), credentials: 'include' })
      if (res.ok) {
        const data = await res.json()
        setProgress(Array.isArray(data) ? data : (data.data || data.progress || []))
      }
    } catch (e) { console.error(e) }
  }

  // ─── CRUD ───────────────────────────────────────────────
  const handleMarkAttendance = async (e) => {
    e.preventDefault()
    try {
      const res = await fetch(`${API}/trainer/attendance`, {
        method: 'POST', headers: authHeaders(), credentials: 'include',
        body: JSON.stringify(formData),
      })
      if (res.ok) {
        fetchAttendance(); fetchStats(); closeModal()
        alert('Attendance marked')
      } else {
        const err = await res.json()
        alert(err.message || 'Error marking attendance')
      }
    } catch (e) { alert('Error marking attendance') }
  }

  const handleCreateWorkout = async (e) => {
    e.preventDefault()
    try {
      const res = await fetch(`${API}/trainer/workout-plans`, {
        method: 'POST', headers: authHeaders(), credentials: 'include',
        body: JSON.stringify(formData),
      })
      if (res.ok) {
        fetchWorkoutPlans(); fetchStats(); closeModal()
        alert('Workout plan created')
      } else {
        const err = await res.json()
        alert(err.message || 'Error creating workout plan')
      }
    } catch (e) { alert('Error creating workout plan') }
  }

  const handleUpdateWorkout = async (e) => {
    e.preventDefault()
    try {
      const res = await fetch(`${API}/trainer/workout-plans/${editItem.id}`, {
        method: 'PUT', headers: authHeaders(), credentials: 'include',
        body: JSON.stringify({
          title: formData.title,
          status: formData.status,
          frequency: formData.frequency,
          plan_start_date: formData.plan_start_date,
          plan_end_date: formData.plan_end_date || null,
          is_active: formData.is_active,
          active_days: formData.active_days,
        }),
      })
      if (res.ok) {
        fetchWorkoutPlans(); closeModal()
        alert('Workout plan updated')
      } else {
        const err = await res.json()
        alert(err.message || 'Error updating workout plan')
      }
    } catch (e) { alert('Error updating workout plan') }
  }

  const handleDeleteWorkout = async (id) => {
    if (!window.confirm('Delete this workout plan?')) return
    try {
      const res = await fetch(`${API}/trainer/workout-plans/${id}`, {
        method: 'DELETE', headers: authHeaders(), credentials: 'include',
      })
      if (res.ok) {
        setWorkoutPlans(workoutPlans.filter(w => w.id !== id))
        alert('Workout plan deleted')
      }
    } catch (e) { alert('Error deleting workout plan') }
  }

  const handleAddProgress = async (e) => {
    e.preventDefault()
    try {
      const res = await fetch(`${API}/trainer/progress`, {
        method: 'POST', headers: authHeaders(), credentials: 'include',
        body: JSON.stringify(formData),
      })
      if (res.ok) {
        fetchProgress(); closeModal()
        alert('Progress recorded')
      } else {
        const err = await res.json()
        alert(err.message || 'Error recording progress')
      }
    } catch (e) { alert('Error recording progress') }
  }

  // ─── Helpers ────────────────────────────────────────────
  const closeModal = () => { setShowModal(null); setEditItem(null); setFormData({}) }
  const handleInput = (field, value) => setFormData(prev => ({ ...prev, [field]: value }))

  const handleProfileInput = (field, value) => {
    setProfileForm(prev => ({ ...prev, [field]: value }))
  }

  const handleProfileSave = async (e) => {
    e.preventDefault()
    setProfileSaving(true)
    try {
      const res = await fetch(`${API}/user/profile`, {
        method: 'PUT',
        headers: authHeaders(),
        credentials: 'include',
        body: JSON.stringify(profileForm),
      })

      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.message || 'Failed to update profile')

      applyUserProfile(data.user)
      alert('Profile updated successfully')
    } catch (e) {
      alert(e.message || 'Error updating profile')
    } finally {
      setProfileSaving(false)
    }
  }

  const openEditWorkout = (wp) => {
    setEditItem(wp)
    setFormData({
      title: wp.title,
      frequency: wp.frequency || 'weekly',
      plan_start_date: wp.plan_start_date ? new Date(wp.plan_start_date).toISOString().split('T')[0] : '',
      plan_end_date: wp.plan_end_date ? new Date(wp.plan_end_date).toISOString().split('T')[0] : '',
      active_days: Array.isArray(wp.active_days) ? wp.active_days : [],
      is_active: Boolean(wp.is_active),
      status: wp.status,
    })
    setShowModal('editWorkout')
  }

  const handleLogout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    navigate('/login')
  }

  // Progress grouped by member for chart
  const memberProgressData = selectedMember
    ? progress.filter(p => p.member_id === selectedMember).sort((a, b) => new Date(a.date) - new Date(b.date))
    : []

  // ─── RENDER ─────────────────────────────────────────────
  return (
    <div className="trainer-dashboard">
      <nav className="trainer-navbar">
        <div className="navbar-content">
          <h1 className="logo">💪 Zym Fitness — Trainer</h1>
          <div className="user-menu">
            <span className="user-name">{user?.first_name} {user?.last_name}</span>
            <button onClick={handleLogout} className="btn-logout">Logout</button>
          </div>
        </div>
      </nav>

      <div className="tab-nav">
        {[
          ['overview', '📊 Overview'],
          ['members', '👥 My Members'],
          ['attendance', '📋 Attendance'],
          ['workouts', '🏋️ Workout Plans'],
          ['progress', '📈 Progress'],
          ['profile', '👤 Profile'],
        ].map(([key, label]) => (
          <button
            key={key}
            className={`tab-nav-item ${activeTab === key ? 'active' : ''}`}
            onClick={() => setActiveTab(key)}
          >
            {label}
          </button>
        ))}
      </div>

      <main className="trainer-content">
          {/* ── OVERVIEW ─────────────────────────── */}
          {activeTab === 'overview' && (
            <div className="tab-content">
              <h2>Trainer Dashboard</h2>
              <div className="stats-grid">
                <div className="stat-card"><h3>Assigned Members</h3><p className="stat-number">{stats.totalMembers ?? stats.total_members ?? 0}</p></div>
                <div className="stat-card"><h3>Today's Attendance</h3><p className="stat-number">{stats.todayAttendance ?? stats.today_attendance ?? 0}</p></div>
                <div className="stat-card"><h3>Total Workouts</h3><p className="stat-number">{stats.totalWorkouts ?? stats.total_workouts ?? 0}</p></div>
                <div className="stat-card"><h3>Pending Workouts</h3><p className="stat-number">{stats.pendingWorkouts ?? stats.pending_workouts ?? 0}</p></div>
              </div>
            </div>
          )}

          {/* ── MY MEMBERS ───────────────────────── */}
          {activeTab === 'members' && (
            <div className="tab-content">
              <h2>Assigned Members</h2>
              <table className="data-table">
                <thead>
                  <tr><th>ID</th><th>Name</th><th>Email</th><th>Phone</th><th>Joined</th></tr>
                </thead>
                <tbody>
                  {members.length > 0 ? members.map(m => (
                    <tr key={m.id}>
                      <td>{m.id}</td>
                      <td>{m.first_name} {m.last_name}</td>
                      <td>{m.email}</td>
                      <td>{m.phone || 'N/A'}</td>
                      <td>{m.join_date ? new Date(m.join_date).toLocaleDateString() : 'N/A'}</td>
                    </tr>
                  )) : <tr><td colSpan="5" className="text-center">No assigned members</td></tr>}
                </tbody>
              </table>
            </div>
          )}

          {/* ── ATTENDANCE ───────────────────────── */}
          {activeTab === 'attendance' && (
            <div className="tab-content">
              <div className="tab-header">
                <h2>Attendance</h2>
                <button className="btn-primary" onClick={() => {
                  setFormData({ attendance_date: new Date().toISOString().split('T')[0], status: 'present' })
                  setShowModal('markAttendance')
                }}>+ Mark Attendance</button>
              </div>
              {attendanceGroupList.length > 0 ? (
                <div className="attendance-groups-grid">
                  {attendanceGroupList.map(group => (
                    <section key={group.memberId} className="attendance-member-card">
                      <div className="attendance-member-header">
                        <div>
                          <h3>{group.memberName}</h3>
                          <p>{group.records.length} attendance record{group.records.length === 1 ? '' : 's'}</p>
                        </div>
                      </div>
                      <div className="attendance-scroll-panel">
                        <table className="data-table attendance-mini-table">
                          <thead>
                            <tr><th>Date</th><th>Check-in</th><th>Check-out</th><th>Status</th></tr>
                          </thead>
                          <tbody>
                            {group.records.map(a => (
                              <tr key={a.id}>
                                <td>{new Date(a.attendance_date).toLocaleDateString()}</td>
                                <td>{a.check_in_time || '-'}</td>
                                <td>{a.check_out_time || '-'}</td>
                                <td><span className={`status-badge ${a.status}`}>{a.status}</span></td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </section>
                  ))}
                </div>
              ) : <div className="no-data"><p>No attendance records</p></div>}
            </div>
          )}

          {/* ── WORKOUT PLANS ────────────────────── */}
          {activeTab === 'workouts' && (
            <div className="tab-content">
              {!showWorkoutForm ? (
                <>
                  <div className="tab-header">
                    <h2>Daily Workout Plans</h2>
                    <button className="btn-primary" onClick={() => setShowWorkoutForm(true)}>
                      + Create Daily Plan
                    </button>
                  </div>
                  <table className="data-table">
                    <thead>
                      <tr><th>Member</th><th>Title</th><th>Date</th><th>Status</th><th>Actions</th></tr>
                    </thead>
                    <tbody>
                      {workoutPlans.length > 0 ? workoutPlans.map(wp => (
                        <tr key={wp.id}>
                          <td>{wp.member?.first_name} {wp.member?.last_name}</td>
                          <td>{wp.title}</td>
                          <td>{new Date(wp.plan_start_date).toLocaleDateString()}</td>
                          <td><span className={`status-badge ${wp.is_active ? 'active' : 'inactive'}`}>{wp.is_active ? 'Active' : 'Inactive'}</span></td>
                          <td>
                            <button className="btn-action btn-edit" onClick={() => openEditWorkout(wp)}>Edit</button>
                            <button className="btn-action btn-delete" onClick={() => handleDeleteWorkout(wp.id)}>Delete</button>
                          </td>
                        </tr>
                      )) : <tr><td colSpan="5" className="text-center">No workout plans</td></tr>}
                    </tbody>
                  </table>
                </>
              ) : (
                <>
                  <button className="btn-back" onClick={() => setShowWorkoutForm(false)}>
                    ← Back to Plans
                  </button>
                  <TrainerWorkoutForm
                    members={members}
                    onWorkoutCreated={() => {
                      fetchWorkoutPlans()
                      setShowWorkoutForm(false)
                    }}
                  />
                </>
              )}
            </div>
          )}

          {/* ── PROGRESS TRACKING ────────────────── */}
          {activeTab === 'progress' && (
            <div className="tab-content">
              <div className="tab-header">
                <h2>Progress Tracking</h2>
                <button className="btn-primary" onClick={() => {
                  setFormData({ date: new Date().toISOString().split('T')[0] })
                  setShowModal('addProgress')
                }}>+ Record Progress</button>
              </div>

              <div className="member-select-grid">
                {members.map(m => (
                  <div
                    key={m.id}
                    className={`member-select-card ${selectedMember === m.id ? 'selected' : ''}`}
                    onClick={() => setSelectedMember(selectedMember === m.id ? null : m.id)}
                  >
                    <h4>{m.first_name} {m.last_name}</h4>
                    <p>{m.email}</p>
                  </div>
                ))}
              </div>

              {selectedMember && memberProgressData.length > 0 && (
                <div className="chart-container">
                  <h3>Weight Progress</h3>
                  <ResponsiveContainer width="100%" height={250}>
                    <LineChart data={memberProgressData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#2a2a2a" />
                      <XAxis dataKey="date" tick={{ fill: '#666', fontSize: 12 }} />
                      <YAxis tick={{ fill: '#666', fontSize: 12 }} />
                      <Tooltip contentStyle={{ background: '#1a1a1a', border: '1px solid #2a2a2a', color: '#fff' }} />
                      <Line type="monotone" dataKey="weight" stroke="#c8ff00" strokeWidth={2} dot={{ fill: '#c8ff00' }} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}

              <div className="progress-list">
                {(selectedMember ? memberProgressData : progress).map(p => (
                  <div key={p.id} className="progress-card">
                    <div className="progress-date">{new Date(p.date).toLocaleDateString()}</div>
                    <div className="progress-stat"><span>Weight</span><strong>{p.weight} kg</strong></div>
                    <div className="progress-stat"><span>BMI</span><strong>{p.bmi}</strong></div>
                    <div className="progress-stat"><span>Body Fat</span><strong>{p.body_fat}%</strong></div>
                    <div className="progress-stat"><span>Member</span><strong>{p.member?.first_name}</strong></div>
                    {p.notes && <div className="progress-notes">{p.notes}</div>}
                  </div>
                ))}
                {(selectedMember ? memberProgressData : progress).length === 0 && (
                  <p className="text-center" style={{ padding: '30px', color: 'var(--text-muted)' }}>
                    {selectedMember ? 'No progress records for this member' : 'Select a member to view progress'}
                  </p>
                )}
              </div>
            </div>
          )}
          {/* ── PROFILE ─────────────────────── */}
          {activeTab === 'profile' && (
            <div className="tab-content">
              <h2>Trainer Profile</h2>
              <form className="profile-card" onSubmit={handleProfileSave}>
                <div className="form-group">
                  <label>First Name</label>
                  <input type="text" value={profileForm.first_name} onChange={e => handleProfileInput('first_name', e.target.value)} required />
                </div>
                <div className="form-group">
                  <label>Last Name</label>
                  <input type="text" value={profileForm.last_name} onChange={e => handleProfileInput('last_name', e.target.value)} required />
                </div>
                <div className="form-group">
                  <label>Email</label>
                  <input type="email" value={profileForm.email} onChange={e => handleProfileInput('email', e.target.value)} required />
                </div>
                <div className="form-group">
                  <label>Phone</label>
                  <input type="text" value={profileForm.phone} onChange={e => handleProfileInput('phone', e.target.value)} />
                </div>
                <div className="form-group">
                  <label>Address</label>
                  <input type="text" value={profileForm.address} onChange={e => handleProfileInput('address', e.target.value)} />
                </div>
                <div className="form-group">
                  <label>Specialization</label>
                  <input type="text" value={profileForm.specialization} onChange={e => handleProfileInput('specialization', e.target.value)} />
                </div>
                <div className="form-group">
                  <label>Experience</label>
                  <input type="text" value={profileForm.experience} onChange={e => handleProfileInput('experience', e.target.value)} placeholder="e.g. 3 years" />
                </div>
                <div className="profile-row">
                  <span>Role:</span>
                  <strong style={{ textTransform: 'capitalize' }}>{user?.role}</strong>
                </div>
                <button className="btn-primary" type="submit" disabled={profileSaving}>{profileSaving ? 'Saving...' : 'Save Profile'}</button>
              </form>
            </div>
          )}
        </main>

      {/* ─── MODALS ──────────────────────────────────── */}

      {showModal === 'markAttendance' && (
        <Modal title="Mark Attendance" onClose={closeModal}>
          <form onSubmit={handleMarkAttendance}>
            <div className="form-group">
              <label>Member *</label>
              <select required value={formData.user_id || ''} onChange={e => handleInput('user_id', e.target.value)}>
                <option value="">-- Select Member --</option>
                {members.map(m => <option key={m.id} value={m.id}>{m.first_name} {m.last_name}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Date *</label>
              <input type="date" required value={formData.attendance_date || ''} onChange={e => handleInput('attendance_date', e.target.value)} />
            </div>
            <div className="form-group">
              <label>Status *</label>
              <select required value={formData.status || 'present'} onChange={e => handleInput('status', e.target.value)}>
                <option value="present">Present</option>
                <option value="absent">Absent</option>
              </select>
            </div>
            <button type="submit" className="btn-primary btn-full">Record Attendance</button>
          </form>
        </Modal>
      )}

      {showModal === 'addWorkout' && (
        <Modal title="Create Workout Plan" onClose={closeModal}>
          <form onSubmit={handleCreateWorkout}>
            <div className="form-group">
              <label>Member *</label>
              <select required value={formData.member_id || ''} onChange={e => handleInput('member_id', e.target.value)}>
                <option value="">-- Select Member --</option>
                {members.map(m => <option key={m.id} value={m.id}>{m.first_name} {m.last_name}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Title *</label>
              <input type="text" required value={formData.title || ''} onChange={e => handleInput('title', e.target.value)} />
            </div>
            <div className="form-group">
              <label>Workout Details *</label>
              <textarea required placeholder="List exercises, sets, reps..." value={formData.workout_details || ''} onChange={e => handleInput('workout_details', e.target.value)} />
            </div>
            <div className="form-group">
              <label>Schedule Date *</label>
              <input type="date" required value={formData.schedule_date || ''} onChange={e => handleInput('schedule_date', e.target.value)} />
            </div>
            <button type="submit" className="btn-primary btn-full">Create Plan</button>
          </form>
        </Modal>
      )}

      {showModal === 'editWorkout' && (
        <Modal title="Edit Workout Plan" onClose={closeModal}>
          <form onSubmit={handleUpdateWorkout}>
            <div className="form-group">
              <label>Title</label>
              <input type="text" value={formData.title || ''} onChange={e => handleInput('title', e.target.value)} />
            </div>
            <div className="form-group">
              <label>Frequency</label>
              <select value={formData.frequency || 'weekly'} onChange={e => handleInput('frequency', e.target.value)}>
                <option value="once">One-time</option>
                <option value="weekly">Weekly</option>
                <option value="daily">Daily</option>
              </select>
            </div>
            <div className="form-group">
              <label>Plan Start Date</label>
              <input type="date" value={formData.plan_start_date || ''} onChange={e => handleInput('plan_start_date', e.target.value)} />
            </div>
            <div className="form-group">
              <label>Plan End Date</label>
              <input type="date" value={formData.plan_end_date || ''} onChange={e => handleInput('plan_end_date', e.target.value)} />
            </div>
            <div className="form-group">
              <label>Active Days</label>
              <input
                type="text"
                placeholder="Monday, Wednesday, Friday"
                value={Array.isArray(formData.active_days) ? formData.active_days.join(', ') : ''}
                onChange={e => handleInput('active_days', e.target.value.split(',').map(v => v.trim()).filter(Boolean))}
              />
            </div>
            <div className="form-group">
              <label>Is Active</label>
              <select value={formData.is_active ? 'true' : 'false'} onChange={e => handleInput('is_active', e.target.value === 'true')}>
                <option value="true">Active</option>
                <option value="false">Inactive</option>
              </select>
            </div>
            <div className="form-group">
              <label>Status</label>
              <select value={formData.status || 'pending'} onChange={e => handleInput('status', e.target.value)}>
                <option value="pending">Pending</option>
                <option value="completed">Completed</option>
                <option value="skipped">Skipped</option>
              </select>
            </div>
            <div className="form-group">
              <label>Plan Exercises (Created)</label>
              <div className="attendance-scroll-panel" style={{ maxHeight: 180 }}>
                <table className="data-table attendance-mini-table">
                  <thead>
                    <tr><th>Day</th><th>Exercise</th><th>Sets</th><th>Reps</th><th>Weight</th></tr>
                  </thead>
                  <tbody>
                    {(editItem?.days || []).flatMap(day =>
                      (day.exercises || []).map(ex => (
                        <tr key={`${day.id}-${ex.id}`}>
                          <td>{day.day_name}</td>
                          <td>{ex.exercise_name}</td>
                          <td>{ex.sets}</td>
                          <td>{ex.reps}</td>
                          <td>{ex.weight_kg ?? '-'}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
            <button type="submit" className="btn-primary btn-full">Update Plan</button>
          </form>
        </Modal>
      )}

      {showModal === 'addProgress' && (
        <Modal title="Record Progress" onClose={closeModal}>
          <form onSubmit={handleAddProgress}>
            <div className="form-group">
              <label>Member *</label>
              <select required value={formData.member_id || ''} onChange={e => handleInput('member_id', e.target.value)}>
                <option value="">-- Select Member --</option>
                {members.map(m => <option key={m.id} value={m.id}>{m.first_name} {m.last_name}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Date *</label>
              <input type="date" required value={formData.date || ''} onChange={e => handleInput('date', e.target.value)} />
            </div>
            <div className="form-group">
              <label>Weight (kg) *</label>
              <input type="number" required step="0.1" min="0" value={formData.weight || ''} onChange={e => handleInput('weight', e.target.value)} />
            </div>
            <div className="form-group">
              <label>BMI</label>
              <input type="number" step="0.1" min="0" value={formData.bmi || ''} onChange={e => handleInput('bmi', e.target.value)} />
            </div>
            <div className="form-group">
              <label>Body Fat %</label>
              <input type="number" step="0.1" min="0" max="100" value={formData.body_fat || ''} onChange={e => handleInput('body_fat', e.target.value)} />
            </div>
            <div className="form-group">
              <label>Notes</label>
              <textarea value={formData.notes || ''} onChange={e => handleInput('notes', e.target.value)} />
            </div>
            <button type="submit" className="btn-primary btn-full">Record Progress</button>
          </form>
        </Modal>
      )}
    </div>
  )
}
