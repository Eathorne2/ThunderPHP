<?php
namespace ThunderVisualIDE;

defined('ROOTPATH') or die('Direct script access denied');

// The runner installs executable source. Do not expose it through a proxy.
function localStudio(): bool
{
    $host = strtolower($_SERVER['HTTP_HOST'] ?? '');
    $remote = $_SERVER['REMOTE_ADDR'] ?? '';
    return in_array($remote, ['127.0.0.1', '::1', '::ffff:127.0.0.1'], true)
        && !isset($_SERVER['HTTP_FORWARDED']) && !isset($_SERVER['HTTP_X_FORWARDED_FOR'])
        && preg_match('/^(localhost|127\.0\.0\.1|\[::1\])(:[0-9]+)?$/D', $host);
}

function runToken(): string
{
    if (!localStudio()) {
        return '';
    }
    if (session_status() === PHP_SESSION_NONE && !headers_sent()) {
        @session_start();
    }
    if (session_status() !== PHP_SESSION_ACTIVE) {
        return '';
    }
    return $_SESSION['thunder_visual_ide_run'] ??= bin2hex(random_bytes(32));
}

function handleRun(): void
{
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    $token = runToken();
    if ($token === '' || !hash_equals($token, $_SERVER['HTTP_X_THUNDER_RUN'] ?? '')
        || ($_SERVER['HTTP_SEC_FETCH_SITE'] ?? 'same-origin') !== 'same-origin'
        || explode(';', $_SERVER['CONTENT_TYPE'] ?? '')[0] !== 'application/json') {
        http_response_code(403);
        echo json_encode(['error' => 'Run requires a local session. Reload the IDE on localhost and try again.']);
        exit;
    }
    try {
        $data = json_decode(file_get_contents('php://input'), true, 32, JSON_THROW_ON_ERROR);
        if (isset($data['deleteBuild'])) {
            $id = $data['deleteBuild'];
            if (!is_string($id) || ($data['confirmId'] ?? null) !== $id || count($data) !== 2) {
                throw new \RuntimeException('Confirm deletion using the exact plugin ID.');
            }
            deleteInstalledBuild($id);
            echo json_encode(['ok' => true, 'deleted' => $id]);
            exit;
        }
        $debugId = $data['debugId'] ?? null;
        if ($debugId !== null && (!is_string($debugId) || !preg_match('/^[a-f0-9]{32}$/D', $debugId))) {
            throw new \RuntimeException('Invalid trace identifier.');
        }
        if (isset($data['traceAction'])) {
            $active = $debugId !== null && ($_SESSION['tvi_debug']['id'] ?? '') === $debugId;
            if ($active && ($data['traceAction'] === 'stop' || $_SESSION['tvi_debug']['expires'] <= time())) {
                releasePause();
                unset($_SESSION['tvi_debug']);
                $active = false;
            }
            if ($active && $data['traceAction'] === 'resume'
                && ($data['ticket'] ?? '') === ($_SESSION['tvi_debug']['pause']['ticket'] ?? null)) {
                releasePause();
            }
            $pause = $active ? ($_SESSION['tvi_debug']['pause'] ?? null) : null;
            $after = (int)($data['after'] ?? 0);
            $events = $active ? array_values(array_filter($_SESSION['tvi_debug']['events'],
                static fn($event) => $event['seq'] > $after)) : [];
            echo json_encode(['ok' => true, 'active' => $active, 'pause' => $pause, 'events' => $events], JSON_INVALID_UTF8_SUBSTITUTE);
            exit;
        }
        if (($data['overwrite'] ?? null) !== true || !is_array($data['files'] ?? null)) {
            throw new \RuntimeException('Missing file list or overwrite confirmation.');
        }
        if ($debugId !== null && defined('USE_SESSIONS') && !USE_SESSIONS) {
            throw new \RuntimeException('Trace Run needs ThunderPHP sessions. Enable USE_SESSIONS or run without tracing.');
        }
        if (($data['migrateChanged'] ?? false) !== true) {
            foreach (array_keys($data['files']) as $path) {
                if (str_starts_with($path, 'migrations/') && str_ends_with($path, '.php')) {
                    throw new \RuntimeException('Reload the IDE to review the database migration notice before Run.');
                }
            }
        }
        $migrations = [];
        installBuild($data['files'], $migrations);
        releasePause();
        unset($_SESSION['tvi_debug']);
        if ($debugId !== null) {
            $_SESSION['tvi_debug'] = ['id' => $debugId, 'expires' => time() + 900, 'seq' => 0, 'events' => []];
        }
        echo json_encode(['ok' => true, 'migrations' => $migrations], JSON_INVALID_UTF8_SUBSTITUTE);
    } catch (\Throwable $e) {
        http_response_code(422);
        echo json_encode(['error' => $e->getMessage(), 'migrations' => $migrations ?? []], JSON_INVALID_UTF8_SUBSTITUTE);
    }
    exit;
}

// Use the same lock as installBuild. Check the whole tree before the first removal.
function deleteInstalledBuild(string $id): void
{
    if (!preg_match('/^[A-Za-z][A-Za-z0-9_-]*$/D', $id) || reservedName($id)
        || in_array(strtolower($id), ['thunder-visual-ide', strtolower(basename(__DIR__))], true)) {
        throw new \RuntimeException('Invalid or protected plugin ID.');
    }
    $lock = @fopen(__FILE__, 'rb');
    if (!$lock || !flock($lock, LOCK_EX | LOCK_NB)) {
        throw new \RuntimeException('The runner is busy. Try again after Run finishes.');
    }
    try {
        $root = dirname(__DIR__) . DIRECTORY_SEPARATOR . $id;
        clearstatcache(true);
        if (is_link($root) || !is_dir($root) || realpath($root) !== $root || $root === __DIR__) {
            throw new \RuntimeException("No regular plugin folder found at plugins/$id/.");
        }
        $config = $root . DIRECTORY_SEPARATOR . 'config.json';
        $entry = $root . DIRECTORY_SEPARATOR . 'plugin.php';
        foreach ([$config, $entry] as $file) {
            if (is_link($file) || !is_file($file) || realpath($file) !== $file) {
                throw new \RuntimeException('Cannot verify this plugin. Check config.json and plugin.php.');
            }
        }
        $manifest = json_decode((string)@file_get_contents($config), true);
        $header = @file_get_contents($entry, false, null, 0, 1024);
        if (($manifest['id'] ?? null) !== $id || ($manifest['type'] ?? null) !== 'Plugin'
            || !is_string($header) || !preg_match('/^<\?php\Rnamespace [a-zA-Z_]\w*;\R\R/', $header)
            || !str_contains($header, "defined('ROOTPATH') or die('Direct script access denied');")) {
            throw new \RuntimeException('This folder does not match the expected IDE build and plugin ID. Nothing was deleted.');
        }
        $paths = [];
        $device = @stat(dirname($root));
        if (!$device || !is_writable(dirname($root))) {
            throw new \RuntimeException('Cannot access the plugins directory for deletion.');
        }
        inspectBuildTree($root, $device['dev'], $paths);
        foreach ($paths as [$path, $directory]) {
            clearstatcache(true);
            if (is_link($path) || realpath($path) !== $path || ($directory ? !@rmdir($path) : !@unlink($path))) {
                throw new \RuntimeException("Deletion stopped. Some files may remain in plugins/$id/. Check permissions and open files.");
            }
            if (!$directory && str_ends_with($path, '.php') && function_exists('opcache_invalidate')) {
                @opcache_invalidate($path, true);
            }
        }
    } finally {
        flock($lock, LOCK_UN);
        fclose($lock);
    }
}

function inspectBuildTree(string $path, int $device, array &$paths): void
{
    $stat = @lstat($path);
    if (!$stat || $stat['dev'] !== $device || is_link($path) || realpath($path) !== $path) {
        throw new \RuntimeException('Folder contains a link, mount or inaccessible path. Nothing was deleted.');
    }
    $directory = is_dir($path);
    if ($directory) {
        $entries = @scandir($path);
        if ($entries === false || !is_writable($path)) {
            throw new \RuntimeException('A folder is inaccessible or read-only. Nothing was deleted.');
        }
        foreach ($entries as $name) {
            if ($name !== '.' && $name !== '..') {
                inspectBuildTree($path . DIRECTORY_SEPARATOR . $name, $device, $paths);
            }
        }
    } elseif (!is_file($path)) {
        throw new \RuntimeException('Unexpected file type. Nothing was deleted.');
    }
    $paths[] = [$path, $directory];
}

function installBuild(array $files, array &$migrations = []): void
{
    $config = json_decode($files['config.json'] ?? '', true, 32, JSON_THROW_ON_ERROR);
    $id = $config['id'] ?? '';
    $look = $config['look'] ?? '';
    $slug = '[A-Za-z][A-Za-z0-9_-]*';
    foreach ([$id, $look] as $name) {
        if (!is_string($name) || !preg_match("~^$slug$~D", $name) || reservedName($name)) {
            throw new \RuntimeException('Invalid plugin ID or look folder.');
        }
    }
    if (in_array(strtolower($id), ['thunder-visual-ide', strtolower(basename(__DIR__))], true)) {
        throw new \RuntimeException('Run cannot replace the IDE itself.');
    }
    $base = "looks/$look";
    if (!isset($files['plugin.php'], $files["$base/look.json"])) {
        throw new \RuntimeException('Incomplete plugin. Compile again.');
    }
    if (isset($files['callbacks.php']) !== isset($config['callbacks'])) {
        throw new \RuntimeException('Callback file and manifest must be generated together.');
    }
    $lookPath = "looks/$slug";
    $assets = "$lookPath/assets/";
    $folders = "(?:$slug/)*";
    $fileStem = "{$folders}{$slug}";
    $assetName = '(?![^/]*\.(?:php\d*|phtml|phar|cgi|pl|py|asp|shtml)\.)[a-z0-9_-]+(?:\.[a-z0-9_-]+)*\.(?:css|js|mjs|png|jpg|jpeg|gif|webp|avif|svg|ico|bmp|woff2?|ttf|otf|eot|json|csv|txt|xml|pdf|mp3|wav|ogg|mp4|webm|zip|bin|wasm|map)';
    $allowed = "~^(?:(?:plugin|callbacks)\\.php|config\\.json|controllers/$fileStem\\.php|functions/(?:[a-zA-Z_][a-zA-Z0-9_-]*/)*[a-zA-Z_][a-zA-Z0-9_-]*\\.php|(?:classes|models)/[a-zA-Z_][a-zA-Z0-9_]*\\.php|migrations/[0-9]{4}-[0-9]{2}-[0-9]{2}_[0-9]{6}_$slug\\.php|$lookPath/(?:look\\.json|$fileStem\\.php)|{$assets}{$folders}(?i:$assetName))$~D";
    $seen = [];
    foreach ($files as $path => $source) {
        if (preg_match("~^looks/($slug)/~", $path, $match)) {
            $folder = $match[1];
            if (reservedName($folder) || !isset($files["looks/$folder/look.json"])) {
                throw new \RuntimeException('Invalid or missing Look folder.');
            }
        }
        $package = is_array($source) && ($source['package'] ?? false) === true;
        if ($package) {
            // Run accepts static package files only. Validate every component before staging.
            $parts = explode('/', $path);
            $leaf = array_pop($parts);
            foreach ($parts as $part) {
                if (!preg_match('~^[a-z0-9_@-]+(?:\.[a-z0-9_-]+)*$~iD', $part)
                    || reservedName(explode('.', $part)[0])) {
                    throw new \RuntimeException("Unsupported package folder in $path. Use Compile ZIP instead.");
                }
            }
            if (!preg_match("~^(?:$assetName|LICENSE|NOTICE|README|[a-z0-9_-]+\.md)$~iD", $leaf)
                || in_array(strtolower($leaf), ['config.json', 'look.json'], true)
                || !is_string($source['base64'] ?? null)) {
                throw new \RuntimeException("Run only accepts static package files. Use Compile ZIP for $path.");
            }
        }
        if (!$package) {
            foreach (explode('/', dirname($path)) as $segment) {
                if (reservedName($segment)) {
                    throw new \RuntimeException('Reserved output folder name.');
                }
            }
        }
        if (is_array($source) && ($package || preg_match("~^{$assets}{$folders}(?i:$assetName)$~D", $path)) && is_string($source['base64'] ?? null)) {
            $source = base64_decode($source['base64'], true);
            $files[$path] = $source;
        }
        if (!is_string($source) || (!$package && !preg_match($allowed, $path))
            || reservedName(explode('.', basename($path))[0]) || isset($seen[strtolower($path)])) {
            throw new \RuntimeException('Unexpected or duplicate output filename.');
        }
        $seen[strtolower($path)] = true;
        if (substr($path, -4) === '.php' && function_exists('token_get_all')) {
            try {
                token_get_all($source, TOKEN_PARSE);
            } catch (\ParseError $e) {
                throw new \RuntimeException($path . ' line ' . $e->getLine() . ' — ' . $e->getMessage());
            }
        }
    }

    // Resolve from the installed IDE, never from a client-supplied filesystem root.
    $plugins = dirname(__DIR__);
    $lock = @fopen(__FILE__, 'rb');
    if (!$lock || !flock($lock, LOCK_EX | LOCK_NB)) {
        throw new \RuntimeException('Cannot lock the runner. Check permissions or retry after the previous run.');
    }
    $staged = $backups = $written = $changed = [];
    $migrations = [];
    $restore = static function () use (&$written, &$backups, $lock): bool {
        $partial = false;
        foreach (array_reverse($written) as $file) {
            $previous = $backups[$file];
            $ok = $previous === null ? @unlink($file) : @file_put_contents($file, $previous) === strlen($previous);
            if (!$ok) $partial = true;
            if (function_exists('opcache_invalidate') && str_ends_with($file, '.php')) {
                @opcache_invalidate($file, true);
            }
        }
        return !$partial;
    };
    try {
        // Publish the entry point and configuration last.
        foreach (['plugin.php', 'config.json'] as $last) {
            $contents = $files[$last];
            unset($files[$last]);
            $files[$last] = $contents;
        }
        foreach ($files as $path => $contents) {
            $dir = $plugins;
            $parts = explode('/', "$id/$path");
            $filename = array_pop($parts);
            foreach ($parts as $part) {
                $dir .= DIRECTORY_SEPARATOR . $part;
                if (is_link($dir) || (!is_dir($dir) && !@mkdir($dir, 0755))
                    || realpath($dir) !== $dir) {
                    throw new \RuntimeException("Cannot create or safely access plugins/$id. Check folder permissions and links.");
                }
            }
            $file = $dir . DIRECTORY_SEPARATOR . $filename;
            if (is_link($file) || (file_exists($file) && !is_file($file))) {
                throw new \RuntimeException("Cannot replace a link or directory at $path.");
            }
            $backups[$file] = is_file($file) ? @file_get_contents($file) : null;
            if ($backups[$file] === false) {
                throw new \RuntimeException("Cannot read existing $path.");
            }
            if (str_starts_with($path, 'migrations/') && str_ends_with($path, '.php')) {
                if ($backups[$file] === $contents) {
                    continue; // Preserve the original file and its modification time.
                }
                if (strtolower($id) === 'all') {
                    throw new \RuntimeException('Choose a different plugin ID. Thunder reserves all for every plugin.');
                }
                $changed[] = basename($path);
            }
            $tmp = $dir . DIRECTORY_SEPARATOR . '.tvi-' . bin2hex(random_bytes(10)) . '.php';
            $handle = @fopen($tmp, 'xb');
            if (!$handle) {
                throw new \RuntimeException("Cannot write $path. Check plugin folder permissions.");
            }
            $staged[$file] = $tmp;
            $size = fwrite($handle, $contents);
            $closed = fclose($handle);
            if (!$closed || $size !== strlen($contents)) {
                throw new \RuntimeException("Incomplete write for $path.");
            }
        }
        foreach ($staged as $file => $tmp) {
            if (!@rename($tmp, $file)) {
                throw new \RuntimeException('Cannot replace ' . basename($file) . '. Check file permissions.');
            }
            $written[] = $file;
            if (function_exists('opcache_invalidate') && substr($file, -4) === '.php') {
                @opcache_invalidate($file, true);
            }
        }
        // Retire only callback files generated by the IDE, with rollback support.
        $oldHooks = $plugins . DIRECTORY_SEPARATOR . $id . DIRECTORY_SEPARATOR . 'callbacks.php';
        if (!isset($files['callbacks.php']) && !is_link($oldHooks) && is_file($oldHooks)) {
            $previous = @file_get_contents($oldHooks);
            if (is_string($previous) && str_contains(substr($previous, 0, 512), "// Generated by Thunder Visual IDE · shared hooks\n")) {
                $backups[$oldHooks] = $previous;
                if (!@unlink($oldHooks)) {
                    throw new \RuntimeException('Could not retire generated callbacks.php.');
                }
                $written[] = $oldHooks;
                if (function_exists('opcache_invalidate')) @opcache_invalidate($oldHooks, true);
            }
        }
        if ($changed) {
            sort($changed, SORT_STRING);
            runChangedMigrations($id, $changed, $migrations, $restore);
        }
    } catch (\Throwable $error) {
        $partial = !$restore();
        if ($partial) throw new \RuntimeException("File rollback incomplete. Check plugins/$id before retrying. " . $error->getMessage());
        throw $error;
    } finally {
        foreach ($staged as $tmp) {
            if (is_file($tmp)) @unlink($tmp);
        }
        flock($lock, LOCK_UN);
        fclose($lock);
    }
}

function reservedName(string $name): bool
{
    return (bool)preg_match('/^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])$/iD', $name);
}

function traceSignal(string $ticket): string
{
    return sys_get_temp_dir() . DIRECTORY_SEPARATOR . 'tvi-' . hash('sha256', $ticket);
}
function releasePause(): void
{
    $ticket = $_SESSION['tvi_debug']['pause']['ticket'] ?? '';
    if ($ticket !== '') {
        @unlink(traceSignal($ticket));
        unset($_SESSION['tvi_debug']['pause']);
    }
}

// Called under the installer lock with validated migration basenames only.
// Thunder resolves plugins relative to the app root and prints some failures.
function runChangedMigrations(string $id, array $names, array &$report, \Closure $restore): void
{
    $root = dirname(__DIR__, 2);
    $cwd = getcwd();
    $level = ob_get_level();
    $name = $names[0];
    $running = true;
    ob_start();
    // Some framework versions exit on a failed database connection. Suppress
    // that raw response and make the changed files eligible on the next Run.
    register_shutdown_function(static function () use (&$running, $level, &$name, &$report, &$restore) {
        if (!$running) return;
        $recovered = $restore() ? 'Files restored.' : 'File rollback incomplete.';
        while (ob_get_level() > $level && @ob_end_clean()) {}
        if (!headers_sent()) {
            http_response_code(500);
            header('Content-Type: application/json; charset=utf-8');
        }
        $report[] = ['file' => 'migrations/' . $name, 'status' => 'failed'];
        echo json_encode(['error' => "Thunder stopped during $name. $recovered Check database connectivity and the PHP log. Verify database changes before retrying.", 'migrations' => $report]);
    });
    try {
        if ($cwd === false || !@chdir($root)) {
            throw new \RuntimeException('Cannot access the ThunderPHP project root.');
        }
        foreach (['thunder/Database.php', 'models/Migration.php', 'thunder/MigrationTracker.php', 'thunder/thunder.php'] as $relative) {
            $path = $root . '/app/' . $relative;
            if (!is_file($path)) throw new \RuntimeException("Missing app/$relative.");
            require_once $path;
        }
        $cli = new \Thunder\Thunder();
        $tracker = new \Thunder\MigrationTracker();
        $tracker->ensureTable();
        if ($tracker->has_error) throw new \RuntimeException('Cannot initialize the Thunder migration tracker.');
        foreach ($names as $name) {
            $previous = $tracker->hasRun($id, $name);
            if ($tracker->has_error) throw new \RuntimeException('Cannot read migration history.');
            ob_clean();
            $cli->migrate(['thunder', 'migrate', $id, $name]);
            $output = trim((string)preg_replace('/\x1b\[[0-9;]*m/', '', ob_get_contents()));
            if (preg_match('/❌|migration failed|fatal error|no direct migration runner|could not resolve migration|error (creating|deleting) table|insert failed in table|column data not found|row data not found/i', $output)) {
                throw new \RuntimeException(substr($output, 0, 1800));
            }
            if (!$tracker->hasRun($id, $name) || $tracker->has_error) {
                throw new \RuntimeException('Thunder did not confirm this migration in its tracker. Check the database before retrying.');
            }
            $report[] = ['file' => 'migrations/' . $name, 'status' => $previous ? 'skipped' : 'applied'];
        }
    } catch (\Throwable $e) {
        $report[] = ['file' => 'migrations/' . $name, 'status' => 'failed'];
        throw new \RuntimeException("Migration failed in $name. Database changes may persist. Check migration history before retrying. " . $e->getMessage(), 0, $e);
    } finally {
        $running = false;
        $restore = null; // Release the backup buffers held by the shutdown guard.
        while (ob_get_level() > $level && @ob_end_clean()) {}
        if ($cwd !== false) chdir($cwd);
    }
}
