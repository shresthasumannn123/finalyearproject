import { useState } from 'react'
import '../styles/TrainerWorkoutForm.css'

function getToken() {
  return localStorage.getItem('token')
}

export function TrainerWorkoutForm({ members, onWorkoutCreated }) {
  const [memberId, setMemberId] = useState('')
  const [title, setTitle] = useState('')
  const [frequency, setFrequency] = useState('weekly')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [days, setDays] = useState([])
  const [currentDay, setCurrentDay] = useState('')
  const [currentExercises, setCurrentExercises] = useState([])
  const [exerciseName, setExerciseName] = useState('')
  const [sets, setSets] = useState(3)
  const [reps, setReps] = useState(10)
  const [weight, setWeight] = useState('')
  const [activeDays, setActiveDays] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const dayOptions = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']

  const handleAddExercise = () => {
    if (!exerciseName.trim()) {
      alert('Please enter exercise name')
      return
    }
    const newExercise = {
      exercise_name: exerciseName,
      sets: parseInt(sets),
      reps: parseInt(reps),
      weight_kg: weight ? parseFloat(weight) : null,
    }
    setCurrentExercises([...currentExercises, newExercise])
    setExerciseName('')
    setSets(3)
    setReps(10)
    setWeight('')
  }

  const handleRemoveExercise = (index) => {
    setCurrentExercises(currentExercises.filter((_, i) => i !== index))
  }

  const handleAddDay = () => {
    if (!currentDay) {
      alert('Please select a day')
      return
    }
    if (currentExercises.length === 0) {
      alert('Please add at least one exercise for this day')
      return
    }
    if (days.find(d => d.day_name === currentDay)) {
      alert('Day already added')
      return
    }
    const newDay = {
      day_name: currentDay,
      exercises: [...currentExercises],
    }
    setDays([...days, newDay])
    setCurrentDay('')
    setCurrentExercises([])
    // Add to active days if not already
    if (!activeDays.includes(currentDay)) {
      setActiveDays([...activeDays, currentDay])
    }
  }

  const handleRemoveDay = (dayName) => {
    setDays(days.filter(d => d.day_name !== dayName))
  }

  const handleToggleActiveDay = (day) => {
    if (activeDays.includes(day)) {
      setActiveDays(activeDays.filter(d => d !== day))
    } else {
      setActiveDays([...activeDays, day])
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')

    if (!memberId || !title || !startDate || days.length === 0 || activeDays.length === 0) {
      setError('Please fill all required fields')
      return
    }

    setLoading(true)
    try {
      const token = getToken()
      const response = await fetch('http://localhost:8000/api/trainer/workout-plans', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({
          member_id: parseInt(memberId),
          title,
          frequency,
          active_days: activeDays,
          plan_start_date: startDate,
          plan_end_date: endDate || null,
          days,
        }),
      })

      if (!response.ok) {
        const data = await response.json().catch(() => ({}))
        const fallback = response.status === 401
          ? 'Session expired. Please login again.'
          : (response.status === 403
            ? 'This member is not assigned to you or has no active membership.'
            : 'Failed to create workout plan')
        throw new Error(data.message || fallback)
      }

      const data = await response.json()
      setSuccess('Workout plan created successfully!')
      setMemberId('')
      setTitle('')
      setFrequency('weekly')
      setStartDate('')
      setEndDate('')
      setDays([])
      setActiveDays([])
      setCurrentDay('')
      setCurrentExercises([])

      if (onWorkoutCreated) {
        onWorkoutCreated(data.workout_plan)
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="trainer-workout-form">
      <h2>Create Daily Workout Plan</h2>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <form onSubmit={handleSubmit}>
        {/* Basic Info */}
        <div className="form-section">
          <h3>1. Basic Information</h3>

          <div className="form-group">
            <label>Select Member *</label>
            <select
              value={memberId}
              onChange={(e) => setMemberId(e.target.value)}
              required
            >
              <option value="">Choose a member...</option>
              {Array.isArray(members) && members.map(m => (
                <option key={m.id} value={m.id}>
                  {m.first_name} {m.last_name} {m.membership ? `(${m.membership.plan_name})` : ''}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label>Plan Title *</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Full Body Monday"
              required
            />
          </div>

          <div className="form-group">
            <label>Frequency *</label>
            <select value={frequency} onChange={(e) => setFrequency(e.target.value)}>
              <option value="once">One-time</option>
              <option value="weekly">Weekly</option>
              <option value="daily">Daily</option>
            </select>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Start Date *</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label>End Date</label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                min={startDate}
              />
            </div>
          </div>
        </div>

        {/* Active Days Selection */}
        <div className="form-section">
          <h3>2. Select Active Days</h3>
          <div className="days-selector">
            {dayOptions.map(day => (
              <label key={day} className="day-checkbox">
                <input
                  type="checkbox"
                  checked={activeDays.includes(day)}
                  onChange={() => handleToggleActiveDay(day)}
                />
                {day}
              </label>
            ))}
          </div>
        </div>

        {/* Add Exercises */}
        <div className="form-section">
          <h3>3. Add Workout Days & Exercises</h3>

          <div className="exercise-builder">
            <div className="day-selector">
              <label>Select Day to Add Exercises</label>
              <select
                value={currentDay}
                onChange={(e) => setCurrentDay(e.target.value)}
              >
                <option value="">Choose a day...</option>
                {dayOptions.map(day => (
                  <option key={day} value={day}>
                    {day}
                  </option>
                ))}
              </select>
            </div>

            {currentDay && (
              <div className="exercise-input">
                <h4>Exercises for {currentDay}</h4>

                <div className="form-group">
                  <label>Exercise Name</label>
                  <input
                    type="text"
                    value={exerciseName}
                    onChange={(e) => setExerciseName(e.target.value)}
                    placeholder="e.g., Bench Press"
                  />
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label>Sets</label>
                    <input
                      type="number"
                      value={sets}
                      onChange={(e) => setSets(e.target.value)}
                      min="1"
                    />
                  </div>
                  <div className="form-group">
                    <label>Reps</label>
                    <input
                      type="number"
                      value={reps}
                      onChange={(e) => setReps(e.target.value)}
                      min="1"
                    />
                  </div>
                  <div className="form-group">
                    <label>Weight (kg)</label>
                    <input
                      type="number"
                      value={weight}
                      onChange={(e) => setWeight(e.target.value)}
                      step="0.5"
                      placeholder="Optional"
                    />
                  </div>
                </div>

                <button
                  type="button"
                  className="btn-add-exercise"
                  onClick={handleAddExercise}
                >
                  + Add Exercise
                </button>

                {currentExercises.length > 0 && (
                  <div className="exercises-list">
                    <h5>Exercises for {currentDay}:</h5>
                    {currentExercises.map((ex, idx) => (
                      <div key={idx} className="exercise-item">
                        <span>{idx + 1}. {ex.exercise_name}</span>
                        <span className="details">
                          {ex.sets}x{ex.reps} {ex.weight_kg ? `@ ${ex.weight_kg}kg` : ''}
                        </span>
                        <button
                          type="button"
                          className="btn-remove"
                          onClick={() => handleRemoveExercise(idx)}
                        >
                          ✕
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <button
                  type="button"
                  className="btn-add-day"
                  onClick={handleAddDay}
                >
                  ✓ Add {currentDay} to Plan
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Days Added */}
        {days.length > 0 && (
          <div className="form-section">
            <h3>4. Plan Preview</h3>
            <div className="days-preview">
              {days.map(day => (
                <div key={day.day_name} className="day-card">
                  <div className="day-header">
                    <h4>{day.day_name}</h4>
                    <button
                      type="button"
                      className="btn-remove-day"
                      onClick={() => handleRemoveDay(day.day_name)}
                    >
                      Remove
                    </button>
                  </div>
                  <ul className="exercises-preview">
                    {day.exercises.map((ex, idx) => (
                      <li key={idx}>
                        {ex.exercise_name} - {ex.sets}x{ex.reps}
                        {ex.weight_kg && ` @ ${ex.weight_kg}kg`}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        )}

        <button
          type="submit"
          className="btn-submit"
          disabled={loading || !memberId || !title || !startDate || days.length === 0 || activeDays.length === 0}
        >
          {loading ? 'Creating Plan...' : 'Create Workout Plan'}
        </button>

        {!memberId || !title || !startDate || days.length === 0 || activeDays.length === 0 ? (
          <p className="submit-help">
            Fill member, title, start date, select active day(s), and add at least one day with exercises.
          </p>
        ) : null}
      </form>
    </div>
  )
}
