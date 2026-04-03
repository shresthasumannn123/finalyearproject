<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class WorkoutPlan extends Model
{
    use HasFactory;

    protected $fillable = [
        'trainer_id',
        'member_id',
        'title',
        'workout_details',
        'schedule_date',
        'status',
        'frequency',
        'active_days',
        'plan_start_date',
        'plan_end_date',
        'is_active',
    ];

    protected $casts = [
        'schedule_date' => 'date',
        'plan_start_date' => 'date',
        'plan_end_date' => 'date',
        'is_active' => 'boolean',
        'active_days' => 'array',
    ];

    public function trainer()
    {
        return $this->belongsTo(User::class, 'trainer_id');
    }

    public function member()
    {
        return $this->belongsTo(User::class, 'member_id');
    }

    public function days()
    {
        return $this->hasMany(WorkoutPlanDay::class)->orderBy('day_order');
    }
}
