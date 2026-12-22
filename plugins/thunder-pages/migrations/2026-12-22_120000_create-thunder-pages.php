<?php
namespace Migration;
defined('ROOTPATH') or exit;

class Create_thunder_pages extends Migration
{
    public function up()
    {
        $this->addColumn('id INT UNSIGNED AUTO_INCREMENT');
        $this->addColumn('kind VARCHAR(12) NOT NULL');
        $this->addColumn('title VARCHAR(180) NOT NULL');
        $this->addColumn('slug VARCHAR(120) NULL');
        $this->addColumn('published TINYINT UNSIGNED NOT NULL DEFAULT 0');
        $this->addColumn('body LONGTEXT NOT NULL');
        $this->addColumn('revision INT UNSIGNED NOT NULL DEFAULT 1');
        $this->addColumn('updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP');
        $this->addPrimaryKey('id');
        $this->addUniqueKey('slug', 'tp_slug');
        $this->addKey('kind', 'tp_kind');
        $this->createTable('thunder_pages');
        $this->query("INSERT IGNORE INTO thunder_pages(kind,title,slug,body) VALUES ('settings','Site settings',':settings','{}')");
    }

    public function down()
    {
        $this->dropTable('thunder_pages');
    }
}
