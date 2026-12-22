---
title: "Plugin Discovery and Compatibility Helpers"
slug: "plugin-discovery-and-compatibility-helpers"
description: "Functions for checking whether plugins exist and for inspecting missing or outdated dependencies."
published: true
order: 5
source_id: 121
keywords: ["plugin", "discovery", "compatibility", "helpers", "functions", "checking", "whether", "plugins", "exist", "inspecting", "missing", "outdated", "dependencies", "thunderphp", "list", "covered", "plugin_exists", "string", "plugin_id", "missing_plugins", "outdated_plugins", "show_plugins", "recipe", "warn"]
---

**Functions covered**

- `plugin_exists()`
- `missing_plugins()`
- `outdated_plugins()`
- `show_plugins()`

**`plugin_exists(string $plugin_id)`**

After discovery, checks whether a plugin is active, correctly configured, core-compatible, uniquely identified and has satisfied required dependencies. The provider does not have to match the current route.

It returns the eligible plugin's configuration object (including discovered path metadata) or `false`. It does not execute the plugin or check a consumer's optional version requirement.

```php
$plugin = plugin_exists('basic-admin');

if($plugin) {
    echo $plugin->name;
}
```

This is useful when integrating with optional dependencies.

**`missing_plugins()`**

Returns the required dependency problems blocking the current request, keyed by dependency ID. Each entry preserves the requester and required version and adds `reason`, `installed_version` and `requests` (all requesting plugins). Optional or unrelated problems do not appear here.

```php
$missing = missing_plugins();
```

A blocked request stops before plugin entry files run, so normally a successful request sees an empty array. The built-in core diagnostic page handles required failures.

**`outdated_plugins()`**

Returns an array of plugins that are incompatible with the current core version.

```php
$old = outdated_plugins();
```

**`show_plugins()`**

Displays loaded plugin names using the debugging helper `dd()`.

```php
show_plugins();
```

Because it prints directly, it is best used only during development.

**Recipe: warn when an optional dependency is not installed**

```php
$plugin = plugin_exists('basic-admin');

if(!$plugin) {
    // Skip the optional admin integration.
} else {
    // Check the supported version and hook before using the integration.
}
```
