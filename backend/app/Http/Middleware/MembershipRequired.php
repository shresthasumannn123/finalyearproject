<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class MembershipRequired
{
    /**
     * Handle an incoming request.
     * Ensures user has an active membership.
     */
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if (!$user) {
            return response()->json([
                'message' => 'Unauthorized. Authentication required.'
            ], 401);
        }

        // Only members need to check membership status
        if ($user->role === 'member') {
            $activeMembership = $user->memberships()
                ->where('status', 'active')
                ->first();

            if (!$activeMembership || !$activeMembership->isActive()) {
                return response()->json([
                    'message' => 'Membership expired or not found. Please purchase a membership to continue.',
                    'error' => 'NO_ACTIVE_MEMBERSHIP'
                ], 403);
            }
        }

        return $next($request);
    }
}
