import { useState, useEffect } from 'react'
import '../styles/MemberDailyWorkout.css'

export function MemberDailyWorkout() {
  const [workoutPlan, setWorkoutPlan] = useState(null)
  const [todayWorkout, setTodayWorkout] = useState(null)
  const [summary, setSummary] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [loggingExercise, setLoggingExercise] = useState(null)
  const [completionData, setCompletionData] = useState({})
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    fetchTodayWorkout()
  }, [])

  const normalizeWorkoutPayload = (payload) => {
    if (!payload || typeof payload !== 'object') return null

    const workoutRoot = payload.workout || payload.data?.workout || payload.data || null
    if (!workoutRoot) return null

    const trainerData = payload.trainer || payload.data?.trainer || workoutRoot.trainer || null
    const trainerNameParts = (trainerData?.name || '').split(' ')

    return {
      day_name: workoutRoot.day_name || payload.day || payload.data?.day || '',
      exercises: (workoutRoot.exercises || []).map((exercise) => ({
        ...exercise,
        exercise_name: exercise.exercise_name || exercise.name || 'Exercise',
      })),
      trainer: trainerData
        ? {
            first_name: trainerData.first_name || trainerNameParts[0] || '',
            last_name: trainerData.last_name || trainerNameParts.slice(1).join(' ') || '',
            specialization: trainerData.specialization || '',
            photo_url: trainerData.photo_url || null,
          }
        : null,
    }
  }

  const normalizeSummaryPayload = (payload, normalizedWorkout) => {
    if (!payload || typeof payload !== 'object') return null

    const completions = payload.completions || payload.data?.completions || []
    const completedExercises = completions
      .filter((item) => item.status === 'completed')
      .map((item) => item.exercise_id)

    const totalExercises = payload.total_exercises
      ?? payload.exercises_total
      ?? payload.data?.total_exercises
      ?? normalizedWorkout?.exercises?.length
      ?? 0

    const completedCount = payload.completed_count
      ?? payload.exercises_logged
      ?? payload.data?.completed_count
      ?? completedExercises.length

    return {
      ...payload,
      completions,
      total_exercises: Number(totalExercises) || 0,
      completed_count: Number(completedCount) || 0,
      completed_exercises: payload.completed_exercises || payload.data?.completed_exercises || completedExercises,
    }
  }

  const fetchTodayWorkout = async () => {
    setLoading(true)
    setError('')
    try {
      const token = localStorage.getItem('token')

      // Fetch active plan
      const planRes = await fetch('http://localhost:8000/api/member/workout-plan/active', {
        headers: { 'Authorization': `Bearer ${token}` }
      })
      if (planRes.ok) {
        const planData = await planRes.json()
        setWorkoutPlan(planData.plan || planData.data || null)
      }

      // Fetch today's workout
      const todayRes = await fetch('http://localhost:8000/api/member/workout/today', {
        headers: { 'Authorization': `Bearer ${token}` }
      })
      if (todayRes.ok) {
        const todayData = await todayRes.json()
        const normalizedWorkout = normalizeWorkoutPayload(todayData)
        setTodayWorkout(normalizedWorkout)

        // Fetch today's summary
        const summaryRes = await fetch('http://localhost:8000/api/member/workout/today/summary', {
          headers: { 'Authorization': `Bearer ${token}` }
        })
        if (summaryRes.ok) {
          const summaryData = await summaryRes.json()
          setSummary(normalizeSummaryPayload(summaryData, normalizedWorkout))
        } else {
          setSummary(null)
        }
      } else {
        setTodayWorkout(null)
        setSummary(null)
      }
    } catch (err) {
      setError('Failed to load workout')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const handleLogExercise = (exercise) => {
    setLoggingExercise(exercise)
    setCompletionData({
      sets_completed: exercise.sets,
      reps_completed: exercise.reps,
      weight_used_kg: exercise.weight_kg || '',
      status: 'completed',
      notes: '',
    })
  }

  const handleSubmitCompletion = async (e) => {
    e.preventDefault()
    if (!loggingExercise) return

    setSubmitting(true)
    try {
      const token = localStorage.getItem('token')
      const response = await fetch('http://localhost:8000/api/member/workout/exercise/log', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          exercise_id: loggingExercise.id,
          ...completionData,
        }),
      })

      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.message || 'Failed to log exercise')
      }

      // Update summary after logging
      await fetchTodayWorkout()
      setLoggingExercise(null)
      setCompletionData({})
    } catch (err) {
      alert(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="member-daily-workout">
        <div className="loading">
          <div className="spinner"></div>
          <p>Loading today's workout...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="member-daily-workout">
      {error && <div className="alert alert-error">{error}</div>}

      {!todayWorkout ? (
        <div className="rest-day">
          <div className="rest-content">
            <h2>🌟 Rest Day Today! 🌟</h2>
            <p>You deserve a break! Focus on nutrition and recovery.</p>
            {workoutPlan && (
              <div className="plan-info">
                <h3>Your Current Plan: {workoutPlan.title}</h3>
                <p>Trainer: {workoutPlan.trainer?.first_name} {workoutPlan.trainer?.last_name}</p>
                <p>Frequency: <span className="badge">{workoutPlan.frequency}</span></p>
              </div>
            )}
          </div>
        </div>
      ) : (
        <>
          {/* Header */}
          <div className="workout-header">
            <div className="header-left">
              <h2>
                {todayWorkout.day_name} Workout
                <span className="day-badge">{todayWorkout.day_name}</span>
              </h2>
              {todayWorkout.trainer && (
                <div className="trainer-info">
                  <div className="trainer-photo">
                    {todayWorkout.trainer.photo_url ? (
                      <img src={todayWorkout.trainer.photo_url} alt="Trainer" />
                    ) : (
                      <div className="photo-placeholder">👤</div>
                    )}
                  </div>
                  <div className="trainer-details">
                    <p className="trainer-name">
                      Trainer: {todayWorkout.trainer.first_name} {todayWorkout.trainer.last_name}
                    </p>
                    {todayWorkout.trainer.specialization && (
                      <p className="trainer-spec">{todayWorkout.trainer.specialization}</p>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Progress Summary */}
            {summary && (
              <div className="progress-summary">
                <div className="stat">
                  <span className="label">Completed</span>
                  <span className="value">{summary.completed_count}/{summary.total_exercises}</span>
                </div>
                <div className="stat">
                  <span className="label">Progress</span>
                  <div className="progress-bar">
                    <div
                      className="progress-fill"
                      style={{
                        width: `${summary.total_exercises > 0
                          ? (summary.completed_count / summary.total_exercises) * 100
                          : 0}%`
                      }}
                    ></div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Exercises List */}
          <div className="exercises-container">
            {todayWorkout.exercises && todayWorkout.exercises.length > 0 ? (
              <div className="exercises-grid">
                {todayWorkout.exercises.map((exercise, idx) => {
                  const isCompleted = summary?.completed_exercises?.includes(exercise.id)
                  return (
                    <div
                      key={exercise.id}
                      className={`exercise-card ${isCompleted ? 'completed' : ''}`}
                    >
                      <div className="exercise-header">
                        <h3>{idx + 1}. {exercise.exercise_name}</h3>
                        {isCompleted && <span className="check-badge">✓ Completed</span>}
                      </div>

                      <div className="exercise-specs">
                        <div className="spec-item">
                          <span className="spec-label">Sets</span>
                          <span className="spec-value">{exercise.sets}</span>
                        </div>
                        <div className="spec-item">
                          <span className="spec-label">Reps</span>
                          <span className="spec-value">{exercise.reps}</span>
                        </div>
                        {exercise.weight_kg && (
                          <div className="spec-item">
                            <span className="spec-label">Weight</span>
                            <span className="spec-value">{exercise.weight_kg} kg</span>
                          </div>
                        )}
                      </div>

                      {!isCompleted && (
                        <button
                          className="btn-log-exercise"
                          onClick={() => handleLogExercise(exercise)}
                        >
                          Log Exercise
                        </button>
                      )}
                    </div>
                  )
                })}
              </div>
            ) : (
              <div className="no-exercises">
                <p>No exercises for today</p>
              </div>
            )}
          </div>
        </>
      )}

      {/* Log Exercise Modal */}
      {loggingExercise && (
        <div className="modal-overlay" onClick={() => setLoggingExercise(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Log Exercise: {loggingExercise.exercise_name}</h3>
              <button
                className="close-btn"
                onClick={() => setLoggingExercise(null)}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmitCompletion}>
              <div className="form-section">
                <h4>Target Specs</h4>
                <div className="target-specs">
                  <div className="spec">
                    <span>Sets: <strong>{loggingExercise.sets}</strong></span>
                  </div>
                  <div className="spec">
                    <span>Reps: <strong>{loggingExercise.reps}</strong></span>
                  </div>
                  {loggingExercise.weight_kg && (
                    <div className="spec">
                      <span>Weight: <strong>{loggingExercise.weight_kg} kg</strong></span>
                    </div>
                  )}
                </div>
              </div>

              <div className="form-section">
                <h4>What You Did</h4>

                <div className="form-group">
                  <label>Sets Completed *</label>
                  <input
                    type="number"
                    value={completionData.sets_completed || ''}
                    onChange={(e) =>
                      setCompletionData({
                        ...completionData,
                        sets_completed: parseInt(e.target.value) || 0,
                      })
                    }
                    min="0"
                    max={loggingExercise.sets}
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Reps Completed *</label>
                  <input
                    type="number"
                    value={completionData.reps_completed || ''}
                    onChange={(e) =>
                      setCompletionData({
                        ...completionData,
                        reps_completed: parseInt(e.target.value) || 0,
                      })
                    }
                    min="0"
                    max={loggingExercise.reps}
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Weight Used (kg)</label>
                  <input
                    type="number"
                    value={completionData.weight_used_kg || ''}
                    onChange={(e) =>
                      setCompletionData({
                        ...completionData,
                        weight_used_kg: e.target.value ? parseFloat(e.target.value) : '',
                      })
                    }
                    step="0.5"
                    placeholder="Optional"
                  />
                </div>

                <div className="form-group">
                  <label>Status *</label>
                  <select
                    value={completionData.status}
                    onChange={(e) =>
                      setCompletionData({
                        ...completionData,
                        status: e.target.value,
                      })
                    }
                  >
                    <option value="completed">Completed</option>
                    <option value="partial">Partial</option>
                    <option value="skipped">Skipped</option>
                  </select>
                </div>

                <div className="form-group">
                  <label>Notes</label>
                  <textarea
                    value={completionData.notes || ''}
                    onChange={(e) =>
                      setCompletionData({
                        ...completionData,
                        notes: e.target.value,
                      })
                    }
                    placeholder="How did it go? Any feedback?"
                    rows="3"
                  />
                </div>
              </div>

              <div className="modal-actions">
                <button
                  type="button"
                  className="btn-cancel"
                  onClick={() => setLoggingExercise(null)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-submit"
                  disabled={submitting}
                >
                  {submitting ? 'Logging...' : 'Log Exercise'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
