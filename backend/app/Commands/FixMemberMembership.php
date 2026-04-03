<?php

namespace App\Commands;

use App\Models\User;
use App\Models\UserMembership;
use App\Models\MembershipPlan;
use Illuminate\Console\Command;
use Illuminate\Support\Carbon;

class FixMemberMembership extends Command
{
    /**
     * The name and signature of the console command.
     */
    protected $signature = 'member:fix-membership {member_name : Name of the member to fix}';

    /**
     * The description of the console command.
     */
    protected $description = 'Fix a member\'s membership to be active so trainers can create workout plans';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        $memberName = $this->argument('member_name');

        // Find member by name
        $member = User::where('role', 'member')
            ->where(function($q) use ($memberName) {
                $q->where('name', 'like', "%{$memberName}%")
                  ->orWhere('first_name', 'like', "%{$memberName}%")
                  ->orWhere('last_name', 'like', "%{$memberName}%");
            })
            ->first();

        if (!$member) {
            $this->error("Member '{$memberName}' not found!");
            return 1;
        }

        $this->info("Found member: {$member->name} (ID: {$member->id})");

        // Check current membership
        $currentMembership = UserMembership::where('user_id', $member->id)->latest()->first();

        if ($currentMembership) {
            $currentPlanName = optional($currentMembership->plan)->name ?? 'Unknown';
            $this->info("Current membership:");
            $this->info("  - Plan: {$currentPlanName}");
            $this->info("  - Status: {$currentMembership->status}");
            $this->info("  - Sessions: {$currentMembership->sessions_used}/{$currentMembership->total_sessions}");
            $this->info("  - End Date: {$currentMembership->end_date}");
            $this->info("  - Active: " . ($currentMembership->isActive() ? 'YES' : 'NO'));
        }

        // Get the latest plan
        $plan = MembershipPlan::latest('id')->first();

        if (!$plan) {
            $this->error("No membership plans found in database!");
            return 1;
        }

        $this->info("\nUsing plan: {$plan->name} (Rs. {$plan->price})");
        $totalSessions = $plan->sessions ?? 8;

        // Expire old memberships
        UserMembership::where('user_id', $member->id)
            ->where('status', 'active')
            ->update(['status' => 'expired']);

        // Create new active membership
        $startDate = now();
        $newMembership = UserMembership::create([
            'user_id' => $member->id,
            'membership_plan_id' => $plan->id,
            'start_date' => $startDate,
            'end_date' => $startDate->copy()->addDays($plan->duration_days),
            'status' => 'active',
            'total_sessions' => $totalSessions,
            'sessions_used' => 0,
        ]);

        $this->info("\n✅ Membership fixed!");
        $this->info("New membership created:");
        $this->info("  - Plan: {$plan->name}");
        $this->info("  - Status: active");
        $this->info("  - Sessions: 0/{$totalSessions}");
        $validUntil = Carbon::parse($newMembership->end_date)->format('Y-m-d');
        $this->info("  - Valid until: {$validUntil}");
        $this->info("  - Is Active: " . ($newMembership->isActive() ? 'YES ✅' : 'NO ❌'));

        return 0;
    }
}
