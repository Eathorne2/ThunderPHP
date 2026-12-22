---
title: "Plugin Dependencies"
slug: "plugin-dependencies"
description: "Set minimum versions and caret ranges for required and optional plugins and diagnose version conflicts."
published: true
order: 18
source_id: 9992
keywords: ["dependencies", "required", "optional", "config.json", "minimum version", "caret", "version constraints", "plugin_exists", "missing_plugins", "configuration", "lazy callbacks", "diagnostics"]
---

## Why declare dependencies?

Imagine you have a Customers plugin and later create an Invoicing plugin that gets customer records using the Customers plugin's public filter hooks. Invoicing cannot work correctly without Customers. Declaring the relationship in its manifest lets ThunderPHP check that Customers is available before any invoicing code runs.

A different integration, such as adding an administrative menu to an optional admin plugin, may not be essential. A missing admin plugin should not prevent public invoices from working.

## Writing the dependencies object

In the dependent plugin's `config.json`, add a top-level `dependencies` object alongside `routes`, `permissions` and `callbacks`.

```json
{
    "name": "Invoicing",
    "id": "invoicing",
    "version": "1.0.0",
    "core_requires": "^1.0.0",
    "active": true,
    "look": "main",
    "index": 20,
    "routes": {
        "on": ["invoices"],
        "off": [],
        "routes": []
    },
    "dependencies": {
        "customers": {
            "name": "Customers",
            "version": "^1.2.0",
            "required": true
        },
        "thunder-admin": {
            "name": "Thunder Admin",
            "version": "^1.0.0",
            "required": false
        }
    }
}
```

Each key must be the exact `id` from the other plugin's config.json, not necessarily its directory name.

- `name`: a non-empty display name used in diagnostic messages.
- `version` accepts a quoted minimum such as `"1.2.0"` or a caret range such as `"^1.2.0"`.
- `required` takes a JSON boolean. Omitting it defaults to `true`.

## Choosing a version range

Suppose Invoicing expects `customers.get_all` to return a list of objects. Customers 2.0 changes the response to a paginated result. Declaring `"^1.2.0"` lets Invoicing use compatible 1.x fixes while preventing it from running against that changed API. Use a plain minimum when you intend to accept later major versions too.

| Requirement | Lowest accepted | First excluded upper version |
|---|---|---|
| `1.2.0` | 1.2.0 | No upper limit |
| `^1.2.0` | 1.2.0 | 2.0.0 |
| `^0.2.0` | 0.2.0 | 0.3.0 |
| `^0.0.3` | 0.0.3 | 0.0.4 |

A caret fixes components through the first nonzero component. Short forms such as `^1` and `^1.2` work too. When all supplied components are zero, each supplied component stays fixed. For example, `^0.0` allows 0.0.5, while `^0.0.0` excludes 0.0.1.

Use one to three numeric components after the caret. Operators such as `~`, `>=`, wildcards and compound ranges are unsupported in dependencies. The provider's own top-level `version` remains numeric. The separate `core_requires` field keeps its existing framework rules, including its broader major-version ceiling for caret constraints below 1.0.

If the installed release exceeds a required range, the debug page shows **Version too new** and the original constraint. Install a compatible release or upgrade the consumer to support the new API. Check other consumers before changing a shared provider.

Use `"dependencies": {}` or omit the field if a plugin has no dependencies. Do not use an array. A plugin cannot require itself. Plugin IDs must be unique across installed manifests.

## What happens when a required dependency is unavailable?

Before loading plugins, the framework discovers installed manifests and checks that each required dependency is:

- installed with an unambiguous ID;
- active;
- correctly configured, with its plugin entry file present;
- compatible with the framework;
- within the declared version range;
- itself free of unresolved required dependencies.

Required dependency checks are transitive. If Invoicing requires Customers, and Customers requires Basic Auth, an unavailable Basic Auth also blocks Invoicing.

If a plugin selected for the current route cannot satisfy a required dependency, the framework stops the request **before any plugin.php, callback registration, roles, permissions, controller or view hooks execute**. It renders a built-in **Required plugins unavailable** error page (HTTP 503). It lists the required dependency, requesting plugin, required and installed versions, and the reason in debug mode.

An unrelated route is not blocked just because an unused plugin has an unresolved dependency. An exception is an invalid manifest whose routing cannot be safely determined, explained below.

## Optional dependencies

An optional dependency never blocks the requesting plugin merely because the dependency is missing, inactive, too old, incompatible or otherwise unavailable. The requesting plugin must be able to function without it. Missing optional dependencies are not included in the required-dependency error page.

Use `plugin_exists()` after discovery to check whether the plugin is eligible to operate, and check the optional version range before using it. For an optional declaration of `^1.0.0`, check both bounds as shown below.

```php
$admin = plugin_exists('thunder-admin');

if ($admin && version_compare($admin->version, '1.0.0', '>=') &&
    version_compare($admin->version, '2.0.0', '<')) {
    // Enable an optional integration that supports this admin release.
}
```

The admin plugin dispatches its navigation filter when needed; your plugin can declare that contribution in callbacks.php without forcing either plugin's routes to load. For an optional service exposed by another plugin, such as customers.get_all, check the actual hook with has_filter() before consuming it. A missing optional service must not be used unconditionally. For a lazy provider, `has_filter()` and `has_action()` can discover eligible declared hooks without loading its file. Use these checks as appropriate for the API being consumed.

## Installing a dependency is not the same as loading its route

Declaring a dependency does not activate the other plugin, change its routes, load its plugin.php on every request, or reorder the existing `index` values. The dependency only has to be installed and eligible. Normal route matching still controls page entry files.

For an Invoicing plugin to call Customers while visiting an invoices route, Customers should expose the needed filter via its declared lazy callbacks. Invoicing can then dispatch the filter without loading Customers' page controllers. Providers with unresolved required dependencies are excluded from the lazy callback registry. If another plugin must have that service, declare its provider as a required dependency.

Mutual dependencies between otherwise available plugins are treated as availability requirements, not initialization ordering. Avoid circular service calls; they are subject to the framework's separate hook recursion guard.

## Configuration error page

A malformed manifest, missing required field (such as `id`), invalid field type, duplicate ID, invalid dependency declaration or missing active plugin entry file is reported as a configuration problem. In debug mode, the framework gathers problems across discovered plugins in a built-in **Invalid plugin configuration** page (HTTP 500) with file paths and specific validation errors.

In production (`DEBUG = false`), the browser sees a generic service-unavailable message with no plugin names, paths or versions. The server log records the diagnostic details. Known inactive or unrelated malformed manifests are skipped in production; an invalid manifest whose route scope cannot safely be determined stops the request rather than silently bypassing possible security-related plugins.

For example, an invalid JSON file may make it impossible to determine whether an authentication plugin was intended to run globally. The framework fails closed in that situation. Fix the manifest, activate or update the necessary plugin, then reload the original URL. These diagnostic views are rendered by the core directly, not by a plugin or a public error route.

