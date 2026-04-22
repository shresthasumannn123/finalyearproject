import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import '../styles/MemberDashboard.css'

const API = 'http://localhost:8000/api'

export default function KhaltiSuccess() {
  const [searchParams] = useSearchParams()
  const [status, setStatus] = useState('verifying')
  const [message, setMessage] = useState('Verifying your Khalti payment...')
  const navigate = useNavigate()

  useEffect(() => {
    const pidx = searchParams.get('pidx')
    if (pidx) {
      verifyPayment(pidx)
    } else {
      setStatus('error')
      setMessage('No Khalti payment reference received.')
    }
  }, [])

  const verifyPayment = async (pidx) => {
    const token = localStorage.getItem('token')
    try {
      const res = await fetch(`${API}/khalti/verify`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({ pidx }),
      })

      const result = await res.json().catch(() => ({}))
      if (res.ok) {
        setStatus('success')
        setMessage(result.message || 'Khalti payment verified! Membership activated.')
      } else {
        setStatus('error')
        setMessage(result.message || 'Khalti payment verification failed.')
      }
    } catch (error) {
      setStatus('error')
      setMessage('Could not verify Khalti payment. Please contact support.')
    }
  }

  return (
    <div className="payment-callback-page">
      <div className="callback-card">
        {status === 'verifying' && (
          <>
            <div className="spinner"></div>
            <h2>Verifying Payment...</h2>
            <p>Please wait while we verify your Khalti payment.</p>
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
