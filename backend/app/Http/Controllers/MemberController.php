<?php

namespace App\Http\Controllers;

use App\Models\Progress;
use App\Models\UserMembership;
use App\Models\WorkoutPlan;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;

class MemberController extends Controller
{
    /**
     * Get member's current membership
     */
    public function getMembership(Request $request)
    {
        try {
            $membership = UserMembership::getCurrentForUser($request->user()->id);
            $activeMembership = UserMembership::getActiveForUser($request->user()->id);
            
            return response()->json([
                'membership' => $membership,
                'can_purchase_membership' => !$activeMembership,
                'can_renew_membership' => !$activeMembership && !!$membership,
                'membership_state' => $activeMembership ? 'active' : ($membership ? 'renew' : 'new'),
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
            $attendance = $request->user()->attendance()
                ->orderBy('attendance_date', 'desc')
                ->get();
            $attendance = $this->buildExpandedAttendanceHistory($request->user(), $attendance);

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

    private function buildExpandedAttendanceHistory($user, Collection $attendance): Collection
    {
        $attendanceByDate = $attendance->keyBy(fn ($record) => $this->normalizeAttendanceDate($record->attendance_date));
        $historyByDate = [];
        $yesterday = now()->subDay()->startOfDay();

        foreach ($user->memberships()->orderBy('start_date')->get() as $membership) {
            if (!$membership->start_date) {
                continue;
            }

            $periodStart = Carbon::parse($membership->start_date)->startOfDay();
            $membershipEnd = $membership->end_date
                ? Carbon::parse($membership->end_date)->startOfDay()
                : now()->startOfDay();
            $periodEnd = $membershipEnd->lt($yesterday) ? $membershipEnd : $yesterday;

            if ($periodEnd->lt($periodStart)) {
                continue;
            }

            for ($date = $periodStart->copy(); $date->lte($periodEnd); $date->addDay()) {
                $dateKey = $date->toDateString();

                if (array_key_exists($dateKey, $historyByDate)) {
                    continue;
                }

                $historyByDate[$dateKey] = $attendanceByDate->has($dateKey)
                    ? $this->serializeAttendanceRecord($attendanceByDate->get($dateKey))
                    : $this->createAbsentAttendanceRecord($user->id, $dateKey);
            }
        }

        foreach ($attendance as $record) {
            $historyByDate[$this->normalizeAttendanceDate($record->attendance_date)] = $this->serializeAttendanceRecord($record);
        }

        return collect($historyByDate)
            ->sortByDesc('attendance_date')
            ->values();
    }

    private function serializeAttendanceRecord($record): array
    {
        return [
            'id' => $record->id,
            'user_id' => $record->user_id,
            'attendance_date' => $this->normalizeAttendanceDate($record->attendance_date),
            'check_in_time' => $this->formatAttendanceTime($record->check_in_time),
            'check_out_time' => $this->formatAttendanceTime($record->check_out_time),
            'gym_duration_minutes' => $record->gym_duration_minutes,
            'status' => $record->status,
            'created_at' => optional($record->created_at)?->toISOString(),
            'updated_at' => optional($record->updated_at)?->toISOString(),
        ];
    }

    private function createAbsentAttendanceRecord(int $userId, string $date): array
    {
        return [
            'id' => null,
            'user_id' => $userId,
            'attendance_date' => $date,
            'check_in_time' => null,
            'check_out_time' => null,
            'gym_duration_minutes' => null,
            'status' => 'absent',
            'created_at' => null,
            'updated_at' => null,
        ];
    }

    private function normalizeAttendanceDate($date): string
    {
        return $date instanceof Carbon
            ? $date->toDateString()
            : Carbon::parse($date)->toDateString();
    }

    private function formatAttendanceTime($time): ?string
    {
        if (!$time) {
            return null;
        }

        return $time instanceof Carbon
            ? $time->format('H:i:s')
            : Carbon::parse($time)->format('H:i:s');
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
        // Require an active membership
        $activeMembership = UserMembership::getActiveForUser($request->user()->id);

        if (!$activeMembership) {
            return response()->json([
                'message' => 'You need an active membership to check in.',
            ], 403);
        }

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
        // Require an active membership
        $activeMembership = UserMembership::getActiveForUser($request->user()->id);

        if (!$activeMembership) {
            return response()->json([
                'message' => 'You need an active membership to check out.',
            ], 403);
        }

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
