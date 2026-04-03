<?php

namespace App\Http\Controllers;

use App\Models\Progress;
use App\Models\WorkoutPlan;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;

class MemberController extends Controller
{
    /**
     * Get member's current membership
     */
    public function getMembership(Request $request)
    {
        try {
            $membership = $request->user()->memberships()->latest()->with('plan')->first();
            
            return response()->json([
                'membership' => $membership
            ], 200);
        } catch (\Exception $e) {
            return response()->json([
                'message' => 'Error fetching membership: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get member's attendance records with statistics
     */
    public function getAttendance(Request $request)
    {
        try {
            $userId = $request->user()->id;
            $attendance = $request->user()->attendance()
                ->orderBy('attendance_date', 'desc')
                ->get();

            // Calculate statistics
            $totalPresent = $attendance->where('status', 'present')->count();
            $totalAbsent = $attendance->where('status', 'absent')->count();
            $totalLate = $attendance->where('status', 'late')->count();

            // This month statistics
            $thisMonthStart = now()->startOfMonth();
            $thisMonthEnd = now()->endOfMonth();
            $thisMonthRecords = $attendance->whereBetween('attendance_date', [$thisMonthStart, $thisMonthEnd]);
            $thisMonthPresent = $thisMonthRecords->where('status', 'present')->count();
            $thisMonthTotal = $thisMonthRecords->count();
            $attendancePercentage = $thisMonthTotal > 0 ? ($thisMonthPresent / $thisMonthTotal) * 100 : 0;

            // Last 7 days
            $last7Days = now()->subDays(7);
            $last7DaysRecords = $attendance->where('attendance_date', '>=', $last7Days);
            $isInactive = $last7DaysRecords->count() === 0;

            return response()->json([
                'data' => $attendance,
                'stats' => [
                    'total_present' => $totalPresent,
                    'total_absent' => $totalAbsent,
                    'total_late' => $totalLate,
                    'this_month_present' => $thisMonthPresent,
                    'this_month_total' => $thisMonthTotal,
                    'attendance_percentage' => round($attendancePercentage, 1),
                    'is_inactive' => $isInactive,
                ]
            ], 200);
        } catch (\Exception $e) {
            return response()->json([
                'message' => 'Error fetching attendance: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get member's payment history
     */
    public function getPayments(Request $request)
    {
        try {
            $payments = $request->user()->payments()->latest()->with('membership_plan')->get();
            
            return response()->json([
                'payments' => $payments
            ], 200);
        } catch (\Exception $e) {
            return response()->json([
                'message' => 'Error fetching payments: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Record member check-in
     */
    public function checkIn(Request $request)
    {
        try {
            $today = now()->toDateString();
            $existingAttendance = $request->user()
                ->attendance()
                ->whereDate('attendance_date', $today)
                ->first();

            if ($existingAttendance) {
                if ($existingAttendance->check_out_time) {
                    return response()->json([
                        'message' => 'Attendance for today is already completed',
                        'attendance' => $existingAttendance
                    ], 409);
                }

                return response()->json([
                    'message' => 'You are already checked in',
                    'attendance' => $existingAttendance
                ], 409);
            } else {
                // Create new attendance record
                $attendance = $request->user()->attendance()->create([
                    'attendance_date' => $today,
                    'check_in_time' => now()->format('H:i:s'),
                    'status' => 'present'
                ]);

                return response()->json([
                    'message' => 'Check-in successful',
                    'attendance' => $attendance
                ], 201);
            }
        } catch (\Exception $e) {
            return response()->json([
                'message' => 'Error during check-in: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Record member check-out and save gym time interval
     */
    public function checkOut(Request $request)
    {
        try {
            $today = now()->toDateString();
            $attendance = $request->user()
                ->attendance()
                ->whereDate('attendance_date', $today)
                ->first();

            if (!$attendance) {
                return response()->json([
                    'message' => 'Please check in first',
                ], 422);
            }

            if ($attendance->check_out_time) {
                return response()->json([
                    'message' => 'You have already checked out for today',
                    'attendance' => $attendance,
                ], 409);
            }

            if (!$attendance->check_in_time) {
                return response()->json([
                    'message' => 'Check-in time not found for today',
                ], 422);
            }

            $checkIn = $attendance->check_in_time instanceof Carbon
                ? $attendance->check_in_time
                : Carbon::parse($attendance->check_in_time);
            $checkOutNow = now();
            $durationMinutes = max(0, $checkIn->diffInMinutes($checkOutNow));

            $attendance->update([
                'check_out_time' => $checkOutNow->format('H:i:s'),
                'gym_duration_minutes' => $durationMinutes,
            ]);

            return response()->json([
                'message' => 'Check-out successful',
                'attendance' => $attendance->fresh(),
            ], 200);
        } catch (\Exception $e) {
            return response()->json([
                'message' => 'Error during check-out: ' . $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Get member's workout plans
     */
    public function getWorkoutPlans(Request $request)
    {
        $plans = WorkoutPlan::where('member_id', $request->user()->id)
            ->with(['trainer', 'days.exercises'])
            ->where('is_active', true)
            ->latest('plan_start_date')
            ->get();

        return response()->json(['data' => $plans]);
    }

    /**
     * Get member's fitness progress
     */
    public function getProgress(Request $request)
    {
        $progress = Progress::where('member_id', $request->user()->id)
            ->with('trainer')
            ->latest('date')
            ->get();

        return response()->json(['progress' => $progress]);
    }

    /**
     * Get member's assigned trainer
     */
    public function getTrainer(Request $request)
    {
        $user = $request->user()->load('trainer');
        return response()->json([
            'trainer' => $user->trainer,
        ]);
    }
}
