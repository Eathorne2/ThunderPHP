<?php
namespace ThunderPages;
defined('ROOTPATH') or exit;
add_filter('admin_before_links', function (array $links): array {
    if (user_can('pages.manage')) {
        $links[plugin_id()] = [(object)[
            'title'=>'Pages', 'slug'=>'thunder-pages', 'icon'=>'fa-solid fa-layer-group',
            'link'=>route_url('pages.index'), 'parent'=>'', 'order'=>24
        ]];
    }
    return $links;
});
