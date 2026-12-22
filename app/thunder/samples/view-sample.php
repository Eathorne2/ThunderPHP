<?php
namespace {NAMESPACE};

defined('ROOTPATH') or die('Direct script access denied');
?>
<section class="thunder-plugin-view">
    <h2><?=esc((string)get_val('title', '{PLUGIN_NAME}'))?></h2>
    <p><?=esc((string)get_val('message', 'Your view is ready.'))?></p>
</section>
