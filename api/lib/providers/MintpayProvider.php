<?php
/**
 * 001studio | Mintpay BNPL Provider Adapter Stub
 * Implement start() and verify() using Mintpay's official merchant API docs once approved.
 */

declare(strict_types=1);

require_once __DIR__ . '/ProviderInterface.php';

class MintpayProvider implements PaymentProviderInterface
{
    public function start(array $order, array $items): array
    {
        $enabled = filter_var(env_val('MINTPAY_ENABLED', 'false'), FILTER_VALIDATE_BOOLEAN);
        if (!$enabled) {
            throw new RuntimeException('Mintpay Buy Now Pay Later is coming soon. Please use Card, COD, or Bank Transfer.');
        }

        // TODO: Integrate Mintpay session creation API with MINTPAY_MERCHANT_ID, MINTPAY_MERCHANT_SECRET
        throw new RuntimeException('Mintpay adapter not yet implemented.');
    }

    public function verify(array $payload): array
    {
        return ['valid' => false];
    }
}
