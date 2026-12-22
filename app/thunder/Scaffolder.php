<?php

namespace Thunder;

defined('ROOTPATH') or die('Direct script access denied');

/** @internal CLI-only plugin/file generators. */
final class Scaffolder
{
    private function color(string $text, string $code): string
    {
        return str_starts_with(PHP_SAPI, 'cli') ? "\033[" . $code . "m" . $text . "\033[0m" : $text;
    }

    private function help(string $command): void
    {
        echo PHP_EOL . $this->color(' THUNDERPHP CLI - Generator Help ', '37;44') . PHP_EOL;
        echo str_repeat('-', 64) . PHP_EOL;
        if ($command !== 'make:hook') {
            echo $this->color(' Generators ', '37;44') . PHP_EOL;
            foreach ([
                'php thunder make:plugin <plugin> [--force]',
                'php thunder make:model <plugin> <ClassName> [--table=table]',
                'php thunder make:migration <plugin> <name> [--table=table]',
                'php thunder make:pager <plugin> <ClassName>',
                'php thunder make:validator <plugin> <ClassName>',
                'php thunder make:controller <plugin> <frontend/name> [--hook=controller] [--route=route] [--priority=10]',
                'php thunder make:view <plugin> <frontend/name> [--hook=view] [--route=route] [--priority=10]',
                'php thunder make:hook --help',
            ] as $line) {
                echo $this->color(' ' . $line, '32') . PHP_EOL;
            }
            echo PHP_EOL . 'Existing files are not overwritten, except scaffold files with explicit --force.' . PHP_EOL;
            echo str_repeat('-', 64) . PHP_EOL;
        }

        echo $this->color(' Hook Generator ', '37;44') . PHP_EOL;
        echo $this->color(' php thunder make:hook <plugin> <action|filter> <hook>', '32') . PHP_EOL . PHP_EOL;
        echo $this->color(' Options ', '37;44') . PHP_EOL;
        foreach ([
            '--priority=10' => 'Execution priority (default: 10).',
            '--route=route' => 'Restrict to an existing named route.',
            '--controller=path' => 'Create or attach a controller.',
            '--view=path' => 'Create or attach a view (actions only).',
            '--callback' => 'Register a lazy hook in callbacks.php and config.json.',
        ] as $option => $description) {
            echo $this->color(' ' . str_pad($option, 22), '32') . ': ' . $description . PHP_EOL;
        }
        echo PHP_EOL . $this->color(' Examples ', '37;44') . PHP_EOL;
        foreach ([
            'php thunder make:hook customers action customers.saved',
            'php thunder make:hook customers filter customers.list --callback',
            'php thunder make:hook customers action controller --controller=frontend/list --route=customers.index',
            'php thunder make:hook customers action view --view=frontend/list --route=customers.index',
        ] as $example) {
            echo $this->color(' ' . $example, '32') . PHP_EOL;
        }
        echo PHP_EOL . $this->color(' Notes ', '37;44') . PHP_EOL;
        echo ' Without --callback, registrations are added to plugin.php.' . PHP_EOL;
        echo ' Choose only one of --controller, --view or --callback.' . PHP_EOL;
        echo ' Lazy callbacks are route-independent and cannot register page lifecycle hooks.' . PHP_EOL;
        echo ' Routes must already exist in config.json; view paths use the active look.' . PHP_EOL;
        echo ' Existing controller and view files are not overwritten.' . PHP_EOL;
        echo str_repeat('-', 64) . PHP_EOL;
    }

    public function run(array $args): void
    {
        $command = $args[1] ?? '';
        if (!$command || $command === 'make' || in_array('--help', $args, true)) {
            $this->help($command);
            return;
        }
        $pos = $opt = [];
        foreach (array_slice($args, 2) as $arg) {
            if (str_starts_with($arg, '--')) {
                $pair = explode('=', substr($arg, 2), 2);
                if (array_key_exists($pair[0], $opt)) {
                    throw new \InvalidArgumentException("Duplicate option --{$pair[0]}");
                }
                $opt[$pair[0]] = $pair[1] ?? true;
            } else {
                $pos[] = $arg;
            }
        }
        $options = match ($command) {
            'make:plugin' => ['force'],
            'make:hook' => ['priority', 'route', 'controller', 'view', 'callback'],
            'make:model', 'make:migration' => ['table'],
            'make:controller', 'make:view' => ['hook', 'route', 'priority'],
            'make:pager', 'make:validator' => [],
            default => throw new \InvalidArgumentException("Unknown command: $command"),
        };
        foreach ($opt as $key => $value) {
            if (!in_array($key, $options, true)) {
                throw new \InvalidArgumentException("Unsupported option --$key for $command");
            }
            if (in_array($key, ['force', 'callback'], true) ? $value !== true : !is_string($value) || $value === '') {
                throw new \InvalidArgumentException("Invalid value for --$key");
            }
        }
        $expected = $command === 'make:plugin' ? 1 : ($command === 'make:hook' ? 3 : 2);
        if (count($pos) !== $expected) {
            throw new \InvalidArgumentException("Wrong number of arguments. Run php thunder $command --help");
        }
        $id = $pos[0];
        if (!preg_match('/^[A-Za-z][A-Za-z0-9_-]*$/D', $id)) {
            throw new \InvalidArgumentException('Plugin ID must start with a letter and contain only letters, digits, hyphens and underscores.');
        }
        $base = rtrim(FCPATH, '/\\') . '/plugins/' . $id;
        $this->safePath($base);
        require_once FCPATH . 'app/core/LazyCallbacks.php';

        if ($command === 'make:plugin') {
            $this->makePlugin($base, $id, isset($opt['force']));
            return;
        }
        $config = $this->config($base);
        $ns = $this->namespaceFor($base, $id);
        $vars = $this->vars($id, $ns);
        if ($command === 'make:hook') {
            $this->makeHook($base, $config, $vars, $pos[1], $pos[2], $opt);
            return;
        }

        $kind = substr($command, 5);
        if (in_array($kind, ['controller', 'view'], true)) {
            $path = $this->relative($pos[1]);
            if (isset($opt['hook'])) {
                if (isset($opt['route']) && $opt['route'] === '') {
                    throw new \InvalidArgumentException('Route cannot be empty.');
                }
                $hook = $opt['hook'];
                unset($opt['hook']);
                $opt[$kind] = $path;
                $this->makeHook($base, $config, $vars, 'action', $hook, $opt);
                return;
            }
            if ($opt) throw new \InvalidArgumentException('--route and --priority require --hook.');
            $target = $this->attachment($config, $kind, $path);
            $this->writeNew($base . '/' . $target, $this->sample($kind . '-sample.php', $vars));
            return;
        }

        $name = $this->relative($pos[1]);
        if (str_contains($name, '/')) {
            throw new \InvalidArgumentException('Model classes and migrations must use a flat file name.');
        }
        $class = ucfirst(str_replace('-', '_', $name));
        $this->checkIdentifier($class);
        $defaultTable = strtolower($class);
        if ($kind === 'migration' && preg_match('/^create[-_](.+)[-_]table$/iD', $name, $match)) {
            $defaultTable = strtolower(str_replace('-', '_', $match[1]));
        } elseif ($kind === 'model' && !str_ends_with($defaultTable, 's')) {
            $defaultTable .= 's';
        }
        $table = $opt['table'] ?? $defaultTable;
        if (!preg_match('/^[A-Za-z_][A-Za-z0-9_]*$/D', $table)) {
            throw new \InvalidArgumentException('Table names must be safe SQL identifiers.');
        }
        $vars += ['{CLASS_NAME}' => $class, '{TABLE_NAME}' => $table];
        $target = $kind === 'migration'
            ? 'migrations/' . date('Y-m-d_His_') . $name . '.php'
            : 'models/' . $class . '.php';
        $this->writeNew($base . '/' . $target, $this->sample($kind . '-sample.php', $vars));
    }

    private function vars(string $id, string $ns): array
    {
        return [
            '{PLUGIN_ID}' => $id,
            '{PLUGIN_NAME}' => ucwords(str_replace(['-', '_'], ' ', $id)),
            '{NAMESPACE}' => $ns,
            '{ROUTE_BASE}' => $id,
            '{ROUTE_PATTERN}' => $id === 'home' ? '/' : '/@base',
        ];
    }

    private function namespaceFor(string $base, string $id): string
    {
        $file = $base . '/plugin.php';
        $this->safePath($file);
        $ns = '';
        if (is_file($file)) {
            $tokens = token_get_all($this->read($file));
            foreach ($tokens as $index => $token) {
                if (!is_array($token) || $token[0] !== T_NAMESPACE) continue;
                for ($i = $index + 1; isset($tokens[$i]); $i++) {
                    $part = $tokens[$i];
                    if ($part === ';' || $part === '{') break;
                    if (is_array($part) && in_array($part[0], [T_STRING, T_NAME_QUALIFIED, T_NS_SEPARATOR], true)) {
                        $ns .= $part[1];
                    }
                }
                break;
            }
        }
        if ($ns === '') {
            $ns = implode('', array_map('ucfirst', preg_split('/[-_]+/', $id, -1, PREG_SPLIT_NO_EMPTY)));
        }
        foreach (explode('\\', $ns) as $part) $this->checkIdentifier($part);
        if (in_array(strtolower(explode('\\', $ns)[0]), ['core', 'model', 'migration', 'thunder', 'thunderphp'], true)) {
            throw new \InvalidArgumentException('Plugin namespace conflicts with a framework namespace.');
        }
        return $ns;
    }

    private function checkIdentifier(string $name): void
    {
        if (!preg_match('/^[A-Za-z_][A-Za-z0-9_]*$/D', $name)) {
            throw new \InvalidArgumentException("Invalid PHP identifier: $name");
        }
        // Let PHP itself reject language keywords as class names.
        token_get_all('<?php class ' . $name . ' {}', TOKEN_PARSE);
        if (in_array(strtolower($name), ['int','float','bool','string','true','false','null','void','mixed','never','object','resource','numeric','self','parent','static','iterable'], true)) {
            throw new \InvalidArgumentException("Reserved PHP identifier: $name");
        }
    }

    private function config(string $base): object
    {
        if (!is_dir($base)) throw new \RuntimeException("Plugin does not exist: $base");
        $file = $base . '/config.json';
        $config = json_decode($this->read($file), false, 512, JSON_THROW_ON_ERROR);
        if (!is_object($config)) throw new \RuntimeException('config.json must contain an object.');
        return $config;
    }

    private function makePlugin(string $base, string $id, bool $force): void
    {
        if (file_exists($base)) {
            if (!$force) throw new \RuntimeException('Plugin already exists; no files changed.');
            if (!is_dir($base)) throw new \RuntimeException('Plugin path is not a directory.');
            $old = $this->config($base);
            $this->safePath($base . '/callbacks.php');
            if (file_exists($base . '/callbacks.php') || !empty($old->callbacks->actions) || !empty($old->callbacks->filters)) {
                throw new \RuntimeException('--force refused: existing lazy callbacks would be at risk.');
            }
            echo "Overwriting scaffold files in $id (other files are preserved)." . PHP_EOL;
        }
        $vars = $this->vars($id, $this->namespaceFor($base, $id));
        $files = [
            'plugin.php' => 'plugin-sample.php',
            'functions.php' => 'functions-sample.php',
            'config.json' => 'config-sample.json',
            'controllers/frontend/index.php' => 'controller-sample.php',
            'looks/main/frontend/home.php' => 'home-sample.php',
            'looks/main/look.json' => 'look-sample.json',
            'looks/main/assets/css/style.css' => 'style-sample.css',
            'looks/main/assets/js/plugin.js' => 'plugin-sample.js',
            'thumbnail.png' => 'thumbnail-sample.png',
            'looks/main/thumbnail.png' => 'thumbnail-sample.png',
        ];
        $writes = [];
        foreach ($files as $target => $sample) {
            $writes[$base . '/' . $target] = $this->sample($sample, $vars);
        }
        $config = json_decode($writes[$base . '/config.json'], false, 512, JSON_THROW_ON_ERROR);
        $result = \Core\validate_plugin_config($config);
        if (!$result['valid']) throw new \RuntimeException(implode('; ', $result['errors']));
        $folders = ['controllers/admin','looks/main/admin','looks/main/assets/fonts','looks/main/assets/images','models','migrations'];
        foreach ($folders as $folder) {
            $this->safePath($base . '/' . $folder);
            if (file_exists($base . '/' . $folder) && !is_dir($base . '/' . $folder)) {
                throw new \RuntimeException("Scaffold folder is not a directory: $folder");
            }
        }
        $this->commit($writes, $force);
        foreach ($folders as $folder) {
            $this->ensureDir($base . '/' . $folder);
        }
        echo "PLUGIN CREATED: $id" . PHP_EOL;
        echo "Open " . ('/' . $id) . " to see the starter page." . PHP_EOL;
    }

    private function makeHook(string $base, object $config, array $vars, string $type, string $hook, array $opt): void
    {
        $result = \Core\validate_plugin_config($config);
        if (!$result['valid']) throw new \RuntimeException(implode('; ', $result['errors']));
        if (!in_array($type, ['action','filter'], true)) throw new \InvalidArgumentException('Hook type must be action or filter.');
        if (!preg_match('/^[A-Za-z0-9_.:-]+$/D', $hook)) throw new \InvalidArgumentException('Use letters, digits, dots, underscores, colons or hyphens for hook names.');
        $priority = filter_var($opt['priority'] ?? '10', FILTER_VALIDATE_INT);
        if ($priority === false || $priority < -1000000 || $priority > 1000000) {
            throw new \InvalidArgumentException('Priority must be an integer between -1000000 and 1000000.');
        }
        $route = $opt['route'] ?? '';
        $lazy = isset($opt['callback']);
        if ($lazy && ($route !== '' || isset($opt['controller']) || isset($opt['view']))) {
            throw new \InvalidArgumentException('Lazy callbacks must be route-independent; do not attach controllers or views.');
        }
        if ($route !== '') {
            $known = false;
            foreach ($config->routes->routes ?? [] as $registered) {
                if (($registered->name ?? '') === $route) $known = true;
            }
            if (!$known) throw new \InvalidArgumentException("Unknown named route: $route. Declare it in config.json first.");
        }
        if (isset($opt['controller'], $opt['view'])) throw new \InvalidArgumentException('Choose either --controller or --view.');
        if ($type === 'filter' && isset($opt['view'])) throw new \InvalidArgumentException('Views can only be attached to actions.');
        $writes = [];
        $kind = isset($opt['controller']) ? 'controller' : (isset($opt['view']) ? 'view' : '');
        $attachment = '';
        $argument = '';
        $body = '';
        if ($kind !== '') {
            $attachment = $this->attachment($config, $kind, $this->relative($opt[$kind]));
            $target = $base . '/' . $attachment;
            $this->safePath($target);
            if (!file_exists($target)) {
                $writes[$target] = $this->sample($kind . '-sample.php', $vars);
            } elseif (!is_file($target)) {
                throw new \RuntimeException("Attachment is not a file: $target");
            }
            $argument = $kind === 'view' ? explode('/', $attachment, 3)[2] : $attachment;
            $helper = $kind === 'view' ? 'current_look' : 'plugin_path';
            $body = '    require ' . $helper . '(' . var_export($argument, true) . ');';
        }
        if ($type === 'filter') $body .= ($body !== '' ? "\n" : '') . '    return $data;';
        $signature = $type === 'filter' ? 'mixed $data' : 'array $data = []';
        $block = 'add_' . $type . '(' . var_export($hook, true) . ', function (' . $signature . ') {' . "\n"
            . ($body !== '' ? $body . "\n" : "\n") . "}, " . $priority . ($route !== '' ? ', ' . var_export($route, true) : '') . ");\n";
        $entry = $base . ($lazy ? '/callbacks.php' : '/plugin.php');
        $this->safePath($entry);
        if (!is_file($entry)) {
            if (!$lazy) throw new \RuntimeException('plugin.php is missing.');
            // If an older manifest already declares hooks, never silently recreate their registrations.
            if (!empty($config->callbacks->actions) || !empty($config->callbacks->filters)) {
                throw new \RuntimeException('callbacks.php is missing but the manifest already declares hooks.');
            }
            $code = $this->sample('callbacks-sample.php', $vars);
        } else {
            $code = $this->read($entry);
        }
        if (!$this->hasHook($code, $type, $hook, $priority, $route, $kind, $argument)) {
            $writes[$entry] = $this->appendPhp($code, $block);
        }
        if ($lazy) {
            $errors = \Core\LazyCallbacks::validate($config);
            if ($errors) throw new \RuntimeException(implode('; ', $errors));
            $config->callbacks ??= (object)['actions' => [], 'filters' => []];
            $key = $type . 's';
            $config->callbacks->$key ??= [];
            if (!in_array($hook, $config->callbacks->$key, true)) {
                $config->callbacks->{$key}[] = $hook;
                $writes[$base . '/config.json'] = json_encode($config, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR) . "\n";
            }
            $errors = \Core\LazyCallbacks::validate($config);
            if ($errors) throw new \RuntimeException(implode('; ', $errors));
        }
        if (!$writes) {
            echo 'Hook already generated; no files changed.' . PHP_EOL;
            return;
        }
        $this->commit($writes, true);
        echo "HOOK CREATED: $type $hook" . ($lazy ? ' (lazy callback)' : '') . PHP_EOL;
    }

    /**
     * Inspect literal hook registrations rather than storing marker comments.
     * Never execute the plugin source. Handler edits and formatting are ignored.
     */
    private function hasHook(string $code, string $type, string $hook, int $priority, string $route, string $kind, string $argument): bool
    {
        $tokens = array_values(array_filter(token_get_all($code, TOKEN_PARSE), static function ($token): bool {
            return !is_array($token) || !in_array($token[0], [T_WHITESPACE, T_COMMENT, T_DOC_COMMENT, T_OPEN_TAG, T_CLOSE_TAG], true);
        }));
        $text = static fn($token): string => is_array($token) ? $token[1] : $token;
        $literal = static function (array $arg, string $value) use ($text): bool {
            return count($arg) === 1 && is_array($arg[0]) && $arg[0][0] === T_CONSTANT_ENCAPSED_STRING
                && ($text($arg[0]) === var_export($value, true)
                    || (!strpbrk($value, '\\"$') && $text($arg[0]) === '"' . $value . '"'));
        };
        $function = 'add_' . $type;
        $count = count($tokens);
        for ($i = 0; $i < $count; $i++) {
            $token = $tokens[$i];
            if (!is_array($token) || !in_array($token[0], [T_STRING, T_NAME_FULLY_QUALIFIED], true)
                || strtolower(ltrim($token[1], '\\')) !== $function || ($tokens[$i + 1] ?? null) !== '(') {
                continue;
            }
            $previous = $tokens[$i - 1] ?? null;
            if (is_array($previous) && in_array($previous[0], [T_FUNCTION, T_OBJECT_OPERATOR, T_NULLSAFE_OBJECT_OPERATOR, T_DOUBLE_COLON], true)) continue;

            $args = [[]];
            $stack = [];
            $closed = false;
            for ($j = $i + 2; $j < $count; $j++) {
                $part = $tokens[$j];
                if ($part === ')' && !$stack) { $closed = true; break; }
                if ($part === ',' && !$stack) { $args[] = []; continue; }
                if (in_array($part, ['(', '[', '{'], true)) {
                    $stack[] = ['(' => ')', '[' => ']', '{' => '}'][$part];
                } elseif (is_array($part) && in_array($part[0], [T_CURLY_OPEN, T_DOLLAR_OPEN_CURLY_BRACES], true)) {
                    $stack[] = '}';
                } elseif (is_array($part) && $part[0] === T_ATTRIBUTE) {
                    $stack[] = ']';
                } elseif (in_array($part, [')', ']', '}'], true)) {
                    if (array_pop($stack) !== $part) break;
                }
                $args[count($args) - 1][] = $part;
            }
            if (!$closed || !$literal($args[0] ?? [], $hook)) continue;
            if (end($args) === []) array_pop($args);
            if (count($args) < 2 || count($args) > 4) continue;
            $priorityText = isset($args[2]) ? implode('', array_map($text, $args[2])) : '10';
            if ($priorityText !== (string)$priority) continue;
            if (isset($args[3]) ? !$literal($args[3], $route) : $route !== '') continue;

            $handler = $args[1];
            $hasAttachment = false;
            for ($k = 0; $k + 4 < count($handler); $k++) {
                $include = $handler[$k];
                if (!is_array($include) || !in_array($include[0], [T_REQUIRE, T_REQUIRE_ONCE, T_INCLUDE, T_INCLUDE_ONCE], true)) continue;
                $helper = strtolower(ltrim($text($handler[$k + 1]), '\\'));
                if (!in_array($helper, ['plugin_path', 'current_look'], true)
                    || $handler[$k + 2] !== '(' || $handler[$k + 4] !== ')') continue;
                $hasAttachment = true;
                if ($kind !== '' && $helper === ($kind === 'view' ? 'current_look' : 'plugin_path')
                    && $literal([$handler[$k + 3]], $argument)) return true;
            }
            if ($kind === '' && !$hasAttachment) return true;
        }
        return false;
    }

    private function attachment(object $config, string $kind, string $path): string
    {
        if ($kind === 'controller') {
            if (str_starts_with($path, 'controllers/')) $path = substr($path, 12);
            return 'controllers/' . $path . '.php';
        }
        $look = $config->look ?? 'main';
        if (!is_string($look) || !preg_match('/^[A-Za-z0-9_-]+$/D', $look)) {
            throw new \InvalidArgumentException('Invalid active look name in config.json.');
        }
        // Also accept the old explicit active-look prefix (e.g. main/frontend/list).
        if (str_starts_with($path, 'looks/')) $path = substr($path, 6);
        if (str_starts_with($path, $look . '/')) $path = substr($path, strlen($look) + 1);
        return 'looks/' . $look . '/' . $path . '.php';
    }

    private function relative(string $path): string
    {
        $path = preg_replace('/\.php$/iD', '', $path);
        if (!preg_match('#^[A-Za-z0-9_-]+(?:/[A-Za-z0-9_-]+)*$#D', $path)) {
            throw new \InvalidArgumentException('Invalid relative file path.');
        }
        return $path;
    }

    private function appendPhp(string $code, string $block): string
    {
        $tokens = token_get_all($code, TOKEN_PARSE);
        $open = $namespaces = $depth = 0;
        $inNamespace = false;
        $closing = false;
        foreach ($tokens as $token) {
            if (is_array($token)) {
                if ($token[0] === T_OPEN_TAG) $open++;
                if ($token[0] === T_RETURN && $depth === 0) throw new \RuntimeException('Entry file contains a top-level return; add the hook manually.');
                if ($token[0] === T_NAMESPACE) { $namespaces++; $inNamespace = true; }
                if ($token[0] === T_HALT_COMPILER || $token[0] === T_OPEN_TAG_WITH_ECHO ||
                    ($token[0] === T_INLINE_HTML && trim($token[1]) !== '')) {
                    throw new \RuntimeException('Cannot safely append to a mixed PHP/HTML or halted entry file.');
                }
                if ($token[0] === T_CLOSE_TAG) $closing = true;
            } elseif ($inNamespace && $token === '{') {
                throw new \RuntimeException('Bracketed namespaces are not supported by the hook generator; add the hook manually.');
            } elseif ($token === ';') {
                $inNamespace = false;
            } elseif ($token === '{') {
                $depth++;
            } elseif ($token === '}') {
                $depth--;
            }
        }
        if ($open !== 1 || $namespaces > 1) throw new \RuntimeException('Cannot safely append to this PHP entry file.');
        if ($closing) {
            if (!preg_match('/\?>\s*$/D', $code)) throw new \RuntimeException('Cannot safely append after this closing PHP tag.');
            $code = preg_replace('/\?>\s*$/D', '', $code);
        }
        $newline = str_contains($code, "\r\n") ? "\r\n" : "\n";
        return rtrim($code) . $newline . $newline . str_replace("\n", $newline, $block);
    }

    private function sample(string $name, array $vars): string
    {
        $file = __DIR__ . '/samples/' . $name;
        $contents = $this->read($file);
        return str_ends_with($name, '.png') ? $contents : strtr($contents, $vars);
    }

    private function read(string $file): string
    {
        $this->safePath($file);
        if (!is_file($file) || ($data = file_get_contents($file)) === false) {
            throw new \RuntimeException("Cannot read $file");
        }
        return $data;
    }

    private function safePath(string $path): void
    {
        // Never follow a symlink within the framework/plugin tree.
        $root = rtrim(str_replace('\\', '/', FCPATH), '/');
        $path = str_replace('\\', '/', $path);
        if (!str_starts_with($path, $root . '/')) throw new \RuntimeException('Path outside the framework root.');
        $current = $root;
        foreach (explode('/', substr($path, strlen($root) + 1)) as $part) {
            if ($part === '' || $part === '.' || $part === '..' || str_contains($part, '\\')) {
                throw new \RuntimeException('Unsafe path.');
            }
            $current .= '/' . $part;
            if (is_link($current)) throw new \RuntimeException("Refusing symbolic link: $current");
        }
    }

    private function ensureDir(string $dir): void
    {
        $this->safePath($dir);
        if (!is_dir($dir) && !mkdir($dir, 0775, true) && !is_dir($dir)) {
            throw new \RuntimeException("Cannot create directory: $dir");
        }
    }

    private function writeNew(string $target, string $data): void
    {
        $this->commit([$target => $data], false);
        echo "CREATED: $target" . PHP_EOL;
    }

    /** Validate every write before replacing any files; restore originals on failure. */
    private function commit(array $writes, bool $replace): void
    {
        $originals = $staged = $done = [];
        try {
            foreach ($writes as $file => $data) {
                $this->safePath($file);
                if (file_exists($file) && (!$replace || !is_file($file))) {
                    throw new \RuntimeException("File already exists: $file");
                }
                $originals[$file] = is_file($file) ? $this->read($file) : null;
                if (str_ends_with($file, '.php')) token_get_all($data, TOKEN_PARSE);
                if (str_ends_with($file, '.json')) json_decode($data, false, 512, JSON_THROW_ON_ERROR);
            }
            foreach ($writes as $file => $data) {
                $this->ensureDir(dirname($file));
                $temp = tempnam(dirname($file), '.thunder-');
                if ($temp === false) throw new \RuntimeException("Cannot stage $file");
                $staged[$file] = $temp;
                if (file_put_contents($temp, $data, LOCK_EX) !== strlen($data)) {
                    throw new \RuntimeException("Cannot write $file");
                }
                $mode = $originals[$file] !== null ? fileperms($file) & 0777 : 0666 & ~umask();
                if (!chmod($temp, $mode)) throw new \RuntimeException("Cannot set permissions for $file");
            }
            foreach ($staged as $file => $temp) {
                if (!rename($temp, $file)) throw new \RuntimeException("Cannot replace $file");
                $done[] = $file;
            }
        } catch (\Throwable $error) {
            foreach (array_reverse($done) as $file) {
                $restored = $originals[$file] === null ? unlink($file) : file_put_contents($file, $originals[$file], LOCK_EX) !== false;
                if (!$restored) echo "WARNING: unable to restore $file" . PHP_EOL;
            }
            throw $error;
        } finally {
            foreach ($staged as $temp) if (is_file($temp)) unlink($temp);
        }
    }
}
