import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { MemberDailyWorkout } from '../components/MemberDailyWorkout'
import { DailyAttendanceTracker } from '../components/DailyAttendanceTracker'
import '../styles/MemberDashboard.css'

const API = 'http://localhost:8000/api'

function getToken() {
  return localStorage.getItem('token')
}

function authHeaders() {
  return {
    Authorization: `Bearer ${getToken()}`,
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  }
}

export default function MemberDashboard() {
  const [user, setUser] = useState(null)
  const [membership, setMembership] = useState(null)
  const [attendance, setAttendance] = useState([])
  const [payments, setPayments] = useState([])
  const [plans, setPlans] = useState([])
  const [workoutPlans, setWorkoutPlans] = useState([])
  const [progressData, setProgressData] = useState([])
  const [myTrainer, setMyTrainer] = useState(null)
  const [activeTab, setActiveTab] = useState('overview')
  const [esewaLoading, setEsewaLoading] = useState(false)
  const [useMockPayment, setUseMockPayment] = useState(false)
  const [profileForm, setProfileForm] = useState({ first_name: '', last_name: '', email: '', phone: '', address: '' })
  const [profileSaving, setProfileSaving] = useState(false)
  const esewaFormRef = useRef(null)
  const navigate = useNavigate()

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
    })
  }

  useEffect(() => {
    const userData = JSON.parse(localStorage.getItem('user') || '{}')
    applyUserProfile(userData)
    fetchData()
    fetchPlans()
    fetchWorkoutPlans()
    fetchProgress()
    fetchTrainer()
    fetchCurrentUser()
  }, [])

  const fetchData = async () => {
    const token = localStorage.getItem('token')

    try {
      const [membershipRes, attendanceRes, paymentsRes] = await Promise.all([
        fetch(`${API}/member/membership`, { headers: { Authorization: `Bearer ${token}` } }),
        fetch(`${API}/member/attendance`, { headers: { Authorization: `Bearer ${token}` } }),
        fetch(`${API}/member/payments`, { headers: { Authorization: `Bearer ${token}` } }),
      ])

      if (membershipRes.ok) {
        const data = await membershipRes.json()
        setMembership(data.membership)
      }
      if (attendanceRes.ok) {
        const data = await attendanceRes.json()
        const attendanceList = Array.isArray(data) ? data : (data.data || data.attendance || [])
        setAttendance(attendanceList)
      }
      if (paymentsRes.ok) {
        const data = await paymentsRes.json()
        setPayments(data.payments)
      }
    } catch (error) {
      console.error('Error fetching data:', error)
    }
  }

  const fetchPlans = async () => {
    try {
      const res = await fetch(`${API}/plans`, { headers: authHeaders() })
      if (res.ok) {
        const data = await res.json()
        setPlans(Array.isArray(data) ? data : (data.data || data.plans || []))
      }
    } catch (e) { console.error(e) }
  }

  const fetchWorkoutPlans = async () => {
    try {
      const res = await fetch(`${API}/member/workout-plans`, { headers: authHeaders() })
      if (res.ok) {
        const data = await res.json()
        // Handle both response formats
        const plans = Array.isArray(data) ? data : (data.data || data.workout_plans || [])
        setWorkoutPlans(plans)
      }
    } catch (e) { console.error(e) }
  }

  const fetchProgress = async () => {
    try {
      const res = await fetch(`${API}/member/progress`, { headers: authHeaders() })
      if (res.ok) {
        const data = await res.json()
        setProgressData(Array.isArray(data) ? data : (data.data || data.progress || []))
      }
    } catch (e) { console.error(e) }
  }

  const fetchTrainer = async () => {
    try {
      const res = await fetch(`${API}/member/trainer`, { headers: authHeaders() })
      if (res.ok) {
        const data = await res.json()
        setMyTrainer(data.trainer || data.data)
      }
    } catch (e) { console.error(e) }
  }

  const fetchCurrentUser = async () => {
    try {
      const res = await fetch(`${API}/user`, { headers: authHeaders() })
      if (res.ok) {
        const data = await res.json()
        applyUserProfile(data.user || data.data)
      }
    } catch (e) { console.error(e) }
  }

  const handleCheckIn = async () => {
    try {
      const response = await fetch(`${API}/member/check-in`, {
        method: 'POST',
        headers: authHeaders(),
      })

      if (response.ok) {
        const data = await response.json()
        alert(data.message)
        fetchData()
      } else {
        const err = await response.json()
        alert(err.message || 'Unable to check in')
      }
    } catch (error) {
      alert('Error during check-in')
    }
  }

  const handleCheckOut = async () => {
    try {
      const response = await fetch(`${API}/member/check-out`, {
        method: 'POST',
        headers: authHeaders(),
      })

      if (response.ok) {
        const data = await response.json()
        alert(data.message)
        fetchData()
      } else {
        const err = await response.json()
        alert(err.message || 'Unable to check out')
      }
    } catch (error) {
      alert('Error during check-out')
    }
  }

  const handleEsewaPayment = async (planId) => {
    setEsewaLoading(true)
    try {
      if (useMockPayment) {
        // Mock Payment Flow
        const endpoint = `${API}/esewa/mock-initiate`
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: authHeaders(),
          body: JSON.stringify({ membership_plan_id: planId }),
        })

        if (res.ok) {
          const data = await res.json()
          const { transaction_uuid } = data

          // Show mock payment dialog
          const choice = window.confirm(
            `🧪 Mock Payment Test\n\nPlan: ${data.plan_name}\nAmount: Rs. ${data.amount}\n\nClick OK for ✅ SUCCESS\nClick CANCEL for ❌ FAILURE`
          )

          if (choice) {
            // Success
            const verifyRes = await fetch(`${API}/esewa/mock-success`, {
              method: 'POST',
              headers: authHeaders(),
              body: JSON.stringify({ transaction_uuid }),
            })

            if (verifyRes.ok) {
              alert('✅ Mock Payment Successful! Membership activated.')
              fetchData()
              setActiveTab('membership')
            }
          } else {
            // Failure
            await fetch(`${API}/esewa/mock-failure`, {
              method: 'POST',
              headers: authHeaders(),
              body: JSON.stringify({ transaction_uuid }),
            })
            alert('❌ Mock Payment Failed! Try again.')
          }
        } else {
          const err = await res.json()
          alert(err.message || 'Error with mock payment')
        }
      } else {
        // Real eSewa Payment Flow
        const res = await fetch(`${API}/esewa/initiate`, {
          method: 'POST',
          headers: authHeaders(),
          body: JSON.stringify({ membership_plan_id: planId }),
        })

        if (res.ok) {
          const data = await res.json()
          const { esewa_url, form_data } = data

          // Create and submit eSewa form
          const form = document.createElement('form')
          form.method = 'POST'
          form.action = esewa_url

          Object.entries(form_data).forEach(([key, value]) => {
            const input = document.createElement('input')
            input.type = 'hidden'
            input.name = key
            input.value = value
            form.appendChild(input)
          })

          document.body.appendChild(form)
          form.submit()
        } else {
          const err = await res.json()
          alert(err.message || 'Error initiating payment')
          setEsewaLoading(false)
        }
      }
    } catch (error) {
      alert('Error initiating payment')
      setEsewaLoading(false)
    }
  }

  const handleLogout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    navigate('/login')
  }

  const calculateDaysLeft = () => {
    if (!membership) return 0
    const today = new Date()
    const endDate = new Date(membership.end_date)
    const daysLeft = Math.floor((endDate - today) / (1000 * 60 * 60 * 24))
    return Math.max(0, daysLeft)
  }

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

  const todayAttendance = (attendance || []).find((a) => {
    return new Date(a.attendance_date).toDateString() === new Date().toDateString()
  })

  const canCheckIn = !todayAttendance
  const canCheckOut = !!todayAttendance && !todayAttendance.check_out_time

  const formatDuration = (minutes) => {
    if (!minutes && minutes !== 0) return 'N/A'
    const hrs = Math.floor(minutes / 60)
    const mins = minutes % 60
    if (hrs === 0) return `${mins}m`
    return `${hrs}h ${mins}m`
  }

  return (
    <div className="member-dashboard">
      <nav className="member-navbar">
        <div className="navbar-content">
          <h1 className="logo">💪 Zym Fitness</h1>
          <div className="user-menu">
            <span className="user-name">{user?.first_name} {user?.last_name}</span>
            <button onClick={handleLogout} className="btn-logout">Logout</button>
          </div>
        </div>
      </nav>

      <div className="tab-nav">
        {[
          ['overview', '📊 Overview'],
          ['membership', '🎫 Membership'],
          ['trainer', '🏋️ My Trainer'],
          ['daily-workout', '🏃 Today\'s Workout'],
          ['workouts', '💪 Workouts'],
          ['progress', '📈 Progress'],
          ['plans', '💎 Buy Plan'],
          ['attendance', '📋 Attendance'],
          ['payments', '💳 Payments'],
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

      <main className="member-content">
          {/* Overview Tab */}
          {activeTab === 'overview' && (
            <div className="tab-content">
              <h2>Welcome, {user?.first_name}!</h2>
              <div className="stats-grid">
                <div className="stat-card">
                  <h3>Membership Status</h3>
                  <p className="stat-value">{membership?.status ? membership.status.toUpperCase() : 'No Active'}</p>
                  <small>{membership ? `${calculateDaysLeft()} days left` : 'Purchase a plan'}</small>
                </div>
                <div className="stat-card">
                  <h3>This Month Visits</h3>
                  <p className="stat-value">
                    {(attendance || []).filter((a) => {
                      const date = new Date(a.attendance_date)
                      return date.getMonth() === new Date().getMonth()
                    }).length}
                  </p>
                </div>
                <div className="stat-card">
                  <h3>Total Paid</h3>
                  <p className="stat-value">
                    Rs. {(payments || []).reduce((sum, p) => sum + parseFloat(p.amount || 0), 0).toFixed(2)}
                  </p>
                </div>
                <div className="stat-card">
                  <h3>Assigned Trainer</h3>
                  <p className="stat-value">
                    {myTrainer ? `${myTrainer.first_name}` : 'Not Assigned'}
                  </p>
                  <small>{myTrainer ? myTrainer.specialization || 'Fitness Pro' : 'Get one now'}</small>
                </div>
              </div>

              {myTrainer && (
                <div className="trainer-preview-card">
                  <h3>👨‍🏫 Your Trainer</h3>
                  <div className="trainer-preview-content">
                    <div className="trainer-preview-avatar">
                      {myTrainer.profile_photo_url ? (
                        <img src={`/storage/${myTrainer.profile_photo_url}`} alt={`${myTrainer.first_name} ${myTrainer.last_name}`} />
                      ) : (
                        <div className="avatar-placeholder-small">👨‍🏫</div>
                      )}
                    </div>
                    <div className="trainer-preview-info">
                      <p><strong>{myTrainer.first_name} {myTrainer.last_name}</strong></p>
                      <p className="subtitle">{myTrainer.specialization || 'Fitness Trainer'}</p>
                      <p className="contact">{myTrainer.email}</p>
                      <button className="btn-secondary" onClick={() => setActiveTab('trainer')}>
                        View Full Profile →
                      </button>
                    </div>
                  </div>
                </div>
              )}

              <div className="check-actions">
                <button className="btn-primary btn-large" onClick={handleCheckIn} disabled={!canCheckIn}>
                  📍 Check In
                </button>
                <button className="btn-secondary btn-large" onClick={handleCheckOut} disabled={!canCheckOut}>
                  🕒 Check Out
                </button>
              </div>

              {todayAttendance && (
                <div className="today-visit-summary">
                  <p><strong>Today IN:</strong> {todayAttendance.check_in_time || 'N/A'}</p>
                  <p><strong>Today OUT:</strong> {todayAttendance.check_out_time || 'Pending'}</p>
                  <p><strong>Gym Time:</strong> {formatDuration(todayAttendance.gym_duration_minutes)}</p>
                </div>
              )}
            </div>
          )}

          {/* Membership Tab */}
          {activeTab === 'membership' && (
            <div className="tab-content">
              <h2>Your Membership</h2>
              {membership ? (
                <div className="membership-card">
                  <h3>{membership.plan?.name}</h3>
                  <div className="membership-details">
                    <div className="detail-row">
                      <span>Plan Name:</span>
                      <strong>{membership.plan?.name}</strong>
                    </div>
                    <div className="detail-row">
                      <span>Start Date:</span>
                      <strong>{new Date(membership.start_date).toLocaleDateString()}</strong>
                    </div>
                    <div className="detail-row">
                      <span>End Date:</span>
                      <strong>{new Date(membership.end_date).toLocaleDateString()}</strong>
                    </div>
                    <div className="detail-row">
                      <span>Days Left:</span>
                      <strong className="highlight">{calculateDaysLeft()} days</strong>
                    </div>
                    <div className="detail-row">
                      <span>Status:</span>
                      <strong className={membership.status}>
                        {membership.status?.toUpperCase()}
                      </strong>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="no-data">
                  <p>No active membership.</p>
                  <button className="btn-primary" onClick={() => setActiveTab('plans')}>
                    Browse Membership Plans
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Trainer Tab */}
          {activeTab === 'trainer' && (
            <div className="tab-content">
              <h2>Your Trainer</h2>
              {myTrainer ? (
                <div className="trainer-card-detailed">
                  <div className="trainer-info-section">
                    <div className="trainer-avatar">
                      {myTrainer.profile_photo_url ? (
                        <img src={`/storage/${myTrainer.profile_photo_url}`} alt={`${myTrainer.first_name} ${myTrainer.last_name}`} />
                      ) : (
                        <div className="avatar-placeholder">👨‍🏫</div>
                      )}
                    </div>
                    <div className="trainer-details">
                      <h3>{myTrainer.first_name} {myTrainer.last_name}</h3>
                      <p className="trainer-specialization">
                        <strong>Specialization:</strong> {myTrainer.specialization || 'General Fitness'}
                      </p>
                      <p className="trainer-email">
                        <strong>Email:</strong> {myTrainer.email}
                      </p>
                      <p className="trainer-phone">
                        <strong>Phone:</strong> {myTrainer.phone || 'Not provided'}
                      </p>
                    </div>
                  </div>
                  <div className="trainer-action">
                    <p className="trainer-message">Your trainer is here to help you achieve your fitness goals!</p>
                  </div>
                </div>
              ) : (
                <div className="no-data assigned-no-trainer">
                  <p>❌ No trainer assigned yet.</p>
                  <p>Contact the gym to get assigned a trainer.</p>
                </div>
              )}
            </div>
          )}

          {/* Daily Workout Tab */}
          {activeTab === 'daily-workout' && (
            <div className="tab-content">
              <MemberDailyWorkout />
            </div>
          )}

          {/* Buy Plans Tab - eSewa Integration */}
          {activeTab === 'plans' && (
            <div className="tab-content">
              <h2>Membership Plans</h2>
              <p className="section-subtitle">Choose a plan and pay securely via eSewa</p>

              {/* Mock Payment Toggle - For Testing */}
              <div style={{
                padding: '15px',
                marginBottom: '20px',
                backgroundColor: useMockPayment ? 'rgba(255, 193, 7, 0.1)' : 'rgba(76, 175, 80, 0.1)',
                border: `2px solid ${useMockPayment ? '#ffc107' : '#4caf50'}`,
                borderRadius: '8px',
                display: 'flex',
                alignItems: 'center',
                gap: '15px'
              }}>
                <input
                  type="checkbox"
                  id="mockPayment"
                  checked={useMockPayment}
                  onChange={(e) => setUseMockPayment(e.target.checked)}
                  style={{ width: '20px', height: '20px', cursor: 'pointer' }}
                />
                <label htmlFor="mockPayment" style={{ cursor: 'pointer', margin: 0, flex: 1 }}>
                  <strong>🧪 Test Mode (Mock Payment)</strong>
                  <span style={{ display: 'block', fontSize: '12px', color: 'var(--text-muted)', marginTop: '5px' }}>
                    {useMockPayment
                      ? '✅ Using simulated payments - No real charges'
                      : '💚 Using real eSewa sandbox'}
                  </span>
                </label>
              </div>

              <div className="plans-grid">
                {plans.length > 0 ? plans.map(plan => (
                  <div key={plan.id} className="plan-card-member">
                    <div className="plan-badge">{plan.duration_days} Days</div>
                    <h3>{plan.name}</h3>
                    <p className="plan-price-large">Rs. {parseFloat(plan.price).toFixed(2)}</p>
                    <p className="plan-desc">{plan.description || 'Full gym access'}</p>
                    <button
                      className="btn-esewa"
                      onClick={() => handleEsewaPayment(plan.id)}
                      disabled={esewaLoading}
                    >
                      {esewaLoading ? 'Processing...' : (useMockPayment ? '🧪 Test Payment' : '💚 Pay with eSewa')}
                    </button>
                  </div>
                )) : (
                  <p className="text-center">No plans available at the moment.</p>
                )}
              </div>
              <div className="esewa-info">
                <p>🔒 Payments are processed securely through eSewa. You will be redirected to eSewa to complete the payment.</p>
              </div>
            </div>
          )}

          {/* Attendance Tab */}
          {activeTab === 'attendance' && (
            <div className="tab-content">
              <DailyAttendanceTracker />
            </div>
          )}

          {/* Payments Tab */}
          {activeTab === 'payments' && (
            <div className="tab-content">
              <h2>Payment History</h2>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Amount</th>
                    <th>Plan</th>
                    <th>Method</th>
                    <th>Transaction ID</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {payments.length > 0 ? (
                    payments.map((payment) => (
                      <tr key={payment.id}>
                        <td>{new Date(payment.payment_date).toLocaleDateString()}</td>
                        <td>Rs. {parseFloat(payment.amount).toFixed(2)}</td>
                        <td>{payment.membership_plan?.name || 'N/A'}</td>
                        <td>
                          <span className={`method-badge ${payment.payment_method}`}>
                            {payment.payment_method === 'esewa' ? '💚 eSewa' : payment.payment_method}
                          </span>
                        </td>
                        <td className="txn-id">{payment.transaction_id || '-'}</td>
                        <td>
                          <span className={`status-badge ${payment.status}`}>
                            {payment.status}
                          </span>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="6" className="text-center">
                        No payments found
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* Workout Plans Tab */}
          {activeTab === 'workouts' && (
            <div className="tab-content">
              <h2>My Workout Plans</h2>
              {myTrainer && (
                <p className="section-subtitle">Trainer: {myTrainer.first_name} {myTrainer.last_name} — {myTrainer.specialization || 'General'}</p>
              )}
              {workoutPlans && Array.isArray(workoutPlans) && workoutPlans.length > 0 ? (
                <div className="workout-plans-container">
                  {workoutPlans.map(wp => (
                    <div key={wp.id} className="workout-plan-card">
                      <div className="plan-header">
                        <div className="plan-title-section">
                          <h3>{wp.title}</h3>
                          <span className={`plan-status ${wp.is_active ? 'active' : 'inactive'}`}>
                            {wp.is_active ? '✓ Active' : 'Inactive'}
                          </span>
                        </div>
                        <div className="plan-dates">
                          <span className="date-badge">
                            📅 {wp.plan_start_date ? new Date(wp.plan_start_date).toLocaleDateString() : 'N/A'} 
                            {wp.plan_end_date ? ` - ${new Date(wp.plan_end_date).toLocaleDateString()}` : ' onwards'}
                          </span>
                          <span className="frequency-badge">{wp.frequency || 'weekly'}</span>
                        </div>
                      </div>

                      {wp.days && Array.isArray(wp.days) && wp.days.length > 0 ? (
                        <div className="plan-days-section">
                          {wp.days.map(day => (
                            <div key={day.id} className="day-section">
                              <h4 className="day-name">📅 {day.day_name}</h4>
                              {day.exercises && Array.isArray(day.exercises) && day.exercises.length > 0 ? (
                                <div className="exercises-list">
                                  {day.exercises.map((ex, idx) => (
                                    <div key={ex.id} className="exercise-row">
                                      <span className="exercise-number">{idx + 1}</span>
                                      <div className="exercise-details">
                                        <span className="exercise-name">{ex.exercise_name}</span>
                                        <div className="exercise-specs">
                                          <span className="spec">Sets: <strong>{ex.sets}</strong></span>
                                          <span className="spec">Reps: <strong>{ex.reps}</strong></span>
                                          {ex.weight_kg && (
                                            <span className="spec">Weight: <strong>{ex.weight_kg} kg</strong></span>
                                          )}
                                        </div>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              ) : (
                                <p className="no-exercises">No exercises added</p>
                              )}
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="no-data">No workout days added yet</p>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="no-data">
                  <p>No workout plans assigned yet.</p>
                  <p className="text-muted">Your trainer will add daily workout plans for you here.</p>
                </div>
              )}
            </div>
          )}

          {/* Progress Tab */}
          {activeTab === 'progress' && (
            <div className="tab-content">
              <h2>Fitness Progress</h2>
              {progressData.length > 0 && (
                <div className="chart-container">
                  <h3>Weight Trend</h3>
                  <ResponsiveContainer width="100%" height={250}>
                    <LineChart data={[...progressData].sort((a, b) => new Date(a.date) - new Date(b.date))}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#2a2a2a" />
                      <XAxis dataKey="date" tick={{ fill: '#666', fontSize: 12 }} />
                      <YAxis tick={{ fill: '#666', fontSize: 12 }} />
                      <Tooltip contentStyle={{ background: '#1a1a1a', border: '1px solid #2a2a2a', color: '#fff' }} />
                      <Line type="monotone" dataKey="weight" stroke="#c8ff00" strokeWidth={2} dot={{ fill: '#c8ff00' }} name="Weight (kg)" />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}
              <div className="progress-list">
                {progressData.length > 0 ? progressData.map(p => (
                  <div key={p.id} className="progress-card">
                    <div className="progress-date">{new Date(p.date).toLocaleDateString()}</div>
                    <div className="progress-stat"><span>Weight</span><strong>{p.weight} kg</strong></div>
                    <div className="progress-stat"><span>BMI</span><strong>{p.bmi || '-'}</strong></div>
                    <div className="progress-stat"><span>Body Fat</span><strong>{p.body_fat ? `${p.body_fat}%` : '-'}</strong></div>
                    {p.notes && <div className="progress-notes">{p.notes}</div>}
                  </div>
                )) : (
                  <div className="no-data"><p>No progress records yet.</p></div>
                )}
              </div>
            </div>
          )}

          {/* Profile Tab */}
          {activeTab === 'profile' && (
            <div className="tab-content">
              <h2>Your Profile</h2>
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
                <div className="profile-row">
                  <span>Member ID:</span>
                  <strong>{user?.id}</strong>
                </div>
                {myTrainer && (
                  <>
                    <div className="profile-row">
                      <span>Assigned Trainer:</span>
                      <strong>{myTrainer.first_name} {myTrainer.last_name}</strong>
                    </div>
                    <div className="profile-row">
                      <span>Trainer Specialization:</span>
                      <strong>{myTrainer.specialization || 'General'}</strong>
                    </div>
                  </>
                )}
                <button className="btn-primary" type="submit" disabled={profileSaving}>{profileSaving ? 'Saving...' : 'Save Profile'}</button>
              </form>
            </div>
          )}
        </main>
    </div>
  )
}
