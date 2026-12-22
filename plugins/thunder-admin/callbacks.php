<?php

namespace ThunderAdmin;

defined('ROOTPATH') or die('Direct script access denied');

add_filter('admin_before_links', function (array $links): array {
    $links[plugin_id()] = array_merge($links[plugin_id()] ?? [], [
        (object) [
            'title'      => 'Dashboard',
            'link'       => route_url('admin.dashboard'),
            'icon'       => 'fa-solid fa-gauge-high',
            'parent'     => '',
            'slug'       => 'dashboard',
            'order'      => 1,
        ],
        (object) [
            'title'      => 'Settings',
            'link'       => route_url('admin.settings'),
            'icon'       => 'fa-solid fa-gear',
            'parent'     => '',
            'slug'       => 'settings',
            'order'      => 1000,
        ],
        (object) [
            'title'      => 'Front-end',
            'link'       => base_url(),
            'icon'       => 'fa-solid fa-home',
            'parent'     => '',
            'slug'       => 'home',
            'order'      => 1001,
        ],
    ]);

    return $links;
}, 1);
