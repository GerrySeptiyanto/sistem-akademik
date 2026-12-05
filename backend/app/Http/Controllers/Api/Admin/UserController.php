<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Api\Concerns\HandlesMasterDeletion;
use App\Http\Controllers\Controller;
use App\Http\Requests\StoreUserRequest;
use App\Http\Requests\UpdateUserRequest;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class UserController extends Controller
{
    use HandlesMasterDeletion;

    /**
     * @return array<string, mixed>
     */
    private function formatUser(User $user): array
    {
        $user->loadMissing(['mahasiswa:id_mahasiswa,id_user,nama', 'dosen:id_dosen,id_user,nama']);

        return [
            'id_user' => $user->id_user,
            'username' => $user->username,
            'role' => $user->role,
            'linked_name' => $user->mahasiswa?->nama ?? $user->dosen?->nama ?? null,
            'created_at' => $user->created_at,
            'updated_at' => $user->updated_at,
        ];
    }

    /**
     * Tampilkan daftar akun user beserta filter pencarian dan role (UC-A01).
     */
    public function index(Request $request): JsonResponse
    {
        $search = trim((string) $request->query('search', ''));
        $role = trim((string) $request->query('role', ''));

        $users = User::query()
            ->with(['mahasiswa:id_mahasiswa,id_user,nama', 'dosen:id_dosen,id_user,nama'])
            ->when($role !== '', fn ($q) => $q->where('role', $role))
            ->when($search !== '', function ($q) use ($search) {
                $keyword = '%'.mb_strtolower($search).'%';
                $q->whereRaw('LOWER(username) LIKE ?', [$keyword]);
            })
            ->orderBy('id_user')
            ->get()
            ->map(fn (User $user) => $this->formatUser($user));

        return response()->json([
            'data' => $users,
        ]);
    }

    /**
     * Tambah akun user baru (UC-A01).
     */
    public function store(StoreUserRequest $request): JsonResponse
    {
        $user = User::create($request->validated());

        return response()->json([
            'message' => 'Data user berhasil ditambahkan.',
            'data' => $this->formatUser($user),
        ], 201);
    }

    /**
     * Tampilkan detail user.
     */
    public function show(User $user): JsonResponse
    {
        return response()->json([
            'data' => $this->formatUser($user),
        ]);
    }

    /**
     * Perbarui data akun user (UC-A01).
     */
    public function update(UpdateUserRequest $request, User $user): JsonResponse
    {
        $validated = $request->validated();

        $payload = [
            'username' => $validated['username'],
            'role' => $validated['role'],
        ];

        if (! empty($validated['password'])) {
            $payload['password'] = $validated['password'];
        }

        $user->update($payload);

        return response()->json([
            'message' => 'Data user berhasil diperbarui.',
            'data' => $this->formatUser($user->fresh()),
        ]);
    }

    /**
     * Hapus akun user jika tidak sedang login dan tidak terhubung ke mahasiswa/dosen (BR-10).
     */
    public function destroy(Request $request, User $user): JsonResponse
    {
        if ((int) $request->user()?->id_user === (int) $user->id_user) {
            return response()->json([
                'message' => 'Tidak dapat menghapus akun admin yang sedang login.',
            ], 409);
        }

        if ($user->mahasiswa()->exists() || $user->dosen()->exists()) {
            return response()->json([
                'message' => 'Akun user tidak dapat dihapus karena masih terhubung dengan data mahasiswa atau dosen.',
            ], 409);
        }

        $user->tokens()->delete();

        return $this->safeDelete(
            $user,
            'Data user berhasil dihapus.',
            'Akun user tidak dapat dihapus karena masih digunakan oleh data lain.'
        );
    }
}
