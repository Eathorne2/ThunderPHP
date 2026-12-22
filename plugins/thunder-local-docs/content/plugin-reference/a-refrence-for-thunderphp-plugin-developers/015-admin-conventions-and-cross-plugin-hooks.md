---
title: "Admin Conventions and Cross-Plugin Hooks"
slug: "admin-conventions-and-cross-plugin-hooks"
description: "How admin content and sidebar links are typically injected."
published: true
order: 15
source_id: 238
keywords: ["admin", "conventions", "cross-plugin", "hooks", "content", "sidebar", "links", "typically", "injected", "plugin", "reference", "refrence", "thunderphp", "developers"]
---

Unless a project defines otherwise, admin pages are assumed to live under `page() === 'admin'`.

In many ThunderPHP setups, the expected admin content hook is:

```php
admin_main_content
```

And the typical sidebar link injection filter is:

```php
admin_before_links
```

Example:

```php
add_filter('admin_before_links', function(array $links): array {
    $links[plugin_id()][] = (object) [
        'title' => 'User Access',
        'link' => ROOT . '/admin/user-access',
        'icon' => 'fa-solid fa-file-lines',
        'parent' => '',
        'slug' => 'user-access',
        'order' => 10,
    ];
    return $links;
});
```

This pattern is useful because admin systems are themselves be plugins, and feature plugins can integrate into them through standard hook contracts instead of hard coupling.

Required link fields are `title`, `link`, and `slug`. Optional fields include `icon`, `parent`, `order`, `badge`, and `target`. Group by plugin ID and use the parent slug for nesting. A plugin must check its own access permissions before registering a link and again in its controller.

**Avoid loading every admin plugin**

Move the sidebar registration above to `callbacks.php` and declare `"callbacks": {"filters": ["admin_before_links"]}` in `config.json`. Restrict `plugin.php` to the plugin's actual admin routes instead of globally loading it on `admin` just for links. Check whether other existing hooks still require the global route before removing it. The admin plugin continues to use its existing `do_filter()` call.
