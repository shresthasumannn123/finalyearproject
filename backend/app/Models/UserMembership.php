<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Carbon;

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

        // Membership remains valid through the full end date.
        if ($this->end_date && Carbon::parse($this->end_date)->endOfDay()->lt(now())) {
            return false;
        }

        // Check if sessions are available when session-based plans are configured.
        if ($this->total_sessions !== null && $this->sessions_used >= $this->total_sessions) {
            return false;
        }

        return true;
    }

    public function refreshStatus(): self
    {
        if ($this->status === 'active' && !$this->isActive()) {
            $this->status = 'expired';
            $this->save();
        }

        return $this;
    }

    public static function getCurrentForUser(int $userId): ?self
    {
        /** @var self|null $membership */
        $membership = self::with('plan')
            ->where('user_id', $userId)
            ->orderByDesc('end_date')
            ->orderByDesc('id')
            ->first();

        return $membership?->refreshStatus();
    }

    public static function getActiveForUser(int $userId): ?self
    {
        /** @var self|null $membership */
        $membership = self::with('plan')
            ->where('user_id', $userId)
            ->where('status', 'active')
            ->orderByDesc('end_date')
            ->orderByDesc('id')
            ->first();

        if (!$membership) {
            return null;
        }

        $membership->refreshStatus();

        return $membership->isActive() ? $membership : null;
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
        $this->last_checkin_date = Carbon::now();

        // Auto-expire if sessions exhausted
        if ($this->total_sessions !== null && $this->sessions_used >= $this->total_sessions) {
            $this->status = 'expired';
        }

        $this->save();
    }
}
