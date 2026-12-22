<?php

namespace Migration;

defined('ROOTPATH') or die('Direct script access denied');

class {CLASS_NAME} extends Migration
{
    public function up()
    {
        $this->addColumn('id int unsigned auto_increment');
        $this->addColumn('name varchar(255) not null');
        $this->addColumn('description text null');
        $this->addColumn('date_created datetime default current_timestamp');
        $this->addPrimaryKey('id');
        $this->addKey('date_created');

        $this->createTable('{TABLE_NAME}');
    }

    public function down()
    {
        $this->dropTable('{TABLE_NAME}');
    }
}
