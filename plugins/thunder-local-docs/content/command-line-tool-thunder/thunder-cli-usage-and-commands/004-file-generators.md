---
title: "File Generators"
slug: "file-generators"
description: "Reference for generator commands that create controllers, models, views, migrations, pagers, and validators."
published: true
order: 4
source_id: 134
keywords: ["file", "generators", "reference", "generator", "commands", "create", "controllers", "models", "views", "migrations", "pagers", "validators", "command", "line", "tool", "thunder", "cli", "usage", "overview", "available", "general", "behavior", "controller", "generation"]
---

## Available generators

```sh
php thunder make:controller blog frontend/posts
php thunder make:model blog Post --table=posts
php thunder make:migration blog create-posts-table
php thunder make:pager blog PostPager
php thunder make:validator blog PostValidator
php thunder make:view blog frontend/posts
```

The plugin must already exist. Controller paths are relative to `controllers/`, and view paths are relative to the configured active look, e.g. `looks/main/frontend/posts.php`. An explicit active-look prefix like `main/frontend/posts` is also accepted. Existing files are not overwritten. Classes live in the flat `models/` folder, with the namespace from the plugin entry file where available. Class filenames match class names, with hyphens converted to underscores.

## Default model methods

Models extend the current `Model\Model` class and use instance properties for their table, insert allowlist and update allowlist. Insert, update and upsert enforce the allowlists. Generated models have the same common methods as Thunder Visual IDE:

- `prepareInsertData($fields)` and `prepareUpdateData($fields)`
- `getAll()`, `findById($id)`, `getLatest($limit)`
- `getPage($perPage, $page)`, `countAll()`
- `createRecord($fields)`, `updateById($id, $fields)`, `deleteById($id)`
- `getAllOrdered($orderBy, $direction, $limit, $offset)`

The starter schema uses an integer `id`, `name`, `description` and `date_created`. Adapt the allowlists and the sortable columns to your actual schema. These methods do not automatically enforce authorization or record/tenant ownership.

The model table defaults to its lowercase class name with a trailing s when needed. For a migration named `create-posts-table`, the inferred table is `posts`. Use `--table=your_table` for either generator to specify the exact table name. Migrations use timestamped filenames and the CLI-compatible migration class name.

## Generate and connect a controller or view

A standalone file is not automatically connected to a hook. To create and register it at once:

```sh
php thunder make:controller blog frontend/posts --hook=controller --route=blog.index
php thunder make:view blog frontend/posts --hook=view --route=blog.index
```

Use a named route already present in config.json. See the **make:hook and lazy callbacks** section for attaching existing files and generating action and filter callbacks.
