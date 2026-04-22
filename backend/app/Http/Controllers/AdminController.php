<?php

namespace App\Http\Controllers;

use App\Models\User;
use App\Models\MembershipPlan;
use App\Models\UserMembership;
use App\Models\Payment;
use App\Models\Attendance;
use App\Models\Progress;
use App\Models\WorkoutPlan;
use App\Models\WorkoutPlanDay;
use App\Models\Exercise;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;

class AdminController extends Controller
{
    // ─── MEMBER MANAGEMENT ───────────────────────────────────

    public function getMembers(Request $request)
    {
        $members = User::where('role', 'member')
            ->with(['memberships.plan', 'trainer'])
            ->get();
        return response()->json($members);
    }

    public function addMember(Request $request)
    {
        $validated = $request->validate([
            'first_name' => 'required|string|max:255',
            'last_name' => 'required|string|max:255',
            'email' => 'required|string|email|max:255|unique:users',
            'phone' => 'nullable|string|max:20',
            'password' => 'required|string|min:6',
        ]);

        $user = User::create([
            'first_name' => $validated['first_name'],
            'last_name' => $validated['last_name'],
            'name' => $validated['first_name'] . ' ' . $validated['last_name'],
            'email' => $validated['email'],
            'phone' => $validated['phone'] ?? null,
            'password' => Hash::make($validated['password']),
            'role' => 'member',
        ]);

        return response()->json(['message' => 'Member added successfully', 'user' => $user], 201);
    }

    public function updateMember(Request $request, $id)
    {
        $user = User::findOrFail($id);

        $validated = $request->validate([
            'first_name' => 'sometimes|string|max:255',
            'last_name' => 'sometimes|string|max:255',
            'email' => 'sometimes|string|email|max:255|unique:users,email,' . $id,
            'phone' => 'sometimes|nullable|string|max:20',
        ]);

        if (isset($validated['first_name']) || isset($validated['last_name'])) {
            $validated['name'] = ($validated['first_name'] ?? $user->first_name) . ' ' . ($validated['last_name'] ?? $user->last_name);
        }

        $user->update($validated);
        return response()->json(['message' => 'Member updated successfully', 'user' => $user]);
    }

    public function deleteMember($id)
    {
        $user = User::findOrFail($id);
        if ($user->role !== 'member') {
            return response()->json(['message' => 'Only members can be deleted from this endpoint'], 403);
        }
        $user->delete();
        return response()->json(['message' => 'Member deleted successfully']);
    }

    // ─── TRAINER MANAGEMENT ──────────────────────────────────

    public function getTrainers()
    {
        $trainers = User::where('role', 'trainer')->get();
        return response()->json($trainers);
    }

    public function addTrainer(Request $request)
    {
        $validated = $request->validate([
            'first_name' => 'required|string|max:255',
            'last_name' => 'required|string|max:255',
            'email' => 'required|string|email|max:255|unique:users',
            'phone' => 'nullable|string|max:20',
            'specialization' => 'nullable|string|max:255',
            'password' => 'required|string|min:6',
            'profile_photo_url' => 'nullable|string|max:2048',
            'image' => 'nullable|image|max:2048',
        ]);

        if ($request->hasFile('image')) {
            $path = $request->file('image')->store('trainers', 'public');
            $validated['profile_photo_url'] = $path;
        }

        $trainer = User::create([
            'first_name' => $validated['first_name'],
            'last_name' => $validated['last_name'],
            'name' => $validated['first_name'] . ' ' . $validated['last_name'],
            'email' => $validated['email'],
            'phone' => $validated['phone'] ?? null,
            'specialization' => $validated['specialization'] ?? null,
            'password' => Hash::make($validated['password']),
            'role' => 'trainer',
            'profile_photo_url' => $validated['profile_photo_url'] ?? null,
        ]);

        return response()->json(['message' => 'Trainer added successfully', 'trainer' => $trainer], 201);
    }

    public function updateTrainer(Request $request, $id)
    {
        $trainer = User::where('role', 'trainer')->findOrFail($id);

        $validated = $request->validate([
            'first_name' => 'sometimes|string|max:255',
            'last_name' => 'sometimes|string|max:255',
            'email' => 'sometimes|string|email|max:255|unique:users,email,' . $id,
            'phone' => 'sometimes|nullable|string|max:20',
            'specialization' => 'sometimes|nullable|string|max:255',
            'profile_photo_url' => 'sometimes|nullable|string|max:2048',
            'image' => 'sometimes|nullable|image|max:2048',
        ]);

        if ($request->hasFile('image')) {
            // Delete previous image if stored locally
            if ($trainer->profile_photo_url && \Illuminate\Support\Facades\Storage::disk('public')->exists($trainer->profile_photo_url)) {
                \Illuminate\Support\Facades\Storage::disk('public')->delete($trainer->profile_photo_url);
            }

            $path = $request->file('image')->store('trainers', 'public');
            $validated['profile_photo_url'] = $path;
        }

        if (isset($validated['first_name']) || isset($validated['last_name'])) {
            $validated['name'] = ($validated['first_name'] ?? $trainer->first_name) . ' ' . ($validated['last_name'] ?? $trainer->last_name);
        }

        $trainer->update($validated);
        return response()->json(['message' => 'Trainer updated successfully', 'trainer' => $trainer]);
    }

    public function deleteTrainer($id)
    {
        $trainer = User::where('role', 'trainer')->findOrFail($id);
        $trainer->delete();
        return response()->json(['message' => 'Trainer deleted successfully']);
    }

    // ─── MEMBERSHIP PLAN MANAGEMENT ─────────────────────────

    public function getPlans()
    {
        $plans = MembershipPlan::all();
        return response()->json($plans);
    }

    public function createPlan(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'description' => 'nullable|string',
            'price' => 'required|numeric|min:0',
            'duration_days' => 'required|integer|min:1',
        ]);

        $plan = MembershipPlan::create($validated);
        return response()->json(['message' => 'Plan created successfully', 'plan' => $plan], 201);
    }

    public function updatePlan(Request $request, $id)
    {
        $plan = MembershipPlan::findOrFail($id);

        $validated = $request->validate([
            'name' => 'sometimes|string|max:255',
            'description' => 'sometimes|nullable|string',
            'price' => 'sometimes|numeric|min:0',
            'duration_days' => 'sometimes|integer|min:1',
        ]);

        $plan->update($validated);
        return response()->json(['message' => 'Plan updated successfully', 'plan' => $plan]);
    }

    public function deletePlan($id)
    {
        $plan = MembershipPlan::findOrFail($id);
        $plan->delete();
        return response()->json(['message' => 'Plan deleted successfully']);
    }

    public function assignMembership(Request $request)
    {
        $validated = $request->validate([
            'user_id' => 'required|exists:users,id',
            'membership_plan_id' => 'required|exists:membership_plans,id',
            'trainer_id' => 'required|exists:users,id',
        ]);

        // Verify trainer exists and has trainer role
        $trainer = User::where('id', $validated['trainer_id'])
            ->where('role', 'trainer')
            ->first();

        if (!$trainer) {
            return response()->json(['message' => 'Invalid trainer or trainer not found'], 400);
        }

        // Check if trainer has reached max clients
        $assignedClientCount = User::where('trainer_id', $trainer->id)
            ->where('role', 'member')
            ->count();

        if ($assignedClientCount >= $trainer->max_clients) {
            return response()->json([
                'message' => 'Trainer has reached maximum client limit',
                'max_clients' => $trainer->max_clients,
                'current_clients' => $assignedClientCount
            ], 400);
        }

        $plan = MembershipPlan::findOrFail($validated['membership_plan_id']);
        $user = User::findOrFail($validated['user_id']);

        // Expire any active membership
        UserMembership::where('user_id', $validated['user_id'])
            ->where('status', 'active')
            ->update(['status' => 'expired']);

        // Assign trainer to user
        $user->update(['trainer_id' => $validated['trainer_id']]);

        $startDate = now();
        $membership = UserMembership::create([
            'user_id' => $validated['user_id'],
            'membership_plan_id' => $plan->id,
            'start_date' => $startDate,
            'end_date' => $startDate->copy()->addDays($plan->duration_days),
            'status' => 'active',
            'total_sessions' => $plan->sessions ?? 8,
            'sessions_used' => 0,
        ]);

        return response()->json([
            'message' => 'Membership assigned successfully and trainer assigned to member',
            'membership' => $membership->load('plan'),
            'trainer' => $trainer,
        ], 201);
    }

    // ─── ATTENDANCE MANAGEMENT ───────────────────────────────

    public function getAllAttendance(Request $request)
    {
        $query = Attendance::with('user');

        if ($request->has('date')) {
            $query->whereDate('attendance_date', $request->date);
        }
        if ($request->has('user_id')) {
            $query->where('user_id', $request->user_id);
        }

        $attendance = $query->latest('attendance_date')->get();
        return response()->json($attendance);
    }

    public function markAttendance(Request $request)
    {
        $validated = $request->validate([
            'user_id' => 'required|exists:users,id',
            'attendance_date' => 'required|date',
            'status' => 'required|in:present,absent',
        ]);

        // Get user with trainer info
        $user = User::findOrFail($validated['user_id']);

        // Check if user has active membership
        $activeMembership = UserMembership::where('user_id', $validated['user_id'])
            ->where('status', 'active')
            ->where('end_date', '>=', now())
            ->first();

        if (!$activeMembership) {
            return response()->json([
                'message' => 'User must have an active membership to record attendance',
                'error' => 'no_active_membership'
            ], 403);
        }

        // Check sessions availability
        if (!$activeMembership->isActive()) {
            return response()->json([
                'message' => 'User membership is no longer valid (sessions exhausted or expired)',
                'error' => 'membership_invalid',
                'sessions_remaining' => $activeMembership->getSessionsRemaining()
            ], 403);
        }

        // Record attendance
        $attendance = Attendance::updateOrCreate(
            [
                'user_id' => $validated['user_id'],
                'attendance_date' => $validated['attendance_date'],
            ],
            [
                'check_in_time' => $validated['status'] === 'present' ? now() : null,
                'status' => $validated['status'],
            ]
        );

        // Deduct session if present
        if ($validated['status'] === 'present') {
            $activeMembership->deductSession();

            // Check if sessions are low and send notification
            if ($activeMembership->isSessionsLow()) {
                // You can emit an event here for notifications
                // event(new LowSessionsWarning($user));
            }

            // Check if auto-expired
            if ($activeMembership->status === 'expired') {
                // event(new MembershipExpired($user, $activeMembership));
            }
        }

        return response()->json([
            'message' => 'Attendance recorded',
            'attendance' => $attendance,
            'membership' => [
                'sessions_remaining' => $activeMembership->getSessionsRemaining(),
                'is_low' => $activeMembership->isSessionsLow(),
                'status' => $activeMembership->status,
            ]
        ]);
    }

    // ─── WORKOUT PLAN MANAGEMENT ───────────────────────────

    public function getWorkoutPlans(Request $request)
    {
        $query = WorkoutPlan::with(['member', 'trainer', 'days.exercises']);

        if ($request->filled('member_id')) {
            $query->where('member_id', $request->member_id);
        }

        if ($request->filled('trainer_id')) {
            $query->where('trainer_id', $request->trainer_id);
        }

        if ($request->filled('status')) {
            $query->where('status', $request->status);
        }

        if ($request->has('is_active')) {
            $query->where('is_active', filter_var($request->is_active, FILTER_VALIDATE_BOOLEAN));
        }

        $plans = $query->latest('created_at')->get();

        return response()->json($plans);
    }

    public function createWorkoutPlan(Request $request)
    {
        $validated = $request->validate([
            'member_id' => 'required|exists:users,id',
            'trainer_id' => 'nullable|exists:users,id',
            'title' => 'required|string|max:255',
            'frequency' => 'required|in:once,weekly,daily',
            'active_days' => 'required|array|min:1',
            'active_days.*' => 'string',
            'plan_start_date' => 'required|date',
            'plan_end_date' => 'nullable|date|after:plan_start_date',
            'status' => 'nullable|in:pending,completed,skipped',
            'is_active' => 'nullable|boolean',
            'days' => 'required|array|min:1',
            'days.*.day_name' => 'required|string',
            'days.*.exercises' => 'required|array|min:1',
            'days.*.exercises.*.exercise_name' => 'required|string',
            'days.*.exercises.*.sets' => 'required|integer|min:1',
            'days.*.exercises.*.reps' => 'required|integer|min:1',
            'days.*.exercises.*.weight_kg' => 'nullable|numeric',
        ]);

        $member = User::where('id', $validated['member_id'])
            ->where('role', 'member')
            ->first();

        if (!$member) {
            return response()->json(['message' => 'Selected user is not a member'], 422);
        }

        $trainerId = $validated['trainer_id'] ?? $member->trainer_id;
        if (!$trainerId) {
            return response()->json(['message' => 'Member has no assigned trainer. Provide trainer_id.'], 422);
        }

        $trainer = User::where('id', $trainerId)
            ->where('role', 'trainer')
            ->first();

        if (!$trainer) {
            return response()->json(['message' => 'Invalid trainer_id'], 422);
        }

        $activeMembership = UserMembership::where('user_id', $member->id)
            ->where('status', 'active')
            ->first();

        if (!$activeMembership || !$activeMembership->isActive()) {
            return response()->json([
                'message' => 'Member must have an active membership to create a workout plan',
            ], 403);
        }

        $plan = WorkoutPlan::create([
            'trainer_id' => $trainer->id,
            'member_id' => $member->id,
            'title' => $validated['title'],
            'frequency' => $validated['frequency'],
            'active_days' => $validated['active_days'],
            'plan_start_date' => $validated['plan_start_date'],
            'plan_end_date' => $validated['plan_end_date'] ?? null,
            'is_active' => $validated['is_active'] ?? true,
            'status' => $validated['status'] ?? 'pending',
        ]);

        foreach ($validated['days'] as $dayIndex => $dayData) {
            $day = WorkoutPlanDay::create([
                'workout_plan_id' => $plan->id,
                'day_name' => $dayData['day_name'],
                'day_order' => $dayIndex + 1,
            ]);

            foreach ($dayData['exercises'] as $exerciseIndex => $exerciseData) {
                Exercise::create([
                    'workout_plan_day_id' => $day->id,
                    'exercise_name' => $exerciseData['exercise_name'],
                    'sets' => $exerciseData['sets'],
                    'reps' => $exerciseData['reps'],
                    'weight_kg' => $exerciseData['weight_kg'] ?? null,
                    'order' => $exerciseIndex + 1,
                ]);
            }
        }

        return response()->json([
            'message' => 'Workout plan created successfully',
            'workout_plan' => $plan->load(['member', 'trainer', 'days.exercises']),
        ], 201);
    }

    public function updateWorkoutPlan(Request $request, $id)
    {
        $plan = WorkoutPlan::findOrFail($id);

        $validated = $request->validate([
            'trainer_id' => 'sometimes|exists:users,id',
            'member_id' => 'sometimes|exists:users,id',
            'title' => 'sometimes|string|max:255',
            'status' => 'sometimes|in:pending,completed,skipped',
            'frequency' => 'sometimes|in:once,weekly,daily',
            'active_days' => 'sometimes|array|min:1',
            'active_days.*' => 'string',
            'plan_start_date' => 'sometimes|date',
            'plan_end_date' => 'sometimes|nullable|date|after:plan_start_date',
            'is_active' => 'sometimes|boolean',
        ]);

        if (isset($validated['trainer_id'])) {
            $trainer = User::where('id', $validated['trainer_id'])
                ->where('role', 'trainer')
                ->first();

            if (!$trainer) {
                return response()->json(['message' => 'Invalid trainer_id'], 422);
            }
        }

        if (isset($validated['member_id'])) {
            $member = User::where('id', $validated['member_id'])
                ->where('role', 'member')
                ->first();

            if (!$member) {
                return response()->json(['message' => 'Invalid member_id'], 422);
            }
        }

        $plan->update($validated);

        return response()->json([
            'message' => 'Workout plan updated',
            'workout_plan' => $plan->fresh()->load(['member', 'trainer', 'days.exercises']),
        ]);
    }

    public function deleteWorkoutPlan($id)
    {
        $plan = WorkoutPlan::findOrFail($id);
        $plan->delete();

        return response()->json(['message' => 'Workout plan deleted']);
    }

    // ─── PROGRESS MANAGEMENT ───────────────────────────────

    public function getProgress(Request $request)
    {
        $query = Progress::with(['member', 'trainer']);

        if ($request->filled('member_id')) {
            $query->where('member_id', $request->member_id);
        }

        if ($request->filled('trainer_id')) {
            $query->where('trainer_id', $request->trainer_id);
        }

        if ($request->filled('start_date')) {
            $query->whereDate('date', '>=', $request->start_date);
        }

        if ($request->filled('end_date')) {
            $query->whereDate('date', '<=', $request->end_date);
        }

        $progress = $query->latest('date')->get();

        return response()->json($progress);
    }

    public function addProgress(Request $request)
    {
        $validated = $request->validate([
            'member_id' => 'required|exists:users,id',
            'trainer_id' => 'nullable|exists:users,id',
            'date' => 'required|date',
            'weight' => 'nullable|numeric|min:0|max:500',
            'bmi' => 'nullable|numeric|min:0|max:100',
            'body_fat' => 'nullable|numeric|min:0|max:100',
            'notes' => 'nullable|string',
        ]);

        $member = User::where('id', $validated['member_id'])
            ->where('role', 'member')
            ->first();

        if (!$member) {
            return response()->json(['message' => 'Selected user is not a member'], 422);
        }

        $trainerId = $validated['trainer_id'] ?? $member->trainer_id;

        if ($trainerId) {
            $trainer = User::where('id', $trainerId)
                ->where('role', 'trainer')
                ->first();

            if (!$trainer) {
                return response()->json(['message' => 'Invalid trainer_id'], 422);
            }
        }

        $progress = Progress::create([
            'member_id' => $member->id,
            'trainer_id' => $trainerId,
            'date' => $validated['date'],
            'weight' => $validated['weight'] ?? null,
            'bmi' => $validated['bmi'] ?? null,
            'body_fat' => $validated['body_fat'] ?? null,
            'notes' => $validated['notes'] ?? null,
        ]);

        return response()->json([
            'message' => 'Progress recorded',
            'progress' => $progress->load(['member', 'trainer']),
        ], 201);
    }

    public function updateProgress(Request $request, $id)
    {
        $progress = Progress::findOrFail($id);

        $validated = $request->validate([
            'trainer_id' => 'sometimes|nullable|exists:users,id',
            'date' => 'sometimes|date',
            'weight' => 'sometimes|nullable|numeric|min:0|max:500',
            'bmi' => 'sometimes|nullable|numeric|min:0|max:100',
            'body_fat' => 'sometimes|nullable|numeric|min:0|max:100',
            'notes' => 'sometimes|nullable|string',
        ]);

        if (array_key_exists('trainer_id', $validated) && $validated['trainer_id']) {
            $trainer = User::where('id', $validated['trainer_id'])
                ->where('role', 'trainer')
                ->first();

            if (!$trainer) {
                return response()->json(['message' => 'Invalid trainer_id'], 422);
            }
        }

        $progress->update($validated);

        return response()->json([
            'message' => 'Progress updated',
            'progress' => $progress->fresh()->load(['member', 'trainer']),
        ]);
    }

    public function deleteProgress($id)
    {
        $progress = Progress::findOrFail($id);
        $progress->delete();

        return response()->json(['message' => 'Progress deleted']);
    }

    // ─── PAYMENT MANAGEMENT ─────────────────────────────────

    public function getPayments()
    {
        $payments = Payment::with(['user', 'membership_plan'])->latest('payment_date')->get();
        return response()->json($payments);
    }

    public function createPayment(Request $request)
    {
        $validated = $request->validate([
            'user_id' => 'required|exists:users,id',
            'membership_plan_id' => 'nullable|exists:membership_plans,id',
            'amount' => 'required|numeric|min:0',
            'payment_method' => 'required|in:cash,card,bank_transfer,upi,khalti',
            'status' => 'sometimes|in:pending,completed,failed,refunded',
            'notes' => 'nullable|string',
        ]);

        $payment = Payment::create([
            'user_id' => $validated['user_id'],
            'membership_plan_id' => $validated['membership_plan_id'] ?? null,
            'amount' => $validated['amount'],
            'payment_method' => $validated['payment_method'],
            'status' => $validated['status'] ?? 'completed',
            'transaction_id' => 'TXN-' . strtoupper(uniqid()),
            'notes' => $validated['notes'] ?? null,
            'payment_date' => now(),
        ]);

        return response()->json([
            'message' => 'Payment recorded successfully',
            'payment' => $payment->load(['user', 'membership_plan']),
        ], 201);
    }

    // ─── REPORTS ─────────────────────────────────────────────

    public function getMemberReport()
    {
        $totalMembers = User::where('role', 'member')->count();
        $activeMembers = UserMembership::where('status', 'active')
            ->where('end_date', '>=', now())
            ->distinct('user_id')
            ->count('user_id');
        $expiredMembers = $totalMembers - $activeMembers;

        $recentMembers = User::where('role', 'member')
            ->latest()
            ->take(10)
            ->get(['id', 'first_name', 'last_name', 'email', 'phone', 'created_at']);

        return response()->json([
            'total_members' => $totalMembers,
            'active_members' => $activeMembers,
            'expired_members' => $expiredMembers,
            'recent_members' => $recentMembers,
        ]);
    }

    public function getAttendanceReport(Request $request)
    {
        $startDate = $request->get('start_date', now()->startOfMonth()->toDateString());
        $endDate = $request->get('end_date', now()->toDateString());

        $totalRecords = Attendance::whereBetween('attendance_date', [$startDate, $endDate])->count();
        $presentCount = Attendance::whereBetween('attendance_date', [$startDate, $endDate])
            ->where('status', 'present')->count();

        $dailyAttendance = Attendance::whereBetween('attendance_date', [$startDate, $endDate])
            ->where('status', 'present')
            ->selectRaw('attendance_date, COUNT(*) as count')
            ->groupBy('attendance_date')
            ->orderBy('attendance_date')
            ->get();

        return response()->json([
            'start_date' => $startDate,
            'end_date' => $endDate,
            'total_records' => $totalRecords,
            'present_count' => $presentCount,
            'daily_attendance' => $dailyAttendance,
        ]);
    }

    public function getPaymentReport(Request $request)
    {
        $startDate = $request->get('start_date', now()->startOfMonth()->toDateString());
        $endDate = $request->get('end_date', now()->toDateString());

        $totalRevenue = Payment::where('status', 'completed')
            ->whereBetween('payment_date', [$startDate, $endDate])
            ->sum('amount');

        $paymentsByMethod = Payment::where('status', 'completed')
            ->whereBetween('payment_date', [$startDate, $endDate])
            ->selectRaw('payment_method, COUNT(*) as count, SUM(amount) as total')
            ->groupBy('payment_method')
            ->get();

        $monthlyRevenue = Payment::where('status', 'completed')
            ->selectRaw('DATE_FORMAT(payment_date, "%Y-%m") as month, SUM(amount) as total')
            ->groupBy('month')
            ->orderBy('month', 'desc')
            ->take(12)
            ->get();

        $recentPayments = Payment::with(['user', 'membership_plan'])
            ->where('status', 'completed')
            ->latest('payment_date')
            ->take(10)
            ->get();

        return response()->json([
            'start_date' => $startDate,
            'end_date' => $endDate,
            'total_revenue' => $totalRevenue,
            'payments_by_method' => $paymentsByMethod,
            'monthly_revenue' => $monthlyRevenue,
            'recent_payments' => $recentPayments,
        ]);
    }

    public function getDashboardStats()
    {
        $totalMembers = User::where('role', 'member')->count();
        $totalTrainers = User::where('role', 'trainer')->count();
        $activeMemberships = UserMembership::where('status', 'active')
            ->where('end_date', '>=', now())
            ->count();
        $totalRevenue = Payment::where('status', 'completed')->sum('amount');
        $todayAttendance = Attendance::whereDate('attendance_date', now())
            ->where('status', 'present')
            ->count();
        $monthRevenue = Payment::where('status', 'completed')
            ->whereMonth('payment_date', now()->month)
            ->whereYear('payment_date', now()->year)
            ->sum('amount');

        return response()->json([
            'total_members' => $totalMembers,
            'total_trainers' => $totalTrainers,
            'active_memberships' => $activeMemberships,
            'total_revenue' => $totalRevenue,
            'today_attendance' => $todayAttendance,
            'month_revenue' => $monthRevenue,
        ]);
    }

    // ─── ASSIGN TRAINER TO MEMBER ────────────────────────────

    public function assignTrainer(Request $request)
    {
        $validated = $request->validate([
            'member_id' => 'required|exists:users,id',
            'trainer_id' => 'required|exists:users,id',
        ]);

        $member = User::where('role', 'member')->findOrFail($validated['member_id']);
        $trainer = User::where('role', 'trainer')->findOrFail($validated['trainer_id']);

        $member->update(['trainer_id' => $trainer->id]);

        return response()->json([
            'message' => 'Trainer assigned successfully',
            'member' => $member->load('trainer'),
        ]);
    }

    // ─── CHART DATA ──────────────────────────────────────────

    public function getMemberGrowthChart()
    {
        $data = User::where('role', 'member')
            ->selectRaw('DATE_FORMAT(created_at, "%Y-%m") as month, COUNT(*) as count')
            ->groupBy('month')
            ->orderBy('month')
            ->take(12)
            ->get();

        return response()->json($data);
    }

    public function getRevenueChart()
    {
        $data = Payment::where('status', 'completed')
            ->selectRaw('DATE_FORMAT(payment_date, "%Y-%m") as month, SUM(amount) as total')
            ->groupBy('month')
            ->orderBy('month')
            ->take(12)
            ->get();

        return response()->json($data);
    }

    public function getAttendanceChart()
    {
        $data = Attendance::where('status', 'present')
            ->where('attendance_date', '>=', now()->subDays(30))
            ->selectRaw('attendance_date as date, COUNT(*) as count')
            ->groupBy('date')
            ->orderBy('date')
            ->get();

        return response()->json($data);
    }

    // ─── GYM SETTINGS ────────────────────────────────────────

    public function updateGymSettings(Request $request)
    {
        $validated = $request->validate([
            'gym_photo' => 'required|image|max:2048|mimes:jpeg,png,jpg,gif,webp',
            'gym_name' => 'nullable|string|max:255',
            'gym_description' => 'nullable|string',
        ]);

        try {
            $gymPhoto = null;

            if ($request->hasFile('gym_photo')) {
                $file = $request->file('gym_photo');

                // Validate file
                if (!$file->isValid()) {
                    return response()->json([
                        'message' => 'Invalid file upload',
                        'error' => $file->getErrorMessage(),
                    ], 400);
                }

                $path = $file->store('gym', 'public');
                $gymPhoto = $path;
            }

            // Get current settings
            $currentSettings = session('gym_settings', [
                'gym_photos' => [],
                'gym_name' => config('app.name', 'Zym Fitness'),
                'gym_description' => null,
            ]);

            // Add new photo to the array
            if ($gymPhoto) {
                if (!isset($currentSettings['gym_photos'])) {
                    $currentSettings['gym_photos'] = [];
                }
                // Append new photo to existing photos (don't overwrite)
                if (!in_array($gymPhoto, $currentSettings['gym_photos'])) {
                    $currentSettings['gym_photos'][] = $gymPhoto;
                }
                // Also keep gym_photo for backward compatibility with home page (use first/latest)
                $currentSettings['gym_photo'] = $gymPhoto;
            }

            // Update other settings
            if (isset($validated['gym_name'])) {
                $currentSettings['gym_name'] = $validated['gym_name'];
            }
            if (isset($validated['gym_description'])) {
                $currentSettings['gym_description'] = $validated['gym_description'];
            }

            // Save to session
            session(['gym_settings' => $currentSettings]);

            return response()->json([
                'message' => 'Gym settings updated successfully',
                'settings' => $currentSettings,
            ], 200);
        } catch (\Exception $e) {
            return response()->json([
                'message' => 'Error updating gym settings',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    // Delete gym photo
    public function deleteGymPhoto(Request $request)
    {
        try {
            $validated = $request->validate([
                'photo_path' => 'required|string',
            ]);

            $photoPath = $validated['photo_path'];

            // Delete file from storage
            if (Storage::disk('public')->exists($photoPath)) {
                Storage::disk('public')->delete($photoPath);
            }

            // Scan and return remaining photos from disk
            $gymPhotos = [];
            if (Storage::disk('public')->exists('gym')) {
                $files = Storage::disk('public')->files('gym');
                $photos = array_filter($files, function($file) {
                    $filename = basename($file);
                    return !str_starts_with($filename, '.');
                });
                $gymPhotos = array_values(array_map(function($file) {
                    return basename($file);
                }, $photos));
            }

            // Get name and description from session
            $sessionSettings = session('gym_settings', []);
            $settings = [
                'gym_photo' => !empty($gymPhotos) ? 'gym/' . $gymPhotos[0] : null,
                'gym_photos' => array_map(fn($p) => 'gym/' . $p, $gymPhotos),
                'gym_name' => $sessionSettings['gym_name'] ?? config('app.name', 'Zym Fitness'),
                'gym_description' => $sessionSettings['gym_description'] ?? null,
            ];

            return response()->json([
                'success' => true,
                'message' => 'Photo deleted successfully',
                'settings' => $settings,
            ], 200);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Error deleting photo',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    // Public method to get gym settings (for landing page)
    public function getGymSettings()
    {
        try {
            // Get settings from session
            $sessionSettings = session('gym_settings', [
                'gym_photo' => null,
                'gym_name' => config('app.name', 'Zym Fitness'),
                'gym_description' => null,
            ]);

            // Scan gym folder for actual uploaded photos
            $gymPhotos = [];
            if (Storage::disk('public')->exists('gym')) {
                $files = Storage::disk('public')->files('gym');
                // Filter out any hidden/system files
                $photos = array_filter($files, function($file) {
                    $filename = basename($file);
                    return !str_starts_with($filename, '.');
                });
                // Map to just the filenames relative to gym folder
                $gymPhotos = array_values(array_map(function($file) {
                    return basename($file);
                }, $photos));
            }

            // Use session gym_photo as primary, or first photo from disk
            $primaryPhoto = $sessionSettings['gym_photo'];
            if (!$primaryPhoto && !empty($gymPhotos)) {
                $primaryPhoto = 'gym/' . $gymPhotos[0];
            }

            // Build response with all photos
            $settings = [
                'gym_photo' => $primaryPhoto,
                'gym_photos' => array_map(fn($p) => 'gym/' . $p, $gymPhotos),
                'gym_name' => $sessionSettings['gym_name'] ?? config('app.name', 'Zym Fitness'),
                'gym_description' => $sessionSettings['gym_description'] ?? null,
            ];

            return response()->json([
                'success' => true,
                'settings' => $settings,
            ], 200);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Error retrieving gym settings',
                'error' => $e->getMessage(),
            ], 500);
        }
    }
}
