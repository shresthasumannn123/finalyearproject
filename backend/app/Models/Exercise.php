<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Exercise extends Model
{
    use HasFactory;

    protected $table = 'exercises';

    protected $fillable = [
        'workout_plan_day_id',
        'exercise_name',
        'sets',
        'reps',
        'weight_kg',
        'notes',
        'order',
    ];

    protected $casts = [
        'weight_kg' => 'decimal:2',
    ];

    public function workoutPlanDay()
    {
        return $this->belongsTo(WorkoutPlanDay::class);
    }

    public function completions()
    {
        return $this->hasMany(MemberWorkoutCompletion::class);
    }
}
