<?php

namespace {NAMESPACE};

use Core\Request;

defined('ROOTPATH') or die('Direct script access denied');

$request = new Request;

set_value([
    'title' => get_context()->name ?? '{PLUGIN_NAME}',
    'message' => 'Your controller and view are connected.',
]);
