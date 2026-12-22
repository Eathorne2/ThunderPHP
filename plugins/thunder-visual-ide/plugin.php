<?php
namespace ThunderVisualIDE;

defined('ROOTPATH') or die('Direct script access denied');

require_once __DIR__ . '/runner.php';

add_action('before_controller', function ($data = []) {
    if (page() === route_base() && ($_SERVER['REQUEST_METHOD'] ?? '') === 'POST') {
        handleRun();
    }
}, 1);

add_action('view', function ($data = []) {
    if (page() === route_base()) {
        require current_look('frontend/studio.php');
    }
}, 10);
