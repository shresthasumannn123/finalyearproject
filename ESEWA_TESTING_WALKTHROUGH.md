# eSewa Sandbox - Complete Testing Walkthrough

## 🎬 Step-by-Step Testing Guide

### Prerequisites ✅
- Backend running: `http://localhost:8000`
- Frontend running: `http://localhost:3000`
- Database migrated and seeded with plans
- Member account created and logged in

---

## Part 1: Setup (First Time Only)

### Step 1️⃣ - Verify eSewa Configuration

Check backend `.env` file has:
```bash
# .env
ESEWA_MERCHANT_CODE=EPAYTEST
ESEWA_SECRET_KEY="8gBm/:&EnhH.1/q"
FRONTEND_URL=http://localhost:3000
```

### Step 2️⃣ - Create Test Membership Plans

In Admin Dashboard → 🎫 Plans tab:

Create these sample plans:
```
Plan 1: Basic
- Duration: 30 days
- Price: 1000
- Sessions: 4

Plan 2: Premium
- Duration: 30 days
- Price: 1500
- Sessions: 8

Plan 3: Pro
- Duration: 60 days
- Price: 2500
- Sessions: 16
```

### Step 3️⃣ - Create Test Member Account

In Admin Dashboard → 👥 Members tab:
```
Member 1:
- Name: Test User
- Email: testuser@gmail.com
- Password: password123
- Phone: 9800000000
```

---

## Part 2: Payment Testing (Main Flow)

### Step 4️⃣ - Login as Member

1. **Go to**: `http://localhost:3000/login`
2. **Email**: testuser@gmail.com
3. **Password**: password123
4. **Click**: Login button
5. **Expected**: Redirected to Member Dashboard

### Step 5️⃣ - Navigate to Membership Plans

1. **In Dashboard**, click tab: **🎫 Membership Plans**
2. **You should see**:
   - Plan cards with name, price, and duration
   - Button: "💚 Pay with eSewa" on each plan
   - Message: "Choose a plan and pay securely via eSewa"

Example view:
```
┌─────────────────────────────────┐
│ Basic                  30 Days  │
│ Rs. 1000.00                     │
│ Full gym access                 │
│ [💚 Pay with eSewa]             │
└─────────────────────────────────┘

┌─────────────────────────────────┐
│ Premium                30 Days  │
│ Rs. 1500.00                     │
│ Full gym access                 │
│ [💚 Pay with eSewa]             │
└─────────────────────────────────┘
```

### Step 6️⃣ - Initiate Payment

1. **Click**: "💚 Pay with eSewa" button on **Premium plan** (Rs. 1500)
2. **Expected**:
   - Loading spinner shows briefly
   - Browser automatically redirects to eSewa payment page
   - You stay on eSewa form with fields:
     - Amount: 1500.00
     - Product code: EPAYTEST
     - Transaction UUID: ZYM-{user_id}-{timestamp}

---

## Part 3: eSewa Sandbox Payment Simulation

### Step 7️⃣ - Complete Payment (SUCCESS Path)

**eSewa Payment Page Shows:**
```
eSewa Payment Gateway
┌────────────────────────────────┐
│ Amount: 1500.00               │
│ MPIN: [____________]          │
│ Transaction MPIN: [______]    │
│ OTP: [______]                 │
│ [Pay Now]                     │
└────────────────────────────────┘
```

**For SUCCESSFUL Payment, Enter:**
1. **MPIN**: `1234`
2. **Transaction MPIN**: `1234`
3. **OTP**: `123456` (or any 6-digit number)
4. **Click**: "Pay Now"
5. **Wait**: 2-3 seconds for processing
6. **Expected**: Redirected to `http://localhost:3000/esewa/success?data=...`

### Step 8️⃣ - Verify Success Page

**You should see**:
```
┌──────────────────────────────┐
│         ✅ SUCCESS           │
│                              │
│ Payment Successful!          │
│                              │
│ Payment verified! Your       │
│ membership has been          │
│ activated.                   │
│                              │
│ [Go to Dashboard]            │
└──────────────────────────────┘
```

**Behind the scenes (Backend)**:
1. ✅ Called verified payment API with eSewa response
2. ✅ Confirmed transaction with eSewa UAT server
3. ✅ Updated payment status to `completed`
4. ✅ Created UserMembership:
   - status: active
   - start_date: today
   - end_date: today + 30 days
   - total_sessions: 8
   - sessions_used: 0

### Step 9️⃣ - View Active Membership

1. **Click**: "Go to Dashboard" button
2. **Dashboard opens**, click tab: **👤 Membership**
3. **You should see**:
```
Active Membership ✅
├─ Plan: Premium
├─ Duration: 30 days (until 2026-04-19)
├─ Status: ACTIVE ✅
├─ Sessions: 0/8 used
├─ sessions Remaining: 8
└─ No issues
```

### Step 🔟 - Check Payment History

1. **Click tab**: **💳 Payment History**
2. **You should see** a table with:
   | Date | Amount | Plan | Method | Transaction ID | Status |
   |------|--------|------|--------|----------------|--------|
   | 2026-03-20 | Rs. 1500 | Premium | eSewa | ZYM-3-1234567890 | ✅ Completed |

---

## Part 4: Test Failed Payment (Optional)

### Step 1️⃣ - Start New Payment

1. **Create another member** or **use same member in new browser session**
2. **Navigate to**: 🎫 Plans
3. **Click**: "💚 Pay with eSewa" on **Basic plan** (Rs. 1000)
4. **Redirected to**: eSewa Payment Gateway

### Step 2️⃣ - Simulate Payment Failure

**eSewa Payment Page:**
1. **MPIN**: `5678` (wrong PIN)
2. **Transaction MPIN**: `5678`
3. **OTP**: `123456`
4. **Click**: "Pay Now"
5. **Wait**: Processing...
6. **Expected**: Redirected to `http://localhost:3000/esewa/failure`

### Step 3️⃣ - View Failure Page

**You should see**:
```
┌──────────────────────────────┐
│         ❌ FAILED            │
│                              │
│ Verification Failed          │
│                              │
│ Payment verification         │
│ failed.                      │
│                              │
│ [Go to Dashboard]            │
└──────────────────────────────┘
```

**Backend Action**:
- ❌ Payment status set to `failed`
- ❌ No membership created
- ❌ User can retry with different plan

### Step 4️⃣ - Verify No Membership Created

1. **Click**: "Go to Dashboard"
2. **Click tab**: **👤 Membership**
3. **You should see**:
```
No Active Membership ❌

No active membership found.
You cannot access member-only features.

[Browse Plans] [Logout]
```

---

## Part 5: Admin View of Payments

### Step 1️⃣ - Login as Admin

1. **Logout** from member account
2. **Login as Admin** with admin credentials
3. **Navigate to**: 💰 Payments tab

### Step 2️⃣ - View All Payments

**You should see** transaction table:
```
Admin Dashboard → 💰 Payments

┌─────┬──────────────────────┬────────┬─────────────┬────────────┬──────────┐
│ ID  │ Member               │ Amount │ Plan        │ Method     │ Status   │
├─────┼──────────────────────┼────────┼─────────────┼────────────┼──────────┤
│ 1   │ Test User            │ 1500   │ Premium     │ eSewa      │ ✅ Completed  │
│ 2   │ Test User            │ 1000   │ Basic       │ eSewa      │ ❌ Failed     │
└─────┴──────────────────────┴────────┴─────────────┴────────────┴──────────┘
```

### Step 3️⃣ - View Payment Reports

1. **Click tab**: **📈 Reports**
2. **Select**: **💰 Payment Report**
3. **You should see**:
   - Total Revenue: Rs. 1500
   - Payment Breakdown:
     - eSewa: 1 payment = Rs. 1500
   - Monthly Revenue

---

## 🧪 Test Checklist

### Payment Creation ✅
- [ ] Member clicks "Pay with eSewa"
- [ ] Form auto-submits to eSewa
- [ ] Payment record created with status=pending
- [ ] Transaction UUID generated correctly

### Sandbox Payment Processing ✅
- [ ] eSewa sandbox form appears
- [ ] Can enter test credentials (MPIN: 1234)
- [ ] Payment processes successfully
- [ ] eSewa redirects to success URL

### Payment Verification ✅
- [ ] Success page queries backend API
- [ ] Backend verifies with eSewa UAT server
- [ ] Payment status updates to completed
- [ ] UserMembership created with:
  - [ ] start_date = today
  - [ ] end_date = today + plan.duration_days
  - [ ] status = active
  - [ ] total_sessions = plan.sessions
  - [ ] sessions_used = 0

### Member Experience ✅
- [ ] Member sees active membership in profile
- [ ] Payment visible in payment history
- [ ] Member can now check-in
- [ ] Sessions tracked correctly

### Admin Dashboard ✅
- [ ] Payment visible in Payments tab
- [ ] Shows correct amount and status
- [ ] Reports show correct revenue
- [ ] Failed payments tracked separately

### Error Handling ✅
- [ ] Failed payment shows error message
- [ ] No membership created on failure
- [ ] Member can retry payment
- [ ] Session count initialized properly

---

## 🚨 If Something Goes Wrong

### Symptom: Form won't submit to eSewa
**Check**:
- FRONTEND_URL in .env is `http://localhost:3000`
- No JavaScript errors in browser console
- Payment API returns correct `esewa_url`

### Symptom: "Payment not found" error
**Check**:
- Payment created successfully in database
- Transaction UUID in URL matches database
- Check payment status is 'pending' before verification

### Symptom: Membership not created
**Check**:
- Payment status is 'completed' in database
- MembershipPlan has sessions field set
- UserMembership table is not full

### Symptom: Sessions not tracking
**Check**:
- `total_sessions` field set in UserMembership
- `sessions_used` initialized to 0
- Migration ran successfully: `php artisan migrate`

---

## 📊 API Response Examples

### Successful Initiate Response
```json
{
  "payment_id": 1,
  "esewa_url": "https://rc-epay.esewa.com.np/api/epay/main/v2/form",
  "form_data": {
    "amount": "1500.00",
    "tax_amount": "0.00",
    "total_amount": "1500.00",
    "transaction_uuid": "ZYM-3-1711000800",
    "product_code": "EPAYTEST",
    "product_service_charge": "0",
    "product_delivery_charge": "0",
    "success_url": "http://localhost:3000/esewa/success",
    "failure_url": "http://localhost:3000/esewa/failure",
    "signed_field_names": "total_amount,transaction_uuid,product_code",
    "signature": "xY2kL9m3pQ5tN8aB0cD/eF+gH="
  }
}
```

### Successful Verify Response
```json
{
  "message": "Payment verified and membership activated",
  "payment": {
    "id": 1,
    "user_id": 3,
    "membership_plan_id": 2,
    "amount": "1500.00",
    "payment_method": "esewa",
    "status": "completed",
    "transaction_id": "ZYM-3-1711000800",
    "esewa_ref_id": "ref_12345",
    "notes": "eSewa payment for Premium",
    "payment_date": "2026-03-20T10:30:00.000000Z"
  }
}
```

---

## 🎉 Success Criteria

Payment integration is working when:

✅ Member can browse plans
✅ Can click "Pay with eSewa"
✅ Redirected to eSewa sandbox
✅ Can complete payment with MPIN: 1234
✅ Membership created automatically
✅ Sessions tracked (8/8 available)
✅ Payment visible in history
✅ Admin can see payments in dashboard
✅ Failed payments show error and don't create membership
✅ Can retry payment after failure

---

**Status**: ✅ Complete and Ready for Testing
**Date**: 2026-03-20
**Sandbox Merchant**: EPAYTEST
**Environment**: UAT/Sandbox
