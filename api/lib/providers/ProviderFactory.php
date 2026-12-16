<?php
/**
 * 001studio | Payment Provider Factory
 */

declare(strict_types=1);

require_once __DIR__ . '/PayHereProvider.php';
require_once __DIR__ . '/KokoProvider.php';
require_once __DIR__ . '/MintpayProvider.php';

function get_payment_provider(string $method): PaymentProviderInterface
{
    return match ($method) {
        'card'    => new PayHereProvider(),
        'koko'    => new KokoProvider(),
        'mintpay' => new MintpayProvider(),
        default   => throw new InvalidArgumentException("Unsupported online payment method: {$method}"),
    };
}
