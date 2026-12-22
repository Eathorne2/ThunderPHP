---
title: "Recommended Plugin Structure"
slug: "recommended-plugin-structure"
description: "Best-practice folder structure for ThunderPHP plugins and what each folder is for."
published: true
order: 2
source_id: 225
keywords: ["recommended", "plugin", "structure", "best-practice", "folder", "thunderphp", "plugins", "each", "reference", "refrence", "developers", "part", "does", "important", "note"]
---

ThunderPHP supports flexible plugin design, but the recommended structure is important because it is consistent, easier to maintain, and works well with the CLI tool.

Recommended structure:

```php
plugin-name/
├── controllers/
│   ├── admin/
│   └── frontend/
├── migrations/
├── models/
├── looks/
│   └── main/
│       ├── admin/
│       ├── frontend/
│       ├── assets/
│       │   ├── js/
│       │   └── css/
│       └── look.json - `required`
├── assets/images/
├── callbacks.php - `optional, lazy`
├── plugin.php - `required`
└── config.json - `required`
```

**What Each Part Does**

- `plugin.php` holds the plugin's route-dependent hooks and filters
- `callbacks.php` optionally registers declared cross-plugin hooks on demand, independently of routes
- `config.json` describes the plugin and how it loads
- `controllers/` can hold procedural controller files for cleaner separation
- `models/` contains plugin models and uses the plugin namespace
- `migrations/` holds migration classes and table-building logic
- `looks/` contains views and alternate looks
- `assets/images/` is for static images outside look-specific assets

**Important Note**

This structure is a best practice, not a hard requirement. A plugin author is still free to organize a plugin differently. The framework allows that, but the recommended structure is easier to understand and is supported by the `thunder` CLI generators.

## Class autoloading and plugin namespaces

Use a unique namespace for `plugin.php`, `callbacks.php`, model classes and plugin functions. For example, `Customers\User` and `Blog\User` can coexist during one request, even though both are stored in a file named `models/User.php` in their respective plugins.

The context-aware class autoloader searches `app/models/` first for the namespace roots `Core`, `Model`, `Migration` and `ThunderPHP` (case-insensitive), then the current plugin's `models/` folder. For other namespaces and unnamespaced classes, the current plugin is searched first, then `app/models/`. Explicitly included framework classes and the CLI migration loader are unchanged.

The loader retains the flat filename convention `models/ClassName.php`; it does not map nested namespace segments to directories. After including a candidate, it checks for the requested fully qualified class, interface or trait before moving to the next candidate. Keep model files declaration-only. A mismatched file can still execute its top-level code.

When a lazy callback executes, its provider's context is active, so the provider's own namespaced models resolve correctly. The loader does not search all installed plugins. Use declared callbacks to communicate across plugin boundaries. Functions still need to be included or defined explicitly; PHP does not autoload functions.

PHP does not invoke the autoloader for a class that already exists. Avoid duplicate unnamespaced classes and avoid defining classes in framework namespaces. Existing plugins relying on application-first resolution for non-framework class names should be tested after this change. The search order is a convention, not a security sandbox.
