<?php
/** Offline regression: roles are map-authoritative, permissions follow roles, admin demotion works. */
namespace Core {
    class Session {
        public static int $actor = 1;
        public function is_logged_in(): bool {return self::$actor>0;}
        public function user(?string $key=null): mixed {return $key==='id'?self::$actor:($key==='role'?'admin':null);}
    }
    class TestConnection {
        public bool $transaction=false;
        public function inTransaction():bool{return $this->transaction;}
        public function beginTransaction():void{$this->transaction=true;}
        public function commit():void{$this->transaction=false;}
        public function rollBack():void{$this->transaction=false;}
    }
    class Database {
        public static array $users = [1=>['id'=>1,'username'=>'owner','email'=>'owner@example.test','role'=>'admin'],2=>['id'=>2,'username'=>'editor','email'=>'editor@example.test','role'=>'admin']];
        public static array $roles = [1=>['id'=>1,'name'=>'Administrator','slug'=>'admin'],2=>['id'=>2,'name'=>'User','slug'=>'user'],3=>['id'=>3,'name'=>'Accountant','slug'=>'accountant']];
        public static array $map=[1=>[1],2=>[1,3]];
        public static array $perms=[1=>[],2=>[],3=>['zidis.accounts.view','zidis.pettycash.request']];
        public static TestConnection $conn;
        public bool $has_error=false;
        public string $error='';
        public function getConnection():TestConnection{return self::$conn;}
        public function get_row(string $sql,array $args=[]):object|false {
            if(str_contains($sql,'FROM auth_users u') && isset($args['id']))return isset(self::$users[$args['id']]) ? (object)self::$users[$args['id']]:false;
            if(str_contains($sql,'FROM auth_roles WHERE id'))return isset(self::$roles[$args['id']])?(object)self::$roles[$args['id']]:false;
            if(str_contains($sql,'FROM auth_roles WHERE slug')){foreach(self::$roles as $r)if($r['slug']===$args['slug'])return (object)$r;return false;}
            return false;
        }
        public function query(string $sql,array $args=[]):array|false {
            if(str_contains($sql,'SHOW COLUMNS FROM auth_users'))return array_map(static fn($x)=>(object)['Field'=>$x],['id','role','username','email']);
            if(str_contains($sql,'SELECT r.* FROM auth_roles r')&&str_contains($sql,'INNER JOIN')) {
                return array_map(static fn($id)=>(object)self::$roles[$id],self::$map[$args['user_id']]??[]);
            }
            if(str_contains($sql,'SELECT r.slug FROM auth_roles')){
                return array_map(static fn($id)=>(object)['slug'=>self::$roles[$id]['slug']],self::$map[$args['user_id']]??[]);
            }
            if(str_contains($sql,'SELECT DISTINCT rp.permission_slug')){
                $result=[];foreach(self::$map[$args['user_id']]??[] as $id)foreach(self::$perms[$id]??[] as $slug)$result[$slug]=(object)['permission_slug'=>$slug];return array_values($result);
            }
            if(str_contains($sql,'SELECT permission_slug FROM auth_role_permissions')){
                return array_map(static fn($slug)=>(object)['permission_slug'=>$slug],self::$perms[$args['role_id']]??[]);
            }
            if(str_contains($sql,'DELETE FROM auth_user_roles_map')){self::$map[$args['user_id']]=[];return [];}
            if(str_contains($sql,'INSERT INTO auth_user_roles_map')){self::$map[$args['user_id']][]=$args['role_id'];return [];}
            if(str_contains($sql,'DELETE FROM auth_role_permissions')){self::$perms[$args['role_id']]=[];return [];}
            if(str_contains($sql,'INSERT INTO auth_role_permissions')){self::$perms[$args['role_id']][]=$args['permission_slug'];return [];}
            if(str_contains($sql,'UPDATE auth_users SET role')){self::$users[$args['id']]['role']=$args['role'];return [];}
            throw new \RuntimeException('Mock SQL unrecognized: '.substr($sql,0,150));
        }
    }
}
namespace {
    define('ROOTPATH',__DIR__);
    function route_base(string $alias='base'):string{return $alias==='base'?'auth':'admin';}
    function has_route(string $name):bool{return false;}
    function get_route_name():string{return '';}
    function get_value(string $name):mixed{return $name==='auth_tables'?[ 'users'=>'auth_users','profiles'=>'auth_user_profiles','roles'=>'auth_roles','user_roles'=>'auth_user_roles_map','role_permissions'=>'auth_role_permissions','settings'=>'auth_settings']:[];}
    function do_filter(string $name, mixed $value): mixed {return $value;}
    function do_action(string $name,mixed $value):void{}
    function contains_role(string $role):bool {return in_array($role,\ThunderAuthentication\auth_user_role_slugs(\Core\Session::$actor),true);}
    function plugin_path(string $path=''):string{return __DIR__.'/../'.$path;}
    function set_value(array $settings):void {}
    function add_action(string $hook, callable $callback, int $priority=10, ?string $route=null):void{}
    function add_filter(string $hook, callable $callback):void{$GLOBALS['test_auth_filters'][$hook]=$callback;}
}
namespace ThunderAuthentication {
    \Core\Database::$conn=new \Core\TestConnection();
    require __DIR__.'/../functions.php';
    function expect(bool $condition,string $message):void {if(!$condition)throw new \RuntimeException('FAIL: '.$message);echo 'PASS '.$message."\n";}
    expect(in_array('admin',auth_user_role_slugs(2),true),'Initial administrator mapping read');
    expect(auth_set_user_roles(2,[3]),'Role change succeeds');
    expect(!in_array('admin',auth_user_role_slugs(2),true),'Removed Administrator role does not return through legacy column');
    expect(\Core\Database::$users[2]['role']==='accountant','Legacy role column synchronized to accountant');
    expect(in_array('zidis.accounts.view',auth_user_permission_slugs(2),true),'Role permissions are available to user');
    expect(!in_array('all',auth_user_permission_slugs(2),true),'Demoted user no longer has wildcard privilege');
    expect(auth_set_role_permissions(3,['zidis.billing.view','zidis.accounts.deposit']),'Permission assignment succeeds');
    expect(in_array('zidis.billing.view',auth_user_permission_slugs(2),true),'Edited permissions immediately resolve through mapping');
    expect(!in_array('zidis.accounts.view',auth_user_permission_slugs(2),true),'Revoked permissions no longer resolve');
    \Core\Session::$actor=2;
    expect(auth_set_user_roles(2,[2]),'Non-primary administrator may demote own account');
    expect(!in_array('zidis.billing.view',auth_user_permission_slugs(2),true),'Role change removes previous role permissions');
    expect(auth_set_user_roles(1,[2]),'First user still can be edited');
    expect(in_array('admin',auth_user_role_slugs(1),true),'Original administrator cannot be demoted');
    require __DIR__.'/../plugin.php';
    $roles=($GLOBALS['test_auth_filters']['user_roles'])(['admin']);
    $perms=($GLOBALS['test_auth_filters']['user_permissions'])(['all']);
    expect($roles===['user'],'Framework role filter rejects stale admin from login session');
    expect($perms===[],'Framework permission filter rejects stale wildcard from login session');
}
