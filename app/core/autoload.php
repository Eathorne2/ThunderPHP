<?php

/**
 * Context-aware class loading for ThunderPHP.
 * Class names remain mapped to flat models/<Class>.php files.
 */
spl_autoload_register(static function (string $class): void {
    $class = ltrim($class, '\\');
    $parts = explode('\\', $class);
    $filename = ucfirst(array_pop($parts)) . '.php';
    // The framework's namespaces take precedence, case-insensitively.
    $frameworkFirst = $parts && in_array(strtolower($parts[0]), [
        'core', 'model', 'migration', 'thunderphp',
    ], true);

    $framework = dirname(__DIR__) . DIRECTORY_SEPARATOR . 'models' . DIRECTORY_SEPARATOR . $filename;
    $context = function_exists('get_context') ? get_context() : null;
    $plugin = !empty($context->path)
        ? rtrim($context->path, '/\\') . DIRECTORY_SEPARATOR . 'models' . DIRECTORY_SEPARATOR . $filename
        : null;
    $candidates = $frameworkFirst ? [$framework, $plugin] : [$plugin, $framework];

    foreach ($candidates as $path) {
        if ($path === null || !is_file($path)) {
            continue;
        }

        require_once $path;

        // A file with the same short name may define another namespace.
        // Check without triggering autoload recursively.
        if (class_exists($class, false) || interface_exists($class, false) || trait_exists($class, false)) {
            return;
        }
    }
});
