import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import '../styles/MemberDashboard.css'

const API = 'http://localhost:8000/api'

export default function EsewaSuccess() {
  const [searchParams] = useSearchParams()
  const [status, setStatus] = useState('verifying')
  const [message, setMessage] = useState('Verifying your payment...')
  const navigate = useNavigate()

  useEffect(() => {
    const data = searchParams.get('data')
    if (data) {
      verifyPayment(data)
    } else {
      setStatus('error')
      setMessage('No payment data received.')
    }
  }, [])

  const verifyPayment = async (data) => {
    const token = localStorage.getItem('token')
    try {
      const res = await fetch(`${API}/esewa/verify`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ data }),
      })

      const result = await res.json()

      if (res.ok) {
        setStatus('success')
        setMessage(result.message || 'Payment verified! Your membership has been activated.')
      } else {
        setStatus('error')
        setMessage(result.message || 'Payment verification failed.')
      }
    } catch (error) {
      setStatus('error')
      setMessage('Could not verify payment. Please contact support.')
    }
  }

  return (
    <div className="esewa-callback-page">
      <div className="callback-card">
        {status === 'verifying' && (
          <>
            <div className="spinner"></div>
            <h2>Verifying Payment...</h2>
            <p>Please wait while we verify your eSewa payment.</p>
          </>
        )}
        {status === 'success' && (
          <>
            <div className="success-icon">✅</div>
            <h2>Payment Successful!</h2>
            <p>{message}</p>
            <button className="btn-primary" onClick={() => navigate('/dashboard')}>
              Go to Dashboard
            </button>
          </>
        )}
        {status === 'error' && (
          <>
            <div className="error-icon">❌</div>
            <h2>Verification Failed</h2>
            <p>{message}</p>
            <button className="btn-primary" onClick={() => navigate('/dashboard')}>
              Go to Dashboard
            </button>
          </>
        )}
      </div>
    </div>
  )
}
