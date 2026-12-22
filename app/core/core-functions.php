<?php

/**
 * This file is part of the ThunderPHP Framework.
 * It contains functions only used by the core.
 * 
 * @package ThunderPHP
 * @version 1.0.0
 * @author Eathorne Choongo <eathorne2012@yahoo.com>
 * @license http://opensource.org/licenses/gpl-license.php  GNU Public License
 * 
 */

namespace Core;

require_once __DIR__ . '/PluginDependencies.php';
require_once __DIR__ . '/LazyCallbacks.php';

/**
 * @ignore
 * Used by the Core
 */
function get_plugin_folders()
{
	global $APP;

	if(empty($APP['all_plugin_folders']))
	{
		$plugins_folder = 'plugins/';
		$res = [];
		$folders = scandir($plugins_folder);
		foreach ($folders as $folder) {
			if($folder != '.' && $folder != '..' && is_dir($plugins_folder . $folder))
				$res[] = $folder;
		}
		
		$APP['all_plugin_folders'] = $res;
		return $res;
	}
	
	return $APP['all_plugin_folders'];

}

/**
 * @ignore
 * Used by the Core
 */
function load_plugins($plugin_folders)
{
    global $APP;
    $APP['plugins'] = [];
    $APP['available_plugins'] = [];
    $APP['missing_plugins'] = [];
    $APP['outdated_plugins'] = [];
    $APP['plugin_bootstrap_error'] = null;
    $APP['plugin_config_errors'] = [];
    $APP['route_names'] = $APP['route_bases'] = [];
    $APP['matched_routes'] = [];
    $APP['matched_routes_params'] = [];

    $records = $byId = $candidates = $unavailable = $matched = [];
    $method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
    $url = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
    $base = rtrim(str_replace('index.php', '', $_SERVER['SCRIPT_NAME'] ?? ''), '/');



    // Discover ALL manifests before registering permissions, callbacks or plugin entry files.
    foreach ($plugin_folders as $folder) {
        $path = 'plugins/' . $folder . '/';
        $file = $path . 'config.json';
        if (!file_exists($file) && !is_file($path . 'plugin.php')) continue;
        $raw = is_file($file) ? @file_get_contents($file) : false;
        $config = $raw === false ? null : json_decode($raw);
        $errors = $raw === false
            ? [file_exists($file) ? 'Cannot read config.json.' : 'Missing config.json.']
            : (json_last_error() !== JSON_ERROR_NONE ? ['Invalid JSON: ' . json_last_error_msg()] : validate_plugin_config($config)['errors']);

        $active = is_object($config) && ($config->active ?? false) === true;
        $id = is_object($config) && is_string($config->id ?? null)
            && preg_match('/^[a-zA-Z0-9_-]+$/D', $config->id) ? $config->id : null;
        $name = is_object($config) && is_string($config->name ?? null) ? $config->name : $folder;
        if (!$errors && $active) {
            if (!is_file($path . 'plugin.php')) $errors[] = 'Missing plugin.php entry file.';
            elseif (!is_readable($path . 'plugin.php')) $errors[] = 'Cannot read plugin.php entry file.';
        }
        $records[] = compact('file','path','config','errors','active','id','name');
        if ($id !== null) $byId[$id][] = count($records) - 1;
    }

    // A plugin ID must identify exactly one installed plugin, even if a second copy is inactive.
    foreach ($byId as $id => $indices) {
        if (count($indices) < 2) continue;
        foreach ($indices as $i) $records[$i]['errors'][] = "Duplicate plugin ID '$id'.";
        $unavailable[$id] = ['reason'=>'duplicate_id'];
    }

    $configErrors = [];
    foreach ($records as $record) {
        $json = $record['config'];
        $id = $record['id'];
        if ($record['errors']) {
            if ($id !== null && !isset($unavailable[$id])) {
                $unavailable[$id] = ['reason'=>'invalid_config', 'version'=>is_string($json->version ?? null) ? $json->version : null];
            }
            continue;
        }
        if (!is_plugin_compatible($json)) {
            $APP['outdated_plugins'][] = (object)[
                'name'=>$json->name, 'id'=>$id, 'version'=>$json->version,
                'core_requires'=>$json->core_requires, 'core_version'=>VERSION,
            ];
            $unavailable[$id] = ['reason'=>'incompatible', 'version'=>$json->version];
            continue;
        }
        if (!$record['active']) {
            $unavailable[$id] = ['reason'=>'inactive', 'version'=>$json->version];
            continue;
        }
        $json->index = $json->index ?? 1;
        $json->dependencies = $json->dependencies ?? (object)[];
        $json->index_file = $record['path'] . 'plugin.php';
        $json->path = $record['path'];
        $json->http_path = ROOT . '/' . $json->path;
        $candidates[] = $json;
    }

    $resolved = PluginDependencies::resolve($candidates, $unavailable);
    $eligible = $resolved['eligible'];
    // Second pass over memory only. No plugin executes until all checks complete.
    $names = $seen = [];
    foreach ($records as $record) {
        $json = $record['config'];
        $id = $record['id'];
        $errors = $record['errors'];
        $relevant = !is_object($json) || ($json->active ?? null) !== false;
        if (!$errors && (!$record['active'] || isset($unavailable[$id]))) continue;
        if ($errors) {
            // Invalid manifests cannot export aliases. Unknown scope must fail closed.
            if ($relevant && is_object($json) && !validate_plugin_routes($json)
                && !str_contains(json_encode($json->routes ?? []), '@')) {
                $relevant = match_plugin_routes($json, $method, $url, $base)['matched'];
            }
        } else {
            $compiled = compile_plugin_routes($json, $eligible, $errors);
            if (isset($eligible[$id])) index_plugin_routes($compiled, $names, $seen, $errors);
            $route = match_plugin_routes($compiled, $method, $url, $base);
            if ($route['matched']) $matched[$id] = $route;
        }
        if (!$errors) continue;
        $diagnostic = ['file'=>$record['file'], 'name'=>$record['name'], 'errors'=>array_values(array_unique($errors))];
        $APP['plugin_config_errors'][] = $diagnostic;
        if ((defined('DEBUG') && DEBUG) || $relevant) $configErrors[] = $diagnostic;
        else error_log('ThunderPHP plugin configuration: ' . json_encode($diagnostic, JSON_INVALID_UTF8_SUBSTITUTE));
    }
    $APP['available_plugins'] = $eligible;
    $dependencyErrors = PluginDependencies::forRequest($resolved['issues'], array_keys($matched));
    $APP['missing_plugins'] = PluginDependencies::group($dependencyErrors);

    if ($configErrors || $dependencyErrors) {
        // Abort the entire request before any plugin runs; authentication/permission
        // hooks must never be silently skipped on a route that depends on them.
        $APP['plugin_bootstrap_error'] = [
            'config' => $configErrors, 'dependencies' => $dependencyErrors,
        ];
        LazyCallbacks::build([]);
        return false;
    }

    $APP['route_names'] = $names;
    $APP['route_bases'] = array_map(__NAMESPACE__ . '\\route_bases', $eligible);
    foreach ($eligible as $id => $json) {
        if (!empty($json->permissions)) APP_SET('permissions.' . $id, $json->permissions);
        if (!isset($matched[$id])) continue;
        $route = $matched[$id];
        if ($route['names']) $APP['matched_routes'][$id] = $route['names'];
        if (empty($APP['matched_routes_params']) && $route['params']) $APP['matched_routes_params'] = $route['params'];
        $APP['plugins'][] = $json;
    }
    LazyCallbacks::build(array_values($eligible));
    $APP['plugins'] = sort_plugins($APP['plugins']);
    foreach ($APP['plugins'] as $json) {
        $APP['context'] = $json;
        require_once $json->index_file;
    }
    return !empty($APP['plugins']);
}

/** @internal Normalize the short form without changing the plugin manifest. */
function route_bases(object $config): array
{
    $value = $config->routes->base ?? [];
    return is_string($value) ? ['default'=>$value] : (array)$value;
}

/** @internal Resolve complete path segments only. Never evaluate another plugin's code. */
function expand_route_segments(string $pattern, object $owner, array $registry, array &$errors, bool $coarse = false): ?string
{
    if (!str_contains($pattern, '@')) return $pattern;
    $parts = explode('/', $pattern);
    $skip = false;
    foreach ($parts as $i => $part) {
        if (!str_starts_with($part, '@')) continue;
        // Token grammar and local keys were checked by validate_plugin_routes().
        [$id, $key] = array_pad(explode('.', substr($part, 1), 2), 2, 'default');
        if ($id === 'base') $id = $owner->id;
        $local = $id === $owner->id;
        $provider = $local ? $owner : ($registry[$id] ?? null);
        $dep = $owner->dependencies->$id ?? null;
        if (!$local && (!$provider || ($dep && !PluginDependencies::matches($provider->version, $dep->version)))) {
            if ($dep && ($dep->required ?? true)) {
                // Diagnostic matching only. Dependency resolution already excluded this owner.
                $parts[$i] = $provider ? (route_bases($provider)[$key] ?? '{unavailable_' . $i . '}') : '{unavailable_' . $i . '}';
            } elseif ($dep) {
                $skip = true;
            } else {
                $errors[] = "Unavailable provider for '$part'. Declare '$id' in dependencies or correct its ID.";
                $skip = true;
            }
            continue;
        }
        $value = route_bases($provider)[$key] ?? null;
        if ($value === null) {
            $errors[] = "Unknown route alias '$part'. Check routes.base in '$id'.";
            $skip = true;
        } elseif ($coarse && $value === 'all') {
            $errors[] = "Alias '$part' cannot expand to the wildcard 'all' in on/off.";
            $skip = true;
        } else {
            $parts[$i] = $value;
        }
    }
    return $skip ? null : implode('/', $parts);
}

/** @internal Compile a request-local copy. Leave the original config usable by editors. */
function compile_plugin_routes(object $owner, array $registry, array &$errors): object
{
    $copy = clone $owner;
    if (!isset($owner->routes)) return $copy;
    $routes = $copy->routes = clone $owner->routes;
    foreach (['on', 'off'] as $key) {
        $routes->$key = [];
        foreach ($owner->routes->$key ?? [] as $item) {
            $value = expand_route_segments($item, $owner, $registry, $errors, true);
            if ($value === null) continue;
            if (str_starts_with($value, '{unavailable_') && $value !== $item) {
                if ($key === 'on') $routes->on[] = 'all';
                continue;
            }
            $routes->{$key}[] = $value;
        }
    }
    $routes->routes = [];
    foreach ($owner->routes->routes ?? [] as $entry) {
        $pattern = expand_route_segments($entry->pattern, $owner, $registry, $errors);
        if ($pattern === null) continue;
        $route = clone $entry;
        $route->usesAlias = $pattern !== $entry->pattern;
        $route->pattern = $pattern;
        $routes->routes[] = $route;
    }
    return $copy;
}

/** @internal Index even off-page destinations. Keep legacy route names plugin-scoped. */
function index_plugin_routes(object $config, array &$names, array &$seen, array &$errors): void
{
    foreach ($config->routes->routes ?? [] as $route) {
        $pattern = $route->pattern;
        $name = $route->name;
        $id = $config->id;
        $shape = preg_replace('/\{[^\/{}]+\}/', '{}', trim(preg_replace('#/+#', '/', $pattern), '/'));
        if ($shape === 'home') $shape = ''; // /home is also served by the root route.
        foreach ($seen[$shape] ?? [] as [$other, $previous]) {
            if (!$route->usesAlias && !$previous->usesAlias) continue;
            if ($other === $id && $previous->name === $name && $previous->pattern === $pattern) continue;
            foreach (['GET','POST','PUT','PATCH','DELETE','HEAD','OPTIONS','TRACE','CONNECT',$route->method] as $method) {
                if (preg_match('/' . $route->method . '/', $method) && preg_match('/' . $previous->method . '/', $method)) {
                    $errors[] = "Route '$name' conflicts with '$other:$previous->name' at '$pattern' ($method).";
                    break;
                }
            }
        }
        $seen[$shape][] = [$id, $route];
        if (isset($names[$name][$id]) && !isset($names[$name][$id][$pattern])
            && ($route->usesAlias || in_array(true, $names[$name][$id], true))) {
            $errors[] = "Route '$name' has multiple destinations in '$id'. Use distinct names.";
        }
        $names[$name][$id][$pattern] = $route->usesAlias;
    }
}

/** @internal Resolve a unique destination, preferring a plugin's own route names. */
function named_route_pattern(string $name): ?string
{
    global $APP;
    $owners = $APP['route_names'][$name] ?? [];
    $paths = $owners[plugin_id()] ?? (count($owners) === 1 ? reset($owners) : []);
    return count($paths) === 1 ? (string)array_key_first($paths) : null;
}

/** @internal Reverse only literal paths with ordinary segment parameters. */
function build_route_path(string $name, array $params): string
{
    $pattern = named_route_pattern($name);
    if ($pattern === null) throw new \InvalidArgumentException("Unknown or ambiguous route '$name'.");
    $path = preg_replace_callback('/\{([^{}\/]+)\}/', static function ($match) use ($params, $name) {
        $value = $params[$match[1]] ?? null;
        if ((!is_string($value) && !is_int($value)) || !preg_match('/^[a-zA-Z0-9_.-]+$/D', (string)$value)
            || $value === '.' || $value === '..') {
            throw new \InvalidArgumentException("Missing or invalid $match[0] for '$name'.");
        }
        return (string)$value;
    }, $pattern);
    if (!preg_match('~^[a-zA-Z0-9_./-]*$~D', $path) || preg_match('~(?:^|/)\.{1,2}(?:/|$)~', $path)) {
        throw new \InvalidArgumentException("Cannot generate a URL for '$name' from this pattern.");
    }
    return ltrim(preg_replace('#/+#', '/', $path), '/');
}

/** @internal Match the two existing route systems without modifying global state. */
function match_plugin_routes(object $config, string $method, string $url, string $base): array
{
    $result = ['matched'=>valid_route($config), 'names'=>[], 'params'=>[]];
    foreach ($config->routes->routes ?? [] as $route) {
        if (@preg_match('/' . $route->method . '/', $method) !== 1) continue;
        $pattern = preg_replace('/({[^\/]+})/', '([\w\-\.\_]+)', preg_quote($base, '#') . $route->pattern);
        $pattern = preg_replace('#/+#', '/', $pattern);
        if (!empty($route->usesAlias)) $pattern = rtrim(preg_replace('#/+#', '/', $pattern), '/') . '/?';
        $target = $url === $base . '/home' && $route->pattern === '/' ? $base . '/' : $url;
        if (@preg_match('#^' . $pattern . '$#', $target, $matches) !== 1) continue;
        $result['matched'] = true;
        $result['names'][] = $route->name;
        if (!$result['params']) {
            array_shift($matches);
            preg_match_all('/{([^\/]+)}/', $route->pattern, $keys);
            if ($keys[1] && count($keys[1]) === count($matches)) {
                $result['params'] = array_combine($keys[1], array_values($matches));
            }
        }
    }
    return $result;
}

/** @internal Render the bootstrap diagnostic without going through plugin hooks. */
function render_plugin_bootstrap_error(array $diagnostics): void
{
    $showDetails = defined('DEBUG') && DEBUG;
    $httpStatus = !empty($diagnostics['config']) ? 500 : 503;
    if (!$showDetails) {
        error_log('ThunderPHP plugin bootstrap blocked: ' . json_encode($diagnostics, JSON_INVALID_UTF8_SUBSTITUTE));
    }
    if (!headers_sent()) {
        http_response_code($httpStatus);
        header('Content-Type: text/html; charset=UTF-8');
        header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
        header('X-Robots-Tag: noindex, nofollow');
    }
    require __DIR__ . '/plugin-bootstrap-error.php';
}


/**
 * @ignore
 * Used by the Core
 */
function valid_route(object $json):bool
{
	if(!empty($json->routes->off) && is_array($json->routes->off))
	{
		if(in_array(page(), $json->routes->off, true))
			return false;
	}

	if(!empty($json->routes->on) && is_array($json->routes->on))
	{
		if(in_array('all',$json->routes->on))
			return true;

		if(in_array(page(), $json->routes->on, true))
			return true;
	}

	return false;
}


/**
 * @ignore
 * Used by the Core
 */
function sort_plugins(array $plugins):array
{
	$to_sort = [];
	$sorted  = [];

	foreach ($plugins as $key => $obj) {
		$to_sort[$key] = $obj->index;
	}
	
	asort($to_sort);
	
	foreach ($to_sort as $key => $value) {
		$sorted[] = $plugins[$key];
	}

	return $sorted;
}

/**
 * @ignore
 * Used by the Core
 */
function get_plugin_dir(string $filepath):string
{

	$path = "";

	$basename = basename($filepath);
	$path = str_replace($basename, "", $filepath);

	if(strstr($path, DIRECTORY_SEPARATOR.'plugins'.DIRECTORY_SEPARATOR))
	{
		$parts = explode(DIRECTORY_SEPARATOR.'plugins'.DIRECTORY_SEPARATOR, $path);
		$parts = explode(DIRECTORY_SEPARATOR, $parts[1]);
		$path = 'plugins' . DIRECTORY_SEPARATOR . $parts[0].DIRECTORY_SEPARATOR;

	}

	return $path;
}

/**
 * @ignore
 * Used by the Core
 */
function get_app_url(bool $local = true): string
{
    static $url = null;

    if ($url !== null) {
        return $url;
    }

    // 1. Config override
    if($local)
    {
	    if (!empty(LOCAL_ROOT))
	        return $url = rtrim(LOCAL_ROOT, '/');
    }else{
    	if (!empty(REMOTE_ROOT))
	        return $url = rtrim(REMOTE_ROOT, '/');
    }

    // 2. Detect scheme (proxy-aware)
    $isHttps =
        (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ||
        ($_SERVER['SERVER_PORT'] ?? null) == 443 ||
        ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https' ||
        ($_SERVER['HTTP_CF_VISITOR'] ?? '') === '{"scheme":"https"}';

    $scheme = $isHttps ? 'https://' : 'http://';

    // 3. Detect host (proxy-aware)
    $host =
        $_SERVER['HTTP_X_FORWARDED_HOST'] ??
        $_SERVER['HTTP_HOST'] ??
        $_SERVER['SERVER_NAME'] ??
        'localhost';

    // 4. Detect port (safe)
    $port = $_SERVER['SERVER_PORT'] ?? null;

    // If behind proxy, ignore port
    if (!empty($_SERVER['HTTP_X_FORWARDED_HOST'])) {
        $port = null;
    }

    $portPart = '';
    if ($port && !in_array($port, [80, 443])) {
        if (strpos($host, ':') === false) {
            $portPart = ':' . $port;
        }
    }

    // 5. Detect subfolder
    $scriptName = $_SERVER['SCRIPT_NAME'] ?? '';
    $basePath = str_replace('\\', '/', dirname($scriptName));

    // Remove trailing /public if used
    $basePath = rtrim($basePath, '/');

    // Avoid returning "."
    if ($basePath === '.' || $basePath === '/') {
        $basePath = '';
    }

    return $url = rtrim($scheme . $host . $portPart . $basePath, '/');
}

function is_plugin_compatible(object $pluginConfig): bool {
    $required = $pluginConfig->core_requires ?? '>=1.0';
    return version_compare_constraint(VERSION, $required);
}


/**
 * Parse a version string into an array of integer parts (missing parts become 0).
 * e.g. "1.2" -> [1,2,0]; "5" -> [5,0,0]
 */
function parse_version_parts(string $version): array {
    $parts = explode('.', $version);
    $result = [];
    for ($i = 0; $i < 3; $i++) {
        $result[] = isset($parts[$i]) ? (int)$parts[$i] : 0;
    }
    return $result;
}

/**
 * Compare two version strings (e.g., "1.0.1", "4.3.0", "5.1").
 * Returns -1 if v1 < v2, 0 if equal, 1 if v1 > v2.
 */
function compare_versions(string $version1, string $version2): int {
    $parts1 = parse_version_parts($version1);
    $parts2 = parse_version_parts($version2);
    
    for ($i = 0; $i < 3; $i++) {
        if ($parts1[$i] < $parts2[$i]) return -1;
        if ($parts1[$i] > $parts2[$i]) return 1;
    }
    return 0;
}

/**
 * Check if a version satisfies a constraint string.
 * Supported constraints:
 *   - Exact: "1.2.3"
 *   - Range: ">=1.0", ">1.0", "<2.0", "<=", ">="
 *   - Caret: "^1.0"  -> >=1.0.0, <2.0.0
 *   - Tilde: "~1.2.5" -> >=1.2.5, <1.3.0
 *   - Tilde with two parts: "~1.2" -> >=1.2.0, <1.3.0
 *   - Tilde with one part: "~1" -> >=1.0.0, <2.0.0 (same as ^1)
 *
 * @param string $version    The actual version to check (e.g., "1.3.2")
 * @param string $constraint The constraint string (e.g., "^1.0", ">=1.2.0")
 * @return bool
 */
function version_compare_constraint(string $version, string $constraint): bool {
    $constraint = trim($constraint);
    
    // Exact match (no operator)
    if (preg_match('/^\d+(?:\.\d+)*(?:\.\d+)?$/', $constraint)) {
        return compare_versions($version, $constraint) === 0;
    }
    
    // Caret ^ operator
    if (strpos($constraint, '^') === 0) {
        $base = substr($constraint, 1);
        $baseParts = parse_version_parts($base);
        // Major version bump allowed, but not next major
        $lower = $base;
        // Upper bound: next major version (major+1.0.0)
        $upper = ($baseParts[0] + 1) . '.0.0';
        return compare_versions($version, $lower) >= 0 && compare_versions($version, $upper) < 0;
    }
    
    // Tilde ~ operator
    if (strpos($constraint, '~') === 0) {
        $base = substr($constraint, 1);
        $baseParts = parse_version_parts($base);
        // Lower bound is the base itself
        $lower = $base;
        // Determine upper bound based on number of parts in base
        $partsCount = count(explode('.', trim($base, '.')));
        if ($partsCount === 1) {
            // ~1 -> next major
            $upper = ($baseParts[0] + 1) . '.0.0';
        } elseif ($partsCount === 2) {
            // ~1.2 -> next minor (1.3.0)
            $upper = $baseParts[0] . '.' . ($baseParts[1] + 1) . '.0';
        } else {
            // ~1.2.3 -> next patch (1.2.4)
            $upper = $baseParts[0] . '.' . $baseParts[1] . '.' . ($baseParts[2] + 1);
        }
        return compare_versions($version, $lower) >= 0 && compare_versions($version, $upper) < 0;
    }
    
    // Standard operators: >=, >, <=, <
    if (preg_match('/^(>=|>|<=|<)(.+)$/', $constraint, $matches)) {
        $op = $matches[1];
        $target = trim($matches[2]);
        $cmp = compare_versions($version, $target);
        switch ($op) {
            case '>=': return $cmp >= 0;
            case '>':  return $cmp > 0;
            case '<=': return $cmp <= 0;
            case '<':  return $cmp < 0;
        }
    }
    
    // Unknown constraint format – treat as invalid (fail safe)
    return false;
}

/**
 * Validate a plugin manifest decoded from config.json.
 * Required fields: name, version, core_requires, id.
 * Also validates structure of optional fields (routes, dependencies).
 *
 * @param mixed $config The decoded manifest.
 * @return array Returns an array with keys 'valid' (bool) and 'errors' (array of strings).
 */
function validate_plugin_config(mixed $config): array
{
    $errors = [];
    if (!is_object($config)) return ['valid'=>false, 'errors'=>['config.json must contain a valid JSON object.']];

    foreach (['name', 'version', 'core_requires', 'id'] as $field) {
        if (!property_exists($config, $field) || $config->$field === null || $config->$field === '') {
            $errors[] = "Missing required field: '$field'";
        } elseif (!is_string($config->$field) || trim($config->$field) === '') {
            $errors[] = "'$field' must be a non-empty string.";
        }
    }
    if (is_string($config->version ?? null) && !PluginDependencies::isVersion($config->version)) {
        $errors[] = "Version must be dot-separated numbers (e.g. '1.0.0').";
    }
    if (is_string($config->id ?? null) && !preg_match('/^[a-zA-Z0-9_-]+$/D', $config->id)) {
        $errors[] = 'ID must contain only letters, numbers, hyphens and underscores.';
    }
    if (is_string($config->core_requires ?? null) && !preg_match('/^(?:\^|~|>=|<=|>|<)?\s*\d+(?:\.\d+)*$/D', trim($config->core_requires))) {
        $errors[] = "'core_requires' must be a supported version constraint (e.g. '^1.0.0').";
    }

    $errors = array_merge($errors, validate_plugin_routes($config), LazyCallbacks::validate($config));

    if (property_exists($config, 'dependencies')) {
        if (!is_object($config->dependencies)) {
            $errors[] = "'dependencies' must be an object (use {} for no dependencies).";
        } else {
            foreach ($config->dependencies as $depId => $dep) {
                if (!preg_match('/^[a-zA-Z0-9_-]+$/D', (string)$depId)) {
                    $errors[] = "Dependency '$depId' must use a valid plugin ID.";
                }
                if ((string)$depId === ($config->id ?? null)) $errors[] = "Dependency '$depId' cannot refer to itself.";
                if (!is_object($dep)) {
                    $errors[] = "Dependency '$depId' must be an object.";
                    continue;
                }
                if (!is_string($dep->name ?? null) || trim($dep->name) === '') $errors[] = "Dependency '$depId' requires a non-empty 'name'.";
                if (!PluginDependencies::isConstraint($dep->version ?? null)) $errors[] = "Dependency '$depId' requires a minimum or caret version (e.g. '1.2.0' or '^1.2.0').";
                if (property_exists($dep, 'required') && !is_bool($dep->required)) $errors[] = "Dependency '$depId' 'required' must be true or false.";
            }
        }
    }
    if (isset($config->permissions)) {
        if (!is_array($config->permissions)) {
            $errors[] = "'permissions' must be an array";
        } else {
            foreach ($config->permissions as $key => $permission) {
                if (!is_object($permission) || !isset($permission->name, $permission->slug, $permission->group, $permission->description)) {
                    $errors[] = "Permission '$key' missing 'name' or 'slug' or 'description' or 'group'";
                }
            }
        }
    }
    if (isset($config->look) && !is_string($config->look)) $errors[] = "'look' must be a string";
    if (property_exists($config, 'active') && !is_bool($config->active)) $errors[] = "'active' must be a boolean";
    if (isset($config->index) && !is_int($config->index)) $errors[] = "'index' must be an integer";
    return ['valid'=>!$errors, 'errors'=>$errors];
}

/** @internal Validate route data before the bootstrap attempts to use it. */
function validate_plugin_routes(object $config): array
{
    if (!property_exists($config, 'routes')) return [];
    if (!is_object($config->routes)) return ["'routes' must be an object"];
    $errors = [];
    $validateAliases = static function (string $path, bool $coarse = false) use ($config, &$errors) {
        foreach (explode('/', $path) as $segment) {
            if (!str_starts_with($segment, '@')) continue;
            if (!preg_match('/^@([a-zA-Z0-9_-]+)(?:\.([a-zA-Z0-9_-]+))?$/D', $segment, $m)
                || ($coarse && $segment !== $path)) {
                $errors[] = "Invalid route alias in '$path'. Use one complete segment per alias.";
            } elseif (($m[1] === 'base' || $m[1] === ($config->id ?? null))
                && !isset(route_bases($config)[$m[2] ?? 'default'])) {
                $errors[] = "Unknown local alias '$segment'. Check routes.base.";
            }
        }
    };
    if (property_exists($config->routes, 'base')) {
        $base = $config->routes->base;
        if ((!is_string($base) && !is_object($base)) || !route_bases($config)) {
            $errors[] = 'routes.base must be a segment or a non-empty object of named segments.';
        } else {
            foreach (route_bases($config) as $key => $value) {
                if (!preg_match('/^[a-zA-Z0-9_-]+$/D', (string)$key) || !is_string($value)
                    || !preg_match('/^[a-zA-Z0-9_-]+$/D', $value)) {
                    $errors[] = "Invalid routes.base.$key. Use letters, digits, underscores and hyphens only.";
                }
            }
        }
    }
    foreach (['on', 'off'] as $key) {
        if (!property_exists($config->routes, $key)) continue;
        $list = $config->routes->$key;
        if (!is_array($list)) {
            $errors[] = "routes.$key must be an array";
        } else {
            foreach ($list as $value) {
                if (is_string($value)) {
                    $validateAliases($value, true);
                    continue;
                }
                $errors[] = "routes.$key must contain only strings";
                break;
            }
        }
    }
    if (property_exists($config->routes, 'routes')) {
        if (!is_array($config->routes->routes)) {
            $errors[] = 'routes.routes must be an array';
        } else {
            foreach ($config->routes->routes as $i => $route) {
                if (!is_object($route) || !is_string($route->method ?? null) || $route->method === ''
                    || !is_string($route->pattern ?? null) || $route->pattern === ''
                    || !is_string($route->name ?? null) || $route->name === '') {
                    $errors[] = "Route at index $i requires non-empty string method, pattern and name.";
                    continue;
                }
                $validateAliases($route->pattern);
                $pattern = preg_replace('/({[^\/]+})/', '([\w\-\.\_]+)', $route->pattern);
                if (@preg_match('/' . $route->method . '/', '') === false || @preg_match('#^' . $pattern . '$#', '') === false) {
                    $errors[] = "Route at index $i has an invalid method or pattern.";
                }
            }
        }
    }
    return $errors;
}


/**
 * Validate a look's manifest (look.json) and check compatibility with a plugin.
 *
 * @param string $lookFolderPath   Path to the look folder (contains look.json)
 * @param array  $pluginConfig     The parent plugin's config array (must have 'version')
 * @return array                   ['valid' => bool, 'errors' => array, 'data' => array|null]
 */
function validate_look_manifest(string $lookFolderPath, object $pluginConfig): array
{
    $manifestPath = $lookFolderPath . '/look.json';
    if (!file_exists($manifestPath)) {
        return ['valid' => false, 'errors' => ['Missing look.json file'], 'data' => null];
    }

    $json = file_get_contents($manifestPath);
    $data = json_decode($json, true);
    if (json_last_error() !== JSON_ERROR_NONE) {
        return ['valid' => false, 'errors' => ['Invalid JSON: ' . json_last_error_msg()], 'data' => null];
    }

    $errors = [];

    // Required fields
    $required = ['name', 'plugin'];
    foreach ($required as $field) {
        if (empty($data[$field])) {
            $errors[] = "Missing required field: '$field'";
        }
    }

    // Optional but recommended: version and plugin_requires
    if (isset($data['version']) && !preg_match('/^\d+(?:\.\d+)*$/', $data['version'])) {
        $errors[] = "Look version must be dot-separated numbers (e.g., '1.0.0')";
    }

    // Check that the 'plugin' field matches the plugin we're validating against
    if (!empty($data['plugin']) && !empty($pluginConfig->id) && $data['plugin'] !== $pluginConfig->id) {
        $errors[] = "Look belongs to plugin '{$data['plugin']}', but the provided plugin is '{$pluginConfig->id}'";
    }

    // Version compatibility with parent plugin
    if (!empty($data['plugin_requires'])) {
        if (empty($pluginConfig->version)) {
            $errors[] = "Parent plugin has no version defined, cannot check compatibility";
        } else {
            if (!version_compare_constraint($pluginConfig->version, $data['plugin_requires'])) {
                $errors[] = "Look requires plugin version {$data['plugin_requires']}, but plugin version is {$pluginConfig->version}";
            }
        }
    } else {
        $errors[] = "Missing 'plugin_requires' field – please specify required plugin version (e.g., '^1.0')";
    }

    return [
        'valid' => empty($errors),
        'errors' => $errors,
        'data' => $data
    ];
}

function shortcode_parse_attrs(string $text): array
{
    $attrs = [];

    preg_match_all('/([a-zA-Z0-9_-]+)="([^"]*)"/', $text, $matches, PREG_SET_ORDER);

    foreach ($matches as $match) {
        $attrs[$match[1]] = $match[2];
    }

    return $attrs;
}

// Internal hook runtime and diagnostics.

/**
 * @internal Framework hook runtime; not a plugin API.
 *
 * Ensure hook runtime diagnostics are available for the current request.
 *
 * The runtime data is stored in $APP only for the life of the request. It is
 * never written to the session. HOOK_MAX_DEPTH and HOOK_HISTORY_LIMIT may be
 * defined in config.php to override the defaults.
 */
function thunder_hook_runtime_init():void
{
	global $APP;

	if(!is_array($APP ?? null))
		$APP = [];

	if(!isset($APP['hook_runtime']) || !is_array($APP['hook_runtime']))
		$APP['hook_runtime'] = [];

	$runtime = &$APP['hook_runtime'];

	if(!isset($runtime['max_depth']))
		$runtime['max_depth'] = defined('HOOK_MAX_DEPTH') ? max(1, (int)HOOK_MAX_DEPTH) : 100;

	if(!isset($runtime['history_limit']))
		$runtime['history_limit'] = defined('HOOK_HISTORY_LIMIT') ? max(1, (int)HOOK_HISTORY_LIMIT) : 250;

	if(!isset($runtime['active_stack']) || !is_array($runtime['active_stack']))
		$runtime['active_stack'] = [];

	if(!isset($runtime['execution_history']) || !is_array($runtime['execution_history']))
		$runtime['execution_history'] = [];

	if(!array_key_exists('last_error', $runtime))
		$runtime['last_error'] = null;

	if(!isset($runtime['sequence']))
		$runtime['sequence'] = 0;

	if(!isset($runtime['history_dropped']))
		$runtime['history_dropped'] = 0;
}

/**
 * @internal Framework hook runtime; not a plugin API.
 *
 * Read a value from a plugin context object or array.
 */
function thunder_hook_context_value(mixed $context, string $key, mixed $default = ''):mixed
{
	if(is_object($context) && isset($context->{$key}))
		return $context->{$key};

	if(is_array($context) && array_key_exists($key, $context))
		return $context[$key];

	return $default;
}

/**
 * @internal Framework hook runtime; not a plugin API.
 *
 * Return a project-relative file path when possible.
 */
function thunder_hook_relative_file(?string $file):string
{
	if(empty($file))
		return '';

	$normalized = str_replace('\\', '/', $file);
	if(defined('ROOTPATH'))
	{
		$root = rtrim(str_replace('\\', '/', ROOTPATH), '/') . '/';
		if(strpos($normalized, $root) === 0)
			return substr($normalized, strlen($root));
	}

	return $normalized;
}

/**
 * @internal Framework hook runtime; not a plugin API.
 *
 * Create a concise, serializable description of a callback.
 */
function thunder_hook_callback_description(mixed $callback):array
{
	$description = [
		'name' => 'Unknown callback',
		'file' => '',
		'line' => null,
	];

	try
	{
		$reflection = null;

		if($callback instanceof \Closure)
		{
			$description['name'] = 'Closure';
			$reflection = new \ReflectionFunction($callback);
		}elseif(is_string($callback))
		{
			$description['name'] = $callback;
			if(strpos($callback, '::') !== false)
			{
				[$class, $method] = explode('::', $callback, 2);
				$reflection = new \ReflectionMethod($class, $method);
			}elseif(function_exists($callback))
			{
				$reflection = new \ReflectionFunction($callback);
			}
		}elseif(is_array($callback) && count($callback) >= 2)
		{
			$class = is_object($callback[0]) ? get_class($callback[0]) : (string)$callback[0];
			$method = (string)$callback[1];
			$description['name'] = $class . '::' . $method;
			$reflection = new \ReflectionMethod($callback[0], $method);
		}elseif(is_object($callback) && method_exists($callback, '__invoke'))
		{
			$description['name'] = get_class($callback) . '::__invoke';
			$reflection = new \ReflectionMethod($callback, '__invoke');
		}

		if($reflection)
		{
			$description['file'] = thunder_hook_relative_file($reflection->getFileName() ?: '');
			$description['line'] = $reflection->getStartLine() ?: null;
		}
	}catch(\Throwable $exception)
	{
		// Reflection is diagnostic only. Callback execution must not depend on it.
	}

	return $description;
}

/**
 * @internal Framework hook runtime; not a plugin API.
 *
 * Determine whether a registered callback is eligible for the current route.
 */
function thunder_hook_route_matches(array $func_data):bool
{
	global $APP;

	$route = trim((string)($func_data['route'] ?? ''));
	if($route === '')
		return true;

	$plugin_id = (string)thunder_hook_context_value($func_data['context'] ?? null, 'id', '');
	if($plugin_id === '')
		return false;

	$matched_routes = $APP['matched_routes'][$plugin_id] ?? [];
	return is_array($matched_routes) && in_array($route, $matched_routes, true);
}

/**
 * @internal Framework hook runtime; not a plugin API.
 *
 * Check whether at least one callback on a hook can run on this request.
 */
function thunder_hook_has_eligible_callbacks(array $callbacks):bool
{
	foreach($callbacks as $func_data)
	{
		if(is_array($func_data) && thunder_hook_route_matches($func_data))
			return true;
	}

	return false;
}

/**
 * @internal Framework hook runtime; not a plugin API.
 *
 * Build the diagnostic details for a callback that is about to run.
 */
function thunder_hook_callback_frame(string $type, string $hook, int $priority, array $func_data, int $depth):array
{
	global $APP;

	$context = $func_data['context'] ?? null;
	$plugin_id = (string)thunder_hook_context_value($context, 'id', '');
	$callback = thunder_hook_callback_description($func_data['func'] ?? null);

	return [
		'type' => $type,
		'hook' => $hook,
		'depth' => $depth,
		'plugin_id' => $plugin_id,
		'plugin_name' => (string)thunder_hook_context_value($context, 'name', ''),
		'callback' => $callback['name'],
		'file' => $callback['file'],
		'line' => $callback['line'],
		'priority' => $priority,
		'registered_route' => (string)($func_data['route'] ?? ''),
		'matched_routes' => $plugin_id !== '' && isset($APP['matched_routes'][$plugin_id])
			? array_values((array)$APP['matched_routes'][$plugin_id])
			: [],
	];
}

/**
 * @internal Framework hook runtime; not a plugin API.
 *
 * Return the callback currently responsible for triggering a nested hook.
 */
function thunder_hook_current_callback():?array
{
	global $APP;
	thunder_hook_runtime_init();

	$stack = $APP['hook_runtime']['active_stack'];
	if(empty($stack))
		return null;

	$frame = $stack[array_key_last($stack)];
	return !empty($frame['current_callback']) && is_array($frame['current_callback'])
		? $frame['current_callback']
		: null;
}

/**
 * @internal Framework hook runtime; not a plugin API.
 *
 * Locate the application line that called do_action() or do_filter().
 *
 * The recursion guard itself throws from this core file, but that location is
 * rarely useful to the developer. This call site points to the nested hook
 * invocation that attempted to re-enter an active hook.
 */
function thunder_hook_dispatch_call_site():array
{
	$trace = debug_backtrace(DEBUG_BACKTRACE_IGNORE_ARGS);

	foreach($trace as $frame)
	{
		$function = (string)($frame['function'] ?? '');
		if($function !== 'do_action' && $function !== 'do_filter')
			continue;

		$file = (string)($frame['file'] ?? '');
		$line = (int)($frame['line'] ?? 0);

		return [
			'dispatcher' => $function,
			'file' => $file,
			'relative_file' => thunder_hook_relative_file($file),
			'line' => $line,
		];
	}

	return [
		'dispatcher' => '',
		'file' => '',
		'relative_file' => '',
		'line' => 0,
	];
}

/**
 * @internal Framework hook runtime; not a plugin API.
 *
 * Format one hook frame for a compact exception message.
 */
function thunder_hook_frame_label(array $frame):string
{
	$label = ($frame['type'] ?? 'hook') . ':' . ($frame['hook'] ?? 'unknown');
	$callback = $frame['current_callback'] ?? $frame['requested_by'] ?? null;

	if(is_array($callback))
	{
		$plugin = $callback['plugin_id'] ?? $callback['plugin_name'] ?? '';
		$name = $callback['callback'] ?? '';
		$actor = trim($plugin . ($plugin !== '' && $name !== '' ? '::' : '') . $name);
		if($actor !== '')
			$label .= ' [' . $actor . ']';
	}

	return $label;
}

/**
 * @internal Framework hook runtime; not a plugin API.
 *
 * Store a hook snapshot against an exception until the global exception
 * handler confirms that the exception escaped application code.
 */
function thunder_hook_store_exception_snapshot(\Throwable $exception, array $snapshot):void
{
	$id = spl_object_id($exception);
	if(isset($GLOBALS['THUNDER_HOOK_EXCEPTION_SNAPSHOTS'][$id]))
		return;

	$GLOBALS['THUNDER_HOOK_EXCEPTION_SNAPSHOTS'][$id] = $snapshot;

	if(count($GLOBALS['THUNDER_HOOK_EXCEPTION_SNAPSHOTS']) > 10)
	{
		$oldest_id = array_key_first($GLOBALS['THUNDER_HOOK_EXCEPTION_SNAPSHOTS']);
		unset($GLOBALS['THUNDER_HOOK_EXCEPTION_SNAPSHOTS'][$oldest_id]);
	}
}

/**
 * @internal Framework hook runtime; not a plugin API.
 *
 * Create a hook failure exception and preserve its full runtime snapshot.
 */
function thunder_hook_failure_exception(string $kind, string $message, array $active_stack, array $path):\RuntimeException
{
	global $APP;
	thunder_hook_runtime_init();

	$exception = new \RuntimeException($message);
	$last_frame = !empty($path) ? $path[array_key_last($path)] : [];
	$failure_site = isset($last_frame['call_site']) && is_array($last_frame['call_site'])
		? $last_frame['call_site']
		: [];

	thunder_hook_store_exception_snapshot($exception, [
		'kind' => $kind,
		'message' => $message,
		'failure_site' => $failure_site,
		'active_stack' => $active_stack,
		'path' => $path,
		'execution_history' => $APP['hook_runtime']['execution_history'],
		'history_dropped' => $APP['hook_runtime']['history_dropped'],
		'captured_at' => microtime(true),
	]);

	return $exception;
}

/**
 * @internal Framework hook runtime; not a plugin API.
 *
 * Enter a hook dispatcher and detect direct or indirect recursive re-entry.
 */
function thunder_hook_enter(string $type, string $hook):int
{
	global $APP;
	thunder_hook_runtime_init();

	$runtime = &$APP['hook_runtime'];
	$active_stack = $runtime['active_stack'];
	$depth = count($active_stack) + 1;
	$requested_by = thunder_hook_current_callback();
	$call_site = thunder_hook_dispatch_call_site();

	$attempted_frame = [
		'type' => $type,
		'hook' => $hook,
		'depth' => $depth,
		'requested_by' => $requested_by,
		'call_site' => $call_site,
		'current_callback' => null,
		'attempted' => false,
		'repeated_from' => null,
	];

	foreach($active_stack as $index => $frame)
	{
		if(($frame['type'] ?? '') === $type && ($frame['hook'] ?? '') === $hook)
		{
			$attempted_frame['attempted'] = true;
			$attempted_frame['repeated_from'] = $index;
			$path = array_merge($active_stack, [$attempted_frame]);
			$labels = array_map(__NAMESPACE__ . '\\thunder_hook_frame_label', $path);
			$message = 'Hook recursion detected: ' . implode(' -> ', $labels);

			throw thunder_hook_failure_exception('recursion', $message, $active_stack, $path);
		}
	}

	if($depth > (int)$runtime['max_depth'])
	{
		$attempted_frame['attempted'] = true;
		$path = array_merge($active_stack, [$attempted_frame]);
		$labels = array_map(__NAMESPACE__ . '\\thunder_hook_frame_label', $path);
		$message = 'Maximum hook depth of ' . (int)$runtime['max_depth'] . ' exceeded: ' . implode(' -> ', $labels);

		throw thunder_hook_failure_exception('depth', $message, $active_stack, $path);
	}

	$runtime['active_stack'][] = $attempted_frame;
	return array_key_last($runtime['active_stack']);
}

/**
 * @internal Framework hook runtime; not a plugin API.
 *
 * Mark a callback as active and append it to the request hook history.
 */
function thunder_hook_begin_callback(int $frame_index, array $callback):void
{
	global $APP;
	thunder_hook_runtime_init();

	$runtime = &$APP['hook_runtime'];
	if(isset($runtime['active_stack'][$frame_index]))
		$runtime['active_stack'][$frame_index]['current_callback'] = $callback;

	$runtime['sequence']++;
	$history_entry = $callback;
	$history_entry['sequence'] = $runtime['sequence'];
	$runtime['execution_history'][] = $history_entry;

	while(count($runtime['execution_history']) > (int)$runtime['history_limit'])
	{
		array_shift($runtime['execution_history']);
		$runtime['history_dropped']++;
	}
}

/**
 * @internal Framework hook runtime; not a plugin API.
 *
 * Clear the callback currently attached to a hook dispatcher frame.
 */
function thunder_hook_end_callback(int $frame_index):void
{
	global $APP;
	thunder_hook_runtime_init();

	if(isset($APP['hook_runtime']['active_stack'][$frame_index]))
		$APP['hook_runtime']['active_stack'][$frame_index]['current_callback'] = null;
}

/**
 * @internal Framework hook runtime; not a plugin API.
 *
 * Leave the current hook dispatcher frame.
 */
function thunder_hook_leave():void
{
	global $APP;
	thunder_hook_runtime_init();
	array_pop($APP['hook_runtime']['active_stack']);
}

/**
 * @internal Framework hook runtime; not a plugin API.
 *
 * Preserve a stack snapshot for an exception until the global exception
 * handler knows whether that exception escaped application code.
 */
function thunder_hook_capture_exception(\Throwable $exception):void
{
	global $APP;
	thunder_hook_runtime_init();

	if(!empty($APP['hook_runtime']['last_error']))
		return;

	thunder_hook_store_exception_snapshot($exception, [
		'kind' => 'callback_exception',
		'message' => $exception->getMessage(),
		'active_stack' => $APP['hook_runtime']['active_stack'],
		'path' => $APP['hook_runtime']['active_stack'],
		'execution_history' => $APP['hook_runtime']['execution_history'],
		'history_dropped' => $APP['hook_runtime']['history_dropped'],
		'captured_at' => microtime(true),
	]);
}
