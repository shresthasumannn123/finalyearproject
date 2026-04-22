<?php

namespace Tests\Feature;

use App\Models\Attendance;
use App\Models\MembershipPlan;
use App\Models\User;
use App\Models\UserMembership;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class MemberAttendanceTest extends TestCase
{
    use RefreshDatabase;

    public function test_member_attendance_infers_absent_days_within_membership_period(): void
    {
        Carbon::setTestNow('2026-04-06 10:00:00');

        $member = User::factory()->create([
            'role' => 'member',
        ]);

        $plan = MembershipPlan::create([
            'name' => 'Monthly Plan',
            'description' => 'Test plan',
            'price' => 1000,
            'duration_days' => 30,
        ]);

        UserMembership::create([
            'user_id' => $member->id,
            'membership_plan_id' => $plan->id,
            'start_date' => '2026-04-01',
            'end_date' => '2026-04-30',
            'status' => 'active',
            'total_sessions' => 10,
            'sessions_used' => 2,
        ]);

        Attendance::create([
            'user_id' => $member->id,
            'attendance_date' => '2026-04-01',
            'check_in_time' => '07:00:00',
            'status' => 'present',
        ]);

        Attendance::create([
            'user_id' => $member->id,
            'attendance_date' => '2026-04-04',
            'check_in_time' => '08:15:00',
            'status' => 'present',
        ]);

        Sanctum::actingAs($member);

        $response = $this->getJson('/api/member/attendance');

        $response
            ->assertOk()
            ->assertJsonPath('stats.total_present', 2)
            ->assertJsonPath('stats.total_absent', 3)
            ->assertJsonPath('stats.this_month_total', 5)
            ->assertJsonPath('stats.attendance_percentage', 40.0);

        $attendance = collect($response->json('data'));

        $this->assertSame(
            ['2026-04-05', '2026-04-04', '2026-04-03', '2026-04-02', '2026-04-01'],
            $attendance->pluck('attendance_date')->all()
        );

        $this->assertSame('absent', $attendance->firstWhere('attendance_date', '2026-04-05')['status']);
        $this->assertSame('present', $attendance->firstWhere('attendance_date', '2026-04-04')['status']);
        $this->assertNull($attendance->firstWhere('attendance_date', '2026-04-06'));

        Carbon::setTestNow();
    }
}