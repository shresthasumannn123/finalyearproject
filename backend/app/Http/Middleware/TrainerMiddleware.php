<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class TrainerMiddleware
{
    /**
     * Handle an incoming request.
     */
    public function handle(Request $request, Closure $next): Response
    {
        if (!$request->user() || $request->user()->role !== 'trainer') {
            return response()->json([
                'message' => 'Unauthorized. Trainer access required.'
            ], 403);
        }

        return $next($request);
    }
}
