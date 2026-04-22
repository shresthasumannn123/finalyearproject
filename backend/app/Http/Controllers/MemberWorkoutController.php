<?php

namespace App\Http\Controllers;

use App\Models\User;
use App\Models\UserMembership;
use App\Models\WorkoutPlan;
use App\Models\WorkoutPlanDay;
use App\Models\Exercise;
use Illuminate\Http\Request;

class MemberWorkoutController extends Controller
{
    /**
     * Get member's active workout plan
     */
    public function getActiveWorkoutPlan(Request $request)
    {
        $member = $request->user();

        $plan = WorkoutPlan::where('member_id', $member->id)
            ->where('is_active', true)
            ->with(['days.exercises', 'trainer:id,first_name,last_name,specialization,email'])
            ->first();

        if (!$plan) {
            return response()->json([
                'message' => 'No active workout plan',
                'plan' => null,
            ], 200);
        }

        return response()->json([
            'plan' => $plan,
            'frequency' => $plan->frequency,
            'active_days' => $plan->active_days,
            'plan_start_date' => $plan->plan_start_date,
            'plan_end_date' => $plan->plan_end_date,
        ], 200);
    }

    /**
     * Get today's workout based on active plan and current day
     */
    public function getTodayWorkout(Request $request)
    {
        $member = $request->user();
        $today = now();
        $dayName = $today->format('l'); // Monday, Tuesday, etc.

        // Get active plan
        $plan = WorkoutPlan::where('member_id', $member->id)
            ->where('is_active', true)
            ->first();

        if (!$plan) {
            return response()->json([
                'message' => 'No active workout plan',
                'workout' => null,
                'date' => $today->toDateString(),
            ], 200);
        }

        // Check if plan is within date range
        if ($plan->plan_start_date && $today->isBefore($plan->plan_start_date)) {
            return response()->json([
                'message' => 'Workout plan has not started yet',
                'workout' => null,
                'date' => $today->toDateString(),
            ], 200);
        }

        if ($plan->plan_end_date && $today->isAfter($plan->plan_end_date)) {
            return response()->json([
                'message' => 'Workout plan has ended',
                'workout' => null,
                'date' => $today->toDateString(),
            ], 200);
        }

        // Check if today is an active day
        if (!in_array($dayName, $plan->active_days ?? [])) {
            return response()->json([
                'message' => $dayName . ' is a rest day',
                'workout' => null,
                'date' => $today->toDateString(),
                'day' => $dayName,
            ], 200);
        }

        // Get workout day
        $workoutDay = WorkoutPlanDay::where('workout_plan_id', $plan->id)
            ->where('day_name', $dayName)
            ->with(['exercises' => function($q) {
                $q->orderBy('order');
            }])
            ->first();

        if (!$workoutDay || $workoutDay->exercises->isEmpty()) {
            return response()->json([
                'message' => 'No exercises for today',
                'workout' => null,
                'date' => $today->toDateString(),
                'day' => $dayName,
            ], 200);
        }

        return response()->json([
            'message' => 'Today\'s workout loaded',
            'date' => $today->toDateString(),
            'day' => $dayName,
            'plan_title' => $plan->title,
            'trainer' => [
                'id' => $plan->trainer->id,
                'name' => $plan->trainer->first_name . ' ' . $plan->trainer->last_name,
                'specialization' => $plan->trainer->specialization,
            ],
            'workout' => [
                'day_id' => $workoutDay->id,
                'day_name' => $workoutDay->day_name,
                'exercises' => $workoutDay->exercises->map(function($ex) {
                    return [
                        'id' => $ex->id,
                        'name' => $ex->exercise_name,
                        'sets' => $ex->sets,
                        'reps' => $ex->reps,
                        'weight_kg' => $ex->weight_kg,
                        'notes' => $ex->notes,
                        'order' => $ex->order,
                    ];
                }),
            ],
        ], 200);
    }

    /**
     * Log exercise completion
     */
    public function logExerciseCompletion(Request $request)
    {
        $member = $request->user();
        $validated = $request->validate([
            'exercise_id' => 'required|exists:exercises,id',
            'sets_completed' => 'required|integer|min:0',
            'reps_completed' => 'required|integer|min:0',
            'weight_used_kg' => 'nullable|numeric',
            'notes' => 'nullable|string',
            'status' => 'required|in:skipped,partial,completed',
        ]);

        // Verify member owns this exercise
        $exercise = Exercise::with('workoutPlanDay.workoutPlan')
            ->findOrFail($validated['exercise_id']);

        if ($exercise->workoutPlanDay->workoutPlan->member_id !== $member->id) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        $completion = \App\Models\MemberWorkoutCompletion::updateOrCreate(
            [
                'member_id' => $member->id,
                'exercise_id' => $validated['exercise_id'],
                'completion_date' => now()->toDateString(),
            ],
            [
                'sets_completed' => $validated['sets_completed'],
                'reps_completed' => $validated['reps_completed'],
                'weight_used_kg' => $validated['weight_used_kg'],
                'notes' => $validated['notes'],
                'status' => $validated['status'],
            ]
        );

        return response()->json([
            'message' => 'Exercise logged',
            'completion' => $completion,
        ], 201);
    }

    /**
     * Get today's workout summary
     */
    public function getTodayWorkoutSummary(Request $request)
    {
        $member = $request->user();
        $today = now()->toDateString();

        $completion = \App\Models\MemberWorkoutCompletion::where('member_id', $member->id)
            ->where('completion_date', $today)
            ->with(['exercise.workoutPlanDay'])
            ->get();

        $todayWorkout = $this->getTodayWorkout($request);
        $workoutPayload = json_decode($todayWorkout->getContent(), true) ?? [];
        $workoutData = $workoutPayload['workout'] ?? null;
        $exerciseList = is_array($workoutData['exercises'] ?? null) ? $workoutData['exercises'] : [];
        $completedExerciseIds = $completion
            ->where('status', 'completed')
            ->pluck('exercise_id')
            ->values();

        return response()->json([
            'date' => $today,
            'exercises_logged' => $completion->count(),
            'exercises_total' => count($exerciseList),
            'completed_count' => $completedExerciseIds->count(),
            'total_exercises' => count($exerciseList),
            'completed_exercises' => $completedExerciseIds,
            'completions' => $completion,
            'workout' => $workoutData,
        ], 200);
    }
}
