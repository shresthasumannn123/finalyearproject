<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\AdminController;
use App\Http\Controllers\MemberController;
use App\Http\Controllers\TrainerController;
use App\Http\Controllers\MemberWorkoutController;
use App\Http\Controllers\KhaltiController;
use App\Http\Controllers\ProductController;

// Public routes
Route::post('/auth/google', [AuthController::class, 'googleAuth']);
Route::post('/register', [AuthController::class, 'register']);
Route::post('/login', [AuthController::class, 'login']);
Route::get('/plans', [AdminController::class, 'getPlans']);
// ─── Trainer routes ────────────────────────────
Route::get('/trainers', [AdminController::class, 'getTrainers']);
// ─── Product routes ─────────────────────────────
Route::get('/products', [ProductController::class, 'index']);
// ─── Gym Settings (public - for landing page) ────
Route::get('/gym-settings', [AdminController::class, 'getGymSettings']);

// Protected routes
Route::middleware('auth:sanctum')->group(function () {
    Route::get('/user', [AuthController::class, 'getCurrentUser']);
    Route::put('/user/profile', [AuthController::class, 'updateProfile']);
    Route::post('/logout', [AuthController::class, 'logout']);

    // Product purchase routes
    Route::post('/products/{id}/buy', [ProductController::class, 'buy']);
    Route::get('/my-product-orders', [ProductController::class, 'myOrders']);

    // ─── Admin routes ────────────────────────────────────
    Route::middleware('admin')->prefix('admin')->group(function () {
        // Dashboard
        Route::get('/dashboard-stats', [AdminController::class, 'getDashboardStats']);

        // Members
        Route::get('/members', [AdminController::class, 'getMembers']);
        Route::post('/members', [AdminController::class, 'addMember']);
        Route::put('/members/{id}', [AdminController::class, 'updateMember']);
        Route::delete('/members/{id}', [AdminController::class, 'deleteMember']);

        // Trainers
        Route::get('/trainers', [AdminController::class, 'getTrainers']);
        Route::post('/trainers', [AdminController::class, 'addTrainer']);
        Route::put('/trainers/{id}', [AdminController::class, 'updateTrainer']);
        Route::delete('/trainers/{id}', [AdminController::class, 'deleteTrainer']);

        // Assign trainer to member
        Route::post('/assign-trainer', [AdminController::class, 'assignTrainer']);

        // Membership Plans
        Route::get('/plans', [AdminController::class, 'getPlans']);
        Route::post('/plans', [AdminController::class, 'createPlan']);
        Route::put('/plans/{id}', [AdminController::class, 'updatePlan']);
        Route::delete('/plans/{id}', [AdminController::class, 'deletePlan']);
        Route::post('/assign-membership', [AdminController::class, 'assignMembership']);

        // Attendance
        Route::get('/attendance', [AdminController::class, 'getAllAttendance']);
        Route::post('/attendance', [AdminController::class, 'markAttendance']);

        // Workout Plans
        Route::get('/workout-plans', [AdminController::class, 'getWorkoutPlans']);
        Route::post('/workout-plans', [AdminController::class, 'createWorkoutPlan']);
        Route::put('/workout-plans/{id}', [AdminController::class, 'updateWorkoutPlan']);
        Route::delete('/workout-plans/{id}', [AdminController::class, 'deleteWorkoutPlan']);

        // Progress
        Route::get('/progress', [AdminController::class, 'getProgress']);
        Route::post('/progress', [AdminController::class, 'addProgress']);
        Route::put('/progress/{id}', [AdminController::class, 'updateProgress']);
        Route::delete('/progress/{id}', [AdminController::class, 'deleteProgress']);

        // Payments
        Route::get('/payments', [AdminController::class, 'getPayments']);
        Route::post('/payments', [AdminController::class, 'createPayment']);

        // Reports
        Route::get('/reports/members', [AdminController::class, 'getMemberReport']);
        Route::get('/reports/attendance', [AdminController::class, 'getAttendanceReport']);
        Route::get('/reports/payments', [AdminController::class, 'getPaymentReport']);

        // Products (Admin)
        Route::get('/products', [\App\Http\Controllers\ProductController::class, 'index']);
        Route::post('/products', [\App\Http\Controllers\ProductController::class, 'store']);
        Route::get('/products/{id}', [\App\Http\Controllers\ProductController::class, 'show']);
        Route::put('/products/{id}', [\App\Http\Controllers\ProductController::class, 'update']);
        Route::delete('/products/{id}', [\App\Http\Controllers\ProductController::class, 'destroy']);

        // Chart data
        Route::get('/charts/member-growth', [AdminController::class, 'getMemberGrowthChart']);
        Route::get('/charts/revenue', [AdminController::class, 'getRevenueChart']);
        Route::get('/charts/attendance', [AdminController::class, 'getAttendanceChart']);

        // Gym Settings
        Route::post('/gym-settings', [AdminController::class, 'updateGymSettings']);
        Route::delete('/gym-settings/delete', [AdminController::class, 'deleteGymPhoto']);
    });

    // ─── Trainer routes ──────────────────────────────────
    Route::middleware('trainer')->prefix('trainer')->group(function () {
        Route::get('/dashboard-stats', [TrainerController::class, 'getDashboardStats']);
        Route::get('/members', [TrainerController::class, 'getAssignedMembers']);

        // Attendance
        Route::get('/attendance', [TrainerController::class, 'getAttendance']);
        Route::post('/attendance', [TrainerController::class, 'markAttendance']);

        // Workout Plans
        Route::get('/workout-plans', [TrainerController::class, 'getWorkoutPlans']);
        Route::post('/workout-plans', [TrainerController::class, 'createWorkoutPlan']);
        Route::put('/workout-plans/{id}', [TrainerController::class, 'updateWorkoutPlan']);
        Route::delete('/workout-plans/{id}', [TrainerController::class, 'deleteWorkoutPlan']);

        // Progress
        Route::get('/progress', [TrainerController::class, 'getProgress']);
        Route::post('/progress', [TrainerController::class, 'addProgress']);
    });

    // ─── Member routes ───────────────────────────────────
    Route::middleware(['membership_required'])->prefix('member')->group(function () {
        Route::get('/membership', [MemberController::class, 'getMembership']);
        Route::get('/attendance', [MemberController::class, 'getAttendance']);
        Route::get('/payments', [MemberController::class, 'getPayments']);
        Route::post('/check-in', [MemberController::class, 'checkIn']);
        Route::post('/check-out', [MemberController::class, 'checkOut']);
        Route::get('/workout-plans', [MemberController::class, 'getWorkoutPlans']);
        Route::get('/progress', [MemberController::class, 'getProgress']);
        Route::get('/trainer', [MemberController::class, 'getTrainer']);

        // Daily Workout Routes
        Route::get('/workout-plan/active', [MemberWorkoutController::class, 'getActiveWorkoutPlan']);
        Route::get('/workout/today', [MemberWorkoutController::class, 'getTodayWorkout']);
        Route::get('/workout/today/summary', [MemberWorkoutController::class, 'getTodayWorkoutSummary']);
        Route::post('/workout/exercise/log', [MemberWorkoutController::class, 'logExerciseCompletion']);
    });

    // ─── Khalti Payment (Sandbox) ────────────────────────
    Route::post('/khalti/initiate', [KhaltiController::class, 'initiate']);
    Route::post('/khalti/verify', [KhaltiController::class, 'verify']);
});

