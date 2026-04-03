<?php

require __DIR__ . '/vendor/autoload.php';

$app = require __DIR__ . '/bootstrap/app.php';
$kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();

use App\Models\User;

$u = User::where('role', 'trainer')->first();
if (!$u) {
    echo "no trainer\n";
    exit(0);
}

echo 'id=' . $u->id . "\n";
echo 'profile_photo_url=' . ($u->profile_photo_url ?? 'NULL') . "\n";
