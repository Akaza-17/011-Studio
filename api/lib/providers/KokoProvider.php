<?php
/**
 * 001studio | KOKO BNPL Provider Adapter Stub
 * Implement start() and verify() using KOKO's official merchant API docs once approved.
 */

declare(strict_types=1);

require_once __DIR__ . '/ProviderInterface.php';

class KokoProvider implements PaymentProviderInterface
{
    public function start(array $order, array $items): array
    {
        $enabled = filter_var(env_val('KOKO_ENABLED', 'false'), FILTER_VALIDATE_BOOLEAN);
        if (!$enabled) {
            throw new RuntimeException('KOKO Buy Now Pay Later is coming soon. Please use Card, COD, or Bank Transfer.');
        }

        // TODO: Integrate KOKO session creation API with KOKO_MERCHANT_ID, KOKO_API_KEY, KOKO_PRIVATE_KEY
        throw new RuntimeException('KOKO adapter not yet implemented.');
    }

    public function verify(array $payload): array
    {
        return ['valid' => false];
    }
}
