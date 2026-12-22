---
title: "make:plugin"
slug: "make-plugin"
description: "How to generate a new plugin skeleton with Thunder, including folder structure, stubs, and the force overwrite option."
published: true
order: 3
source_id: 133
keywords: ["make", "plugin", "generate", "new", "skeleton", "thunder", "including", "folder", "structure", "stubs", "force", "overwrite", "option", "command", "line", "tool", "cli", "usage", "commands", "purpose", "gets", "created", "starter", "files"]
---

## Create a plugin

```sh
php thunder make:plugin blog
```

This creates a working route-scoped starter page at `/blog`. The manifest includes a named GET route `blog.index`, an example permission, the active `main` look, and empty lazy callback declarations.

```text
plugins/blog/
  config.json
  plugin.php
  functions.php
  controllers/frontend/index.php
  controllers/admin/
  models/
  migrations/
  looks/main/
    look.json
    frontend/home.php
    admin/
    assets/css/style.css
    assets/js/plugin.js
    assets/fonts/
    assets/images/
```

The entry file registers the controller and view with the named route, and the files share the `Blog` namespace. The view uses `get_val()`, `esc()`, and `current_look_http()`. The example permission is not enforced automatically: add authorization checks to protected handlers. The starter page is public.

Model and migration files can be generated separately:

```sh
php thunder make:model blog Post --table=posts
php thunder make:migration blog create-posts-table
```

No database operations are run by the generators. A plugin named `home` uses the root route because of Thunder's special home handling. Other generated plugins use `/@base` with `routes.base.default` set to the plugin ID. Change the default to rename the page. The starter heading links to the named route using `route_url()`.

## Force mode

```sh
php thunder make:plugin blog --force
```

This explicitly overwrites the known scaffold files, preserving other files. It refuses plugins with existing lazy callbacks. Back up your plugin before using force. Without force, an existing plugin is never overwritten.
