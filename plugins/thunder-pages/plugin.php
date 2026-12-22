<?php
namespace ThunderPages;
defined('ROOTPATH') or exit;

require_once __DIR__.'/src/Pages.php';

if (is_route('pages.index') || is_route('pages.action')) {
    add_action('controller', function () {
        if (!user_can('logged_in') || !user_can('pages.manage')) {
            http_response_code(403);
            exit('Page management access required.');
        }
        header('Cache-Control: private, no-store');
        if (is_route('pages.action')) {
            require __DIR__.'/src/actions.php';
        }
    }, 15);

    add_action('admin_main_content', function () {
        require current_look('admin/studio.php');
    }, 10, 'pages.index');
}

// Registering an unconditional view would mark even unrelated requests as handled.
add_action('before_404_redirect', function () {
    $slug = page();
    if (!in_array($_SERVER['REQUEST_METHOD'] ?? '', ['GET','HEAD'], true)
        || !Pages::validSlug($slug) || trim(implode('/', URL()), '/') !== $slug
        || !empty(APP('matched_routes')) || Pages::reserved($slug)) return;

    $path = parse_url($_SERVER['REQUEST_URI'] ?? '', PHP_URL_PATH);
    if (!is_string($path)) return;
    $request = rtrim($path, '/');
    $isRoot = $slug === 'home' && $request === rtrim((string)parse_url(base_url(), PHP_URL_PATH), '/');
    if (!$isRoot && $request !== parse_url(base_url($slug), PHP_URL_PATH)) return;

    try {
        $pages = new Pages();
        $record = $pages->one("slug=? AND kind='page' AND published=1", [$slug]);
        if (!$record) return;
        require __DIR__.'/src/render.php';
        exit;
    } catch (\PDOException $e) {
        if ($e->getCode() === '42S02') return; // Before the first migration.
        throw $e;
    }
}, 90);
