import { useNavigate } from 'react-router-dom'
import '../styles/MemberDashboard.css'

export default function EsewaFailure() {
  const navigate = useNavigate()

  return (
    <div className="esewa-callback-page">
      <div className="callback-card">
        <div className="error-icon">❌</div>
        <h2>Payment Failed</h2>
        <p>Your eSewa payment was not completed. No amount has been deducted.</p>
        <p>You can try again or choose a different payment method.</p>
        <button className="btn-primary" onClick={() => navigate('/dashboard')}>
          Go to Dashboard
        </button>
      </div>
    </div>
  )
}
