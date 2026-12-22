<?php

namespace ThunderConfig;

defined('ROOTPATH') or die('Direct script access denied');

add_filter('admin_before_links', function($links){
    if (!user_can('manage-config')) return $links;

    $links[plugin_id()] = [
        [
            'title' => 'Configuration',
            'slug' => 'configuration',
            'link' => route_url('thunder-config.index'),
            'icon' => 'fa-solid fa-sliders',
            'parent' => '',
            'permission' => 'manage-config',
            'order' => 10,
        ],
    ];

    return $links;
}, 20);
