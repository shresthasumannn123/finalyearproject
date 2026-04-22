import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { MemberDailyWorkout } from '../components/MemberDailyWorkout'
import { DailyAttendanceTracker } from '../components/DailyAttendanceTracker'
import { getStorageUrl } from '../config/api'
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
  const [loadingPlanId, setLoadingPlanId] = useState(null)
  const [membershipState, setMembershipState] = useState('new')
  const [canPurchaseMembership, setCanPurchaseMembership] = useState(true)
  const [canRenewMembership, setCanRenewMembership] = useState(false)
  const [profileForm, setProfileForm] = useState({ first_name: '', last_name: '', email: '', phone: '', address: '' })
  const [profileSaving, setProfileSaving] = useState(false)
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
        setMembershipState(data.membership_state || 'new')
        setCanPurchaseMembership(data.can_purchase_membership ?? true)
        setCanRenewMembership(data.can_renew_membership ?? false)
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

  const handleKhaltiPayment = async (planId) => {
    if (!canPurchaseMembership) {
      alert('Your current membership is still active. You can renew only after it is completed.')
      return
    }

    setLoadingPlanId(planId)
    try {
      const res = await fetch(`${API}/khalti/initiate`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ membership_plan_id: planId }),
      })

      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        if (res.status === 409 && data.error === 'ACTIVE_MEMBERSHIP_EXISTS') {
          setMembership(data.membership || membership)
          setMembershipState('active')
          setCanPurchaseMembership(false)
          setCanRenewMembership(false)
        }
        const providerError = data?.error?.detail || data?.error?.message || data?.error
        throw new Error(providerError ? `${data.message || 'Error initiating Khalti payment'}: ${providerError}` : (data.message || 'Error initiating Khalti payment'))
      }

      if (!data.payment_url) {
        throw new Error('Khalti payment URL not received')
      }

      window.location.href = data.payment_url
    } catch (error) {
      alert(error.message || 'Error initiating Khalti payment')
      setLoadingPlanId(null)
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

  // Membership access helpers
  const hasActiveMembership = !!(
    membership &&
    membership.status === 'active' &&
    new Date(membership.end_date) >= new Date(new Date().toDateString())
  )
  const membershipExpired = !!(membership && !hasActiveMembership)
  const plansTabTitle = canRenewMembership || membershipState === 'renew' ? 'Renew Membership' : 'Buy Membership'
  const plansButtonLabel = canRenewMembership || membershipState === 'renew' ? 'Renew with Khalti' : 'Pay with Khalti'

  const MembershipRequired = () => (
    <div className="membership-locked">
      <div className="lock-icon">🔒</div>
      <h3>{membershipExpired ? 'Membership Expired' : 'No Active Membership'}</h3>
      <p>
        {membershipExpired
          ? 'Your membership has expired. Renew it to access this feature.'
          : 'You need an active membership to access this feature.'}
      </p>
      <button className="btn-primary" onClick={() => setActiveTab('plans')}>
        {membershipExpired ? 'Renew Membership' : 'Browse Plans'}
      </button>
    </div>
  )

  const canCheckIn = hasActiveMembership && !todayAttendance
  const canCheckOut = hasActiveMembership && !!todayAttendance && !todayAttendance.check_out_time
  const hasCheckedInToday = hasActiveMembership && !!todayAttendance?.check_in_time
  const hasCheckedOutToday = hasActiveMembership && !!todayAttendance?.check_out_time
  const canAccessWorkoutTabs = hasCheckedInToday && !hasCheckedOutToday
  const workoutPlanCount = workoutPlans?.length || 0
  const activeWorkoutPlanCount = (workoutPlans || []).filter((wp) => wp.is_active).length
  const totalWorkoutDays = (workoutPlans || []).reduce((sum, wp) => sum + (wp.days?.length || 0), 0)
  const totalExercises = (workoutPlans || []).reduce(
    (sum, wp) => sum + (wp.days || []).reduce((daySum, day) => daySum + (day.exercises?.length || 0), 0),
    0
  )

  const WorkoutSessionRequired = () => (
    <div className="membership-locked">
      <div className="lock-icon">🔐</div>
      <h3>{hasCheckedOutToday ? 'Workout Session Closed' : 'Check In Required'}</h3>
      <p>
        {hasCheckedOutToday
          ? 'You have already checked out for today. Workouts are locked until your next check-in.'
          : 'Please check in from the Attendance tab to unlock today\'s workout and workout plans.'}
      </p>
      <button className="btn-primary" onClick={() => setActiveTab('attendance')}>
        Go to Attendance
      </button>
    </div>
  )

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
          ['plans', canRenewMembership || membershipState === 'renew' ? '♻️ Renew Plan' : '💎 Buy Plan'],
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
                  <small>
                    {hasActiveMembership
                      ? `${calculateDaysLeft()} days left`
                      : (canRenewMembership ? 'Renewal available' : 'Purchase a plan')}
                  </small>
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
                        <img src={getStorageUrl(myTrainer.profile_photo_url)} alt={`${myTrainer.first_name} ${myTrainer.last_name}`} />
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
                {hasActiveMembership ? (
                  <>
                    <button className="btn-primary btn-large" onClick={handleCheckIn} disabled={!canCheckIn}>
                      📍 Check In
                    </button>
                    <button className="btn-secondary btn-large" onClick={handleCheckOut} disabled={!canCheckOut}>
                      🕒 Check Out
                    </button>
                  </>
                ) : (
                  <div className="membership-locked-inline">
                    <span>🔒</span>
                    <p>
                      {membershipExpired
                        ? 'Your membership expired. '
                        : 'No active membership. '}
                      <button className="btn-link" onClick={() => setActiveTab('plans')}>
                        {membershipExpired ? 'Renew now' : 'Get a plan'}
                      </button>
                    </p>
                  </div>
                )}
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
                  {!hasActiveMembership && (
                    <button className="btn-primary" onClick={() => setActiveTab('plans')}>
                      Renew Membership
                    </button>
                  )}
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
                        <img src={getStorageUrl(myTrainer.profile_photo_url)} alt={`${myTrainer.first_name} ${myTrainer.last_name}`} />
                      ) : (
                        <div className="avatar-placeholder">👨‍🏫</div>
                      )}
                    </div>
                    <div className="trainer-details">
                      <h3>{myTrainer.first_name} {myTrainer.last_name}</h3>
                      <p className="trainer-specialization">
                        <strong>Specialization:</strong> {myTrainer.specialization || 'General Fitness'}
                      </p>
                      <div className="trainer-meta-grid">
                        <div className="trainer-meta-item">
                          <span>Email</span>
                          <strong>{myTrainer.email || 'Not provided'}</strong>
                        </div>
                        <div className="trainer-meta-item">
                          <span>Phone</span>
                          <strong>{myTrainer.phone || 'Not provided'}</strong>
                        </div>
                      </div>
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
              {!hasActiveMembership ? (
                <MembershipRequired />
              ) : canAccessWorkoutTabs ? (
                <MemberDailyWorkout />
              ) : (
                <WorkoutSessionRequired />
              )}
            </div>
          )}

          {/* Buy Plans Tab */}
          {activeTab === 'plans' && (
            <div className="tab-content">
              <h2>{plansTabTitle}</h2>
              <p className="section-subtitle">
                {canPurchaseMembership
                  ? (canRenewMembership
                    ? 'Your previous membership has finished. Choose a plan to renew via Khalti sandbox.'
                    : 'Choose a plan and pay securely via Khalti sandbox.')
                  : 'Your current membership is still active. New purchases are locked until it ends.'}
              </p>

              {!canPurchaseMembership && membership && (
                <div className="membership-locked-inline">
                  <span>🔒</span>
                  <p>
                    Active plan: <strong>{membership.plan?.name || 'Current Plan'}</strong> until{' '}
                    <strong>{new Date(membership.end_date).toLocaleDateString()}</strong>.
                  </p>
                </div>
              )}

              <div className="plans-grid">
                {plans.length > 0 ? plans.map(plan => (
                  <div key={plan.id} className="plan-card-member">
                    <div className="plan-badge">{plan.duration_days} Days</div>
                    <h3>{plan.name}</h3>
                    <p className="plan-price-large">Rs. {parseFloat(plan.price).toFixed(2)}</p>
                    <p className="plan-desc">{plan.description || 'Full gym access'}</p>
                    <button
                      className="btn-khalti"
                      onClick={() => handleKhaltiPayment(plan.id)}
                      disabled={loadingPlanId !== null || !canPurchaseMembership}
                    >
                      {loadingPlanId === plan.id ? 'Processing...' : `🟣 ${plansButtonLabel}`}
                    </button>
                  </div>
                )) : (
                  <p className="text-center">No plans available at the moment.</p>
                )}
              </div>
              <div className="payment-info">
                <p>🔒 Payments are processed securely through Khalti sandbox. You will be redirected to complete payment.</p>
              </div>
            </div>
          )}

          {/* Attendance Tab */}
          {activeTab === 'attendance' && (
            <div className="tab-content">
              {hasActiveMembership ? (
                <DailyAttendanceTracker />
              ) : (
                <MembershipRequired />
              )}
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
                  {(payments || []).filter((payment) => (payment.status || '').toLowerCase() === 'completed').length > 0 ? (
                    (payments || []).filter((payment) => (payment.status || '').toLowerCase() === 'completed').map((payment) => (
                      <tr key={payment.id}>
                        <td>{new Date(payment.payment_date).toLocaleDateString()}</td>
                        <td>Rs. {parseFloat(payment.amount).toFixed(2)}</td>
                        <td>{payment.membership_plan?.name || 'N/A'}</td>
                        <td>
                          <span className={`method-badge ${payment.payment_method}`}>
                            {payment.payment_method === 'khalti' ? '🟣 Khalti' : payment.payment_method}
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
                        No completed payments found
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* Workout Plans Tab */}
          {activeTab === 'workouts' && (
            <div className="tab-content workout-tab-content">
              {!hasActiveMembership ? (
                <MembershipRequired />
              ) : !canAccessWorkoutTabs ? (
                <WorkoutSessionRequired />
              ) : (
              <>
              <section className="workout-overview-panel">
                <div className="workout-overview-copy">
                  <span className="workout-kicker">Member Training Console</span>
                  <h2>My Workout Plans</h2>
                  <p className="workout-overview-text">
                    {myTrainer
                      ? `Coach ${myTrainer.first_name} ${myTrainer.last_name} built this structure for your ${myTrainer.specialization || 'fitness'} track.`
                      : 'Track every assigned split, session block, and exercise from one focused training surface.'}
                  </p>
                </div>
                <div className="workout-overview-metrics">
                  <div className="workout-metric-card">
                    <span className="metric-label">Plans Loaded</span>
                    <strong className="metric-value">{workoutPlanCount}</strong>
                    <small className="metric-note">Programs in your dashboard</small>
                  </div>
                  <div className="workout-metric-card">
                    <span className="metric-label">Active Blocks</span>
                    <strong className="metric-value">{activeWorkoutPlanCount}</strong>
                    <small className="metric-note">Currently running plans</small>
                  </div>
                  <div className="workout-metric-card">
                    <span className="metric-label">Training Days</span>
                    <strong className="metric-value">{totalWorkoutDays}</strong>
                    <small className="metric-note">Scheduled day sections</small>
                  </div>
                  <div className="workout-metric-card accent">
                    <span className="metric-label">Exercise Slots</span>
                    <strong className="metric-value">{totalExercises}</strong>
                    <small className="metric-note">Movements to execute</small>
                  </div>
                </div>
              </section>

              {workoutPlans && Array.isArray(workoutPlans) && workoutPlans.length > 0 ? (
                <div className="workout-plans-container immersive">
                  {workoutPlans.map(wp => (
                    <div key={wp.id} className="workout-plan-card">
                      <div className="plan-header">
                        <div className="plan-title-cluster">
                          <div className="plan-title-section">
                            <h3>{wp.title}</h3>
                            <span className={`plan-status ${wp.is_active ? 'active' : 'inactive'}`}>
                              {wp.is_active ? 'Active Program' : 'Archived'}
                            </span>
                          </div>
                          <p className="plan-summary-copy">
                            {(wp.days?.length || 0)} training day{(wp.days?.length || 0) === 1 ? '' : 's'} with{' '}
                            {(wp.days || []).reduce((sum, day) => sum + (day.exercises?.length || 0), 0)} exercise slot{(wp.days || []).reduce((sum, day) => sum + (day.exercises?.length || 0), 0) === 1 ? '' : 's'}.
                          </p>
                        </div>
                        <div className="plan-meta-grid">
                          <div className="plan-meta-card">
                            <span className="plan-meta-label">Schedule Window</span>
                            <strong className="plan-meta-value">
                              {wp.plan_start_date ? new Date(wp.plan_start_date).toLocaleDateString() : 'N/A'}
                              {wp.plan_end_date ? ` - ${new Date(wp.plan_end_date).toLocaleDateString()}` : ' onwards'}
                            </strong>
                          </div>
                          <div className="plan-meta-card compact">
                            <span className="plan-meta-label">Cadence</span>
                            <strong className="plan-meta-value capitalize">{wp.frequency || 'weekly'}</strong>
                          </div>
                        </div>
                      </div>

                      {wp.days && Array.isArray(wp.days) && wp.days.length > 0 ? (
                        <div className="plan-days-section">
                          {wp.days.map(day => (
                            <div key={day.id} className="day-section">
                              <div className="day-section-header">
                                <h4 className="day-name">{day.day_name}</h4>
                                <span className="day-count-chip">{day.exercises?.length || 0} exercises</span>
                              </div>
                              {day.exercises && Array.isArray(day.exercises) && day.exercises.length > 0 ? (
                                <div className="exercises-list">
                                  {day.exercises.map((ex, idx) => (
                                    <div key={ex.id} className="exercise-row">
                                      <span className="exercise-number">{idx + 1}</span>
                                      <div className="exercise-details">
                                        <span className="exercise-name">{ex.exercise_name}</span>
                                        <div className="exercise-specs">
                                          <span className="spec">Sets <strong>{ex.sets}</strong></span>
                                          <span className="spec">Reps <strong>{ex.reps}</strong></span>
                                          {ex.weight_kg && (
                                            <span className="spec">Load <strong>{ex.weight_kg} kg</strong></span>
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
              </>
              )}
            </div>
          )}

          {/* Progress Tab */}
          {activeTab === 'progress' && (
            <div className="tab-content">
              {!hasActiveMembership ? (
                <MembershipRequired />
              ) : (
              <>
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
              </>
              )}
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
