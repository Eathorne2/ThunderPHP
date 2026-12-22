<?php

namespace {NAMESPACE};

defined('ROOTPATH') or die('Direct script access denied');

function plugin_title(): string
{
    return get_context()->name ?? '{PLUGIN_NAME}';
}
