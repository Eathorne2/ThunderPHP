<?php

defined('ROOTPATH') or die('Direct script access denied');

// The core redirects unknown URLs to /404 even when the public route changes.
add_action('before_controller', function () {
    if (page() === '404' && route_base() !== '404') {
        redirect(route_path('404'));
    }
});

add_action('view', function () {
    http_response_code(404);
    $results = do_filter(plugin_id() . '_search_for_item', []);
    require plugin_path('views/view.php');
}, route: '404');
