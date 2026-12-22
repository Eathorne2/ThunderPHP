---
title: "Route Aliases and URL Generation"
slug: "route-aliases"
description: "Rename several public paths from one manifest, share admin prefixes and generate links to other plugins."
published: true
order: 19
source_id: 9993
keywords: ["route_base", "route_url", "route_path", "has_route", "routes.base", "@base.login", "admin", "URL generation", "aliases", "named routes", "config.json", "redirect"]
---

## Change a URL in one place

Suppose your customer records now include employees. You want to change `/customers` to `/people` without changing the database, hooks or plugin ID. Your admin plugin also lets the site owner choose between `/admin` and `/dashboard`. Give each segment a stable key in the plugin that owns it. Use the route name to build links.

## One base or several

A plugin with one prefix can write `"base": "people"` inside `routes`. That is shorthand for `"base": {"default": "people"}`. Both expose `@base` locally and `@customers` to other plugins when the ID is `customers`.

For authentication, several independent URLs often make more sense. This fragment belongs in the auth manifest.

```json
{
    "routes": {
        "base": {
            "login": "sign-in",
            "register": "join",
            "forgot": "reset-password"
        },
        "routes": [
            {"method":"GET","pattern":"/@base.login","name":"auth.login"},
            {"method":"GET","pattern":"/@base.register","name":"auth.register"},
            {"method":"GET","pattern":"/@base.forgot","name":"auth.forgot"}
        ]
    }
}
```

A default is only needed for bare `@base`. Each alias occupies a complete path segment. Keys and values accept letters, digits, underscores and hyphens. Leave out slashes, placeholders and nested aliases. The selector `base` is reserved for the current plugin. Use a different ID for a plugin that others need to reference.

## Combine aliases from two plugins

In the plugin whose ID is `basic-admin`, declare a named admin segment. Here the broad scope lets it provide the admin layout on all dashboard pages.

```json
{
    "routes": {
        "base": {"admin": "dashboard"},
        "on": ["@base.admin"]
    }
}
```

In the plugin whose ID is `customers`, merge these sections into the manifest. Existing fields such as version and active stay in place.

```json
{
    "routes": {
        "base": {"default": "people", "settings": "preferences"},
        "on": [],
        "off": [],
        "routes": [
            {"method":"GET","pattern":"/@base","name":"customers.list"},
            {"method":"GET","pattern":"/@base/edit/{id}","name":"customers.edit"},
            {"method":"GET","pattern":"/@basic-admin.admin/@base.settings/","name":"customers.settings"}
        ]
    },
    "dependencies": {
        "basic-admin": {"name":"Admin","version":"^1.0.0","required":false}
    }
}
```

This gives you `/people`, `/people/edit/42` and `/dashboard/preferences/`. Change only `basic-admin`'s admin value to `admin` and the last link becomes `/admin/preferences/`. Alias patterns accept either trailing slash form. Generated URLs retain the declared slash.

Use `on` and `off` for first segments only, without slashes. An alias cannot expand to the wildcard `all` there. A named route can still match independently of these lists. Keep `on` empty for a plugin that only runs on its named routes.

## Generate links and redirects

```php
<a href="<?=esc(route_url('customers.edit', ['id' => 42]))?>">Edit</a>

<?php if (has_route('customers.settings') && user_can('customers.manage')): ?>
    <a href="<?=esc(route_url('customers.settings'))?>">Settings</a>
<?php endif ?>
```

Check permission again in the controller. A route or a visible link never grants access. For a redirect after a successful update, use the relative path because redirect() adds ROOT.

```php
redirect(route_path('customers.list'));
```

Use `route_base()` when you need a raw segment, for instance to compare against `page()`. The leading @ is optional in this helper.

```php
$people = route_base();
$settings = route_base('@base.settings');
$admin = route_base('basic-admin.admin', 'admin');
```

The fallback applies to an available plugin missing the requested key, including older plugins. An unavailable plugin returns null. Config patterns require a declared key. A PHP fallback never registers a route.

## How discovery works

ThunderPHP reads each manifest once, resolves dependencies, then processes routes in memory before executing plugin entry files. A plugin may export bases and named links even when its PHP entry file is off-page. References use the plugin ID regardless of folder order. Cross-plugin references never force the provider to run.

- A missing, disabled or version-incompatible optional dependency removes only entries using its aliases. Check `has_route()` before linking.
- A required dependency blocks the dependent plugin. If its missing base is unknown, the diagnostic matcher conservatively treats that segment as any single segment. An unresolved required `on` alias can therefore block every page. Use named patterns for narrower scope.
- An unavailable provider with no dependency declaration or an unknown key on an available provider is a configuration error. Declare optional integrations explicitly.
- When an alias is involved, equal path shapes with overlapping standard HTTP methods trigger a configuration error. This includes `/{id}` versus `/{slug}` with the same prefix. Arbitrary overlapping regular expressions are not detected.
- Prefer globally unique names like `customers.edit`. The current plugin's own name wins. An ambiguous external name cannot produce a link. Missing names, invalid parameters and unsupported patterns throw InvalidArgumentException. Use plain literal paths and placeholders for URL generation. Parameter values accept integers or strings of letters, digits, dots, underscores and hyphens except the segments `.` and `..`.

## Migrating existing plugins

Literal paths still work. Replace each repeated prefix with an alias, including any broad loading rules. Move hardcoded links, forms, menu entries and redirects to named helpers. Review `page()` comparisons and JavaScript URLs too. Leave hook names, plugin IDs and route names stable. Add explicit redirects for old bookmarks if needed.

Run `php thunder validate` to check local declarations, then test the installed plugins together for foreign keys, conflicts and dependency versions.
