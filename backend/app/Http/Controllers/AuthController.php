<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    private function serializeUser(User $user): array
    {
        return [
            'id' => $user->id,
            'first_name' => $user->first_name,
            'last_name' => $user->last_name,
            'email' => $user->email,
            'phone' => $user->phone,
            'address' => $user->address,
            'specialization' => $user->specialization,
            'experience' => $user->experience,
            'profile_photo_url' => $user->profile_photo_url,
            'role' => $user->role,
        ];
    }

    /**
     * Google OAuth Handler
     */
    public function googleAuth(Request $request)
    {
        $validated = $request->validate([
            'token' => 'required|string',
        ]);

        try {
            // The frontend uses useGoogleLogin() which returns an access_token.
            // We use it to fetch user info from Google's userinfo endpoint.
            $response = \Illuminate\Support\Facades\Http::withHeaders([
                'Authorization' => 'Bearer ' . $validated['token'],
            ])->get('https://www.googleapis.com/oauth2/v3/userinfo');

            if ($response->failed()) {
                return response()->json([
                    'message' => 'Invalid Google token',
                ], 401);
            }

            $payload = $response->json();
            $googleId = $payload['sub'] ?? null;
            $email = $payload['email'] ?? null;

            if (!$googleId || !$email) {
                return response()->json([
                    'message' => 'Missing required Google data',
                ], 401);
            }

            $firstName = $payload['given_name'] ?? 'User';
            $lastName = $payload['family_name'] ?? '';

            // Find or create user
            $user = User::where('email', $email)->first();

            if (!$user) {
                $user = User::create([
                    'first_name' => $firstName,
                    'last_name' => $lastName,
                    'name' => $firstName . ' ' . $lastName,
                    'email' => $email,
                    'password' => Hash::make(uniqid()),
                    'google_id' => $googleId,
                    'role' => 'member',
                ]);
            }

            $token = $user->createToken('auth_token')->plainTextToken;

            return response()->json([
                'message' => 'Google authentication successful',
                'token' => $token,
                'user' => $this->serializeUser($user),
            ], 200);
        } catch (\Exception $e) {
            return response()->json([
                'message' => 'Google authentication failed',
                'error' => $e->getMessage(),
            ], 400);
        }
    }

    /**
     * Register a new user
     */
    public function register(Request $request)
    {
        $validated = $request->validate([
            'first_name' => 'required|string|max:255',
            'last_name' => 'required|string|max:255',
            'email' => 'required|string|email|max:255|unique:users',
            'password' => 'required|string|min:8|confirmed',
        ]);

        try {
            $user = User::create([
                'first_name' => $validated['first_name'],
                'last_name' => $validated['last_name'],
                'name' => $validated['first_name'] . ' ' . $validated['last_name'],
                'email' => $validated['email'],
                'password' => Hash::make($validated['password']),
                'role' => 'member', // Default role for new registrations
            ]);

            $token = $user->createToken('auth_token')->plainTextToken;

            return response()->json([
                'message' => 'User registered successfully',
                'token' => $token,
                'user' => $this->serializeUser($user),
            ], 201);
        } catch (\Exception $e) {
            return response()->json([
                'message' => 'Registration failed',
                'error' => $e->getMessage(),
            ], 400);
        }
    }

    /**
     * Login user
     */
    public function login(Request $request)
    {
        $validated = $request->validate([
            'email' => 'required|string|email',
            'password' => 'required|string',
        ]);

        $user = User::where('email', $validated['email'])->first();

        if (!$user || !Hash::check($validated['password'], $user->password)) {
            return response()->json([
                'message' => 'The provided credentials are incorrect.',
            ], 401);
        }

        $token = $user->createToken('auth_token')->plainTextToken;

        return response()->json([
            'message' => 'Login successful',
            'token' => $token,
            'user' => $this->serializeUser($user),
        ], 200);
    }

    /**
     * Logout user
     */
    public function logout(Request $request)
    {
        $request->user()->currentAccessToken()->delete();

        return response()->json([
            'message' => 'Logged out successfully',
        ], 200);
    }

    /**
     * Get current user
     */
    public function getCurrentUser(Request $request)
    {
        $user = $request->user();

        return response()->json([
            'user' => $this->serializeUser($user),
        ], 200);
    }

    public function updateProfile(Request $request)
    {
        $user = $request->user();

        $validated = $request->validate([
            'first_name' => 'required|string|max:255',
            'last_name' => 'required|string|max:255',
            'email' => 'required|string|email|max:255|unique:users,email,' . $user->id,
            'phone' => 'nullable|string|max:20',
            'address' => 'nullable|string|max:255',
            'specialization' => 'nullable|string|max:255',
            'experience' => 'nullable|string|max:255',
        ]);

        // Non-trainers should not update trainer-only fields.
        if ($user->role !== 'trainer') {
            unset($validated['specialization'], $validated['experience']);
        }

        $validated['name'] = $validated['first_name'] . ' ' . $validated['last_name'];
        $user->update($validated);

        return response()->json([
            'message' => 'Profile updated successfully',
            'user' => $this->serializeUser($user->fresh()),
        ], 200);
    }
}
