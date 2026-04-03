# eSewa Sandbox Payment Testing - Quick Reference

## 🎯 Quick Test Flow (2 minutes)

### Prerequisites
- Frontend running on `http://localhost:3000`
- Backend API running on `http://localhost:8000`
- Logged in as a Member

### Quick Test Steps

```
1. Navigate to: Dashboard → 🎫 Plans
2. Click: "💚 Pay with eSewa" on any plan
3. eSewa Page Appears - Enter:
   - MPIN: 1234
   - Transaction MPIN: 1234
   - OTP: 123456 (or any 6 digits)
4. Click: "Pay Now"
5. ✅ See Success Page → Membership Activated
```

---

## 💳 Test Credentials

| Scenario | MPIN | Tran MPIN | OTP | Result |
|----------|------|-----------|-----|--------|
| Success | 1234 | 1234 | Any 6-digit | ✅ Payment Complete |
| Failure | 5678 | 5678 | Any 6-digit | ❌ Payment Failed |

---

## 🔄 What Happens After Payment

### ✅ Successful Payment (MPIN: 1234)
```
1. Browser: Redirects to /esewa/success?data=...
2. Backend: Verifies with eSewa API
3. Database:
   - Payment status → "completed"
   - Payment id → Stored in database
4. Member Gets:
   - Active Membership for plan duration
   - Total Sessions = Plan's session count (e.g., 8)
   - Sessions Used = 0
4. Frontend: Shows "✅ Payment Successful!"
5. Next: Member can check-in and use sessions
```

### ❌ Failed Payment (MPIN: 5678)
```
1. Browser: Redirects to /esewa/failure
2. Backend: Updates payment status → "failed"
3. Database: No membership created
4. Frontend: Shows "❌ Verification Failed"
5. Next: Member can retry and select different plan
```

---

## 📊 Payment Status Flow

```
┌─────────────────────────────────────────────────────────┐
│  Member clicks "💚 Pay with eSewa"                      │
└────────────────────┬────────────────────────────────────┘
                     │
                     ▼
        ┌────────────────────────────┐
        │ Payment created: PENDING   │
        │ - transaction_uuid         │
        │ - amount from plan         │
        └────────┬───────────────────┘
                 │
                 ▼
    ┌────────────────────────────────┐
    │ eSewa Form submitted           │
    │ (with HMAC signature)          │
    └────────┬───────────────────────┘
             │
             ▼ (User in eSewa gateway)
        ┌────────────────────┐
        │ eSewa Payment Page │
        │ MPIN: 1234 or 5678 │
        │ Transaction MPIN   │
        │ OTP                │
        └────┬───────────┬───┘
    ✅ Success │         │ ❌ Failure
             │         │
        ┌────▼─────┐  ┌─▼──────────┐
        │ Success  │  │ Failure    │
        │ Page     │  │ Page       │
        └────┬─────┘  └─┬──────────┘
             │         │
             ▼         ▼
        ┌────────────────────────────────┐
        │ Backend Verify Payment API     │
        │ (/api/esewa/verify)            │
        └────┬───────────────────────────┘
             │
             ▼
    ┌──────────────────────────┐
    │ Query eSewa Status API   │
    │ Confirm transaction_uuid │
    └────┬────────────────┬───┘
   ✅ COMPLETE   ❌ NOT FOUND
         │           │
         ▼           ▼
    ┌─────────┐  ┌─────────┐
    │ SUCCESS │  │ FAILED  │
    │ UPDATE  │  │ UPDATE  │
    │ Payment │  │ Payment │
    │ Status  │  │ Status  │
    └────┬────┘  └────┬────┘
         │            │
         ▼            ▼
    Create          No
    Membership      Membership
    (Active)       Created
    Set Sessions:
    - total: 8
    - used: 0
```

---

## 📱 Member Session Usage

After successful payment, member has:

```
Membership Plan: Premium (30 days)
├─ Status: ACTIVE ✅
├─ Duration: 2026-03-20 to 2026-04-19
├─ Total Sessions: 8
├─ Sessions Used: 0
├─ Sessions Remaining: 8 ✅
└─
  Check-in Process:
  1. Member: Click Check-in
  2. Backend: Deduct 1 session
  3. After Check-in:
     ├─ Sessions Used: 1
     ├─ Sessions Remaining: 7
     └─ Last Check-in: 2026-03-20 10:30:00
```

---

## 🔗 API Endpoints Reference

### 1️⃣ Initiate Payment
```php
POST /api/esewa/initiate
Headers:
  Authorization: Bearer {token}
  Content-Type: application/json

Payload:
{
  "membership_plan_id": 2
}

Returns:
{
  "payment_id": 5,
  "esewa_url": "https://rc-epay.esewa.com.np/...",
  "form_data": {
    "amount": "1500.00",
    "total_amount": "1500.00",
    "transaction_uuid": "ZYM-3-1234567890",
    "product_code": "EPAYTEST",
    "signature": "..." (HMAC-SHA256)
  }
}
```

### 2️⃣ Verify Payment
```php
POST /api/esewa/verify
Headers:
  Authorization: Bearer {token}
  Content-Type: application/json

Payload:
{
  "data": "{base64_encoded_response_from_esewa}"
}

Returns (Success):
{
  "message": "Payment verified and membership activated",
  "payment": {
    "id": 5,
    "status": "completed",
    "amount": "1500.00",
    "transaction_id": "ZYM-3-1234567890"
  }
}
```

---

## 🛒 Member Payment Flow in UI

```
Dashboard → Choose Tab
    │
    ├─ 💳 Payments: See all past payments
    │   └─ Shows: Date, Amount, Status, Transaction ID
    │
    ├─ 🎫 Plans: Browse and purchase
    │   └─ Shows: Plan name, price, duration
    │       └─ Button: "💚 Pay with eSewa"
    │           └─ Redirects to eSewa
    │
    ├─ 👤 Membership: Check active membership
    │   └─ Shows: Plan, Status, End Date
    │       └─ Sessions: X/8 used
    │
    └─ 📋 Attendance: Check-in and sessions
        └─ Shows: Today's workout, sessions deducted
```

---

## ⚠️ Common Issues & Fixes

| Issue | Cause | Fix |
|-------|-------|-----|
| "No payment data" | eSewa callback URL wrong | Check FRONTEND_URL in .env |
| "Invalid HMAC" | Secret key mismatch | Verify ESEWA_SECRET_KEY in .env |
| Payment stuck pending | Verify never called | Check browser console for errors |
| Membership not created | Session count missing | Fixed - session fields now populated |
| Sessions not tracked | total_sessions = NULL | Fixed - set from plan.sessions on payment |

---

## 🧪 Sandbox API Endpoints

```
eSewa Client: https://rc-epay.esewa.com.np/api/epay/main/v2/form
eSewa Verify: https://uat.esewa.com.np/api/epay/transaction/status/
```

---

## 📋 Summary

✅ **Fully Configured**
- eSewa Sandbox (EPAYTEST) ready
- Payment initiation working
- Session tracking fixed (total_sessions + sessions_used)
- Payment verification with eSewa API
- Automatic membership creation
- Member UI integration complete

**Status**: Ready for Testing ✅
**Test Date**: 2026-03-20
**Last Updated**: 2026-03-20
