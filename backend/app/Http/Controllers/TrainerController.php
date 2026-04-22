<?php

namespace App\Http\Controllers;

use App\Models\User;
use App\Models\Attendance;
use App\Models\UserMembership;
use App\Models\Progress;
use App\Models\WorkoutPlan;
use App\Models\WorkoutPlanDay;
use App\Models\Exercise;
use Illuminate\Http\Request;


class TrainerController extends Controller
{
    // ─── ASSIGNED MEMBERS ────────────────────────────────

    public function getAssignedMembers(Request $request)
    {
        $trainer = $request->user();
        $members = User::where('trainer_id', $trainer->id)
            ->where('role', 'member')
            ->with(['memberships' => function($q) {
                $q->where('status', 'active')->latest();
            }, 'memberships.plan'])
            ->get()
            ->map(function($member) {
                $activeMembership = $member->memberships->first();
                return [
                    'id' => $member->id,
                    'name' => $member->name,
                    'first_name' => $member->first_name,
                    'last_name' => $member->last_name,
                    'email' => $member->email,
                    'phone' => $member->phone,
                    'has_active_membership' => !!$activeMembership && $activeMembership->isActive(),
                    'membership' => $activeMembership ? [
                        'id' => $activeMembership->id,
                        'plan_name' => $activeMembership->plan->name,
                        'sessions_remaining' => $activeMembership->getSessionsRemaining(),
                        'sessions_total' => $activeMembership->total_sessions,
                        'end_date' => $activeMembership->end_date,
                        'status' => $activeMembership->status,
                    ] : null,
                ];
            });

        return response()->json([
            'members' => $members,
            'total_members' => $members->count(),
            'active_members' => $members->where('has_active_membership', true)->count(),
            'max_clients' => $trainer->max_clients,
        ]);
    }

    // ─── DASHBOARD STATS ─────────────────────────────────

    public function getDashboardStats(Request $request)
    {
        $trainer = $request->user();
        $memberIds = User::where('trainer_id', $trainer->id)->pluck('id');

        $totalMembers = $memberIds->count();
        $todayAttendance = Attendance::whereIn('user_id', $memberIds)
            ->whereDate('attendance_date', now())
            ->where('status', 'present')
            ->count();
        $totalWorkouts = WorkoutPlan::where('trainer_id', $trainer->id)->count();
        $pendingWorkouts = WorkoutPlan::where('trainer_id', $trainer->id)
            ->where('status', 'pending')
            ->where('schedule_date', '>=', now()->toDateString())
            ->count();

        return response()->json([
            'total_members' => $totalMembers,
            'today_attendance' => $todayAttendance,
            'total_workouts' => $totalWorkouts,
            'pending_workouts' => $pendingWorkouts,
        ]);
    }

    // ─── ATTENDANCE ──────────────────────────────────────

    public function getAttendance(Request $request)
    {
        $trainer = $request->user();
        $memberIds = User::where('trainer_id', $trainer->id)->pluck('id');

        $query = Attendance::with('user')->whereIn('user_id', $memberIds);

        if ($request->has('date')) {
            $query->whereDate('attendance_date', $request->date);
        }

        $attendance = $query->latest('attendance_date')->limit(100)->get();
        return response()->json($attendance);
    }

    public function markAttendance(Request $request)
    {
        $trainer = $request->user();
        $validated = $request->validate([
            'user_id' => 'required|exists:users,id',
            'attendance_date' => 'required|date',
            'status' => 'required|in:present,absent',
        ]);

        // Verify the member is assigned to this trainer
        $member = User::where('id', $validated['user_id'])
            ->where('trainer_id', $trainer->id)
            ->first();

        if (!$member) {
            return response()->json(['message' => 'This member is not assigned to you.'], 403);
        }

        // Check if member has active membership
        $activeMembership = UserMembership::where('user_id', $validated['user_id'])
            ->where('status', 'active')
            ->where('end_date', '>=', now())
            ->first();

        if (!$activeMembership) {
            return response()->json([
                'message' => 'Member must have an active membership to record attendance',
                'error' => 'no_active_membership'
            ], 403);
        }

        // Verify membership is still valid
        if (!$activeMembership->isActive()) {
            return response()->json([
                'message' => 'Member membership is no longer valid (sessions exhausted or expired)',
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

            // Check if auto-expired due to sessions
            if ($activeMembership->status === 'expired') {
                return response()->json([
                    'message' => 'Attendance recorded. Membership has expired (all sessions used)',
                    'attendance' => $attendance,
                    'membership_status' => 'expired',
                    'sessions_remaining' => 0
                ]);
            }
        }

        return response()->json([
            'message' => 'Attendance recorded',
            'attendance' => $attendance,
            'sessions_remaining' => $activeMembership->getSessionsRemaining(),
            'is_low' => $activeMembership->isSessionsLow(),
        ]);
    }

    // ─── WORKOUT PLANS ───────────────────────────────────

    public function getWorkoutPlans(Request $request)
    {
        $trainer = $request->user();
        $plans = WorkoutPlan::with(['member', 'days.exercises'])
            ->where('trainer_id', $trainer->id)
            ->latest('plan_start_date')
            ->get();

        return response()->json($plans);
    }

    public function createWorkoutPlan(Request $request)
    {
        $trainer = $request->user();
        $validated = $request->validate([
            'member_id' => 'required|exists:users,id',
            'title' => 'required|string|max:255',
            'frequency' => 'required|in:once,weekly,daily',
            'active_days' => 'required|array|min:1',
            'active_days.*' => 'string',
            'plan_start_date' => 'required|date',
            'plan_end_date' => 'nullable|date|after:plan_start_date',
            'days' => 'required|array|min:1',
            'days.*.day_name' => 'required|string',
            'days.*.exercises' => 'required|array|min:1',
            'days.*.exercises.*.exercise_name' => 'required|string',
            'days.*.exercises.*.sets' => 'required|integer|min:1',
            'days.*.exercises.*.reps' => 'required|integer|min:1',
            'days.*.exercises.*.weight_kg' => 'nullable|numeric',
        ]);

        // Verify member has active membership
        $member = User::where('id', $validated['member_id'])
            ->where('trainer_id', $trainer->id)
            ->first();

        if (!$member) {
            return response()->json(['message' => 'This member is not assigned to you.'], 403);
        }

        $activeMembership = UserMembership::where('user_id', $member->id)
            ->where('status', 'active')
            ->first();

        if (!$activeMembership || !$activeMembership->isActive()) {
            return response()->json([
                'message' => 'Member must have an active membership to create a workout plan',
            ], 403);
        }

        // Create the main workout plan
        $plan = WorkoutPlan::create([
            'trainer_id' => $trainer->id,
            'member_id' => $validated['member_id'],
            'title' => $validated['title'],
            'frequency' => $validated['frequency'],
            'active_days' => $validated['active_days'],
            'plan_start_date' => $validated['plan_start_date'],
            'plan_end_date' => $validated['plan_end_date'],
            'is_active' => true,
            'status' => 'pending',
        ]);

        // Create days and exercises
        foreach ($validated['days'] as $dayIndex => $dayData) {
            $day = WorkoutPlanDay::create([
                'workout_plan_id' => $plan->id,
                'day_name' => $dayData['day_name'],
                'day_order' => $dayIndex + 1,
            ]);

            // Create exercises for this day
            foreach ($dayData['exercises'] as $exIndex => $exercise) {
                Exercise::create([
                    'workout_plan_day_id' => $day->id,
                    'exercise_name' => $exercise['exercise_name'],
                    'sets' => $exercise['sets'],
                    'reps' => $exercise['reps'],
                    'weight_kg' => $exercise['weight_kg'] ?? null,
                    'order' => $exIndex + 1,
                ]);
            }
        }

        return response()->json([
            'message' => 'Workout plan created successfully',
            'workout_plan' => $plan->load(['days.exercises']),
        ], 201);
    }

    public function updateWorkoutPlan(Request $request, $id)
    {
        $trainer = $request->user();
        $plan = WorkoutPlan::where('trainer_id', $trainer->id)->findOrFail($id);

        $validated = $request->validate([
            'title' => 'sometimes|string|max:255',
            'status' => 'sometimes|in:pending,completed,skipped',
            'frequency' => 'sometimes|in:once,weekly,daily',
            'plan_start_date' => 'sometimes|date',
            'plan_end_date' => 'sometimes|nullable|date',
            'is_active' => 'sometimes|boolean',
            'active_days' => 'sometimes|array|min:1',
            'active_days.*' => 'string',
        ]);

        $plan->update($validated);
        return response()->json([
            'message' => 'Workout plan updated',
            'workout_plan' => $plan->fresh()->load(['member', 'days.exercises']),
        ]);
    }

    public function deleteWorkoutPlan($id)
    {
        $trainer = request()->user();
        $plan = WorkoutPlan::where('trainer_id', $trainer->id)->findOrFail($id);
        $plan->delete();
        return response()->json(['message' => 'Workout plan deleted']);
    }

    // ─── PROGRESS TRACKING ───────────────────────────────

    public function getProgress(Request $request)
    {
        $trainer = $request->user();
        $memberIds = User::where('trainer_id', $trainer->id)->pluck('id');

        $query = Progress::with('member')->whereIn('member_id', $memberIds);

        if ($request->has('member_id')) {
            $query->where('member_id', $request->member_id);
        }

        $progress = $query->latest('date')->get();
        return response()->json($progress);
    }

    public function addProgress(Request $request)
    {
        $trainer = $request->user();
        $validated = $request->validate([
            'member_id' => 'required|exists:users,id',
            'date' => 'required|date',
            'weight' => 'nullable|numeric|min:0|max:500',
            'bmi' => 'nullable|numeric|min:0|max:100',
            'body_fat' => 'nullable|numeric|min:0|max:100',
            'notes' => 'nullable|string',
        ]);

        // Verify the member is assigned to this trainer
        $member = User::where('id', $validated['member_id'])
            ->where('trainer_id', $trainer->id)
            ->first();

        if (!$member) {
            return response()->json(['message' => 'This member is not assigned to you.'], 403);
        }

        $progress = Progress::create([
            'member_id' => $validated['member_id'],
            'trainer_id' => $trainer->id,
            'date' => $validated['date'],
            'weight' => $validated['weight'],
            'bmi' => $validated['bmi'],
            'body_fat' => $validated['body_fat'],
            'notes' => $validated['notes'],
        ]);

        return response()->json([
            'message' => 'Progress recorded',
            'progress' => $progress->load('member'),
        ], 201);
    }
}
