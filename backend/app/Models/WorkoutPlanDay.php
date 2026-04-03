<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class WorkoutPlanDay extends Model
{
    use HasFactory;

    protected $table = 'workout_plan_days';

    protected $fillable = [
        'workout_plan_id',
        'day_name',
        'day_order',
        'notes',
    ];

    public function workoutPlan()
    {
        return $this->belongsTo(WorkoutPlan::class);
    }

    public function exercises()
    {
        return $this->hasMany(Exercise::class);
    }
}
