<?php

namespace App\Http\Controllers;

use App\Models\MembershipPlan;
use App\Models\Payment;
use App\Models\UserMembership;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;

class KhaltiController extends Controller
{
    private string $baseUrl;
    private string $secretKey;

    public function __construct()
    {
        $this->baseUrl = rtrim(config('services.khalti.base_url', 'https://dev.khalti.com'), '/');
        $this->secretKey = config('services.khalti.secret_key', '');
    }

    public function initiate(Request $request)
    {
        $validated = $request->validate([
            'membership_plan_id' => 'required|exists:membership_plans,id',
        ]);

        $user = $request->user();
        $activeMembership = UserMembership::getActiveForUser($user->id);

        if ($activeMembership) {
            return response()->json([
                'message' => 'You already have an active membership. Renewal is available only after the current membership ends.',
                'error' => 'ACTIVE_MEMBERSHIP_EXISTS',
                'membership' => $activeMembership,
            ], 409);
        }

        if (empty($this->secretKey)) {
            return response()->json(['message' => 'Khalti secret key is not configured'], 500);
        }

        $plan = MembershipPlan::findOrFail($validated['membership_plan_id']);
        $frontendUrl = env('FRONTEND_URL', 'http://localhost:3000');

        $purchaseOrderId = 'ZYM-KH-' . $user->id . '-' . time();
        $amountPaisa = (int) round(((float) $plan->price) * 100);

        $payment = Payment::create([
            'user_id' => $user->id,
            'membership_plan_id' => $plan->id,
            'amount' => (float) $plan->price,
            'payment_method' => 'khalti',
            'status' => 'pending',
            'transaction_id' => $purchaseOrderId,
            'notes' => 'Khalti payment for ' . $plan->name,
            'payment_date' => now(),
        ]);

        $payload = [
            'return_url' => $frontendUrl . '/khalti/success',
            'website_url' => $frontendUrl,
            'amount' => $amountPaisa,
            'purchase_order_id' => $purchaseOrderId,
            'purchase_order_name' => $plan->name,
            'customer_info' => [
                'name' => trim(($user->first_name ?? '') . ' ' . ($user->last_name ?? '')),
                'email' => $user->email,
                'phone' => $user->phone ?: '9800000000',
            ],
        ];

        $response = Http::withHeaders([
            'Authorization' => 'Key ' . $this->secretKey,
            'Content-Type' => 'application/json',
        ])->post($this->baseUrl . '/api/v2/epayment/initiate/', $payload);

        if (!$response->successful()) {
            $payment->update(['status' => 'failed']);
            return response()->json([
                'message' => 'Failed to initiate Khalti payment',
                'error' => $response->json(),
            ], 400);
        }

        $data = $response->json();
        $pidx = $data['pidx'] ?? null;

        if ($pidx) {
            // Reusing this column as external gateway reference.
            $payment->update(['esewa_ref_id' => $pidx]);
        }

        return response()->json([
            'message' => 'Khalti payment initiated',
            'payment_id' => $payment->id,
            'payment_url' => $data['payment_url'] ?? null,
            'pidx' => $pidx,
        ]);
    }

    public function verify(Request $request)
    {
        $validated = $request->validate([
            'pidx' => 'required|string',
        ]);

        if (empty($this->secretKey)) {
            return response()->json(['message' => 'Khalti secret key is not configured'], 500);
        }

        $payment = Payment::where('esewa_ref_id', $validated['pidx'])
            ->where('payment_method', 'khalti')
            ->first();

        if (!$payment) {
            return response()->json(['message' => 'Payment not found'], 404);
        }

        if ($payment->status === 'completed') {
            return response()->json([
                'message' => 'Payment already verified',
                'payment' => $payment->load(['user', 'membership_plan']),
            ]);
        }

        $response = Http::withHeaders([
            'Authorization' => 'Key ' . $this->secretKey,
            'Content-Type' => 'application/json',
        ])->post($this->baseUrl . '/api/v2/epayment/lookup/', [
            'pidx' => $validated['pidx'],
        ]);

        if (!$response->successful()) {
            return response()->json([
                'message' => 'Failed to verify Khalti payment',
                'error' => $response->json(),
            ], 400);
        }

        $lookup = $response->json();
        $status = strtolower($lookup['status'] ?? '');

        if ($status === 'completed') {
            $payment->update([
                'status' => 'completed',
                'notes' => trim(($payment->notes ?? '') . ' | Khalti txn: ' . ($lookup['transaction_id'] ?? 'N/A')),
            ]);

            $this->activateMembership($payment);

            return response()->json([
                'message' => 'Khalti payment verified and membership activated',
                'payment' => $payment->load(['user', 'membership_plan']),
            ]);
        }

        if (in_array($status, ['expired', 'user canceled'], true)) {
            $payment->update(['status' => 'failed']);
        }

        return response()->json([
            'message' => 'Khalti payment not completed',
            'status' => $lookup['status'] ?? null,
        ], 400);
    }

    private function activateMembership(Payment $payment): void
    {
        if (UserMembership::getActiveForUser($payment->user_id)) {
            return;
        }

        $plan = MembershipPlan::find($payment->membership_plan_id);
        if (!$plan) {
            return;
        }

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
}
