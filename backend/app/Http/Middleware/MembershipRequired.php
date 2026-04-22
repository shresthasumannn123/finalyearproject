<?php

namespace App\Http\Middleware;

use App\Models\UserMembership;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class MembershipRequired
{
    /**
     * Handle an incoming request.
     * Ensures user has an active membership for write operations.
     * Read operations (GET) are allowed without membership.
     */
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if (!$user) {
            return response()->json([
                'message' => 'Unauthorized. Authentication required.'
            ], 401);
        }

        // Only members need to check membership status for certain operations
        if ($user->role === 'member') {
            // Allow GET requests without membership (viewing data)
            if ($request->isMethod('GET')) {
                return $next($request);
            }

            // For POST/PUT/DELETE operations, require active membership
            $activeMembership = UserMembership::getActiveForUser($user->id);

            if (!$activeMembership) {
                return response()->json([
                    'message' => 'Active membership required to perform this action. Please purchase a membership to continue.',
                    'error' => 'NO_ACTIVE_MEMBERSHIP'
                ], 403);
            }
        }

        return $next($request);
    }
}
