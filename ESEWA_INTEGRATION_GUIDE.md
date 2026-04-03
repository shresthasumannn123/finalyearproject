# eSewa Sandbox Integration Guide

## Overview
The Zym Fitness system is fully integrated with eSewa payment gateway using the **Sandbox (UAT)** environment for testing. This allows secure payment processing for membership plans.

---

## 📋 Current Configuration

### Credentials (Sandbox Mode)
```
Merchant Code: EPAYTEST
Secret Key: 8gBm/:&EnhH.1/q
eSewa Form URL: https://rc-epay.esewa.com.np/api/epay/main/v2/form
Verify API URL: https://uat.esewa.com.np/api/epay/transaction/status/
Environment: SANDBOX/UAT
```

### Environment Variables (.env)
```
ESEWA_MERCHANT_CODE=EPAYTEST
ESEWA_SECRET_KEY="8gBm/:&EnhH.1/q"
FRONTEND_URL=http://localhost:3000
```

---

## 🔄 Payment Flow

### 1. Member Initiates Payment
- Member clicks **"💚 Pay with eSewa"** button in Membership Plans
- System sends plan_id to backend
- Backend creates pending payment record

### 2. Backend Generates Payment Form
- `POST /api/esewa/initiate`
- Backend creates:
  - Transaction UUID: `ZYM-{user_id}-{timestamp}`
  - HMAC Signature using SHA256
  - Form data with all required fields

### 3. Member Redirected to eSewa
- Form auto-submits to eSewa payment gateway
- Member sees eSewa login page
- Member enters payment details (Sandbox test credentials)

### 4. eSewa Processes Payment
- eSewa displays payment confirmation
- Returns to success or failure URL

### 5. Backend Verifies Payment
- `POST /api/esewa/verify` with eSewa response
- Queries eSewa API to confirm payment status
- If successful:
  - Updates payment status to `completed`
  - Creates active membership for user
  - Sets total_sessions = membership_plan.sessions
  - Sets sessions_used = 0

---

## 🧪 Testing with eSewa Sandbox Credentials

### Test Credentials for Sandbox

#### ✅ Successful Payment
- **MPIN**: 1234
- **Transaction MPIN**: 1234
- **OTP**: Any 6-digit number (e.g., 123456)
- **Result**: Payment succeeds, redirects to success page

#### ❌ Failed Payment
- **MPIN**: 5678
- **Transaction MPIN**: 5678
- **OTP**: Any 6-digit number
- **Result**: Payment fails, redirects to failure page

---

## 🚀 How to Test Payment Flow

### Step 1: Login as Member
1. Open frontend: `http://localhost:3000`
2. Login with member credentials
3. Navigate to **💳 Payments** or **🎫 Plans** tab

### Step 2: Select Membership Plan
1. Click **"💚 Pay with eSewa"** button on any plan
2. Browser redirects to eSewa sandbox payment page
3. You should see eSewa form with:
   - Amount (from plan price)
   - Transaction UUID
   - Product code: EPAYTEST

### Step 3: Complete eSewa Payment
1. **For Successful Payment**:
   - MPIN: 1234
   - Transaction MPIN: 1234
   - OTP: 123456
   - Click "Pay Now"

2. **For Failed Payment**:
   - MPIN: 5678
   - Transaction MPIN: 5678
   - OTP: 123456
   - Click "Pay Now"

### Step 4: Verify in Backend
✅ **Successful Payment**:
- Payment status changes to `completed`
- UserMembership created with:
  - status: `active`
  - start_date: today
  - end_date: today + plan.duration_days
  - total_sessions: plan.sessions
  - sessions_used: 0
- Membership visible in member profile

❌ **Failed Payment**:
- Payment status changes to `failed`
- No membership created
- User can retry payment

---

## 📊 Payment Database Fields

### Payment Model
```
id: integer
user_id: integer (FK)
membership_plan_id: integer (FK)
amount: decimal(8,2)
payment_method: enum ('esewa', 'cash', 'bank_transfer')
status: enum ('pending', 'completed', 'failed')
transaction_id: string (ZYM-user_id-timestamp)
esewa_ref_id: string (eSewa reference)
notes: text
payment_date: timestamp
```

### UserMembership Model
```
id: integer
user_id: integer (FK)
membership_plan_id: integer (FK)
start_date: date
end_date: date
status: enum ('active', 'expired')
total_sessions: integer (from MembershipPlan)
sessions_used: integer (incremented on check-in)
last_checkin_date: timestamp
```

---

## 🔐 Security Features

### HMAC Signature Verification
- **Algorithm**: SHA256
- **Fields Signed**: `total_amount`, `transaction_uuid`, `product_code`
- **Secret Key**: Stored in .env (8gBm/:&EnhH.1/q)
- **Format**: Base64 encoded

### Transaction Security
1. UUID tied to specific user and timestamp
2. Amount verified against MembershipPlan
3. eSewa API called to confirm payment status
4. Double-verification prevents fraud

### Session Validation
- Active membership checked on every member API request
- Membership automatically expires if:
  - End date has passed
  - Sessions used >= total_sessions
  - Status manually changed to 'expired'

---

## 📱 API Endpoints

### 1. Initiate Payment
```
POST /api/esewa/initiate
Authorization: Bearer {token}
Content-Type: application/json

{
  "membership_plan_id": 1
}

Response:
{
  "payment_id": 123,
  "esewa_url": "https://rc-epay.esewa.com.np/api/epay/main/v2/form",
  "form_data": {
    "amount": "1000.00",
    "tax_amount": "0.00",
    "total_amount": "1000.00",
    "transaction_uuid": "ZYM-5-1234567890",
    "product_code": "EPAYTEST",
    "product_service_charge": "0",
    "product_delivery_charge": "0",
    "success_url": "http://localhost:3000/esewa/success",
    "failure_url": "http://localhost:3000/esewa/failure",
    "signed_field_names": "total_amount,transaction_uuid,product_code",
    "signature": "base64_encoded_hmac_signature"
  }
}
```

### 2. Verify Payment
```
POST /api/esewa/verify
Authorization: Bearer {token}
Content-Type: application/json

{
  "data": "base64_encoded_response_from_esewa"
}

Response (Success):
{
  "message": "Payment verified and membership activated",
  "payment": {
    "id": 123,
    "status": "completed",
    "amount": 1000,
    "transaction_id": "ZYM-5-1234567890",
    "esewa_ref_id": "ref_id_from_esewa"
  }
}
```

### 3. Handle Failure
```
POST /api/esewa/failure
Authorization: Bearer {token}
Query: ?transaction_uuid=ZYM-5-1234567890

Response:
{
  "message": "Payment failed or cancelled"
}
```

---

## 🔍 Troubleshooting

### Issue: "Invalid payment data"
- eSewa didn't return data in response
- **Solution**: Check FRONTEND_URL in .env matches registered callback URL

### Issue: "Payment not found"
- Transaction UUID doesn't exist in database
- **Solution**: Ensure payment was created during initiate step

### Issue: "Payment verification failed"
- eSewa couldn't verify payment internally
- **Solution**: Check eSewa UAT server status

### Issue: Signature mismatch
- HMAC signature doesn't match
- **Solution**: Verify ESEWA_SECRET_KEY is correct in .env

---

## 📄 Summary Checklist

- ✅ eSewa credentials configured (EPAYTEST)
- ✅ Sandbox environment active
- ✅ Payment initiation endpoint working
- ✅ HMAC signature generation correct
- ✅ Payment verification with eSewa API
- ✅ Membership auto-creation on success
- ✅ Session tracking (total_sessions, sessions_used)
- ✅ Payment status tracking (pending → completed/failed)
- ✅ Test credentials available for sandbox testing
- ✅ Success and failure pages implemented
- ✅ Member dashboard integration complete

---

## 🚀 Next Steps

1. **Test End-to-End**:
   - Follow "How to Test Payment Flow" section above
   - Use MPIN: 1234 for success

2. **Monitor Payments**:
   - Admin Dashboard → 💰 Payments tab
   - View all payment transactions and status

3. **Check Membership**:
   - Member sees active membership in profile
   - Check session count in membership details

4. **Production Deployment**:
   - Change credentials to production eSewa account
   - Update ESEWA_URL to production endpoint
   - Update FRONTEND_URL to production domain
   - Re-register success/failure callback URLs

---

**Last Updated**: 2026-03-20
**Environment**: Sandbox/UAT
**Status**: ✅ Fully Integrated
