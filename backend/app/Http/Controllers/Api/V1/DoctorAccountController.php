<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DoctorAccountController extends Controller
{
    /**
     * List doctor accounts that are not linked to a doctor profile.
     */
    public function index(Request $request): JsonResponse
    {
        abort_unless($request->user()?->isAdmin(), 403);

        $validated = $request->validate([
            'search' => ['sometimes', 'nullable', 'string', 'max:150'],
            'per_page' => ['sometimes', 'integer', 'min:1', 'max:100'],
            'page' => ['sometimes', 'integer', 'min:1'],
        ]);

        $query = User::query()
            ->select(['id', 'name', 'email'])
            ->where('role', 'doctor')
            ->whereDoesntHave('doctor');

        $search = trim($validated['search'] ?? '');

        if ($search !== '') {
            $query->where(function ($builder) use ($search) {
                $builder
                    ->where('name', 'like', '%' . $search . '%')
                    ->orWhere('email', 'like', '%' . $search . '%');
            });
        }

        $accounts = $query
            ->orderBy('name')
            ->orderBy('id')
            ->paginate($validated['per_page'] ?? 20)
            ->withQueryString();

        return response()->json($accounts);
    }

    /**
     * Create a doctor login account.
     *
     * Only administrators may provision doctor accounts.
     */
    public function store(Request $request): JsonResponse
    {
        abort_unless($request->user()?->isAdmin(), 403);

        if (is_string($request->input('email'))) {
            $request->merge([
                'email' => strtolower(trim($request->input('email'))),
            ]);
        }

        if (is_string($request->input('name'))) {
            $request->merge([
                'name' => trim($request->input('name')),
            ]);
        }

        $validated = $request->validate([
            'name' => [
                'required',
                'string',
                'max:150',
            ],
            'email' => [
                'required',
                'string',
                'email',
                'max:255',
                'unique:users,email',
            ],
            'password' => [
                'required',
                'string',
                'confirmed',
                'min:12',
                'max:72',
            ],
            'role' => ['missing'],
            'user_id' => ['missing'],
            'doctor_id' => ['missing'],
        ]);

        if (strlen($validated['password']) > 72) {
            throw \Illuminate\Validation\ValidationException::withMessages([
                'password' => [
                    'The password must not exceed 72 bytes.',
                ],
            ]);
        }

        try {
            $user = new User();

            $user->name = $validated['name'];
            $user->email = $validated['email'];
            $user->password = \Illuminate\Support\Facades\Hash::make(
                $validated['password']
            );
            $user->role = 'doctor';

            $user->save();
        } catch (
            \Illuminate\Database\UniqueConstraintViolationException $exception
        ) {
            throw \Illuminate\Validation\ValidationException::withMessages([
                'email' => [
                    'An account with this email address already exists.',
                ],
            ]);
        }

        return response()->json([
            'message' => 'Doctor login account created successfully.',
            'data' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'role' => $user->role,
            ],
        ], 201);
    }

}
