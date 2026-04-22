import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { getStorageUrl } from '../config/api'
import '../styles/AdminDashboard.css'

const API = 'http://localhost:8000/api'

function getToken() {
  return localStorage.getItem('token')
}

function authHeaders() {
  return {
    Authorization: `Bearer ${getToken()}`,
  }
}

function jsonHeaders() {
  return {
    ...authHeaders(),
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  }
}

// ─── Modal Component ─────────────────────────────────────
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

export default function AdminDashboard() {
  const [user, setUser] = useState(null)
  const [activeTab, setActiveTab] = useState('overview')
  const navigate = useNavigate()

  // Data state
  const [stats, setStats] = useState({})
  const [members, setMembers] = useState([])
  const [trainers, setTrainers] = useState([])
  const [products, setProducts] = useState([])
  const [payments, setPayments] = useState([])
  const [plans, setPlans] = useState([])
  const [attendance, setAttendance] = useState([])
  const [memberReport, setMemberReport] = useState(null)
  const [attendanceReport, setAttendanceReport] = useState(null)
  const [paymentReport, setPaymentReport] = useState(null)
  const [gymSettings, setGymSettings] = useState(null)

  // Chart data
  const [memberGrowthChart, setMemberGrowthChart] = useState([])
  const [revenueChart, setRevenueChart] = useState([])
  const [attendanceChart, setAttendanceChart] = useState([])

  // Modal state
  const [showModal, setShowModal] = useState(null)
  const [editItem, setEditItem] = useState(null)
  const [formData, setFormData] = useState({})
  const [profileForm, setProfileForm] = useState({ first_name: '', last_name: '', email: '', phone: '', address: '' })
  const [profileSaving, setProfileSaving] = useState(false)
  const [attendanceFilterDate, setAttendanceFilterDate] = useState('')
  const [trainerFilterId, setTrainerFilterId] = useState('')
  const [trainerWorkoutPlans, setTrainerWorkoutPlans] = useState([])
  const [trainerProgress, setTrainerProgress] = useState([])
  const [selectedWorkoutPlan, setSelectedWorkoutPlan] = useState(null)
  const [selectedProgress, setSelectedProgress] = useState(null)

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
    })
  }

  useEffect(() => {
    const userData = JSON.parse(localStorage.getItem('user') || '{}')
    applyUserProfile(userData)
    fetchStats()
    fetchChartData()
    fetchCurrentUser()
  }, [])

  useEffect(() => {
    if (activeTab === 'members') { fetchMembers(); fetchTrainers() }
    if (activeTab === 'trainers') { fetchTrainers(); fetchTrainerPerformance() }
    if (activeTab === 'payments') fetchPayments()
    if (activeTab === 'plans') fetchPlans()
    if (activeTab === 'products') fetchProducts()
    if (activeTab === 'attendance') fetchAttendance()
    if (activeTab === 'reports') fetchReports()
    if (activeTab === 'gym-settings') fetchGymSettings()
  }, [activeTab, attendanceFilterDate, trainerFilterId])

  // ─── API Calls ──────────────────────────────────────────
  const fetchStats = async () => {
    try {
      const res = await fetch(`${API}/admin/dashboard-stats`, { headers: authHeaders() })
      if (res.ok) setStats(await res.json())
    } catch (e) { console.error(e) }
  }

  const fetchChartData = async () => {
    try {
      const [mg, rv, at] = await Promise.all([
        fetch(`${API}/admin/charts/member-growth`, { headers: authHeaders() }),
        fetch(`${API}/admin/charts/revenue`, { headers: authHeaders() }),
        fetch(`${API}/admin/charts/attendance`, { headers: authHeaders() }),
      ])
      if (mg.ok) setMemberGrowthChart(await mg.json())
      if (rv.ok) setRevenueChart(await rv.json())
      if (at.ok) setAttendanceChart(await at.json())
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

  const handleAssignTrainer = async (e) => {
    e.preventDefault()
    try {
      const res = await fetch(`${API}/admin/assign-trainer`, {
        method: 'POST', headers: jsonHeaders(),
        body: JSON.stringify(formData),
      })
      if (res.ok) {
        fetchMembers(); closeModal()
        alert('Trainer assigned successfully')
      } else {
        const err = await res.json()
        alert(err.message || 'Error assigning trainer')
      }
    } catch (e) { alert('Error assigning trainer') }
  }

  const fetchMembers = async () => {
    try {
      const res = await fetch(`${API}/admin/members`, { headers: authHeaders() })
      if (res.ok) setMembers(await res.json())
    } catch (e) { console.error(e) }
  }

  const fetchTrainers = async () => {
    try {
      const res = await fetch(`${API}/admin/trainers`, { headers: authHeaders() })
      if (res.ok) setTrainers(await res.json())
    } catch (e) { console.error(e) }
  }

  const fetchTrainerPerformance = async () => {
    try {
      const params = new URLSearchParams()
      if (trainerFilterId) params.set('trainer_id', trainerFilterId)
      const query = params.toString()
      const workoutUrl = `${API}/admin/workout-plans${query ? `?${query}` : ''}`
      const progressUrl = `${API}/admin/progress${query ? `?${query}` : ''}`

      const [workoutRes, progressRes] = await Promise.all([
        fetch(workoutUrl, { headers: authHeaders() }),
        fetch(progressUrl, { headers: authHeaders() }),
      ])

      if (workoutRes.ok) {
        const data = await workoutRes.json()
        setTrainerWorkoutPlans(Array.isArray(data) ? data : (data.data || data.workout_plans || []))
      }

      if (progressRes.ok) {
        const data = await progressRes.json()
        setTrainerProgress(Array.isArray(data) ? data : (data.data || data.progress || []))
      }
    } catch (e) { console.error(e) }
  }

  const fetchPayments = async () => {
    try {
      const res = await fetch(`${API}/admin/payments`, { headers: authHeaders() })
      if (res.ok) setPayments(await res.json())
    } catch (e) { console.error(e) }
  }

  const fetchPlans = async () => {
    try {
      const res = await fetch(`${API}/admin/plans`, { headers: authHeaders() })
      if (res.ok) setPlans(await res.json())
    } catch (e) { console.error(e) }
  }

  const fetchProducts = async () => {
    try {
      const res = await fetch(`${API}/admin/products`, { headers: authHeaders() })
      if (res.ok) setProducts(await res.json())
    } catch (e) { console.error(e) }
  }

  const fetchAttendance = async () => {
    try {
      const params = new URLSearchParams()
      if (attendanceFilterDate) params.set('date', attendanceFilterDate)
      const query = params.toString()
      const url = `${API}/admin/attendance${query ? `?${query}` : ''}`
      const res = await fetch(url, { headers: authHeaders() })
      if (res.ok) setAttendance(await res.json())
    } catch (e) { console.error(e) }
  }

  const fetchReports = async () => {
    try {
      const [mr, ar, pr] = await Promise.all([
        fetch(`${API}/admin/reports/members`, { headers: authHeaders() }),
        fetch(`${API}/admin/reports/attendance`, { headers: authHeaders() }),
        fetch(`${API}/admin/reports/payments`, { headers: authHeaders() }),
      ])
      if (mr.ok) setMemberReport(await mr.json())
      if (ar.ok) setAttendanceReport(await ar.json())
      if (pr.ok) setPaymentReport(await pr.json())
    } catch (e) { console.error(e) }
  }

  const fetchGymSettings = async () => {
    try {
      const res = await fetch(`${API}/gym-settings`)
      if (res.ok) {
        const data = await res.json()
        if (data.success) setGymSettings(data.settings)
      }
    } catch (e) { console.error(e) }
  }

  const deleteGymPhoto = async (photoPath) => {
    if (!window.confirm('Are you sure you want to delete this photo?')) return
    try {
      const res = await fetch(`${API}/admin/gym-settings/delete`, {
        method: 'DELETE',
        headers: jsonHeaders(),
        body: JSON.stringify({ photo_path: photoPath }),
      })
      if (res.ok) {
        alert('Photo deleted successfully')
        fetchGymSettings()
      } else {
        const err = await res.json()
        alert(err.message || 'Error deleting photo')
      }
    } catch (e) { alert('Error deleting photo: ' + e.message) }
  }

  // ─── CRUD Operations ────────────────────────────────────
  const handleAddMember = async (e) => {
    e.preventDefault()
    try {
      const res = await fetch(`${API}/admin/members`, {
        method: 'POST', headers: jsonHeaders(),
        body: JSON.stringify(formData),
      })
      if (res.ok) {
        fetchMembers(); fetchStats(); closeModal()
        alert('Member added successfully')
      } else {
        const err = await res.json()
        alert(err.message || 'Error adding member')
      }
    } catch (e) { alert('Error adding member') }
  }

  const handleUpdateMember = async (e) => {
    e.preventDefault()
    try {
      const res = await fetch(`${API}/admin/members/${editItem.id}`, {
        method: 'PUT', headers: jsonHeaders(),
        body: JSON.stringify(formData),
      })
      if (res.ok) {
        fetchMembers(); closeModal()
        alert('Member updated successfully')
      } else {
        const err = await res.json()
        alert(err.message || 'Error updating member')
      }
    } catch (e) { alert('Error updating member') }
  }

  const handleDeleteMember = async (id) => {
    if (!window.confirm('Are you sure you want to delete this member?')) return
    try {
      const res = await fetch(`${API}/admin/members/${id}`, {
        method: 'DELETE', headers: authHeaders(),
      })
      if (res.ok) {
        setMembers(members.filter(m => m.id !== id))
        fetchStats()
        alert('Member deleted successfully')
      }
    } catch (e) { alert('Error deleting member') }
  }

  const buildTrainerFormData = () => {
    const data = new FormData()
    if (formData.first_name) data.append('first_name', formData.first_name)
    if (formData.last_name) data.append('last_name', formData.last_name)
    if (formData.email) data.append('email', formData.email)
    if (formData.phone) data.append('phone', formData.phone)
    if (formData.specialization) data.append('specialization', formData.specialization)
    if (formData.password) data.append('password', formData.password)
    if (formData.imageFile) data.append('image', formData.imageFile)
    if (formData.profile_photo_url) data.append('profile_photo_url', formData.profile_photo_url)
    return data
  }

  const handleAddTrainer = async (e) => {
    e.preventDefault()
    try {
      const res = await fetch(`${API}/admin/trainers`, {
        method: 'POST', headers: authHeaders(),
        body: buildTrainerFormData(),
      })
      if (res.ok) {
        fetchTrainers(); fetchStats(); closeModal()
        alert('Trainer added successfully')
      } else {
        const err = await res.json()
        alert(err.message || 'Error adding trainer')
      }
    } catch (e) { alert('Error adding trainer') }
  }

  const handleUpdateTrainer = async (e) => {
    e.preventDefault()
    try {
      const formDataToSend = buildTrainerFormData()
      formDataToSend.append('_method', 'PUT')

      const res = await fetch(`${API}/admin/trainers/${editItem.id}`, {
        method: 'POST', headers: authHeaders(),
        body: formDataToSend,
      })
      if (res.ok) {
        fetchTrainers(); closeModal()
        alert('Trainer updated successfully')
      } else {
        const err = await res.json()
        alert(err.message || 'Error updating trainer')
      }
    } catch (e) { alert('Error updating trainer') }
  }

  const handleDeleteTrainer = async (id) => {
    if (!window.confirm('Are you sure you want to delete this trainer?')) return
    try {
      const res = await fetch(`${API}/admin/trainers/${id}`, {
        method: 'DELETE', headers: authHeaders(),
      })
      if (res.ok) {
        setTrainers(trainers.filter(t => t.id !== id))
        fetchStats()
        alert('Trainer deleted successfully')
      }
    } catch (e) { alert('Error deleting trainer') }
  }

  const buildProductFormData = () => {
    const data = new FormData()
    if (formData.name) data.append('name', formData.name)
    if (formData.description) data.append('description', formData.description)
    if (formData.price !== undefined) data.append('price', formData.price)
    if (formData.image_url) data.append('image_url', formData.image_url)
    if (formData.imageFile) data.append('image', formData.imageFile)
    return data
  }

  const handleAddProduct = async (e) => {
    e.preventDefault()
    try {
      const res = await fetch(`${API}/admin/products`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${getToken()}` },
        body: buildProductFormData(),
      })
      if (res.ok) {
        fetchProducts(); closeModal();
        alert('Product created successfully')
      } else {
        const err = await res.json()
        alert(err.message || 'Error creating product')
      }
    } catch (e) { alert('Error creating product') }
  }

  const handleUpdateProduct = async (e) => {
    e.preventDefault()
    try {
      const formDataToSend = buildProductFormData()
      formDataToSend.append('_method', 'PUT')

      const res = await fetch(`${API}/admin/products/${editItem.id}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${getToken()}` },
        body: formDataToSend,
      })
      if (res.ok) {
        fetchProducts(); closeModal();
        alert('Product updated successfully')
      } else {
        const err = await res.json()
        alert(err.message || 'Error updating product')
      }
    } catch (e) { alert('Error updating product') }
  }

  const handleDeleteProduct = async (id) => {
    if (!window.confirm('Are you sure you want to delete this product?')) return
    try {
      const res = await fetch(`${API}/admin/products/${id}`, {
        method: 'DELETE', headers: authHeaders(),
      })
      if (res.ok) {
        setProducts(products.filter(p => p.id !== id))
        alert('Product deleted successfully')
      }
    } catch (e) { alert('Error deleting product') }
  }

  const openEditProduct = (product) => {
    setEditItem(product)
    setFormData({
      name: product.name,
      description: product.description || '',
      price: product.price,
      image_url: product.image_url || '',
      imageFile: null,
    })
    setShowModal('editProduct')
  }

  const handleAddPlan = async (e) => {
    e.preventDefault()
    try {
      const res = await fetch(`${API}/admin/plans`, {
        method: 'POST', headers: jsonHeaders(),
        body: JSON.stringify(formData),
      })
      if (res.ok) {
        fetchPlans(); closeModal()
        alert('Plan created successfully')
      } else {
        const err = await res.json()
        alert(err.message || 'Error creating plan')
      }
    } catch (e) { alert('Error creating plan') }
  }

  const handleUpdatePlan = async (e) => {
    e.preventDefault()
    try {
      const res = await fetch(`${API}/admin/plans/${editItem.id}`, {
        method: 'PUT', headers: jsonHeaders(),
        body: JSON.stringify(formData),
      })
      if (res.ok) {
        fetchPlans(); closeModal()
        alert('Plan updated successfully')
      }
    } catch (e) { alert('Error updating plan') }
  }

  const handleDeletePlan = async (id) => {
    if (!window.confirm('Are you sure you want to delete this plan?')) return
    try {
      const res = await fetch(`${API}/admin/plans/${id}`, {
        method: 'DELETE', headers: authHeaders(),
      })
      if (res.ok) {
        setPlans(plans.filter(p => p.id !== id))
        alert('Plan deleted successfully')
      }
    } catch (e) { alert('Error deleting plan') }
  }

  const handleAssignMembership = async (e) => {
    e.preventDefault()
    try {
      const res = await fetch(`${API}/admin/assign-membership`, {
        method: 'POST', headers: jsonHeaders(),
        body: JSON.stringify(formData),
      })
      if (res.ok) {
        fetchMembers(); closeModal()
        alert('Membership assigned successfully')
      } else {
        const err = await res.json()
        alert(err.message || 'Error assigning membership')
      }
    } catch (e) { alert('Error assigning membership') }
  }

  const handleRecordPayment = async (e) => {
    e.preventDefault()
    try {
      const res = await fetch(`${API}/admin/payments`, {
        method: 'POST', headers: jsonHeaders(),
        body: JSON.stringify(formData),
      })
      if (res.ok) {
        fetchPayments(); fetchStats(); closeModal()
        alert('Payment recorded successfully')
      } else {
        const err = await res.json()
        alert(err.message || 'Error recording payment')
      }
    } catch (e) { alert('Error recording payment') }
  }

  const handleMarkAttendance = async (e) => {
    e.preventDefault()
    try {
      const res = await fetch(`${API}/admin/attendance`, {
        method: 'POST', headers: jsonHeaders(),
        body: JSON.stringify(formData),
      })
      if (res.ok) {
        fetchAttendance(); fetchStats(); closeModal()
        alert('Attendance recorded')
      }
    } catch (e) { alert('Error recording attendance') }
  }

  const handleUpdateWorkoutPlan = async (e) => {
    e.preventDefault()
    if (!editItem) return

    try {
      const payload = {
        title: formData.title,
        status: formData.status,
        frequency: formData.frequency,
        is_active: formData.is_active,
        plan_start_date: formData.plan_start_date,
        plan_end_date: formData.plan_end_date || null,
      }

      const res = await fetch(`${API}/admin/workout-plans/${editItem.id}`, {
        method: 'PUT', headers: jsonHeaders(),
        body: JSON.stringify(payload),
      })

      if (res.ok) {
        fetchTrainerPerformance()
        closeModal()
        alert('Workout plan updated successfully')
      } else {
        const err = await res.json()
        alert(err.message || 'Error updating workout plan')
      }
    } catch (e) { alert('Error updating workout plan') }
  }

  const handleDeleteWorkoutPlan = async (planId) => {
    if (!window.confirm('Are you sure you want to delete this workout plan?')) return

    try {
      const res = await fetch(`${API}/admin/workout-plans/${planId}`, {
        method: 'DELETE', headers: authHeaders(),
      })

      if (res.ok) {
        fetchTrainerPerformance()
        alert('Workout plan deleted successfully')
      }
    } catch (e) { alert('Error deleting workout plan') }
  }

  const handleUpdateProgress = async (e) => {
    e.preventDefault()
    if (!editItem) return

    try {
      const payload = {
        trainer_id: formData.trainer_id || null,
        date: formData.date,
        weight: formData.weight || null,
        bmi: formData.bmi || null,
        body_fat: formData.body_fat || null,
        notes: formData.notes || null,
      }

      const res = await fetch(`${API}/admin/progress/${editItem.id}`, {
        method: 'PUT', headers: jsonHeaders(),
        body: JSON.stringify(payload),
      })

      if (res.ok) {
        fetchTrainerPerformance()
        closeModal()
        alert('Progress updated successfully')
      } else {
        const err = await res.json()
        alert(err.message || 'Error updating progress')
      }
    } catch (e) { alert('Error updating progress') }
  }

  const handleDeleteProgress = async (progressId) => {
    if (!window.confirm('Are you sure you want to delete this progress record?')) return

    try {
      const res = await fetch(`${API}/admin/progress/${progressId}`, {
        method: 'DELETE', headers: authHeaders(),
      })

      if (res.ok) {
        fetchTrainerPerformance()
        alert('Progress deleted successfully')
      }
    } catch (e) { alert('Error deleting progress') }
  }

  // ─── Helpers ─────────────────────────────────────────────
  const closeModal = () => {
    setShowModal(null)
    setEditItem(null)
    setFormData({})
    setSelectedWorkoutPlan(null)
    setSelectedProgress(null)
  }

  const openEditMember = (member) => {
    setEditItem(member)
    setFormData({
      first_name: member.first_name,
      last_name: member.last_name,
      email: member.email,
      phone: member.phone || '',
    })
    setShowModal('editMember')
  }

  const openEditTrainer = (trainer) => {
    setEditItem(trainer)
    setFormData({
      first_name: trainer.first_name,
      last_name: trainer.last_name,
      email: trainer.email,
      phone: trainer.phone || '',
      specialization: trainer.specialization || '',
      profile_photo_url: trainer.profile_photo_url || '',
      imageFile: null,
    })
    setShowModal('editTrainer')
  }

  const openEditPlan = (plan) => {
    setEditItem(plan)
    setFormData({
      name: plan.name,
      description: plan.description || '',
      price: plan.price,
      duration_days: plan.duration_days,
    })
    setShowModal('editPlan')
  }

  const openWorkoutPlanView = (plan) => {
    setSelectedWorkoutPlan(plan)
    setShowModal('viewWorkoutPlan')
  }

  const openWorkoutPlanEdit = (plan) => {
    setEditItem(plan)
    setFormData({
      title: plan.title || '',
      status: plan.status || 'pending',
      frequency: plan.frequency || 'weekly',
      is_active: plan.is_active ?? true,
      plan_start_date: plan.plan_start_date ? new Date(plan.plan_start_date).toISOString().split('T')[0] : '',
      plan_end_date: plan.plan_end_date ? new Date(plan.plan_end_date).toISOString().split('T')[0] : '',
    })
    setShowModal('editWorkoutPlan')
  }

  const openProgressView = (item) => {
    setSelectedProgress(item)
    setShowModal('viewProgress')
  }

  const openProgressEdit = (item) => {
    setEditItem(item)
    setFormData({
      trainer_id: item.trainer?.id || '',
      date: item.date ? new Date(item.date).toISOString().split('T')[0] : '',
      weight: item.weight ?? '',
      bmi: item.bmi ?? '',
      body_fat: item.body_fat ?? '',
      notes: item.notes || '',
    })
    setShowModal('editProgress')
  }

  const handleLogout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    navigate('/login')
  }

  const handleInput = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }))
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
        headers: jsonHeaders(),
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

  const renderProfileTab = () => (
    <div className="tab-content">
      <h2>Admin Profile</h2>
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
          <span>Role:</span>
          <strong style={{ textTransform: 'capitalize' }}>{user?.role}</strong>
        </div>
        <button className="btn-primary" type="submit" disabled={profileSaving}>{profileSaving ? 'Saving...' : 'Save Profile'}</button>
      </form>
    </div>
  )

  // ─── RENDER ──────────────────────────────────────────────
  return (
    <div className="admin-dashboard">
      <nav className="admin-navbar">
        <div className="navbar-content">
          <h1 className="logo">💪 Zym Fitness - Admin Panel</h1>
          <div className="user-menu">
            <span className="user-name">{user?.first_name} {user?.last_name}</span>
            <button onClick={handleLogout} className="btn-logout">Logout</button>
          </div>
        </div>
      </nav>

      <div className="tab-nav">
        {[
          ['overview', '📊 Overview'],
          ['members', '👥 Members'],
          ['trainers', '🏋️ Trainers'],
          ['products', '🛍️ Products'],
          ['plans', '🎫 Plans'],
          ['attendance', '📋 Attendance'],
          ['payments', '💰 Payments'],
          ['reports', '📈 Reports'],
          ['gym-settings', '🏋️ Gym Settings'],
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

      <main className="admin-content">
          {/* ─── OVERVIEW ────────────────────────────── */}
          {activeTab === 'overview' && (
            <div className="tab-content">
              <h2>Dashboard Overview</h2>
              <div className="stats-grid">
                <div className="stat-card"><h3>Total Members</h3><p className="stat-number">{stats.total_members || 0}</p></div>
                <div className="stat-card"><h3>Total Trainers</h3><p className="stat-number">{stats.total_trainers || 0}</p></div>
                <div className="stat-card"><h3>Active Memberships</h3><p className="stat-number">{stats.active_memberships || 0}</p></div>
                <div className="stat-card"><h3>Today's Attendance</h3><p className="stat-number">{stats.today_attendance || 0}</p></div>
                <div className="stat-card"><h3>This Month Revenue</h3><p className="stat-number">Rs. {parseFloat(stats.month_revenue || 0).toFixed(2)}</p></div>
                <div className="stat-card"><h3>Total Revenue</h3><p className="stat-number">Rs. {parseFloat(stats.total_revenue || 0).toFixed(2)}</p></div>
              </div>

              {/* Charts */}
              <div className="charts-row">
                {memberGrowthChart.length > 0 && (
                  <div className="chart-container">
                    <h3>Member Growth</h3>
                    <ResponsiveContainer width="100%" height={250}>
                      <BarChart data={memberGrowthChart}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#2a2a2a" />
                        <XAxis dataKey="month" tick={{ fill: '#666', fontSize: 12 }} />
                        <YAxis tick={{ fill: '#666', fontSize: 12 }} />
                        <Tooltip contentStyle={{ background: '#1a1a1a', border: '1px solid #2a2a2a', color: '#fff' }} />
                        <Bar dataKey="count" fill="#c8ff00" />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
                {revenueChart.length > 0 && (
                  <div className="chart-container">
                    <h3>Monthly Revenue</h3>
                    <ResponsiveContainer width="100%" height={250}>
                      <BarChart data={revenueChart}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#2a2a2a" />
                        <XAxis dataKey="month" tick={{ fill: '#666', fontSize: 12 }} />
                        <YAxis tick={{ fill: '#666', fontSize: 12 }} />
                        <Tooltip contentStyle={{ background: '#1a1a1a', border: '1px solid #2a2a2a', color: '#fff' }} />
                        <Bar dataKey="total" fill="#66bb6a" />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>
              {attendanceChart.length > 0 && (
                <div className="chart-container">
                  <h3>Attendance (Last 30 Days)</h3>
                  <ResponsiveContainer width="100%" height={250}>
                    <LineChart data={attendanceChart}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#2a2a2a" />
                      <XAxis dataKey="date" tick={{ fill: '#666', fontSize: 12 }} />
                      <YAxis tick={{ fill: '#666', fontSize: 12 }} />
                      <Tooltip contentStyle={{ background: '#1a1a1a', border: '1px solid #2a2a2a', color: '#fff' }} />
                      <Line type="monotone" dataKey="count" stroke="#c8ff00" strokeWidth={2} dot={{ fill: '#c8ff00', r: 3 }} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          )}

          {/* ─── MEMBERS ─────────────────────────────── */}
          {activeTab === 'members' && (
            <div className="tab-content">
              <div className="tab-header">
                <h2>Member Management</h2>
                <button className="btn-primary" onClick={() => { setFormData({}); setShowModal('addMember') }}>+ Add Member</button>
              </div>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>ID</th><th>Name</th><th>Email</th><th>Phone</th><th>Trainer</th><th>Membership</th><th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {members.length > 0 ? members.map(member => (
                    <tr key={member.id}>
                      <td>{member.id}</td>
                      <td>{member.first_name} {member.last_name}</td>
                      <td>{member.email}</td>
                      <td>{member.phone || 'N/A'}</td>
                      <td>{member.trainer ? `${member.trainer.first_name} ${member.trainer.last_name}` : <span className="status-badge pending">None</span>}</td>
                      <td>
                        {member.memberships?.find(m => m.status === 'active') ? (
                          <span className="status-badge active">
                            {member.memberships.find(m => m.status === 'active').plan?.name}
                          </span>
                        ) : (
                          <span className="status-badge pending">No Plan</span>
                        )}
                      </td>
                      <td>
                        <button className="btn-action btn-edit" onClick={() => openEditMember(member)}>Edit</button>
                        <button className="btn-action btn-assign" onClick={() => {
                          setFormData({ member_id: member.id })
                          setShowModal('assignTrainer')
                        }}>Trainer</button>
                        <button className="btn-action btn-assign" onClick={() => {
                          fetchPlans()
                          const activeMembership = member.memberships?.find(m => m.status === 'active')
                          setFormData({
                            user_id: member.id,
                            membership_plan_id: activeMembership?.plan?.id || ''
                          })
                          setShowModal('assignMembership')
                        }}>Plan</button>
                        <button className="btn-action btn-delete" onClick={() => handleDeleteMember(member.id)}>Delete</button>
                      </td>
                    </tr>
                  )) : (
                    <tr><td colSpan="7" className="text-center">No members found</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* ─── TRAINERS ────────────────────────────── */}
          {activeTab === 'trainers' && (
            <div className="tab-content">
              <div className="tab-header">
                <h2>Trainer Management</h2>
                <button className="btn-primary" onClick={() => { setFormData({}); setShowModal('addTrainer') }}>+ Add Trainer</button>
              </div>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>ID</th><th>Photo</th><th>Name</th><th>Email</th><th>Phone</th><th>Specialization</th><th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {trainers.length > 0 ? trainers.map(trainer => (
                    <tr key={trainer.id}>
                      <td>{trainer.id}</td>
                      <td>
                        {trainer.profile_photo_url ? (
                          <img src={getStorageUrl(trainer.profile_photo_url)} alt={`${trainer.first_name} ${trainer.last_name}`} style={{ width: 40, height: 40, objectFit: 'cover', borderRadius: '50%' }} />
                        ) : (
                          <div style={{ width: 40, height: 40, borderRadius: '50%', background: '#ddd', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12 }}>
                            N/A
                          </div>
                        )}
                      </td>
                      <td>{trainer.first_name} {trainer.last_name}</td>
                      <td>{trainer.email}</td>
                      <td>{trainer.phone || 'N/A'}</td>
                      <td>{trainer.specialization || 'General'}</td>
                      <td>
                        <button className="btn-action btn-edit" onClick={() => openEditTrainer(trainer)}>Edit</button>
                        <button className="btn-action btn-delete" onClick={() => handleDeleteTrainer(trainer.id)}>Delete</button>
                      </td>
                    </tr>
                  )) : (
                    <tr><td colSpan="6" className="text-center">No trainers found</td></tr>
                  )}
                </tbody>
              </table>

              <section className="trainer-performance-panel">
                <div className="trainer-performance-header">
                  <h3>Trainer Workouts & Progress</h3>
                  <div className="trainer-performance-filter">
                    <label htmlFor="trainer-performance-filter">Trainer</label>
                    <select
                      id="trainer-performance-filter"
                      value={trainerFilterId}
                      onChange={(e) => setTrainerFilterId(e.target.value)}
                    >
                      <option value="">All Trainers</option>
                      {trainers.map((trainer) => (
                        <option key={trainer.id} value={trainer.id}>
                          {trainer.first_name} {trainer.last_name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="trainer-performance-grid">
                  <div className="trainer-performance-card">
                    <h4>Workout Plans</h4>
                    <p>{trainerWorkoutPlans.length} total</p>
                    <div className="attendance-scroll-panel">
                      <table className="data-table attendance-mini-table">
                        <thead>
                          <tr>
                            <th>Title</th><th>Trainer</th><th>Member</th><th>Status</th><th>Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {trainerWorkoutPlans.length > 0 ? trainerWorkoutPlans.map((plan) => (
                            <tr key={plan.id}>
                              <td>{plan.title}</td>
                              <td>{plan.trainer ? `${plan.trainer.first_name} ${plan.trainer.last_name}` : 'N/A'}</td>
                              <td>{plan.member ? `${plan.member.first_name} ${plan.member.last_name}` : 'N/A'}</td>
                              <td><span className={`status-badge ${plan.status}`}>{plan.status}</span></td>
                              <td>
                                <button className="btn-action btn-edit" onClick={() => openWorkoutPlanView(plan)}>View</button>
                                <button className="btn-action btn-edit" onClick={() => openWorkoutPlanEdit(plan)}>Edit</button>
                                <button className="btn-action btn-delete" onClick={() => handleDeleteWorkoutPlan(plan.id)}>Delete</button>
                              </td>
                            </tr>
                          )) : (
                            <tr><td colSpan="5" className="text-center">No workout plans found</td></tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <div className="trainer-performance-card">
                    <h4>Progress Logs</h4>
                    <p>{trainerProgress.length} total</p>
                    <div className="attendance-scroll-panel">
                      <table className="data-table attendance-mini-table">
                        <thead>
                          <tr>
                            <th>Date</th><th>Trainer</th><th>Member</th><th>Weight</th><th>Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {trainerProgress.length > 0 ? trainerProgress.map((item) => (
                            <tr key={item.id}>
                              <td>{new Date(item.date).toLocaleDateString()}</td>
                              <td>{item.trainer ? `${item.trainer.first_name} ${item.trainer.last_name}` : 'N/A'}</td>
                              <td>{item.member ? `${item.member.first_name} ${item.member.last_name}` : 'N/A'}</td>
                              <td>{item.weight ? `${item.weight} kg` : '-'}</td>
                              <td>
                                <button className="btn-action btn-edit" onClick={() => openProgressView(item)}>View</button>
                                <button className="btn-action btn-edit" onClick={() => openProgressEdit(item)}>Edit</button>
                                <button className="btn-action btn-delete" onClick={() => handleDeleteProgress(item.id)}>Delete</button>
                              </td>
                            </tr>
                          )) : (
                            <tr><td colSpan="5" className="text-center">No progress logs found</td></tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </section>
            </div>
          )}

          {/* ─── PRODUCTS ────────────────────────────── */}
          {activeTab === 'products' && (
            <div className="tab-content">
              <div className="tab-header">
                <h2>Product Management</h2>
                <button className="btn-primary" onClick={() => { setFormData({}); setShowModal('addProduct') }}>+ Add Product</button>
              </div>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>ID</th><th>Name</th><th>Price</th><th>Description</th><th>Image</th><th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {products.length > 0 ? products.map(product => (
                    <tr key={product.id}>
                      <td>{product.id}</td>
                      <td>{product.name}</td>
                      <td>Rs. {parseFloat(product.price).toFixed(2)}</td>
                      <td>{product.description || 'N/A'}</td>
                      <td>
                        {product.image_url ? (
                          <a href={'/storage/' + product.image_url} target="_blank" rel="noreferrer">
                            <img src={'/storage/' + product.image_url} alt={product.name} style={{ width: 60, height: 40, objectFit: 'cover', borderRadius: 4 }} />
                          </a>
                        ) : 'N/A'}
                      </td>
                      <td>
                        <button className="btn-action btn-edit" onClick={() => openEditProduct(product)}>Edit</button>
                        <button className="btn-action btn-delete" onClick={() => handleDeleteProduct(product.id)}>Delete</button>
                      </td>
                    </tr>
                  )) : (
                    <tr><td colSpan="6" className="text-center">No products found</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* ─── MEMBERSHIP PLANS ────────────────────── */}
          {activeTab === 'plans' && (
            <div className="tab-content">
              <div className="tab-header">
                <h2>Membership Plans</h2>
                <button className="btn-primary" onClick={() => { setFormData({}); setShowModal('addPlan') }}>+ Add Plan</button>
              </div>
              <div className="plans-grid">
                {plans.length > 0 ? plans.map(plan => (
                  <div key={plan.id} className="plan-card">
                    <h3>{plan.name}</h3>
                    <p className="plan-price">Rs. {parseFloat(plan.price).toFixed(2)}</p>
                    <p className="plan-duration">{plan.duration_days} days</p>
                    <p className="plan-desc">{plan.description || 'No description'}</p>
                    <div className="plan-actions">
                      <button className="btn-action btn-edit" onClick={() => openEditPlan(plan)}>Edit</button>
                      <button className="btn-action btn-delete" onClick={() => handleDeletePlan(plan.id)}>Delete</button>
                    </div>
                  </div>
                )) : (
                  <p className="text-center">No membership plans. Create one to get started.</p>
                )}
              </div>
            </div>
          )}

          {/* ─── ATTENDANCE ──────────────────────────── */}
          {activeTab === 'attendance' && (
            <div className="tab-content">
              <div className="tab-header">
                <h2>Attendance Management</h2>
                <div className="attendance-header-actions">
                  <div className="attendance-filter-controls">
                    <label htmlFor="attendance-date-filter">Calendar</label>
                    <input
                      id="attendance-date-filter"
                      type="date"
                      value={attendanceFilterDate}
                      onChange={(e) => setAttendanceFilterDate(e.target.value)}
                    />
                    {attendanceFilterDate && (
                      <button
                        className="btn-filter-clear"
                        type="button"
                        onClick={() => setAttendanceFilterDate('')}
                      >
                        Show All
                      </button>
                    )}
                  </div>
                  <button className="btn-primary" onClick={() => {
                    fetchMembers()
                    setFormData({ attendance_date: new Date().toISOString().split('T')[0], status: 'present' })
                    setShowModal('markAttendance')
                  }}>+ Mark Attendance</button>
                </div>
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
                            <tr>
                              <th>Date</th><th>Check-in</th><th>Check-out</th><th>Status</th>
                            </tr>
                          </thead>
                          <tbody>
                            {group.records.map(record => (
                              <tr key={record.id}>
                                <td>{new Date(record.attendance_date).toLocaleDateString()}</td>
                                <td>{record.check_in_time || '-'}</td>
                                <td>{record.check_out_time || '-'}</td>
                                <td><span className={`status-badge ${record.status}`}>{record.status}</span></td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </section>
                  ))}
                </div>
              ) : (
                <div className="no-data"><p>No attendance records found.</p></div>
              )}
            </div>
          )}

          {/* ─── PAYMENTS ────────────────────────────── */}
          {activeTab === 'payments' && (
            <div className="tab-content">
              <div className="tab-header">
                <h2>Payment Management</h2>
                <button className="btn-primary" onClick={() => {
                  fetchMembers(); fetchPlans()
                  setFormData({ payment_method: 'cash', status: 'completed' })
                  setShowModal('recordPayment')
                }}>+ Record Payment</button>
              </div>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>ID</th><th>Member</th><th>Amount</th><th>Method</th><th>Plan</th><th>Status</th><th>Date</th>
                  </tr>
                </thead>
                <tbody>
                  {(payments || []).filter(p => (p.status || '').toLowerCase() === 'completed').length > 0 ? (
                    (payments || []).filter(p => (p.status || '').toLowerCase() === 'completed').map(payment => (
                    <tr key={payment.id}>
                      <td>{payment.id}</td>
                      <td>{payment.user?.first_name} {payment.user?.last_name}</td>
                      <td>Rs. {parseFloat(payment.amount).toFixed(2)}</td>
                      <td>{payment.payment_method}</td>
                      <td>{payment.membership_plan?.name || 'N/A'}</td>
                      <td><span className={`status-badge ${payment.status}`}>{payment.status}</span></td>
                      <td>{new Date(payment.payment_date).toLocaleDateString()}</td>
                    </tr>
                  ))
                  ) : (
                    <tr><td colSpan="7" className="text-center">No completed payments found</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* ─── REPORTS ─────────────────────────────── */}
          {activeTab === 'reports' && (
            <div className="tab-content">
              <h2>Reports</h2>
              <div className="reports-grid">
                {/* Member Report */}
                <div className="report-card">
                  <h3>📊 Member Report</h3>
                  {memberReport ? (
                    <div className="report-data">
                      <div className="report-stat"><span>Total Members</span><strong>{memberReport.total_members}</strong></div>
                      <div className="report-stat"><span>Active Members</span><strong>{memberReport.active_members}</strong></div>
                      <div className="report-stat"><span>Expired/Inactive</span><strong>{memberReport.expired_members}</strong></div>
                    </div>
                  ) : <p>Loading...</p>}
                </div>

                {/* Attendance Report */}
                <div className="report-card">
                  <h3>📋 Attendance Report (This Month)</h3>
                  {attendanceReport ? (
                    <div className="report-data">
                      <div className="report-stat"><span>Total Records</span><strong>{attendanceReport.total_records}</strong></div>
                      <div className="report-stat"><span>Present</span><strong>{attendanceReport.present_count}</strong></div>
                      <div className="report-stat"><span>Period</span><strong>{attendanceReport.start_date} to {attendanceReport.end_date}</strong></div>
                    </div>
                  ) : <p>Loading...</p>}
                </div>

                {/* Payment Report */}
                <div className="report-card wide">
                  <h3>💰 Payment Report</h3>
                  {paymentReport ? (
                    <div className="report-data">
                      <div className="report-stat"><span>Total Revenue</span><strong>Rs. {parseFloat(paymentReport.total_revenue || 0).toFixed(2)}</strong></div>
                      {paymentReport.payments_by_method?.map(pm => (
                        <div key={pm.payment_method} className="report-stat">
                          <span>{pm.payment_method}</span>
                          <strong>{pm.count} payments (Rs. {parseFloat(pm.total).toFixed(2)})</strong>
                        </div>
                      ))}
                      {paymentReport.monthly_revenue?.length > 0 && (
                        <>
                          <h4 style={{ marginTop: '15px' }}>Monthly Revenue</h4>
                          {paymentReport.monthly_revenue.map(mr => (
                            <div key={mr.month} className="report-stat">
                              <span>{mr.month}</span>
                              <strong>Rs. {parseFloat(mr.total).toFixed(2)}</strong>
                            </div>
                          ))}
                        </>
                      )}
                    </div>
                  ) : <p>Loading...</p>}
                </div>
              </div>
            </div>
          )}
          {/* ─── GYM SETTINGS ────────────────────────────── */}
          {activeTab === 'gym-settings' && (
            <div className="tab-content">
              <div className="gym-settings-container">
                <div className="gym-settings-header">
                  <h2>🏋️ Gym Settings</h2>
                </div>

                <p className="gym-description">
                  Upload your gym logo or photo that will be displayed throughout the application. This helps members and trainers identify your gym.
                </p>

                <div className="gym-upload-section">
                  <span className="gym-upload-icon">📸</span>
                  <label htmlFor="gym-photo-upload" className="gym-upload-label">
                    Select Gym Photos
                  </label>
                  <p className="gym-upload-hint">
                    Click to browse and select one or more image files
                  </p>
                  <input
                    id="gym-photo-upload"
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={(e) => {
                      const files = Array.from(e.target.files || [])
                      if (files.length === 0) return
                      handleInput('gymPhotos', files)
                    }}
                  />
                </div>

                {formData.gymPhotos && formData.gymPhotos.length > 0 && (
                  <div className="gym-preview-section">
                    <span className="gym-preview-label">📷 Preview ({formData.gymPhotos.length} selected)</span>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '15px', marginTop: '15px' }}>
                      {formData.gymPhotos.map((file, idx) => (
                        <div key={idx} style={{ position: 'relative' }}>
                          <img
                            src={URL.createObjectURL(file)}
                            alt={`Preview ${idx + 1}`}
                            className="gym-preview-image"
                            style={{ width: '100%', height: '150px', objectFit: 'cover' }}
                          />
                          <small style={{ display: 'block', color: 'var(--text-muted)', marginTop: '5px', fontSize: '12px' }}>
                            {file.name}
                          </small>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {formData.gymPhotos && formData.gymPhotos.length > 0 && (
                  <button
                    className="btn-primary"
                    style={{ marginTop: '20px', width: '100%' }}
                    onClick={async () => {
                      try {
                        for (const file of formData.gymPhotos) {
                          const formDataToSend = new FormData()
                          formDataToSend.append('gym_photo', file)

                          const res = await fetch(`${API}/admin/gym-settings`, {
                            method: 'POST',
                            headers: authHeaders(),
                            body: formDataToSend,
                          })

                          const data = await res.json()

                          if (!res.ok) {
                            alert(`❌ Error uploading ${file.name}: ${data.message || 'Failed'}`)
                            return
                          }
                        }
                        alert(`✅ All ${formData.gymPhotos.length} photos uploaded successfully!`)
                        setFormData({ ...formData, gymPhotos: null })
                        document.getElementById('gym-photo-upload').value = ''
                        fetchGymSettings()
                      } catch (error) {
                        alert('❌ Upload failed: ' + error.message)
                      }
                    }}
                  >
                    💾 Save Gym Photos
                  </button>
                )}

                {/* Current Gym Photos */}
                {gymSettings && (
                  <div style={{ marginTop: '30px' }}>
                    <h3 style={{ marginBottom: '15px', color: 'var(--accent)' }}>📸 Current Gym Photos</h3>
                    {gymSettings.gym_photos && gymSettings.gym_photos.length > 0 ? (
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '15px' }}>
                        {gymSettings.gym_photos.map((photo, idx) => (
                          <div key={idx} style={{ position: 'relative', border: '1px solid var(--border)', borderRadius: '8px', overflow: 'hidden', backgroundColor: 'var(--bg-card)' }}>
                            <img
                              src={getStorageUrl(photo)}
                              alt={`Gym Photo ${idx + 1}`}
                              style={{ width: '100%', height: '150px', objectFit: 'cover' }}
                              onError={(e) => { e.target.style.display = 'none' }}
                            />
                            <button
                              onClick={() => deleteGymPhoto(photo)}
                              style={{
                                position: 'absolute',
                                top: '5px',
                                right: '5px',
                                background: 'rgba(255, 67, 54, 0.9)',
                                color: 'white',
                                border: 'none',
                                borderRadius: '4px',
                                padding: '5px 10px',
                                fontSize: '12px',
                                cursor: 'pointer',
                                fontWeight: 'bold'
                              }}
                              onMouseEnter={(e) => e.target.style.background = 'rgba(255, 67, 54, 1)'}
                              onMouseLeave={(e) => e.target.style.background = 'rgba(255, 67, 54, 0.9)'}
                            >
                              🗑️ Delete
                            </button>
                            <div style={{ padding: '8px', fontSize: '11px', color: 'var(--text-muted)', textAlign: 'center', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                              {photo}
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div style={{ padding: '20px', backgroundColor: 'var(--bg-card)', borderRadius: '8px', textAlign: 'center', color: 'var(--text-muted)' }}>
                        No gym photos uploaded yet. Upload one above!
                      </div>
                    )}
                  </div>
                )}

                <div className="gym-requirements">
                  <h3 className="gym-requirements-title">ℹ️ Requirements</h3>
                  <ul>
                    <li>Supported formats: JPG, PNG, GIF, WebP</li>
                    <li>Maximum file size: 2MB per image</li>
                    <li>Recommended resolution: 800x600px or larger</li>
                    <li>Select multiple images and click "Save Gym Photos" button</li>
                  </ul>
                </div>
              </div>
            </div>
          )}

          {/* ─── PROFILE ────────────────────────────── */}
          {activeTab === 'profile' && renderProfileTab()}
        </main>

      {/* ─── MODALS ───────────────────────────────────── */}

      {/* Add Member Modal */}
      {showModal === 'addMember' && (
        <Modal title="Add New Member" onClose={closeModal}>
          <form onSubmit={handleAddMember}>
            <div className="form-group">
              <label>First Name *</label>
              <input type="text" required value={formData.first_name || ''} onChange={e => handleInput('first_name', e.target.value)} />
            </div>
            <div className="form-group">
              <label>Last Name *</label>
              <input type="text" required value={formData.last_name || ''} onChange={e => handleInput('last_name', e.target.value)} />
            </div>
            <div className="form-group">
              <label>Email *</label>
              <input type="email" required value={formData.email || ''} onChange={e => handleInput('email', e.target.value)} />
            </div>
            <div className="form-group">
              <label>Phone</label>
              <input type="text" value={formData.phone || ''} onChange={e => handleInput('phone', e.target.value)} />
            </div>
            <div className="form-group">
              <label>Password *</label>
              <input type="password" required minLength={6} value={formData.password || ''} onChange={e => handleInput('password', e.target.value)} />
            </div>
            <button type="submit" className="btn-primary btn-full">Add Member</button>
          </form>
        </Modal>
      )}

      {/* Edit Member Modal */}
      {showModal === 'editMember' && (
        <Modal title="Edit Member" onClose={closeModal}>
          <form onSubmit={handleUpdateMember}>
            <div className="form-group">
              <label>First Name</label>
              <input type="text" value={formData.first_name || ''} onChange={e => handleInput('first_name', e.target.value)} />
            </div>
            <div className="form-group">
              <label>Last Name</label>
              <input type="text" value={formData.last_name || ''} onChange={e => handleInput('last_name', e.target.value)} />
            </div>
            <div className="form-group">
              <label>Email</label>
              <input type="email" value={formData.email || ''} onChange={e => handleInput('email', e.target.value)} />
            </div>
            <div className="form-group">
              <label>Phone</label>
              <input type="text" value={formData.phone || ''} onChange={e => handleInput('phone', e.target.value)} />
            </div>
            <button type="submit" className="btn-primary btn-full">Update Member</button>
          </form>
        </Modal>
      )}

      {/* Add Trainer Modal */}
      {showModal === 'addTrainer' && (
        <Modal title="Add New Trainer" onClose={closeModal}>
          <form onSubmit={handleAddTrainer}>
            <div className="form-group">
              <label>First Name *</label>
              <input type="text" required value={formData.first_name || ''} onChange={e => handleInput('first_name', e.target.value)} />
            </div>
            <div className="form-group">
              <label>Last Name *</label>
              <input type="text" required value={formData.last_name || ''} onChange={e => handleInput('last_name', e.target.value)} />
            </div>
            <div className="form-group">
              <label>Email *</label>
              <input type="email" required value={formData.email || ''} onChange={e => handleInput('email', e.target.value)} />
            </div>
            <div className="form-group">
              <label>Phone</label>
              <input type="text" value={formData.phone || ''} onChange={e => handleInput('phone', e.target.value)} />
            </div>
            <div className="form-group">
              <label>Specialization</label>
              <input type="text" placeholder="e.g., Yoga, Cardio, Weight Training" value={formData.specialization || ''} onChange={e => handleInput('specialization', e.target.value)} />
            </div>
            <div className="form-group">
              <label>Profile Photo</label>
              <input type="file" accept="image/*" onChange={e => handleInput('imageFile', e.target.files[0])} />
              {formData.imageFile && (
                <div style={{ marginTop: 10 }}>
                  <strong>Preview:</strong>
                  <img src={URL.createObjectURL(formData.imageFile)} alt="Preview" style={{ width: 80, height: 80, objectFit: 'cover', borderRadius: 8, display: 'block', marginTop: 6 }} />
                </div>
              )}
            </div>
            <div className="form-group">
              <label>Password *</label>
              <input type="password" required minLength={6} value={formData.password || ''} onChange={e => handleInput('password', e.target.value)} />
            </div>
            <button type="submit" className="btn-primary btn-full">Add Trainer</button>
          </form>
        </Modal>
      )}

      {/* Edit Trainer Modal */}
      {showModal === 'editTrainer' && (
        <Modal title="Edit Trainer" onClose={closeModal}>
          <form onSubmit={handleUpdateTrainer}>
            <div className="form-group">
              <label>First Name</label>
              <input type="text" value={formData.first_name || ''} onChange={e => handleInput('first_name', e.target.value)} />
            </div>
            <div className="form-group">
              <label>Last Name</label>
              <input type="text" value={formData.last_name || ''} onChange={e => handleInput('last_name', e.target.value)} />
            </div>
            <div className="form-group">
              <label>Email</label>
              <input type="email" value={formData.email || ''} onChange={e => handleInput('email', e.target.value)} />
            </div>
            <div className="form-group">
              <label>Phone</label>
              <input type="text" value={formData.phone || ''} onChange={e => handleInput('phone', e.target.value)} />
            </div>
            <div className="form-group">
              <label>Specialization</label>
              <input type="text" value={formData.specialization || ''} onChange={e => handleInput('specialization', e.target.value)} />
            </div>
            <div className="form-group">
              <label>Current Photo</label>
              {formData.profile_photo_url ? (
                <img src={'/storage/' + formData.profile_photo_url} alt="Trainer" style={{ width: 80, height: 80, objectFit: 'cover', borderRadius: 8 }} />
              ) : (
                <p style={{ margin: 0, color: '#888' }}>No photo set</p>
              )}
            </div>
            <div className="form-group">
              <label>Upload New Photo</label>
              <input type="file" accept="image/*" onChange={e => handleInput('imageFile', e.target.files[0])} />
              {formData.imageFile && (
                <div style={{ marginTop: 10 }}>
                  <strong>Preview:</strong>
                  <img src={URL.createObjectURL(formData.imageFile)} alt="Preview" style={{ width: 80, height: 80, objectFit: 'cover', borderRadius: 8, display: 'block', marginTop: 6 }} />
                </div>
              )}
            </div>
            <button type="submit" className="btn-primary btn-full">Update Trainer</button>
          </form>
        </Modal>
      )}

      {/* Add Product Modal */}
      {showModal === 'addProduct' && (
        <Modal title="Add New Product" onClose={closeModal}>
          <form onSubmit={handleAddProduct}>
            <div className="form-group">
              <label>Product Name *</label>
              <input type="text" required value={formData.name || ''} onChange={e => handleInput('name', e.target.value)} />
            </div>
            <div className="form-group">
              <label>Description</label>
              <textarea value={formData.description || ''} onChange={e => handleInput('description', e.target.value)} />
            </div>
            <div className="form-group">
              <label>Price (Rs.) *</label>
              <input type="number" required min="0" step="0.01" value={formData.price || ''} onChange={e => handleInput('price', e.target.value)} />
            </div>
            <div className="form-group">
              <label>Image File</label>
              <input type="file" accept="image/*" onChange={e => handleInput('imageFile', e.target.files[0])} />
            </div>
            <div className="form-group">
              <label>Or Image URL</label>
              <input type="text" value={formData.image_url || ''} onChange={e => handleInput('image_url', e.target.value)} placeholder="https://..." />
            </div>
            <button type="submit" className="btn-primary btn-full">Add Product</button>
          </form>
        </Modal>
      )}

      {/* Edit Product Modal */}
      {showModal === 'editProduct' && (
        <Modal title="Edit Product" onClose={closeModal}>
          <form onSubmit={handleUpdateProduct}>
            <div className="form-group">
              <label>Product Name</label>
              <input type="text" value={formData.name || ''} onChange={e => handleInput('name', e.target.value)} />
            </div>
            <div className="form-group">
              <label>Description</label>
              <textarea value={formData.description || ''} onChange={e => handleInput('description', e.target.value)} />
            </div>
            <div className="form-group">
              <label>Price (Rs.)</label>
              <input type="number" min="0" step="0.01" value={formData.price || ''} onChange={e => handleInput('price', e.target.value)} />
            </div>
            <div className="form-group">
              <label>Current Image</label>
              {formData.image_url ? (
                <img src={'/storage/' + formData.image_url} alt="Product" style={{ maxWidth: '100%', height: 'auto', borderRadius: 6, marginBottom: 8 }} />
              ) : (
                <p style={{ margin: 0, color: '#888' }}>No image set</p>
              )}
            </div>
            <div className="form-group">
              <label>Replace Image</label>
              <input type="file" accept="image/*" onChange={e => handleInput('imageFile', e.target.files[0])} />
            </div>
            <div className="form-group">
              <label>Or Image URL</label>
              <input type="text" value={formData.image_url || ''} onChange={e => handleInput('image_url', e.target.value)} placeholder="https://..." />
            </div>
            <button type="submit" className="btn-primary btn-full">Update Product</button>
          </form>
        </Modal>
      )}

      {/* Add Plan Modal */}
      {showModal === 'addPlan' && (
        <Modal title="Create Membership Plan" onClose={closeModal}>
          <form onSubmit={handleAddPlan}>
            <div className="form-group">
              <label>Plan Name *</label>
              <input type="text" required value={formData.name || ''} onChange={e => handleInput('name', e.target.value)} />
            </div>
            <div className="form-group">
              <label>Description</label>
              <textarea value={formData.description || ''} onChange={e => handleInput('description', e.target.value)} />
            </div>
            <div className="form-group">
              <label>Price (Rs.) *</label>
              <input type="number" required min="0" step="0.01" value={formData.price || ''} onChange={e => handleInput('price', e.target.value)} />
            </div>
            <div className="form-group">
              <label>Duration (days) *</label>
              <input type="number" required min="1" value={formData.duration_days || ''} onChange={e => handleInput('duration_days', e.target.value)} />
            </div>
            <button type="submit" className="btn-primary btn-full">Create Plan</button>
          </form>
        </Modal>
      )}

      {/* Edit Plan Modal */}
      {showModal === 'editPlan' && (
        <Modal title="Edit Membership Plan" onClose={closeModal}>
          <form onSubmit={handleUpdatePlan}>
            <div className="form-group">
              <label>Plan Name</label>
              <input type="text" value={formData.name || ''} onChange={e => handleInput('name', e.target.value)} />
            </div>
            <div className="form-group">
              <label>Description</label>
              <textarea value={formData.description || ''} onChange={e => handleInput('description', e.target.value)} />
            </div>
            <div className="form-group">
              <label>Price (Rs.)</label>
              <input type="number" min="0" step="0.01" value={formData.price || ''} onChange={e => handleInput('price', e.target.value)} />
            </div>
            <div className="form-group">
              <label>Duration (days)</label>
              <input type="number" min="1" value={formData.duration_days || ''} onChange={e => handleInput('duration_days', e.target.value)} />
            </div>
            <button type="submit" className="btn-primary btn-full">Update Plan</button>
          </form>
        </Modal>
      )}

      {/* Assign Membership Modal */}
      {showModal === 'assignMembership' && (
        <Modal title="Assign Membership Plan" onClose={closeModal}>
          <form onSubmit={handleAssignMembership}>
            {formData.membership_plan_id && (
              <div className="form-group info-box">
                <strong>Current Plan:</strong> {plans.find(p => p.id === parseInt(formData.membership_plan_id))?.name || 'N/A'}
              </div>
            )}
            <div className="form-group">
              <label>Select Plan *</label>
              <select required value={formData.membership_plan_id || ''} onChange={e => handleInput('membership_plan_id', e.target.value)}>
                <option value="">-- Select a Plan --</option>
                {plans.map(plan => (
                  <option key={plan.id} value={plan.id}>{plan.name} - Rs. {plan.price} ({plan.duration_days} days)</option>
                ))}
              </select>
            </div>
            <button type="submit" className="btn-primary btn-full">Assign Plan</button>
          </form>
        </Modal>
      )}

      {/* Record Payment Modal */}
      {showModal === 'recordPayment' && (
        <Modal title="Record Payment" onClose={closeModal}>
          <form onSubmit={handleRecordPayment}>
            <div className="form-group">
              <label>Member *</label>
              <select required value={formData.user_id || ''} onChange={e => handleInput('user_id', e.target.value)}>
                <option value="">-- Select Member --</option>
                {members.map(m => (
                  <option key={m.id} value={m.id}>{m.first_name} {m.last_name} ({m.email})</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label>Plan (optional)</label>
              <select value={formData.membership_plan_id || ''} onChange={e => {
                const planId = e.target.value
                handleInput('membership_plan_id', planId)
                if (planId) {
                  const plan = plans.find(p => p.id === parseInt(planId))
                  if (plan) handleInput('amount', plan.price)
                }
              }}>
                <option value="">-- No Plan --</option>
                {plans.map(p => (
                  <option key={p.id} value={p.id}>{p.name} - Rs. {p.price}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label>Amount (Rs.) *</label>
              <input type="number" required min="0" step="0.01" value={formData.amount || ''} onChange={e => handleInput('amount', e.target.value)} />
            </div>
            <div className="form-group">
              <label>Payment Method *</label>
              <select required value={formData.payment_method || 'cash'} onChange={e => handleInput('payment_method', e.target.value)}>
                <option value="cash">Cash</option>
                <option value="card">Card</option>
                <option value="bank_transfer">Bank Transfer</option>
                <option value="upi">UPI</option>
                <option value="khalti">Khalti</option>
              </select>
            </div>
            <div className="form-group">
              <label>Notes</label>
              <textarea value={formData.notes || ''} onChange={e => handleInput('notes', e.target.value)} />
            </div>
            <button type="submit" className="btn-primary btn-full">Record Payment</button>
          </form>
        </Modal>
      )}

      {/* Mark Attendance Modal */}
      {showModal === 'markAttendance' && (
        <Modal title="Mark Attendance" onClose={closeModal}>
          <form onSubmit={handleMarkAttendance}>
            <div className="form-group">
              <label>Member *</label>
              <select required value={formData.user_id || ''} onChange={e => handleInput('user_id', e.target.value)}>
                <option value="">-- Select Member --</option>
                {members.map(m => (
                  <option key={m.id} value={m.id}>{m.first_name} {m.last_name}</option>
                ))}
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

      {/* Assign Trainer Modal */}
      {showModal === 'assignTrainer' && (
        <Modal title="Assign Trainer" onClose={closeModal}>
          <form onSubmit={handleAssignTrainer}>
            <div className="form-group">
              <label>Select Trainer *</label>
              <select required value={formData.trainer_id || ''} onChange={e => handleInput('trainer_id', e.target.value)}>
                <option value="">-- Select a Trainer --</option>
                {trainers.map(t => (
                  <option key={t.id} value={t.id}>{t.first_name} {t.last_name} — {t.specialization || 'General'}</option>
                ))}
              </select>
            </div>
            <button type="submit" className="btn-primary btn-full">Assign Trainer</button>
          </form>
        </Modal>
      )}

      {/* View Workout Plan Modal */}
      {showModal === 'viewWorkoutPlan' && selectedWorkoutPlan && (
        <Modal title="Workout Plan Details" onClose={closeModal}>
          <div className="form-group info-box">
            <strong>{selectedWorkoutPlan.title}</strong>
            <div>Status: {selectedWorkoutPlan.status}</div>
            <div>Frequency: {selectedWorkoutPlan.frequency || 'N/A'}</div>
            <div>Trainer: {selectedWorkoutPlan.trainer ? `${selectedWorkoutPlan.trainer.first_name} ${selectedWorkoutPlan.trainer.last_name}` : 'N/A'}</div>
            <div>Member: {selectedWorkoutPlan.member ? `${selectedWorkoutPlan.member.first_name} ${selectedWorkoutPlan.member.last_name}` : 'N/A'}</div>
          </div>
          <div className="attendance-scroll-panel">
            <table className="data-table attendance-mini-table">
              <thead>
                <tr>
                  <th>Day</th><th>Exercise</th><th>Sets</th><th>Reps</th><th>Weight</th>
                </tr>
              </thead>
              <tbody>
                {(selectedWorkoutPlan.days || []).flatMap((day) =>
                  (day.exercises || []).map((exercise) => (
                    <tr key={`${day.id}-${exercise.id}`}>
                      <td>{day.day_name}</td>
                      <td>{exercise.exercise_name}</td>
                      <td>{exercise.sets}</td>
                      <td>{exercise.reps}</td>
                      <td>{exercise.weight_kg ?? '-'}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Modal>
      )}

      {/* Edit Workout Plan Modal */}
      {showModal === 'editWorkoutPlan' && (
        <Modal title="Edit Workout Plan" onClose={closeModal}>
          <form onSubmit={handleUpdateWorkoutPlan}>
            <div className="form-group">
              <label>Title</label>
              <input type="text" value={formData.title || ''} onChange={e => handleInput('title', e.target.value)} required />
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
              <label>Frequency</label>
              <select value={formData.frequency || 'weekly'} onChange={e => handleInput('frequency', e.target.value)}>
                <option value="once">Once</option>
                <option value="weekly">Weekly</option>
                <option value="daily">Daily</option>
              </select>
            </div>
            <div className="form-group">
              <label>Start Date</label>
              <input type="date" value={formData.plan_start_date || ''} onChange={e => handleInput('plan_start_date', e.target.value)} />
            </div>
            <div className="form-group">
              <label>End Date</label>
              <input type="date" value={formData.plan_end_date || ''} onChange={e => handleInput('plan_end_date', e.target.value)} />
            </div>
            <div className="form-group">
              <label>Active</label>
              <select value={formData.is_active ? 'true' : 'false'} onChange={e => handleInput('is_active', e.target.value === 'true')}>
                <option value="true">Yes</option>
                <option value="false">No</option>
              </select>
            </div>
            <button type="submit" className="btn-primary btn-full">Update Workout Plan</button>
          </form>
        </Modal>
      )}

      {/* View Progress Modal */}
      {showModal === 'viewProgress' && selectedProgress && (
        <Modal title="Progress Details" onClose={closeModal}>
          <div className="form-group info-box">
            <div>Date: {new Date(selectedProgress.date).toLocaleDateString()}</div>
            <div>Member: {selectedProgress.member ? `${selectedProgress.member.first_name} ${selectedProgress.member.last_name}` : 'N/A'}</div>
            <div>Trainer: {selectedProgress.trainer ? `${selectedProgress.trainer.first_name} ${selectedProgress.trainer.last_name}` : 'N/A'}</div>
            <div>Weight: {selectedProgress.weight ?? '-'}</div>
            <div>BMI: {selectedProgress.bmi ?? '-'}</div>
            <div>Body Fat: {selectedProgress.body_fat ?? '-'}</div>
            <div>Notes: {selectedProgress.notes || '-'}</div>
          </div>
        </Modal>
      )}

      {/* Edit Progress Modal */}
      {showModal === 'editProgress' && (
        <Modal title="Edit Progress" onClose={closeModal}>
          <form onSubmit={handleUpdateProgress}>
            <div className="form-group">
              <label>Date</label>
              <input type="date" value={formData.date || ''} onChange={e => handleInput('date', e.target.value)} required />
            </div>
            <div className="form-group">
              <label>Trainer</label>
              <select value={formData.trainer_id || ''} onChange={e => handleInput('trainer_id', e.target.value)}>
                <option value="">None</option>
                {trainers.map(t => (
                  <option key={t.id} value={t.id}>{t.first_name} {t.last_name}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label>Weight (kg)</label>
              <input type="number" step="0.01" min="0" value={formData.weight || ''} onChange={e => handleInput('weight', e.target.value)} />
            </div>
            <div className="form-group">
              <label>BMI</label>
              <input type="number" step="0.01" min="0" value={formData.bmi || ''} onChange={e => handleInput('bmi', e.target.value)} />
            </div>
            <div className="form-group">
              <label>Body Fat (%)</label>
              <input type="number" step="0.01" min="0" value={formData.body_fat || ''} onChange={e => handleInput('body_fat', e.target.value)} />
            </div>
            <div className="form-group">
              <label>Notes</label>
              <textarea value={formData.notes || ''} onChange={e => handleInput('notes', e.target.value)} />
            </div>
            <button type="submit" className="btn-primary btn-full">Update Progress</button>
          </form>
        </Modal>
      )}
    </div>
  )
}
