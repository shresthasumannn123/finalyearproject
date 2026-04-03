import { useState, useEffect } from 'react'
import { Navbar } from './components/Navbar'
import { GymsManagement } from './components/GymsManagement'
import { AdminManagement } from './components/AdminManagement'
import { MemberManagement } from './components/MemberManagement'
import { MultiGymManagement } from './components/MultiGymManagement'

export default function AdminApp() {
  const [currentView, setCurrentView] = useState('multivendor')

  const defaultGyms = [
    {
      id: '1',
      name: 'City Fitness Center',
      address: '123 Main Street, New York, NY 10001',
      phone: '+1 (555) 123-4567',
      email: 'info@cityfitness.com',
      capacity: 500,
      trainers: 15,
      status: 'active',
      createdAt: '2024-01-15',
      photoUrl: null,
    },
    {
      id: '2',
      name: 'Metro Gym & Wellness',
      address: '456 Oak Avenue, Los Angeles, CA 90001',
      phone: '+1 (555) 987-6543',
      email: 'contact@metrogym.com',
      capacity: 350,
      trainers: 10,
      status: 'active',
      createdAt: '2024-02-20',
      photoUrl: null,
    },
    {
      id: '3',
      name: 'Riverside Sports Complex',
      address: '789 River Road, Chicago, IL 60601',
      phone: '+1 (555) 456-7890',
      email: 'hello@riversidegym.com',
      capacity: 200,
      trainers: 8,
      status: 'active',
      createdAt: '2024-03-10',
      photoUrl: null,
    },
  ]

  const [gyms, setGyms] = useState(() => {
    const stored = window.localStorage.getItem('zymGyms')
    if (!stored) return defaultGyms
    try {
      const parsed = JSON.parse(stored)
      return Array.isArray(parsed) ? parsed : defaultGyms
    } catch {
      return defaultGyms
    }
  })

  useEffect(() => {
    window.localStorage.setItem('zymGyms', JSON.stringify(gyms))
  }, [gyms])

  const [admins, setAdmins] = useState([
    {
      id: '1',
      name: 'John Doe',
      email: 'john.doe@admin.com',
      role: 'super_admin',
      status: 'active',
      createdAt: '2024-01-10',
    },
    {
      id: '2',
      name: 'Jane Smith',
      email: 'jane.smith@cityfitness.com',
      role: 'gym_admin',
      gymId: '1',
      status: 'active',
      createdAt: '2024-01-16',
    },
    {
      id: '3',
      name: 'Michael Chen',
      email: 'michael.chen@cityfitness.com',
      role: 'gym_admin',
      gymId: '1',
      status: 'active',
      createdAt: '2024-02-01',
    },
  ])

  return (
    <div className="admin-app-container">
      <Navbar currentView={currentView} setCurrentView={setCurrentView} />

      <main className="admin-app-main">
        {currentView === 'gyms' && <GymsManagement gyms={gyms} setGyms={setGyms} />}
        {currentView === 'admins' && (
          <AdminManagement admins={admins} setAdmins={setAdmins} gyms={gyms} />
        )}
        {currentView === 'members' && <MemberManagement gyms={gyms} />}
        {currentView === 'multivendor' && (
          <MultiGymManagement gyms={gyms} setGyms={setGyms} admins={admins} setAdmins={setAdmins} />
        )}
      </main>
    </div>
  )
}
