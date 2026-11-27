<?php

use App\Http\Controllers\Api\V1\ClinicController;

use App\Http\Controllers\Api\V1\AuthController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

Route::get('/user', function (Request $request) {
    return $request->user();
})->middleware('auth:sanctum');

Route::prefix('v1')->group(function () {

    Route::prefix('auth')->group(function () {

        Route::post('/register', [AuthController::class, 'register'])
            ->middleware('throttle:5,1')
            ->name('api.v1.auth.register');

        Route::post('/login', [AuthController::class, 'login'])
            ->middleware('throttle:5,1')
            ->name('api.v1.auth.login');

        Route::middleware('auth:sanctum')->group(function () {

            Route::post('/logout', [AuthController::class, 'logout'])
                ->name('api.v1.auth.logout');

        });

    });

});

Route::prefix('v1')->middleware('auth:sanctum')->group(function () {

    Route::get('/patient/dashboard', function (Request $request) {
        return response()->json([
            'message' => 'Patient dashboard access granted.',
            'role' => $request->user()->role,
        ]);
    })->middleware('role:patient')
      ->name('api.v1.patient.dashboard');

    Route::get('/doctor/dashboard', function (Request $request) {
        return response()->json([
            'message' => 'Doctor dashboard access granted.',
            'role' => $request->user()->role,
        ]);
    })->middleware('role:doctor')
      ->name('api.v1.doctor.dashboard');

    Route::get('/admin/dashboard', function (Request $request) {
        return response()->json([
            'message' => 'Admin dashboard access granted.',
            'role' => $request->user()->role,
        ]);
    })->middleware('role:admin')
      ->name('api.v1.admin.dashboard');

});


/*
|--------------------------------------------------------------------------
| Clinic Management API
|--------------------------------------------------------------------------
*/

Route::prefix('v1')->group(function () {

    Route::get('/clinics', [ClinicController::class, 'index'])
        ->middleware('throttle:60,1')
        ->name('api.v1.clinics.index');

    Route::get('/clinics/{clinic}', [ClinicController::class, 'show'])
        ->middleware('throttle:60,1')
        ->name('api.v1.clinics.show');

    Route::prefix('admin')
        ->middleware(['auth:sanctum', 'role:admin', 'throttle:60,1'])
        ->group(function () {

            Route::get('/clinics', [ClinicController::class, 'adminIndex'])
                ->name('api.v1.admin.clinics.index');

            Route::get('/clinics/{clinic}', [ClinicController::class, 'adminShow'])
                ->name('api.v1.admin.clinics.show');

            Route::post('/clinics', [ClinicController::class, 'store'])
                ->name('api.v1.admin.clinics.store');

            Route::patch('/clinics/{clinic}', [ClinicController::class, 'update'])
                ->name('api.v1.admin.clinics.update');

            Route::patch('/clinics/{clinic}/deactivate', [ClinicController::class, 'deactivate'])
                ->name('api.v1.admin.clinics.deactivate');
        });
});

// Doctor Management APIs
Route::prefix('v1')->group(function () {

    // Public doctor directory
    Route::middleware('throttle:60,1')->group(function () {

        Route::get('/doctors', [
            \App\Http\Controllers\Api\V1\DoctorController::class,
            'index'
        ]);

        Route::get('/doctors/{doctor}', [
            \App\Http\Controllers\Api\V1\DoctorController::class,
            'show'
        ])->whereNumber('doctor');

    });

    // Administrator doctor management
    Route::prefix('admin')
        ->middleware(['auth:sanctum', 'role:admin', 'throttle:60,1'])
        ->group(function () {

            Route::get('/doctors', [
                \App\Http\Controllers\Api\V1\DoctorController::class,
                'adminIndex'
            ]);

            Route::get('/doctors/{doctor}', [
                \App\Http\Controllers\Api\V1\DoctorController::class,
                'adminShow'
            ])->whereNumber('doctor');

            Route::post('/doctors', [
                \App\Http\Controllers\Api\V1\DoctorController::class,
                'store'
            ]);

            Route::patch('/doctors/{doctor}', [
                \App\Http\Controllers\Api\V1\DoctorController::class,
                'update'
            ])->whereNumber('doctor');

            Route::patch('/doctors/{doctor}/deactivate', [
                \App\Http\Controllers\Api\V1\DoctorController::class,
                'deactivate'
            ])->whereNumber('doctor');

            Route::put('/doctors/{doctor}/clinics', [
                \App\Http\Controllers\Api\V1\DoctorController::class,
                'assignClinics'
            ])->whereNumber('doctor');

            Route::patch('/doctors/{doctor}/account', [
                \App\Http\Controllers\Api\V1\DoctorController::class,
                'linkAccount'
            ])->whereNumber('doctor');

        });

});


// Doctor Account Management APIs

Route::prefix('v1/admin')
    ->middleware(['auth:sanctum', 'role:admin', 'throttle:60,1'])
    ->group(function () {

        Route::get(
            '/doctor-accounts',
            [
                \App\Http\Controllers\Api\V1\DoctorAccountController::class,
                'index'
            ]
        )->name('admin.doctor-accounts.index');

        Route::post(
            '/doctor-accounts',
            [
                \App\Http\Controllers\Api\V1\DoctorAccountController::class,
                'store'
            ]
        )->middleware('throttle:10,1,doctor-account-create:')
         ->name('admin.doctor-accounts.store');

    });
