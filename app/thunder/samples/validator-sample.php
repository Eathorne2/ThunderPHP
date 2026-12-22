<?php

namespace {NAMESPACE};

use Core\Validate;

defined('ROOTPATH') or die('Direct script access denied');

class {CLASS_NAME} extends Validate
{

    protected function validate_phone(string $field, mixed $value, mixed $param, array $meta): void
    {
        if ($this->isEmpty($value)) {
            return;
        }
        if (!is_string($value) || !preg_match('/^\+?[0-9]{10,15}$/D', $value)) {
            $this->addError($field, $this->message($meta, $meta['input_name'] . ' must be a valid phone number'));
        }
    }
}
