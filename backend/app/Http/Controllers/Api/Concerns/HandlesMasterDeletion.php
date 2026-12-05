<?php

namespace App\Http\Controllers\Api\Concerns;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\QueryException;
use Illuminate\Http\JsonResponse;

trait HandlesMasterDeletion
{
    /**
     * Hapus entitas master secara aman dengan penanganan FK restrict (BR-10).
     */
    protected function safeDelete(Model $model, string $successMessage, string $conflictMessage): JsonResponse
    {
        try {
            $model->delete();
        } catch (QueryException $e) {
            if (in_array((string) $e->getCode(), ['23503', '23000'], true)) {
                return response()->json([
                    'message' => $conflictMessage,
                ], 409);
            }

            throw $e;
        }

        return response()->json([
            'message' => $successMessage,
        ]);
    }
}
