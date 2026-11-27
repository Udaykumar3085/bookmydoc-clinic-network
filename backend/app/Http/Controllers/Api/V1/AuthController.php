<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\RegisterRequest;
use App\Http\Requests\Auth\LoginRequest;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Hash;

class AuthController extends Controller
{
    public function register(RegisterRequest $request): JsonResponse
    {
        $validated = $request->validated();

        if (strlen($validated['password']) > 72) {
            return response()->json([
                'message' => 'The given data was invalid.',
                'errors' => [
                    'password' => [
                        'The password must not exceed 72 bytes.',
                    ],
                ],
            ], 422);
        }

        $user = new User();

        $user->name = $validated['name'];
        $user->email = $validated['email'];
        $user->password = $validated['password'];
        $user->role = User::ROLE_PATIENT;

        $user->save();

        return response()->json([
            'message' => 'Patient account created successfully.',
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'role' => $user->role,
                'created_at' => $user->created_at,
            ],
        ], 201);
    }

    public function login(LoginRequest $request): JsonResponse
    {
        $validated = $request->validated();

        if (strlen($validated['password']) > 72) {
            return response()->json([
                'message' => 'Invalid email or password.',
            ], 401);
        }

        $user = User::where('email', $validated['email'])->first();

        if (!$user || !Hash::check(
            $validated['password'],
            $user->password
        )) {
            return response()->json([
                'message' => 'Invalid email or password.',
            ], 401);
        }

        $expiresAt = now()->addHours(8);

        $token = $user->createToken(
            'bookmydoc-access-token',
            ['*'],
            $expiresAt
        )->plainTextToken;

        return response()->json([
            'message' => 'Login successful.',
            'token' => $token,
            'token_type' => 'Bearer',
            'expires_at' => $expiresAt->toISOString(),
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'role' => $user->role,
            ],
        ], 200);
    }

    public function logout(\Illuminate\Http\Request $request): JsonResponse
    {
        $token = $request->user()->currentAccessToken();

        if (!$token instanceof \Laravel\Sanctum\PersonalAccessToken) {
            return response()->json([
                'message' => 'A valid access token is required.',
            ], 401);
        }

        $token->delete();

        return response()->json([
            'message' => 'Logged out successfully.',
        ], 200);
    }
}
