<?php

defined('ROOTPATH') or die('Direct script access denied');

if (is_route('home') || (page() === route_base() && URL(1) === '')) {
    add_action('view', function () {
        require plugin_path('views/view.php');
    });
}
