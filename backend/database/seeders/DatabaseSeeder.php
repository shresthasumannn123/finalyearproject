<?php

namespace Database\Seeders;

use App\Models\User;
use App\Models\MembershipPlan;
use App\Models\UserMembership;
use App\Models\Attendance;
use App\Models\Payment;
use App\Models\Progress;
use App\Models\WorkoutPlan;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    public function run(): void
    {
        // ─── Admin ───────────────────────────────────────
        $admin = User::create([
            'first_name' => 'Suman',
            'last_name' => 'Shrestha',
            'name' => 'Suman Shrestha',
            'email' => 'SumanShrestha@gmail.com',
            'password' => Hash::make('Password123'),
            'role' => 'admin',
        ]);

        // ─── Trainers ───────────────────────────────────
        $trainer1 = User::create([
            'first_name' => 'Ramesh',
            'last_name' => 'Thapa',
            'name' => 'Ramesh Thapa',
            'email' => 'ramesh@zymfitness.com',
            'password' => Hash::make('Password123'),
            'role' => 'trainer',
            'specialization' => 'Weight Training & Strength',
            'experience' => '5 years',
            'phone' => '9801234567',
        ]);

        $trainer2 = User::create([
            'first_name' => 'Anita',
            'last_name' => 'Gurung',
            'name' => 'Anita Gurung',
            'email' => 'anita@zymfitness.com',
            'password' => Hash::make('Password123'),
            'role' => 'trainer',
            'specialization' => 'Yoga & Cardio',
            'experience' => '3 years',
            'phone' => '9807654321',
        ]);

        // ─── Members ────────────────────────────────────
        $member1 = User::create([
            'first_name' => 'Nabin',
            'last_name' => 'Maharjan',
            'name' => 'Nabin Maharjan',
            'email' => 'nabin@example.com',
            'password' => Hash::make('Password123'),
            'role' => 'member',
            'phone' => '9841000001',
            'address' => 'Lalitpur, Nepal',
            'join_date' => now()->subMonths(3),
            'trainer_id' => $trainer1->id,
        ]);

        $member2 = User::create([
            'first_name' => 'Sita',
            'last_name' => 'Rai',
            'name' => 'Sita Rai',
            'email' => 'sita@example.com',
            'password' => Hash::make('Password123'),
            'role' => 'member',
            'phone' => '9841000002',
            'address' => 'Kathmandu, Nepal',
            'join_date' => now()->subMonths(2),
            'trainer_id' => $trainer2->id,
        ]);

        $member3 = User::create([
            'first_name' => 'Bikash',
            'last_name' => 'Tamang',
            'name' => 'Bikash Tamang',
            'email' => 'bikash@example.com',
            'password' => Hash::make('Password123'),
            'role' => 'member',
            'phone' => '9841000003',
            'address' => 'Bhaktapur, Nepal',
            'join_date' => now()->subMonths(1),
            'trainer_id' => $trainer1->id,
        ]);

        $member4 = User::create([
            'first_name' => 'Priya',
            'last_name' => 'Sharma',
            'name' => 'Priya Sharma',
            'email' => 'priya@example.com',
            'password' => Hash::make('Password123'),
            'role' => 'member',
            'phone' => '9841000004',
            'address' => 'Pokhara, Nepal',
            'join_date' => now()->subWeeks(2),
            'trainer_id' => $trainer2->id,
        ]);

        // ─── Membership Plans ────────────────────────────
        $monthly = MembershipPlan::create([
            'name' => 'Monthly',
            'description' => 'Full gym access for 1 month',
            'price' => 2000.00,
            'duration_days' => 30,
        ]);

        $quarterly = MembershipPlan::create([
            'name' => 'Quarterly',
            'description' => 'Full gym access for 3 months with 10% discount',
            'price' => 5400.00,
            'duration_days' => 90,
        ]);

        $halfYearly = MembershipPlan::create([
            'name' => 'Half Yearly',
            'description' => 'Full gym access for 6 months with 15% discount',
            'price' => 10200.00,
            'duration_days' => 180,
        ]);

        $annual = MembershipPlan::create([
            'name' => 'Annual',
            'description' => 'Full gym access for 1 year with 20% discount',
            'price' => 19200.00,
            'duration_days' => 365,
        ]);

        // ─── Assign Memberships ──────────────────────────
        UserMembership::create([
            'user_id' => $member1->id,
            'membership_plan_id' => $quarterly->id,
            'start_date' => now()->subMonths(2),
            'end_date' => now()->addMonth(),
            'status' => 'active',
        ]);

        UserMembership::create([
            'user_id' => $member2->id,
            'membership_plan_id' => $monthly->id,
            'start_date' => now()->subDays(15),
            'end_date' => now()->addDays(15),
            'status' => 'active',
        ]);

        UserMembership::create([
            'user_id' => $member3->id,
            'membership_plan_id' => $halfYearly->id,
            'start_date' => now()->subMonth(),
            'end_date' => now()->addMonths(5),
            'status' => 'active',
        ]);

        // ─── Payments ────────────────────────────────────
        Payment::create([
            'user_id' => $member1->id,
            'membership_plan_id' => $quarterly->id,
            'amount' => 5400.00,
            'payment_method' => 'esewa',
            'status' => 'completed',
            'transaction_id' => 'TXN-' . strtoupper(uniqid()),
            'payment_date' => now()->subMonths(2),
        ]);

        Payment::create([
            'user_id' => $member2->id,
            'membership_plan_id' => $monthly->id,
            'amount' => 2000.00,
            'payment_method' => 'cash',
            'status' => 'completed',
            'transaction_id' => 'TXN-' . strtoupper(uniqid()),
            'payment_date' => now()->subDays(15),
        ]);

        Payment::create([
            'user_id' => $member3->id,
            'membership_plan_id' => $halfYearly->id,
            'amount' => 10200.00,
            'payment_method' => 'card',
            'status' => 'completed',
            'transaction_id' => 'TXN-' . strtoupper(uniqid()),
            'payment_date' => now()->subMonth(),
        ]);

        // ─── Attendance (last 7 days) ────────────────────
        $memberIds = [$member1->id, $member2->id, $member3->id, $member4->id];
        for ($d = 6; $d >= 0; $d--) {
            $date = now()->subDays($d)->toDateString();
            foreach ($memberIds as $i => $mid) {
                // Randomize: some members skip some days
                if ($d % 3 === $i % 3) continue;
                Attendance::create([
                    'user_id' => $mid,
                    'attendance_date' => $date,
                    'check_in_time' => '07:' . str_pad(rand(0, 59), 2, '0', STR_PAD_LEFT) . ':00',
                    'check_out_time' => '09:' . str_pad(rand(0, 59), 2, '0', STR_PAD_LEFT) . ':00',
                    'status' => 'present',
                ]);
            }
        }

        // ─── Progress Records ────────────────────────────
        $weights = [78, 77.5, 77, 76.8, 76.2];
        $bmis = [25.1, 24.9, 24.7, 24.6, 24.3];
        for ($i = 0; $i < 5; $i++) {
            Progress::create([
                'member_id' => $member1->id,
                'trainer_id' => $trainer1->id,
                'date' => now()->subWeeks(4 - $i),
                'weight' => $weights[$i],
                'bmi' => $bmis[$i],
                'body_fat' => 22 - ($i * 0.5),
                'notes' => 'Week ' . ($i + 1) . ' progress check',
            ]);
        }

        Progress::create([
            'member_id' => $member2->id,
            'trainer_id' => $trainer2->id,
            'date' => now()->subWeeks(2),
            'weight' => 62,
            'bmi' => 22.5,
            'body_fat' => 18,
            'notes' => 'Initial assessment',
        ]);

        Progress::create([
            'member_id' => $member2->id,
            'trainer_id' => $trainer2->id,
            'date' => now()->subWeek(),
            'weight' => 61.5,
            'bmi' => 22.3,
            'body_fat' => 17.5,
            'notes' => 'Good progress, cardio improving',
        ]);

        // ─── Workout Plans ───────────────────────────────
        WorkoutPlan::create([
            'trainer_id' => $trainer1->id,
            'member_id' => $member1->id,
            'title' => 'Upper Body Strength',
            'workout_details' => "Bench Press 4x10\nOverhead Press 3x12\nBent-Over Row 4x10\nBicep Curls 3x15\nTricep Dips 3x12",
            'schedule_date' => now()->toDateString(),
            'status' => 'pending',
        ]);

        WorkoutPlan::create([
            'trainer_id' => $trainer1->id,
            'member_id' => $member1->id,
            'title' => 'Leg Day',
            'workout_details' => "Squats 4x10\nLeg Press 3x12\nLunges 3x15 each\nLeg Curls 3x12\nCalf Raises 4x20",
            'schedule_date' => now()->addDay()->toDateString(),
            'status' => 'pending',
        ]);

        WorkoutPlan::create([
            'trainer_id' => $trainer1->id,
            'member_id' => $member3->id,
            'title' => 'Full Body Beginner',
            'workout_details' => "Push-ups 3x15\nBodyweight Squats 3x20\nPlank 3x45s\nDumbbell Rows 3x12\nJumping Jacks 3x30",
            'schedule_date' => now()->toDateString(),
            'status' => 'pending',
        ]);

        WorkoutPlan::create([
            'trainer_id' => $trainer2->id,
            'member_id' => $member2->id,
            'title' => 'Yoga Flow & Cardio',
            'workout_details' => "Sun Salutation 3 rounds\nWarrior Poses 5 min\nTree Pose Hold 2 min\n20 min Treadmill\n10 min Cooldown Stretch",
            'schedule_date' => now()->toDateString(),
            'status' => 'pending',
        ]);

        WorkoutPlan::create([
            'trainer_id' => $trainer2->id,
            'member_id' => $member4->id,
            'title' => 'HIIT Cardio Session',
            'workout_details' => "Burpees 4x10\nMountain Climbers 3x30s\nBox Jumps 3x12\nBattle Ropes 3x30s\nSprints 5x100m",
            'schedule_date' => now()->addDays(2)->toDateString(),
            'status' => 'pending',
        ]);
    }
}
