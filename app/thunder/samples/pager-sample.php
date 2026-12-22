<?php

namespace {NAMESPACE};

use Core\Pager;

defined('ROOTPATH') or die('Direct script access denied');

class {CLASS_NAME} extends Pager
{
    public function display(): void
    {

        $this->set_css(['ul' => 'pagination']);
        $this->set_labels(['prev' => 'Previous', 'next' => 'Next']);
        parent::display();
    }
}
