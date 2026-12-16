<?php
/**
 * 001studio | PayHere Payment Provider Adapter
 * Supports Sandbox & Live PayHere Checkout + MD5 Signature Verification.
 */

declare(strict_types=1);

require_once __DIR__ . '/ProviderInterface.php';

class PayHereProvider implements PaymentProviderInterface
{
    private string $merchantId;
    private string $merchantSecret;
    private bool $sandbox;
    private string $appUrl;

    public function __construct()
    {
        $this->merchantId = env_val('PAYHERE_MERCHANT_ID');
        $this->merchantSecret = env_val('PAYHERE_MERCHANT_SECRET');
        $this->sandbox = filter_var(env_val('PAYHERE_SANDBOX', 'true'), FILTER_VALIDATE_BOOLEAN);
        $this->appUrl = rtrim(env_val('APP_URL', 'http://localhost/001/001'), '/');
    }

    public function isConfigured(): bool
    {
        return $this->merchantId !== '' && $this->merchantSecret !== '';
    }

    private function md5Upper(string $value): string
    {
        return strtoupper(md5($value));
    }

    public function start(array $order, array $items): array
    {
        if (!$this->isConfigured()) {
            throw new RuntimeException('PayHere credentials are not configured on the server.');
        }

        $orderId = (string)$order['id'];
        $amount = number_format((float)$order['total_lkr'], 2, '.', '');
        $currency = 'LKR';

        $hash = $this->md5Upper(
            $this->merchantId .
            $orderId .
            $amount .
            $currency .
            $this->md5Upper($this->merchantSecret)
        );

        $nameParts = preg_split('/\s+/', trim((string)$order['customer_name']), 2);
        $firstName = $nameParts[0] ?? 'Customer';
        $lastName = $nameParts[1] ?? '-';

        $itemSummary = implode(', ', array_map(
            static fn(array $i): string => "{$i['title']} ({$i['size']} x{$i['qty']})",
            $items
        ));
        if (strlen($itemSummary) > 120) {
            $itemSummary = substr($itemSummary, 0, 117) . '...';
        }

        $action = $this->sandbox
            ? 'https://sandbox.payhere.lk/pay/checkout'
            : 'https://www.payhere.lk/pay/checkout';

        return [
            'type'   => 'form',
            'action' => $action,
            'fields' => [
                'merchant_id' => $this->merchantId,
                'return_url'  => "{$this->appUrl}/order.html?id={$orderId}",
                'cancel_url'  => "{$this->appUrl}/order.html?id={$orderId}&cancelled=1",
                'notify_url'  => "{$this->appUrl}/api/payment-notify.php?provider=payhere",
                'order_id'    => $orderId,
                'items'       => $itemSummary ?: "001studio Order #{$order['order_no']}",
                'currency'    => $currency,
                'amount'      => $amount,
                'first_name'  => $firstName,
                'last_name'   => $lastName,
                'email'       => (string)($order['email'] ?: 'customer@001studio.lk'),
                'phone'       => (string)$order['phone'],
                'address'     => (string)$order['address'],
                'city'        => (string)$order['district'],
                'country'     => 'Sri Lanka',
                'hash'        => $hash,
            ],
        ];
    }

    public function verify(array $payload): array
    {
        $merchantId      = (string)($payload['merchant_id'] ?? '');
        $orderId         = (string)($payload['order_id'] ?? '');
        $payhereAmount   = (string)($payload['payhere_amount'] ?? '');
        $payhereCurrency = (string)($payload['payhere_currency'] ?? '');
        $statusCode      = (string)($payload['status_code'] ?? '');
        $md5sig          = strtoupper((string)($payload['md5sig'] ?? ''));
        $paymentId       = (string)($payload['payment_id'] ?? '');

        if ($this->merchantSecret === '' || $merchantId !== $this->merchantId || $orderId === '' || $md5sig === '') {
            return ['valid' => false];
        }

        $localSig = $this->md5Upper(
            $merchantId .
            $orderId .
            $payhereAmount .
            $payhereCurrency .
            $statusCode .
            $this->md5Upper($this->merchantSecret)
        );

        if (!hash_equals($localSig, $md5sig)) {
            return ['valid' => false];
        }

        $status = match ($statusCode) {
            '2'        => 'paid',
            '-1'       => 'cancelled',
            '-2', '-3' => 'failed',
            default    => 'pending',
        };

        return [
            'valid'       => true,
            'orderId'     => $orderId,
            'status'      => $status,
            'providerRef' => $paymentId !== '' ? $paymentId : ($orderId . ':' . $statusCode),
            'statusCode'  => $statusCode,
            'amount'      => (float)$payhereAmount,
            'currency'    => $payhereCurrency,
        ];
    }
}
