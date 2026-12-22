---
title: "Roles, Permissions, and Access Checks"
slug: "roles-permissions-and-access-checks"
description: "How plugins define permissions and role-aware behavior."
published: true
order: 14
source_id: 237
keywords: ["roles", "permissions", "access", "checks", "plugins", "define", "role-aware", "behavior", "plugin", "reference", "refrence", "thunderphp", "developers", "practical", "advice"]
---

Declare the plugin's available permissions in its `config.json`. Merge this property into the existing configuration:

```json
{
    "permissions": [
        {
            "name": "View Posts",
            "slug": "blog.view_posts",
            "group": "Blog",
            "description": "View published and administrative post listings."
        },
        {
            "name": "Create Post",
            "slug": "blog.create_post",
            "group": "Blog",
            "description": "Create blog posts."
        },
        {
            "name": "Edit Post",
            "slug": "blog.edit_post",
            "group": "Blog",
            "description": "Edit blog posts."
        },
        {
            "name": "Delete Post",
            "slug": "blog.delete_post",
            "group": "Blog",
            "description": "Delete blog posts."
        }
    ]
}
```

Each object has a human-readable `name`, unique `slug`, `group` and `description`. Use the exact slug with `user_can()`. The declaration makes the capability available to the permissions system; it does not grant it to every user. Do not register available permissions with `add_filter('permissions', ...)`.

Then in views or controllers:

```php
if(user_can('blog.create_post'))
{
    // allow action
}
```

`user_can()` caches permission loading per page load and supports an `all` permission for universal access. Role helpers such as `user_roles()` and `contains_role()` provide similar convenience for role-based systems.

**Practical Advice**

- use roles for broad identity grouping
- use permissions for capability checks
- prefer permission checks in views and controllers instead of hardcoding role names everywhere
