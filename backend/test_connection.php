<?php
echo "=== Testing Database Connection ===\n\n";

// Test 1: TCP/IP connection
echo "Test 1: TCP/IP Connection (127.0.0.1:3306)\n";
try {
    $pdo = new PDO('mysql:host=127.0.0.1;port=3306', 'root', '');
    echo "✓ Connected successfully\n";
    $result = $pdo->query("SELECT VERSION()")->fetch();
    echo "MySQL Version: " . $result[0] . "\n";
} catch (Exception $e) {
    echo "✗ Connection failed: " . $e->getMessage() . "\n";
}

// Test 2: Localhost connection
echo "\nTest 2: Localhost Connection\n";
try {
    $pdo = new PDO('mysql:host=localhost', 'root', '');
    echo "✓ Connected successfully\n";
} catch (Exception $e) {
    echo "✗ Connection failed: " . $e->getMessage() . "\n";
}

// Test 3: Unix socket
echo "\nTest 3: Unix Socket Connection\n";
try {
    $pdo = new PDO('mysql:unix_socket=/tmp/mysql.sock', 'root', '');
    echo "✓ Connected successfully\n";
} catch (Exception $e) {
    echo "✗ Connection failed: " . $e->getMessage() . "\n";
}

// Test 4: Using named pipe
echo "\nTest 4: Named Pipe Connection\n";
try {
    $pdo = new PDO('mysql:host=.;named_pipe=MySQL', 'root', '');
    echo "✓ Connected successfully\n";
} catch (Exception $e) {
    echo "✗ Connection failed: " . $e->getMessage() . "\n";
}

// Test 5: Check available databases
echo "\nTest 5: Available Databases\n";
try {
    $pdo = new PDO('mysql:host=127.0.0.1;port=3306', 'root', '');
    $stmt = $pdo->query("SHOW DATABASES");
    $databases = $stmt->fetchAll(PDO::FETCH_COLUMN);
    echo "Databases found: " . count($databases) . "\n";
    if (in_array('zymfitness', $databases)) {
        echo "✓ zymfitness database exists\n";
        
        // Check tables in zymfitness
        $pdo->exec("USE zymfitness");
        $stmt = $pdo->query("SHOW TABLES");
        $tables = $stmt->fetchAll(PDO::FETCH_COLUMN);
        echo "Tables in zymfitness: " . count($tables) . "\n";
        if (in_array('users', $tables)) {
            echo "✓ users table exists\n";
            $result = $pdo->query("SELECT COUNT(*) FROM users")->fetch();
            echo "Users count: " . $result[0] . "\n";
        } else {
            echo "✗ users table NOT found\n";
        }
    } else {
        echo "✗ zymfitness database NOT found\n";
    }
} catch (Exception $e) {
    echo "✗ Error: " . $e->getMessage() . "\n";
}
