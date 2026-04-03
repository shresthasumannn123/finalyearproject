<?php

namespace App\Http\Controllers;

use App\Models\Payment;
use App\Models\MembershipPlan;
use App\Models\UserMembership;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;

class EsewaController extends Controller
{
    private string $esewaUrl;
    private string $merchantCode;
    private string $secretKey;

    public function __construct()
    {
        // eSewa Sandbox configuration
        $this->esewaUrl = 'https://rc-epay.esewa.com.np/api/epay/main/v2/form';
        $this->merchantCode = env('ESEWA_MERCHANT_CODE', 'EPAYTEST');
        $this->secretKey = env('ESEWA_SECRET_KEY', '8gBm/:&EnhH.1/q');
    }

    /**
     * Initiate eSewa payment - generates the form data for eSewa redirect
     */
    public function initiate(Request $request)
    {
        $validated = $request->validate([
            'membership_plan_id' => 'required|exists:membership_plans,id',
        ]);

        $plan = MembershipPlan::findOrFail($validated['membership_plan_id']);
        $user = $request->user();

        $transactionUuid = 'ZYM-' . $user->id . '-' . time();
        $amount = $plan->price;
        $taxAmount = 0;
        $totalAmount = $amount + $taxAmount;

        // Create pending payment record
        $payment = Payment::create([
            'user_id' => $user->id,
            'membership_plan_id' => $plan->id,
            'amount' => $totalAmount,
            'payment_method' => 'esewa',
            'status' => 'pending',
            'transaction_id' => $transactionUuid,
            'notes' => 'eSewa payment for ' . $plan->name,
            'payment_date' => now(),
        ]);

        // Format amounts to 2 decimal places (MUST be done before HMAC signature!)
        $totalAmountFormatted = number_format($totalAmount, 2, '.', '');
        $amountFormatted = number_format($amount, 2, '.', '');
        $taxAmountFormatted = number_format($taxAmount, 2, '.', '');

        // Generate HMAC signature using formatted values
        $message = "total_amount={$totalAmountFormatted},transaction_uuid={$transactionUuid},product_code={$this->merchantCode}";
        $signature = base64_encode(hash_hmac('sha256', $message, $this->secretKey, true));

        $frontendUrl = env('FRONTEND_URL', 'http://localhost:3000');

        return response()->json([
            'payment_id' => $payment->id,
            'esewa_url' => $this->esewaUrl,
            'form_data' => [
                'amount' => $amountFormatted,
                'tax_amount' => $taxAmountFormatted,
                'total_amount' => $totalAmountFormatted,
                'transaction_uuid' => $transactionUuid,
                'product_code' => $this->merchantCode,
                'product_service_charge' => '0',
                'product_delivery_charge' => '0',
                'success_url' => $frontendUrl . '/esewa/success',
                'failure_url' => $frontendUrl . '/esewa/failure',
                'signed_field_names' => 'total_amount,transaction_uuid,product_code',
                'signature' => $signature,
            ],
        ]);
    }

    /**
     * Verify eSewa payment after redirect back from eSewa
     */
    public function verify(Request $request)
    {
        $validated = $request->validate([
            'data' => 'required|string',
        ]);

        // Decode the base64 response from eSewa
        $decodedData = json_decode(base64_decode($validated['data']), true);

        if (!$decodedData) {
            return response()->json(['message' => 'Invalid payment data'], 400);
        }

        $transactionUuid = $decodedData['transaction_uuid'] ?? null;
        $status = $decodedData['status'] ?? null;
        $totalAmount = $decodedData['total_amount'] ?? null;
        $transactionCode = $decodedData['transaction_code'] ?? null;

        if (!$transactionUuid) {
            return response()->json(['message' => 'Missing transaction UUID'], 400);
        }

        $payment = Payment::where('transaction_id', $transactionUuid)->first();

        if (!$payment) {
            return response()->json(['message' => 'Payment not found'], 404);
        }

        if ($payment->status === 'completed') {
            return response()->json(['message' => 'Payment already verified', 'payment' => $payment]);
        }

        // Verify with eSewa's status check API
        $verifyResponse = Http::get('https://uat.esewa.com.np/api/epay/transaction/status/', [
            'product_code' => $this->merchantCode,
            'total_amount' => $payment->amount,
            'transaction_uuid' => $transactionUuid,
        ]);

        $verifyData = $verifyResponse->json();

        if (isset($verifyData['status']) && strtoupper($verifyData['status']) === 'COMPLETE') {
            $payment->update([
                'status' => 'completed',
                'esewa_ref_id' => $transactionCode ?? ($verifyData['ref_id'] ?? null),
            ]);

            // Activate membership
            $plan = MembershipPlan::find($payment->membership_plan_id);
            if ($plan) {
                // Expire existing active memberships
                UserMembership::where('user_id', $payment->user_id)
                    ->where('status', 'active')
                    ->update(['status' => 'expired']);

                $startDate = now();
                UserMembership::create([
                    'user_id' => $payment->user_id,
                    'membership_plan_id' => $plan->id,
                    'start_date' => $startDate,
                    'end_date' => $startDate->copy()->addDays($plan->duration_days),
                    'status' => 'active',
                    'total_sessions' => $plan->sessions ?? 8,
                    'sessions_used' => 0,
                ]);
            }

            return response()->json([
                'message' => 'Payment verified and membership activated',
                'payment' => $payment->load(['user', 'membership_plan']),
            ]);
        }

        $payment->update(['status' => 'failed']);

        return response()->json(['message' => 'Payment verification failed', 'payment' => $payment], 400);
    }

    /**
     * Mock eSewa payment - for testing without real eSewa sandbox
     */
    public function mockInitiate(Request $request)
    {
        $validated = $request->validate([
            'membership_plan_id' => 'required|exists:membership_plans,id',
        ]);

        $plan = MembershipPlan::findOrFail($validated['membership_plan_id']);
        $user = $request->user();

        $transactionUuid = 'ZYM-MOCK-' . $user->id . '-' . time();
        $amount = $plan->price;
        $totalAmount = $amount;

        // Create pending payment record
        $payment = Payment::create([
            'user_id' => $user->id,
            'membership_plan_id' => $plan->id,
            'amount' => $totalAmount,
            'payment_method' => 'esewa_mock',
            'status' => 'pending',
            'transaction_id' => $transactionUuid,
            'notes' => 'eSewa MOCK payment for ' . $plan->name,
            'payment_date' => now(),
        ]);

        return response()->json([
            'payment_id' => $payment->id,
            'transaction_uuid' => $transactionUuid,
            'amount' => $totalAmount,
            'plan_name' => $plan->name,
            'message' => 'Mock payment initiated. Click button below to complete payment.'
        ]);
    }

    /**
     * Mock payment success - simulates successful payment
     */
    public function mockSuccess(Request $request)
    {
        $validated = $request->validate([
            'transaction_uuid' => 'required|string',
        ]);

        $transactionUuid = $validated['transaction_uuid'];
        $payment = Payment::where('transaction_id', $transactionUuid)->first();

        if (!$payment) {
            return response()->json(['message' => 'Payment not found'], 404);
        }

        if ($payment->status === 'completed') {
            return response()->json(['message' => 'Payment already verified']);
        }

        // Update payment status
        $payment->update([
            'status' => 'completed',
            'esewa_ref_id' => 'MOCK-' . time(),
        ]);

        // Activate membership
        $plan = MembershipPlan::find($payment->membership_plan_id);
        if ($plan) {
            // Expire existing active memberships
            UserMembership::where('user_id', $payment->user_id)
                ->where('status', 'active')
                ->update(['status' => 'expired']);

            $startDate = now();
            UserMembership::create([
                'user_id' => $payment->user_id,
                'membership_plan_id' => $plan->id,
                'start_date' => $startDate,
                'end_date' => $startDate->copy()->addDays($plan->duration_days),
                'status' => 'active',
                'total_sessions' => $plan->sessions ?? 8,
                'sessions_used' => 0,
            ]);
        }

        return response()->json([
            'message' => 'Mock payment verified and membership activated',
            'payment' => $payment->load(['user', 'membership_plan']),
        ]);
    }

    /**
     * Mock payment failure - simulates failed payment
     */
    public function mockFailure(Request $request)
    {
        $validated = $request->validate([
            'transaction_uuid' => 'required|string',
        ]);

        $transactionUuid = $validated['transaction_uuid'];
        Payment::where('transaction_id', $transactionUuid)
            ->where('status', 'pending')
            ->update(['status' => 'failed']);

        return response()->json(['message' => 'Mock payment failed']);
    }
}
