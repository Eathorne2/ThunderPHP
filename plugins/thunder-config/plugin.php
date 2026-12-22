<?php

/**
 * Thunder Config
 *
 * Admin plugin for editing safe values in the root config.php file.
 */

use ThunderConfig\Controllers\ConfigController;

if(!defined('ROOT')) exit('No direct script access allowed');

if(!function_exists('thunder_config_e'))
{
    function thunder_config_e($value): string
    {
        return htmlspecialchars((string)$value, ENT_QUOTES, 'UTF-8');
    }
}

add_action('controller', function () {
    require_once plugin_path('controllers/ConfigController.php');
    (new ConfigController())->handle();
});

add_action('admin_main_content', function () {
    require current_look('admin/config-form.php');
}, 10, 'thunder-config.index');
