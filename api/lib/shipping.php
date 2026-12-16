<?php
/**
 * 001studio | Authoritative Server-Side Shipping & District Rules
 */

declare(strict_types=1);

function district_zone_map(): array
{
    return [
        'Colombo'      => 'western',
        'Gampaha'      => 'western',
        'Kalutara'     => 'western',
        'Kurunegala'   => 'outstation',
        'Kandy'        => 'outstation',
        'Matale'       => 'outstation',
        'Nuwara Eliya' => 'outstation',
        'Galle'        => 'outstation',
        'Matara'       => 'outstation',
        'Hambantota'   => 'outstation',
        'Puttalam'     => 'outstation',
        'Anuradhapura' => 'outstation',
        'Polonnaruwa'  => 'outstation',
        'Badulla'      => 'outstation',
        'Monaragala'   => 'outstation',
        'Ratnapura'    => 'outstation',
        'Kegalle'      => 'outstation',
        'Jaffna'       => 'outstation',
        'Kilinochchi'  => 'outstation',
        'Mannar'       => 'outstation',
        'Vavuniya'     => 'outstation',
        'Mullaitivu'   => 'outstation',
        'Batticaloa'   => 'outstation',
        'Ampara'       => 'outstation',
        'Trincomalee'  => 'outstation',
    ];
}

function calculate_shipping_lkr(PDO $pdo, float $subtotalLkr, string $district): float
{
    $stmt = $pdo->query('SELECT shipping FROM store_settings WHERE id = 1');
    $row = $stmt->fetch();
    $cfg = $row ? json_decode((string)$row['shipping'], true) : [];

    $freeThreshold = (float)($cfg['freeShippingThreshold'] ?? 15000);
    if ($subtotalLkr >= $freeThreshold) {
        return 0.0;
    }

    $zones = district_zone_map();
    $zone = $zones[$district] ?? 'outstation';

    if ($zone === 'western') {
        return (float)($cfg['westernProvinceRate'] ?? 350);
    }

    return (float)($cfg['outstationRate'] ?? 450);
}
