---
title: "Lazy Callbacks and Cross-Plugin Services"
slug: "lazy-callbacks-and-cross-plugin-services"
description: "Share services and integration hooks across routes without loading unrelated plugin entry files."
published: true
order: 17
source_id: 10001
keywords: ["callbacks.php", "lazy", "callbacks", "has_filter", "has_action", "plugin", "cross-plugin", "services", "admin", "security"]
---

## Introduction: Why are lazy callbacks needed?

ThunderPHP uses route-based plugin loading to keep applications efficient. A plugin's `plugin.php` is normally loaded only when the current URL matches its configured routes. This works well when plugins operate independently, but sometimes one plugin needs data or functionality that belongs to another plugin.

Imagine you have already created a **Users plugin** that manages user accounts, including names, email addresses and billing information. It is configured to run on routes such as `/users`, `/users/add` and `/users/edit/15`.

Later, you create an **Invoicing plugin**. When an administrator visits `/invoices/create`, the invoicing form needs to display a list of eligible users so that an invoice can be assigned to one of them. It may also need the selected user's billing details.

There are several ways you could obtain this information, but each has drawbacks:

- **Query the users table directly from the Invoicing plugin.** This makes the Invoicing plugin depend on the Users plugin's internal database structure. If the table or its columns change, the integration may break. It can also bypass the data access rules maintained by the Users plugin.
- **Add the invoice routes to the Users plugin's route configuration.** This loads unrelated page functionality and requires the Users plugin developer to know which other plugins and routes will need its services, including plugins that may not exist yet.
- **Register an ordinary filter in the Users plugin's `plugin.php`.** This provides a shared interface, but the filter is unavailable on `/invoices/create` because the Users plugin's entry file is not loaded on that route.

Lazy callbacks solve this problem by allowing the Users plugin to expose selected functionality without changing its routes. The developer declares a filter such as `users.get_invoice_recipients` in `config.json` and registers it in `callbacks.php`. The Invoicing plugin can then request the data from its own controller:

```php
$users = [];
if (has_filter('users.get_invoice_recipients')) {
    $users = do_filter('users.get_invoice_recipients', []);
}
```

This is an illustrative hook name that the Users plugin developer must implement. The provider should validate the request, check the current user's permissions and return only the authorized fields needed for invoicing. If the provider is unavailable, the Invoicing plugin should handle that situation appropriately, for example by displaying an integration-unavailable message instead of allowing an invoice to be created without a recipient.

ThunderPHP loads the Users plugin's `callbacks.php` on the first dispatch of the declared filter, executes the callback in the Users plugin's context and returns the result to the Invoicing plugin. The Users plugin's normal `plugin.php` does not need to be loaded, and neither plugin needs to change its routes.

This keeps each plugin responsible for its own data and business rules. The Invoicing plugin only needs to know the documented hook name, arguments and returned data format, not the provider's models or database schema. The same service can be reused by future plugins such as reporting or payment management.

Lazy callbacks are also useful for shared admin navigation links, dashboard widgets and event notifications. They use the existing ThunderPHP action and filter system rather than introducing a separate HTTP API. The following examples use a Customers plugin to demonstrate how to declare, register and consume these hooks.

## Declare the integration hooks

A plugin's `plugin.php` remains route-dependent. The optional `callbacks.php` is loaded only when an action or filter listed in its `config.json` is dispatched.

Add this property to an existing customers plugin manifest:

```json
"callbacks": {
    "filters": ["customers.get_all", "admin_before_links"],
    "actions": ["billing.payment_received"]
}
```

No `lazy` flag is supported. Both arrays are optional. Names must be non-empty strings with no surrounding whitespace or duplicates. Every declared hook must be registered in `callbacks.php`, and every action/filter registered there must be declared. An undeclared `callbacks.php` is ignored. `php thunder validate` checks the declaration format and whether a declared file exists.

## Register functionality

`customers/callbacks.php`:

```php
<?php

defined('ROOTPATH') or die('Direct access denied');

add_filter('customers.get_all', function($options) {
    if (!user_can('logged_in') || !user_can('view-customers')) {
        throw new \RuntimeException('Access denied');
    }

    $limit = min(100, max(1, (int)($options['limit'] ?? 20)));
    // Example: use your own model and enforce any tenant/record scope here.
    return (new \Customers\Customer)->select('id', 'name')
        ->orderBy('name', 'ASC')->limit($limit)->get();
});

add_filter('admin_before_links', function(array $links): array {
    if (user_can('logged_in') && user_can('view-customers')) {
        $links[plugin_id()][] = (object)[
            'title' => 'Customers',
            'link' => ROOT . '/admin/customers',
            'slug' => 'customers',
            'icon' => 'fa-solid fa-users',
            'order' => 10,
        ];
    }
    return $links;
});

add_action('billing.payment_received', function(array $data) {
    // Validate event data and authorization before updating anything.
});
```

The example assumes a namespaced model in `models/Customer.php` and a `view-customers` permission declared by the provider. In a multi-tenant project constrain the query to authorized records; adapt the model and fields to your schema.

## Consume a service from another plugin

In a blog controller (after authentication):

```php
$customers = [];
if (has_filter('customers.get_all')) {
    $customers = do_filter('customers.get_all', ['limit' => 20]);
}
```

`has_filter()` and `has_action()` consult both registered callbacks and pending manifest declarations. No file is included by these helpers. Pending declarations indicate availability, not authorization or guaranteed working implementation. Once a provider has registered its callbacks, the helpers check the actual callbacks and their named-route restrictions. Missing or mismatched providers can raise exceptions on dispatch. Unknown hooks retain the existing no-op/default-value behavior.

## Discovery and execution

- Active, valid, core-compatible plugins with unique IDs and satisfied required dependencies are indexed irrespective of routes. Missing optional dependencies do not prevent loading. Dependency versions accept minimums and caret ranges. Required dependencies are checked transitively. The same resolver checks normal route plugins before any plugin code executes. When a caller must have an off-route provider, declare it as a required dependency; an eligible provider is not forced to load its plugin.php. See **Plugin Dependencies**.
- The first dispatch of a declared hook loads **all** its providers, once per provider per request. Each file registers all its declared hooks, not just the requested hook.
- The framework sets the provider context during registration and dispatch and restores the caller context, including after exceptions. The provider's `plugin.php` is not loaded by this feature. Do not depend on variables, functions or setup from that file being available. Namespaced models help avoid collisions.
- Optional named-route arguments retain their existing meaning; omit them for genuinely route-independent callbacks. Before loading, the availability helpers cannot know a callback's named-route restriction.
- Lower requested priorities run first for mixed/lazy hooks. At equal priority, normal registrations precede lazy registrations, then lazy providers follow `index` and discovery order. Within a provider, registration order is retained. Legacy-only hooks preserve their original priority behavior.
- A failed registration rolls back action/filter registrations from that file and raises the error. Subsequent dispatches of its declared hooks rethrow that error. Other PHP side effects cannot be rolled back. Hook recursion and depth protection continue to apply to execution.

## Security and conventions

Use `callbacks.php` only to register declared `add_action()` and `add_filter()` callbacks. Do not dispatch hooks during registration, run database queries, output HTML, redirect, mutate sessions, or load normal page entry files. Put work inside callback functions. Keep page lifecycle hooks (`before_controller`, `controller`, `after_controller`, `before_view`, `view`, `after_view`, `before_404_redirect`) in `plugin.php` and retain explicit auth route configuration. The loader rejects declarations of these lifecycle hooks in `callbacks.php`.

Namespace provider-specific hook names, e.g. `customers.get_all`; shared integration hooks such as `admin_before_links` intentionally have multiple providers. Filters are still ordinary chains; a manifest does not confer exclusive ownership. Check authentication, permissions, record/tenant scope, and validate inputs inside sensitive service callbacks. Return only necessary fields. State-changing services must enforce authorization and applicable request/CSRF protection at their entry points. Do not expose arbitrary methods or file paths from request input. A manifest does not create an HTTP endpoint.

ThunderPHP plugins run as trusted PHP code. These checks prevent accidental misuse, not malicious installed PHP. They cannot prevent arbitrary code from reading or changing globals, database tables, sessions, or files. Keep plugin installation restricted to trusted sources.

## Model resolution

The context-aware autoloader gives the callback provider’s own models precedence for plugin namespaces. Use distinct namespaces such as `Customers\User` and `Blog\User` to allow both classes to coexist during one request. Framework namespace roots retain framework-first lookup. See Recommended Plugin Structure for the search rules and compatibility limitations.
