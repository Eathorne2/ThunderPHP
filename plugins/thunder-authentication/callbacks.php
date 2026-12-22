<?php

namespace ThunderAuthentication;

defined('ROOTPATH') or die('Direct script access denied');

add_filter('admin_before_links', function (array $links): array {
    $owner = auth_current_user_id() === 1;
    $items = [];
    $sections = [
        ['users', 'Users', 'users', 'fa-users', 10],
        ['roles', 'Roles & Permissions', 'roles', 'fa-user-shield', 20],
        ['fields', 'Extra Fields', 'user_fields', 'fa-list-check', 30],
        ['settings', 'Authentication Settings', 'settings', 'fa-shield-halved', 40],
    ];
    foreach ($sections as [$key, $title, $permission, $icon, $order]) {
        $route = 'auth.admin.' . $key;
        if (!$owner && !user_can('auth.view_' . $permission)) {
            if ($key === 'settings' || !user_can('auth.create_' . $permission)) continue;
            $route .= '.create';
        }
        $items[] = (object)[
            'title' => $title, 'slug' => 'auth-' . $key, 'link' => route_url($route),
            'icon' => 'fa-solid ' . $icon, 'parent' => plugin_id(), 'order' => $order,
        ];
    }
    if (!$items) return $links;
    array_unshift($items, (object)[
        'title' => 'Users & Access', 'slug' => plugin_id(), 'link' => $items[0]->link,
        'icon' => 'fa-solid fa-users-gear', 'parent' => '', 'order' => 30,
    ]);
    $links[plugin_id()] = $items;
    return $links;
});

add_filter('admin_user_info', function (array $user): array {
    if (auth_session()->is_logged_in()) {
        $user['links'][] = ['title' => 'My Account', 'link' => route_url('auth.account'), 'icon' => 'fa-solid fa-id-card'];
        $current = auth_current_user();
        if ($current) {
            $user['links'][] = ['title' => 'Public Profile', 'link' => auth_profile_url($current), 'icon' => 'fa-solid fa-user'];
        }
    }
    return $user;
});

add_filter('admin_notifications', function (array $notifications): array {
    if (auth_current_user_id() !== 1 && !user_can('auth.edit_users')) {
        return $notifications;
    }
    $row = auth_db()->get_row('SELECT COUNT(*) AS total FROM ' . auth_table('profiles') . ' WHERE status = :status', ['status' => 'pending']);
    $count = $row ? (int)$row->total : 0;
    if ($count > 0) {
        $notifications[] = (object)[
            'title' => 'Registration approval', 'message' => $count . ' account' . ($count === 1 ? '' : 's') . ' waiting for approval.',
            'link' => route_url('auth.admin.users') . '?status=pending', 'icon' => 'fa-solid fa-user-clock', 'type' => 'warning',
            'created_at' => date('Y-m-d H:i:s'), 'read' => false
        ];
    }
    return $notifications;
});

add_action('admin_dashboard_widgets', function (): void {
    if (auth_current_user_id() !== 1 && !user_can('auth.view_users')) {
        return;
    }
    $total = auth_db()->get_row('SELECT COUNT(*) AS total FROM ' . auth_table('users'));
    $pending = auth_db()->get_row('SELECT COUNT(*) AS total FROM ' . auth_table('profiles') . ' WHERE status = :status', ['status' => 'pending']);
    ?>
    <section class="ta-widget th-auth-dashboard-widget">
        <h2 class="ta-widget__title">Users &amp; Access</h2>
        <p class="ta-widget__text"><strong><?=esc((string)($total->total ?? 0))?></strong> users · <strong><?=esc((string)($pending->total ?? 0))?></strong> pending approval</p>
        <a href="<?=esc(route_url('auth.admin.users'))?>">Manage users</a>
    </section>
    <?php
});

add_filter('admin_page_title', function (string $title): string {
    $titles = [
        'auth.admin.users' => 'Users', 'auth.admin.users.create' => 'Create User', 'auth.admin.users.edit' => 'Edit User',
        'auth.admin.roles' => 'Roles & Permissions', 'auth.admin.roles.create' => 'Create Role', 'auth.admin.roles.edit' => 'Edit Role',
        'auth.admin.fields' => 'Extra Fields', 'auth.admin.fields.create' => 'Create Extra Field', 'auth.admin.fields.edit' => 'Edit Extra Field',
        'auth.admin.settings' => 'Authentication Settings'
    ];
    foreach ($titles as $route => $value) {
        if (is_route($route)) {
            return $value;
        }
    }
    return $title;
});
