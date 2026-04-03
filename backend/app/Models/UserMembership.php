<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class UserMembership extends Model
{
    use HasFactory;

    protected $table = 'user_memberships';

    protected $fillable = [
        'user_id',
        'membership_plan_id',
        'start_date',
        'end_date',
        'status',
        'total_sessions',
        'sessions_used',
        'last_checkin_date',
    ];

    protected $casts = [
        'start_date' => 'date',
        'end_date' => 'date',
        'last_checkin_date' => 'datetime',
    ];

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function plan()
    {
        return $this->belongsTo(MembershipPlan::class, 'membership_plan_id');
    }

    /**
     * Check if membership is active and valid
     */
    public function isActive(): bool
    {
        if ($this->status !== 'active') {
            return false;
        }

        // Check if end date hasn't passed
        if ($this->end_date && \Carbon\Carbon::parse($this->end_date)->isPast()) {
            return false;
        }

        // Check if sessions are available
        if ($this->sessions_used >= $this->total_sessions) {
            return false;
        }

        return true;
    }

    /**
     * Get sessions remaining
     */
    public function getSessionsRemaining(): int
    {
        return max(0, $this->total_sessions - $this->sessions_used);
    }

    /**
     * Check if sessions are running low (< 2 remaining)
     */
    public function isSessionsLow(): bool
    {
        return $this->getSessionsRemaining() <= 2;
    }

    /**
     * Deduct one session on check-in
     */
    public function deductSession(): void
    {
        $this->sessions_used += 1;
        $this->last_checkin_date = now();

        // Auto-expire if sessions exhausted
        if ($this->sessions_used >= $this->total_sessions) {
            $this->status = 'expired';
        }

        $this->save();
    }
}
