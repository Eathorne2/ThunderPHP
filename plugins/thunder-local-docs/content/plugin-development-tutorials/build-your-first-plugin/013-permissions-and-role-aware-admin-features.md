---
title: "Permissions and Role-Aware Admin Features"
slug: "permissions-and-role-aware-admin-features"
description: "Add capability checks so the plugin can be reused in different projects safely."
published: true
order: 13
source_id: 252
keywords: ["permissions", "role-aware", "admin", "features", "add", "capability", "checks", "plugin", "reused", "different", "projects", "safely", "dev", "tutorials", "build", "first"]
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

Then check them:

```php
if(!user_can('blog.create_post'))
{
    message('fail', 'You do not have permission');
    redirect('admin/blog');
    return;
}
```

This keeps the plugin reusable across many projects with different role and permission systems.
