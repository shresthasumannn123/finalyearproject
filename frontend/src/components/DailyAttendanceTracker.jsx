import { useState, useEffect } from 'react'
import '../styles/DailyAttendanceTracker.css'

export function DailyAttendanceTracker() {
  const [attendance, setAttendance] = useState([])
  const [currentMonth, setCurrentMonth] = useState(new Date())
  const [stats, setStats] = useState({ todayStatus: 'not-marked', totalPresent: 0, totalAbsent: 0, totalLate: 0 })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    fetchAttendance()
  }, [])

  const fetchAttendance = async () => {
    setLoading(true)
    setError('')
    try {
      const token = localStorage.getItem('token')
      const response = await fetch('http://localhost:8000/api/member/attendance', {
        headers: { Authorization: `Bearer ${token}` }
      })

      if (response.ok) {
        const data = await response.json()
        const attendanceList = Array.isArray(data) ? data : (data.data || data.attendance || [])
        setAttendance(attendanceList)
        calculateStats(attendanceList)
      } else {
        setError('Failed to load attendance data')
      }
    } catch (err) {
      setError('Error loading attendance')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const calculateStats = (data) => {
    if (!Array.isArray(data)) return

    const today = formatDateKey(new Date())
    const thisMonth = new Date()
    const thisMonthStart = new Date(thisMonth.getFullYear(), thisMonth.getMonth(), 1)
    const thisMonthEnd = new Date(thisMonth.getFullYear(), thisMonth.getMonth() + 1, 0)

    const present = data.filter(a => a.status === 'present').length
    const absent = data.filter(a => a.status === 'absent').length
    const late = data.filter(a => a.status === 'late').length

    const thisMonthRecords = data.filter(a => {
      const date = new Date(a.attendance_date)
      return date >= thisMonthStart && date <= thisMonthEnd
    })

    const thisMonthPresent = thisMonthRecords.filter(a => a.status === 'present').length
    const attendancePercentage = thisMonthRecords.length > 0
      ? ((thisMonthPresent / thisMonthRecords.length) * 100).toFixed(1)
      : 0

    const todayRecord = data.find(a => formatDateKey(a.attendance_date) === today)

    setStats({
      totalPresent: present,
      totalAbsent: absent,
      totalLate: late,
      thisMonthPresent,
      thisMonthTotal: thisMonthRecords.length,
      attendancePercentage,
      todayStatus: todayRecord?.status || 'not-marked',
    })
  }

  const getDaysInMonth = (date) => {
    return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate()
  }

  const formatDateKey = (value) => {
    const date = value instanceof Date ? value : new Date(value)
    const year = date.getFullYear()
    const month = `${date.getMonth() + 1}`.padStart(2, '0')
    const day = `${date.getDate()}`.padStart(2, '0')

    return `${year}-${month}-${day}`
  }

  const getFirstDayOfMonth = (date) => {
    return new Date(date.getFullYear(), date.getMonth(), 1).getDay()
  }

  const getAttendanceForDate = (day) => {
    const dateStr = formatDateKey(new Date(
      currentMonth.getFullYear(),
      currentMonth.getMonth(),
      day
    ))

    return attendance.find(a => formatDateKey(a.attendance_date) === dateStr)
  }

  const getStatusColor = (status) => {
    switch (status) {
      case 'present':
        return 'status-present'
      case 'absent':
        return 'status-absent'
      case 'late':
        return 'status-late'
      default:
        return 'status-unmarked'
    }
  }

  const getStatusLabel = (status) => {
    switch (status) {
      case 'present':
        return '✓'
      case 'absent':
        return '✕'
      case 'late':
        return '⏱'
      default:
        return '—'
    }
  }

  const renderCalendar = () => {
    const daysInMonth = getDaysInMonth(currentMonth)
    const firstDay = getFirstDayOfMonth(currentMonth)
    const days = []

    // Empty cells for days before month starts
    for (let i = 0; i < firstDay; i++) {
      days.push(<div key={`empty-${i}`} className="calendar-day empty"></div>)
    }

    // Days of the month
    for (let day = 1; day <= daysInMonth; day++) {
      const record = getAttendanceForDate(day)
      const isToday = new Date().toDateString() === 
        new Date(currentMonth.getFullYear(), currentMonth.getMonth(), day).toDateString()

      days.push(
        <div
          key={`day-${day}`}
          className={`calendar-day ${getStatusColor(record?.status)} ${isToday ? 'today' : ''}`}
          title={record ? `${record.status.toUpperCase()} at ${record.check_in_time || 'N/A'}` : 'No record'}
        >
          <div className="day-number">{day}</div>
          <div className={`day-status signal-${record?.status || 'unmarked'}`}>{getStatusLabel(record?.status)}</div>
        </div>
      )
    }

    return days
  }

  const previousMonth = () => {
    setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1))
  }

  const nextMonth = () => {
    setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1))
  }

  if (loading) {
    return (
      <div className="daily-attendance-tracker">
        <div className="loading">Loading attendance data...</div>
      </div>
    )
  }

  return (
    <div className="daily-attendance-tracker">
      {error && <div className="error-message">{error}</div>}

      {/* Stats Cards */}
      <div className="stats-grid">
        <div className="stat-card present">
          <div className="stat-number">{stats.thisMonthPresent || 0}</div>
          <div className="stat-label">This Month Present</div>
          <small>{stats.thisMonthTotal || 0} total days</small>
        </div>

        <div className="stat-card">
          <div className="stat-number">{stats.attendancePercentage}%</div>
          <div className="stat-label">Attendance Rate</div>
          <small>This month</small>
        </div>

        <div className="stat-card">
          <div className="stat-number">{stats.totalPresent}</div>
          <div className="stat-label">Total Present</div>
          <small>All time</small>
        </div>

        <div className="stat-card absent">
          <div className="stat-number">{stats.totalAbsent}</div>
          <div className="stat-label">Total Absent</div>
          <small>All time</small>
        </div>

        <div className="stat-card late">
          <div className="stat-number">{stats.totalLate}</div>
          <div className="stat-label">Total Late</div>
          <small>All time</small>
        </div>

        <div className={`stat-card today ${stats.todayStatus}`}>
          <div className="stat-label">Today Status</div>
          <div className="stat-value">{(stats.todayStatus || 'not-marked').toUpperCase().replace('-', ' ')}</div>
        </div>
      </div>

      {/* Calendar */}
      <div className="calendar-container">
        <div className="calendar-header">
          <button className="nav-btn" onClick={previousMonth}>
            ← Previous
          </button>
          <h3>
            {currentMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
          </h3>
          <button className="nav-btn" onClick={nextMonth}>
            Next →
          </button>
        </div>

        <div className="calendar-weekdays">
          <div>Sun</div>
          <div>Mon</div>
          <div>Tue</div>
          <div>Wed</div>
          <div>Thu</div>
          <div>Fri</div>
          <div>Sat</div>
        </div>

        <div className="calendar-grid">
          {renderCalendar()}
        </div>
      </div>

      {/* Legend */}
      <div className="legend">
        <div className="legend-item">
          <div className="legend-color status-present">✓</div>
          <span>Present</span>
        </div>
        <div className="legend-item">
          <div className="legend-color status-late">⏱</div>
          <span>Late</span>
        </div>
        <div className="legend-item">
          <div className="legend-color status-absent">✕</div>
          <span>Absent</span>
        </div>
        <div className="legend-item">
          <div className="legend-color status-unmarked">—</div>
          <span>Not Marked</span>
        </div>
      </div>

      {/* Recent Attendance */}
      {attendance && attendance.length > 0 && (
        <div className="recent-attendance">
          <h3>Recent Attendance</h3>
          <div className="attendance-list">
            {attendance.slice(0, 10).map(record => (
              <div key={record.id} className={`attendance-item status-${record.status}`}>
                <div className="attendance-date">
                  {new Date(record.attendance_date).toLocaleDateString('en-US', {
                    weekday: 'short',
                    month: 'short',
                    day: 'numeric'
                  })}
                </div>
                <div className="attendance-info">
                  <span className="status-badge">{record.status.toUpperCase()}</span>
                  {record.check_in_time && (
                    <span className="time">IN: {record.check_in_time}</span>
                  )}
                  {record.check_out_time && (
                    <span className="time">OUT: {record.check_out_time}</span>
                  )}
                  {(record.gym_duration_minutes || record.gym_duration_minutes === 0) && (
                    <span className="time">DURATION: {Math.floor(record.gym_duration_minutes / 60)}h {record.gym_duration_minutes % 60}m</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
