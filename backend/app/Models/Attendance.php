<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Attendance extends Model
{
    use HasFactory;

    protected $table = 'attendance';

    protected $fillable = [
        'user_id',
        'attendance_date',
        'check_in_time',
        'check_out_time',
        'gym_duration_minutes',
        'status',
    ];

    protected $casts = [
        'attendance_date' => 'date',
        'check_in_time' => 'datetime',
        'check_out_time' => 'datetime',
        'gym_duration_minutes' => 'integer',
    ];

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    /**
     * Calculate attendance percentage for a user
     */
    public static function getAttendancePercentage($userId, $days = 30): float
    {
        $startDate = now()->subDays($days);
        $totalDays = $days;
        
        $attendedDays = self::where('user_id', $userId)
            ->where('status', 'present')
            ->where('attendance_date', '>=', $startDate)
            ->distinct('attendance_date')
            ->count();

        return $totalDays > 0 ? ($attendedDays / $totalDays) * 100 : 0;
    }

    /**
     * Check if user has been inactive for specified days
     */
    public static function isInactive($userId, $days = 7): bool
    {
        $lastAttendance = self::where('user_id', $userId)
            ->whereDate('attendance_date', '>=', now()->subDays($days))
            ->orderBy('attendance_date', 'desc')
            ->first();

        return !$lastAttendance;
    }
}
