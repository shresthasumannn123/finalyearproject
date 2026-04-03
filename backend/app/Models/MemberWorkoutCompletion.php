<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class MemberWorkoutCompletion extends Model
{
    use HasFactory;

    protected $table = 'member_workout_completions';

    protected $fillable = [
        'member_id',
        'exercise_id',
        'completion_date',
        'sets_completed',
        'reps_completed',
        'weight_used_kg',
        'notes',
        'status',
    ];

    protected $casts = [
        'completion_date' => 'date',
        'weight_used_kg' => 'decimal:2',
    ];

    public function member()
    {
        return $this->belongsTo(User::class, 'member_id');
    }

    public function exercise()
    {
        return $this->belongsTo(Exercise::class);
    }
}
