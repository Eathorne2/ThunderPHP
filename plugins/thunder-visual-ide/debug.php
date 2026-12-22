<?php
namespace ThunderVisualIDE;

defined('ROOTPATH') or die('Direct script access denied');
require_once __DIR__ . '/runner.php';

// This helper is loaded only by local, instrumented builds for the active session.
function beginTrace(string $id, string $directory): void
{
    if (($_SESSION['tvi_debug']['expires'] ?? 0) <= time()) {
        unset($_SESSION['tvi_debug']);
        return;
    }
    if (!localStudio() || session_status() !== PHP_SESSION_ACTIVE
        || isset($_SERVER['HTTP_X_THUNDER_RUN']) || page() === route_base('thunder-visual-ide')
        || ($_SESSION['tvi_debug']['id'] ?? '') !== $id) {
        return;
    }
    $prefix = str_replace('\\', '/', $directory) . '/';
    $start = microtime(true);
    $last = '';
    $started = false;
    $record = static function (string $kind, string $key, string $message, string $file = '', int $line = 0)
        use ($id, $start, &$started): void {
        if (($_SESSION['tvi_debug']['id'] ?? '') !== $id || $_SESSION['tvi_debug']['expires'] <= time()) {
            return;
        }
        $debug = &$_SESSION['tvi_debug'];
        if (!$started) {
            $started = true;
            $debug['events'][] = [
                'seq' => ++$debug['seq'], 'kind' => 'request',
                'message' => ($_SERVER['REQUEST_METHOD'] ?? 'HTTP') . ' · ' . date('H:i:s'),
            ];
        }
        $debug['events'][] = [
            'seq' => ++$debug['seq'], 'kind' => $kind, 'key' => $key,
            'message' => substr($message, 0, 600), 'file' => $file, 'line' => $line,
            'ms' => round((microtime(true) - $start) * 1000, 1),
        ];
        if (count($debug['events']) > 300) {
            $debug['events'] = array_slice($debug['events'], -300);
        }
    };
    $seen = new \WeakMap();
    $GLOBALS['tvi_db_' . $id] = static function (\PDO $pdo) use ($record, &$last, $seen): void {
        if (isset($seen[$pdo])) return;
        $seen[$pdo] = true;
        $report = static function ($sql, $count, $elapsed, $ok) use ($record, &$last) {
            $sql = preg_replace(["/'(?:''|[^'])*'/s", '/"(?:[^"]|"")*"/s', '/\s+/'], ['?', '?', ' '], $sql);
            $record('query', $last, ($ok ? '' : 'Failed · ') . round($elapsed, 2) . ' ms · '
                . ($count === null ? 'bound separately' : $count . ' bindings') . ' · ' . $sql);
        };
        try {
            if ($pdo->setAttribute(\PDO::ATTR_STATEMENT_CLASS, [TraceStatement::class, [$report]])) return;
        } catch (\Throwable $e) {}
        $record('warning', $last, 'Query inspection unavailable for this PDO connection.');
    };
    $budget = 20.0;
    $GLOBALS['tvi_' . $id] = static function (string $key, string $kind, string $message, mixed $value = null)
        use ($record, &$last, &$budget, $id): void {
        $last = $key;
        if ($kind === 'watch' || $kind === 'break') {
            $message = watchSummary($message, $value);
            if ($kind === 'break') {
                pauseTrace($id, $key, $message, $budget, $record);
                return;
            }
        }
        if ($kind === 'iteration') {
            $message = 'Iteration ' . (int) $value;
        }
        if ($kind === 'log' && $value !== null) {
            $summary = match (true) {
                is_array($value) => 'array(' . count($value) . ')',
                is_object($value), is_resource($value) => get_debug_type($value),
                is_bool($value) => $value ? 'true' : 'false',
                default => substr((string)$value, 0, 400),
            };
            $message .= ' · ' . $summary;
        }
        $record($kind, $key, $message);
    };
    $issue = static function (string $kind, string $message, string $file, int $line)
        use ($record, $prefix, &$last): void {
        $file = str_replace('\\', '/', $file);
        $inside = str_starts_with($file, $prefix);
        if (!$inside) {
            foreach (debug_backtrace(DEBUG_BACKTRACE_IGNORE_ARGS, 24) as $frame) {
                $caller = str_replace('\\', '/', $frame['file'] ?? '');
                if (str_starts_with($caller, $prefix)) {
                    $file = $caller;
                    $line = $frame['line'] ?? 0;
                    $inside = true;
                    break;
                }
            }
        }
        if (!$inside) {
            return;
        }
        $record($kind, $last, explode("\n", $message, 2)[0], substr($file, strlen($prefix)), $line);
    };
    $previous = set_error_handler(static function ($level, $message, $file, $line) use ($issue, &$previous) {
        if (error_reporting() & $level) {
            $issue($level === E_USER_ERROR ? 'error' : 'warning', $message, $file, $line);
        }
        return $previous ? $previous($level, $message, $file, $line) : false;
    });
    $handler = set_exception_handler(static function (\Throwable $e) use ($issue, &$handler, $prefix) {
        $file = $e->getFile();
        $line = $e->getLine();
        if (!str_starts_with(str_replace('\\', '/', $file), $prefix)) {
            foreach ($e->getTrace() as $frame) {
                if (str_starts_with(str_replace('\\', '/', $frame['file'] ?? ''), $prefix)) {
                    $file = $frame['file'];
                    $line = $frame['line'] ?? 0;
                    break;
                }
            }
        }
        $issue('error', get_class($e) . ' · ' . $e->getMessage(), $file, $line);
        if ($handler) {
            $handler($e);
            return;
        }
        throw $e;
    });
    register_shutdown_function(static function () use ($issue) {
        $e = error_get_last();
        if ($e && in_array($e['type'], [E_ERROR, E_PARSE, E_COMPILE_ERROR, E_CORE_ERROR], true)) {
            $issue('error', $e['message'], $e['file'], $e['line']);
        }
    });
}

final class TraceStatement extends \PDOStatement
{
    protected function __construct(private \Closure $report) {}
    public function execute(?array $params = null): bool
    {
        $start = microtime(true);
        $ok = false;
        try {
            return $ok = func_num_args() ? parent::execute($params) : parent::execute();
        } finally {
            ($this->report)($this->queryString, $params === null ? null : count($params),
                (microtime(true) - $start) * 1000, $ok);
        }
    }
}

function watchSummary(string $names, array $roots): string
{
    $parts = [];
    foreach (array_filter(explode(',', $names)) as $path) {
        $keys = explode('.', $path);
        $v = $roots[array_shift($keys)] ?? null;
        foreach ($keys as $k) {
            if (is_object($v)) $v = get_object_vars($v);
            $v = is_array($v) ? ($v[$k] ?? null) : null;
        }
        $parts[] = '$' . $path . ' = ' . match (true) {
            (bool)preg_match('/pass|token|secret|auth|cookie|api_?key|credential/i', $path) => '[hidden]',
            is_array($v) => 'array(' . count($v) . ')',
            is_object($v), is_resource($v) => get_debug_type($v),
            is_string($v) => json_encode(substr($v, 0, 120), JSON_INVALID_UTF8_SUBSTITUTE | JSON_UNESCAPED_UNICODE),
            default => var_export($v, true),
        };
    }
    return implode(' · ', $parts);
}

function pauseTrace(string $id, string $key, string $message, float &$budget, \Closure $record): void
{
    if (($_SESSION['tvi_debug']['id'] ?? '') !== $id || $_SESSION['tvi_debug']['expires'] <= time()) return;
    $file = null;
    if ($budget > 0.2 && PHP_SAPI !== 'cli-server' && !headers_sent()
        && session_status() === PHP_SESSION_ACTIVE && !isset($_SESSION['tvi_debug']['pause'])) {
        $ticket = bin2hex(random_bytes(16));
        $marker = traceSignal($ticket);
        if ($handle = @fopen($marker, 'x')) {
            fclose($handle);
            $file = $marker;
        }
    }
    if (!$file) {
        $record('break', $key, 'Hit only · pause unavailable or time limit reached. ' . $message);
        return;
    }
    $start = microtime(true);
    $_SESSION['tvi_debug']['pause'] = ['ticket' => $ticket, 'key' => $key];
    $record('break', $key, 'Paused · ' . $message);
    session_write_close();
    try {
        do {
            usleep(100000);
            clearstatcache(true, $file);
        } while (file_exists($file) && microtime(true) - $start < $budget);
    } finally {
        $elapsed = microtime(true) - $start;
        $budget -= $elapsed;
        if (file_exists($file)) @unlink($file);
        session_start();
        if (($_SESSION['tvi_debug']['pause']['ticket'] ?? null) === $ticket) {
            unset($_SESSION['tvi_debug']['pause']);
        }
        $record('resume', $key, ($budget <= 0 ? 'Timeout' : 'Continued') . ' · ' . round($elapsed, 1) . ' s');
    }
}
