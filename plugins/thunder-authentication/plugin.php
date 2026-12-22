<?php

namespace ThunderAuthentication;

defined('ROOTPATH') or die('Direct script access denied');

require_once plugin_path('functions.php');

set_value([
    'plugin_route' => route_base(),
    'admin_route' => route_base('thunder-admin.admin'),
    'auth_tables' => [
        'users' => 'auth_users',
        'profiles' => 'auth_user_profiles',
        'roles' => 'auth_roles',
        'user_roles' => 'auth_user_roles_map',
        'role_permissions' => 'auth_role_permissions',
        'fields' => 'auth_user_fields',
        'field_options' => 'auth_user_field_options',
        'field_values' => 'auth_user_field_values',
        'settings' => 'auth_settings',
        'remember_tokens' => 'auth_remember_tokens',
        'login_attempts' => 'auth_login_attempts',
        'user_sessions' => 'auth_user_sessions',
        'audit_log' => 'auth_audit_log',
    ],
]);

// The first installation runs before the authentication tables exist.
$installing = has_route('install.index') && (!is_file(ROOTPATH . '/config.php')
    || in_array('install.index', APP('matched_routes')['install-wizard'] ?? [], true));

add_action('before_controller', function () use ($installing): void {
    if ($installing) return;
    auth_restore_old_input();
    auth_bootstrap_primary_user();
    auth_auto_login();
    auth_validate_current_session();
}, 1);

add_filter('roles', function (array $roles) use ($installing): array {
    if ($installing) return $roles;
    foreach (auth_all_roles() as $role) {
        $roles[(string)$role->slug] = [
            'name' => (string)$role->name,
            'slug' => (string)$role->slug,
            'description' => (string)$role->description,
        ];
    }
    return $roles;
});

// Database assignments, not auth_users.role or the login-time session snapshot,
// determine effective access. Do not merge inherited/stale administrator grants.
add_filter('user_roles', function (array $roles): array {
    $id = auth_current_user_id();
    return $id > 0 ? auth_user_role_slugs($id) : [];
});

add_filter('user_permissions', function (array $permissions): array {
    // The current DB roles are authoritative. Never inherit a stale wildcard
    // or permissions cached in an old login session after a role is changed.
    $id = auth_current_user_id();
    return $id > 0 ? auth_user_permission_slugs($id) : [];
});

$controllers = [
    'auth.login' => 'controllers/frontend/login.php', 'auth.login.submit' => 'controllers/frontend/login.php',
    'auth.logout' => 'controllers/frontend/logout.php',
    'auth.signup' => 'controllers/frontend/signup.php', 'auth.signup.submit' => 'controllers/frontend/signup.php',
    'auth.account' => 'controllers/frontend/account.php', 'auth.account.profile' => 'controllers/frontend/account.php',
    'auth.account.password' => 'controllers/frontend/account.php', 'auth.profile' => 'controllers/frontend/profile.php',
    'auth.admin.users' => 'controllers/admin/users.php', 'auth.admin.users.export' => 'controllers/admin/users.php',
    'auth.admin.users.create' => 'controllers/admin/user.php', 'auth.admin.users.store' => 'controllers/admin/user.php',
    'auth.admin.users.edit' => 'controllers/admin/user.php', 'auth.admin.users.update' => 'controllers/admin/user.php',
    'auth.admin.users.toggle' => 'controllers/admin/user.php', 'auth.admin.users.delete' => 'controllers/admin/user.php',
    'auth.admin.roles' => 'controllers/admin/roles.php', 'auth.admin.roles.create' => 'controllers/admin/role.php',
    'auth.admin.roles.store' => 'controllers/admin/role.php', 'auth.admin.roles.edit' => 'controllers/admin/role.php',
    'auth.admin.roles.update' => 'controllers/admin/role.php', 'auth.admin.roles.duplicate' => 'controllers/admin/role.php',
    'auth.admin.roles.delete' => 'controllers/admin/role.php',
    'auth.admin.fields' => 'controllers/admin/fields.php', 'auth.admin.fields.create' => 'controllers/admin/field.php',
    'auth.admin.fields.store' => 'controllers/admin/field.php', 'auth.admin.fields.edit' => 'controllers/admin/field.php',
    'auth.admin.fields.update' => 'controllers/admin/field.php', 'auth.admin.fields.move' => 'controllers/admin/field.php',
    'auth.admin.fields.delete' => 'controllers/admin/field.php',
    'auth.admin.settings' => 'controllers/admin/settings.php', 'auth.admin.settings.update' => 'controllers/admin/settings.php',
];
foreach ($controllers as $route => $file) {
    if ($route !== get_route_name()) continue;
    add_action('controller', function () use ($file): void {
        require_once plugin_path($file);
    }, 10, $route);
}

add_action('view', function (): void {
    auth_render_frontend('login.php', 'Login');
}, 10, 'auth.login');
add_action('view', function (): void {
    auth_render_frontend('signup.php', 'Create account');
}, 10, 'auth.signup');
add_action('view', function (): void {
    auth_render_frontend('account.php', 'My account');
}, 10, 'auth.account');
add_action('view', function (): void {
    auth_render_frontend('profile.php', (string)(get_value('page_title') ?: 'Profile'));
}, 10, 'auth.profile');

$adminViews = [
    'auth.admin.users' => 'users.php', 'auth.admin.users.create' => 'user-form.php', 'auth.admin.users.edit' => 'user-form.php',
    'auth.admin.roles' => 'roles.php', 'auth.admin.roles.create' => 'role-form.php', 'auth.admin.roles.edit' => 'role-form.php',
    'auth.admin.fields' => 'fields.php', 'auth.admin.fields.create' => 'field-form.php', 'auth.admin.fields.edit' => 'field-form.php',
    'auth.admin.settings' => 'settings.php',
];
foreach ($adminViews as $route => $view) {
    if ($route !== get_route_name()) continue;
    add_action('admin_main_content', function () use ($view): void {
        auth_render_view('admin/' . $view);
    }, 10, $route);
}
