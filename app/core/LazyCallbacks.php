<?php

namespace Core;

/**
 * Request-local index and loader for explicitly declared cross-plugin hooks.
 * @internal Use the public hook functions, not this class, from plugins.
 */
final class LazyCallbacks
{
    private static array $index = ['action' => [], 'filter' => []];
    private static array $providers = [];
    private static array $states = [];
    private static array $errors = [];
    private static ?string $loading = null;
    private static array $registered = [];

    // These hooks control page routing and the core page lifecycle, not integrations.
    private const PAGE_HOOKS = ['before_controller', 'controller', 'after_controller',
        'before_view', 'view', 'after_view', 'before_404_redirect'];

    public static function validate(object $config): array
    {
        if (!property_exists($config, 'callbacks')) return [];
        if (!is_object($config->callbacks)) return ["'callbacks' must be an object"];
        $errors = [];
        foreach (get_object_vars($config->callbacks) as $type => $hooks) {
            if (!in_array($type, ['actions', 'filters'], true)) {
                $errors[] = "Unknown callbacks property '$type'; callbacks are always lazy";
                continue;
            }
            if (!is_array($hooks)) {
                $errors[] = "callbacks.$type must be an array";
                continue;
            }
            $seen = [];
            foreach ($hooks as $hook) {
                if (!is_string($hook) || trim($hook) === '' || trim($hook) !== $hook) {
                    $errors[] = "callbacks.$type must contain non-empty hook names without surrounding whitespace";
                    continue;
                }
                if (in_array($hook, self::PAGE_HOOKS, true)) {
                    $errors[] = "Hook '$hook' belongs in plugin.php, not callbacks.php";
                }
                if (isset($seen[$hook])) $errors[] = "Duplicate callbacks.$type hook '$hook'";
                $seen[$hook] = true;
            }
        }
        return $errors;
    }

    /** Build once after discovery, before any plugin.php is executed. */
    public static function build(array $plugins): void
    {
        self::$index = ['action' => [], 'filter' => []];
        self::$providers = self::$states = self::$errors = self::$registered = [];
        self::$loading = null;
        $eligible = PluginDependencies::resolve($plugins)['eligible'];

        foreach (sort_plugins(array_values($eligible)) as $rank => $plugin) {
            $id = $plugin->id;
            $declared = ['action' => $plugin->callbacks->actions ?? [],
                         'filter' => $plugin->callbacks->filters ?? []];
            if (!$declared['action'] && !$declared['filter']) continue;
            self::$providers[$id] = ['context' => $plugin, 'declared' => $declared, 'rank' => $rank];
            foreach ($declared as $type => $hooks) {
                foreach ($hooks as $hook) self::$index[$type][$hook][] = $id;
            }
        }
    }

    /** A declaration is a potential callback until its registration file has run. */
    public static function hasPending(string $type, string $hook): bool
    {
        foreach (self::$index[$type][$hook] ?? [] as $id) {
            if (!isset(self::$states[$id])) return true;
        }
        return false;
    }

    /** Registration guard: callbacks.php may register only its declared actions/filters. */
    public static function registration(string $type, string $hook, mixed $func): ?int
    {
        if (self::$loading === null) return null;
        $id = self::$loading;
        $provider = self::$providers[$id];
        if (!in_array($hook, $provider['declared'][$type], true)) {
            throw new \LogicException("Plugin '$id' registered undeclared $type '$hook' in callbacks.php");
        }
        if (!is_callable($func)) {
            throw new \LogicException("Plugin '$id' registered a non-callable $type '$hook' in callbacks.php");
        }
        self::$registered[$type][$hook] = true;
        return $provider['rank'];
    }

    /** Load all declared providers before the existing hook dispatcher sorts callbacks. */
    public static function loadFor(string $type, string $hook): void
    {
        if (self::$loading !== null) {
            throw new \LogicException("Plugin '" . self::$loading . "' must not dispatch hooks while registering callbacks.php");
        }
        foreach (self::$index[$type][$hook] ?? [] as $id) self::load($id);
    }

    private static function load(string $id): void
    {
        global $APP, $ACTIONS, $FILTER;
        if ((self::$states[$id] ?? null) === 'loaded') return;
        if ((self::$states[$id] ?? null) === 'failed') throw self::$errors[$id];
        $provider = self::$providers[$id];
        $path = rtrim(ROOTPATH, '/\\') . DIRECTORY_SEPARATOR . $provider['context']->path . 'callbacks.php';
        $hadContext = array_key_exists('context', $APP);
        $previous = $APP['context'] ?? null;
        // Restore registries on failure so partially registered hooks cannot run.
        $oldActions = $ACTIONS ?? [];
        $oldFilters = $FILTER ?? [];
        self::$loading = $id;
        self::$registered = [];
        self::$states[$id] = 'loading';
        $APP['context'] = $provider['context'];
        try {
            if (!is_file($path)) throw new \RuntimeException("Plugin '$id' declares callbacks but callbacks.php is missing");
            (static function (string $file): void { require_once $file; })($path);
            foreach ($provider['declared'] as $type => $hooks) {
                foreach ($hooks as $hook) {
                    if (empty(self::$registered[$type][$hook])) {
                        throw new \LogicException("Plugin '$id' did not register declared $type '$hook' in callbacks.php");
                    }
                }
            }
            self::$states[$id] = 'loaded';
        } catch (\Throwable $e) {
            $ACTIONS = $oldActions;
            $FILTER = $oldFilters;
            self::$states[$id] = 'failed';
            self::$errors[$id] = $e;
            throw $e;
        } finally {
            self::$loading = null;
            self::$registered = [];
            if ($hadContext) $APP['context'] = $previous;
            else unset($APP['context']);
        }
    }

    /** Legacy-only hooks keep their existing priority slots. Mixed hooks use stable ties. */
    public static function ordered(array $callbacks): array
    {
        ksort($callbacks);
        foreach ($callbacks as $callback) {
            if (isset($callback['lazy_rank'])) {
                uasort($callbacks, static function (array $a, array $b): int {
                    return ($a['requested_priority'] ?? 10) <=> ($b['requested_priority'] ?? 10)
                        ?: ($a['lazy_rank'] ?? -1) <=> ($b['lazy_rank'] ?? -1);
                });
                break;
            }
        }
        return $callbacks;
    }
}
