<?php
/**
 * 001studio | Payment Provider Adapter Interface
 */

declare(strict_types=1);

interface PaymentProviderInterface
{
    /**
     * Start a payment session for an order.
     * Returns ['type' => 'form', 'action' => string, 'fields' => array]
     *      or ['type' => 'redirect', 'url' => string]
     */
    public function start(array $order, array $items): array;

    /**
     * Verify an incoming server-to-server webhook/callback payload.
     * Returns [
     *   'valid'       => bool,
     *   'orderId'     => string,
     *   'status'      => 'paid'|'failed'|'cancelled'|'pending',
     *   'providerRef' => string,
     *   'statusCode'  => string,
     *   'amount'      => float,
     *   'currency'    => string,
     * ]
     */
    public function verify(array $payload): array;
}
