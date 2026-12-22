---
title: "make:hook and Lazy Callbacks"
slug: "make-hook"
description: "Generate action and filter registrations, connect controllers and views, and declare route-independent callbacks."
published: true
order: 7
source_id: 9991
keywords: ["make:hook", "hook", "action", "filter", "callback", "controller", "view", "lazy", "CLI", "route", "priority"]
---

## Generate a hook

```sh
php thunder make:hook customers action customers.saved
php thunder make:hook customers filter customers.format --priority=20
```

By default, the registration is added to the plugin's `plugin.php`. An action contains an empty handler. A filter returns its input unchanged until you implement it. Priority defaults to 10. These normal hook registrations run only when the plugin is loaded.

## Attach a controller or view

```sh
php thunder make:hook customers action controller --route=customers.index --controller=frontend/list
php thunder make:hook customers action view --route=customers.index --view=frontend/list
```

The target file is created if missing, or reused if it already exists. Views must be attached to actions; they are resolved using `current_look()`. The optional route must be a name already registered in that plugin's config.json. The command never changes route activation.

## Generate a route-independent service callback

Imagine an invoicing plugin that needs a customer list while its own routes are active. Generate the service callback in the customers plugin:

```sh
php thunder make:hook customers filter customers.list --callback
```

This adds a filter registration to `callbacks.php` and declares `customers.list` under `callbacks.filters` in config.json. The framework loads the file lazily when another plugin dispatches the filter. The generated handler initially returns its input; edit it to validate permissions and return only authorized customer fields.

Likewise, an action uses `--callback` and is declared under `callbacks.actions`. Lazy callbacks cannot be page lifecycle handlers or have a route or controller/view attachment. No `lazy: true` field is needed.

## Additional options

```sh
php thunder make:hook --help
```

Repeating the exact same generated hook does not add a duplicate. Existing controller and view files are not overwritten. The generator checks existing literal registrations without adding comments or hash markers. Dynamically constructed registrations may require manual review. Entry files with bracketed namespaces, mixed PHP/HTML or a top-level return require manual editing. The command refuses unsafe paths and invalid callback declarations. Do not run concurrent generators against the same plugin.
