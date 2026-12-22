<?php
defined('ROOTPATH') or die('Direct script access denied');

$studio = file_get_contents(dirname(__DIR__, 3) . '/index.html');
foreach (['studio.css', 'graph.js', 'compiler.js', 'architecture.js', 'controller.js', 'forms.js', 'code.js', 'methods.js', 'uploads.js', 'views.js', 'workspace.js', 'studio.js'] as $asset) {
    $url = htmlspecialchars(plugin_http_path('assets/' . $asset) . '?v=0.67.0', ENT_QUOTES, 'UTF-8');
    $studio = str_replace('./assets/' . $asset, $url, $studio);
}
if (!headers_sent()) {
    header('Cache-Control: no-store');
    header('X-Frame-Options: DENY');
}
$token = \ThunderVisualIDE\runToken();
$root = htmlspecialchars(rtrim(ROOT, '/'), ENT_QUOTES, 'UTF-8');
echo str_replace('<body>', '<body data-root="' . $root . '" data-run="' . $token . '">', $studio);
