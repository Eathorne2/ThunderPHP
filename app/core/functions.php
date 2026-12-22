<?php

/**
 * This file is part of the ThunderPHP Framework.
 * Public helper functions for plugin developers and the application.
 * Framework-only helpers belong in core-functions.php (Core namespace).
 * 
 * @package ThunderPHP
 * @author Eathorne Choongo <eathorne2012@yahoo.com>
 * @license http://opensource.org/licenses/gpl-license.php  GNU Public License
 * 
 */

/**
 * Get the current url.
 * 
 * @return string Returns path to the current page
 * 
 */
function current_url() 
{
  // Check if HTTPS is used
  $protocol = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off' || $_SERVER['SERVER_PORT'] == 443) ? "https://" : "http://";

  // Get the host name (e.g., www.example.com or localhost)
  $host = $_SERVER['HTTP_HOST'];

  // Get the requested URI (e.g., /path/to/page.php?query=string)
  // htmlspecialchars() is used to mitigate potential XSS risks
  $requestUri = htmlspecialchars($_SERVER['REQUEST_URI']);

  // Combine the parts to form the full URL
  $fullUrl = $protocol . $host . $requestUri;

  return $fullUrl;
}

/**
 * Prepends root path to a provided string path.
 * 
 * @param string $path A path string you wish to add root path to
 * @return string Returns path which contains the root http path
 * 
 */
function base_url(string $path = ''): string
{
    return ROOT . '/' . ltrim($path, '/');
}

/** Unique base segments exported by eligible plugins, including named bases. */
function route_base_urls(): array
{
    $segments = [];
    foreach (APP('route_bases') ?? [] as $bases) {
        foreach ($bases as $value) $segments[] = $value;
    }
    return array_values(array_unique($segments));
}

/** Get @base, @base.login or @basic-admin.admin. The leading @ is optional. */
function route_base(string $alias = 'base', ?string $fallback = null): ?string
{
    global $APP;
    $alias = str_starts_with($alias, '@') ? substr($alias, 1) : $alias;
    [$id, $key] = array_pad(explode('.', $alias, 2), 2, 'default');
    if ($id === 'base' || $id === '') $id = plugin_id();
    if (!isset($APP['route_bases'][$id])) return null;
    return $APP['route_bases'][$id][$key] ?? $fallback;
}

/** Check for an unambiguous named destination before rendering optional links. */
function has_route(string $name): bool
{
    return \Core\named_route_pattern($name) !== null;
}

/** Generate a ROOT-relative path suitable for redirect(). */
function route_path(string $name, array $params = []): string
{
    return \Core\build_route_path($name, $params);
}

/** Generate an absolute URL. Escape it when inserting into HTML. */
function route_url(string $name, array $params = []): string
{
    return base_url(route_path($name, $params));
}

/**
 * Save values for use between functions. Works like a global variable.
 * Values are isolated between plugins to avoid collisions.
 * 
 * @param string $key A key to save your values to.
 * @return bool Returns true or false indicating saved or not.
 * 
 */
function set_value(string|array $key, mixed $value = ''):bool
{
	global $USER_DATA;

	$json = get_context(); 
	$plugin_id = $json->id;

	if(is_array($key))
	{
		foreach ($key as $k => $value) {
			
			$USER_DATA[$plugin_id][$k] = $value;
		}
		return true;
	}else
	{
		$USER_DATA[$plugin_id][$key] = $value;
		return true;
	}

	return false;
}

/**
 * Retrieve values saved throughout the plugin. Works like a global variable.
 * Values are isolated between plugins to avoid collisions.
 * 
 * @param string $key A key to identify your value.
 * @return mixed Returns a mixed value saved earlier using the $key.
 * 
 */
function get_value(string $key = ''):mixed
{
	global $USER_DATA;

	$json = get_context();  
	$plugin_id = $json->id;

	if(empty($key))
		return $USER_DATA[$plugin_id] ?? '';

	return !empty($USER_DATA[$plugin_id][$key]) ? $USER_DATA[$plugin_id][$key] : null;

}

/**
 * Returns the plugin id of the current plugin.
 * Plugn id is saved in the config.json file or each plugin.
 * 
 * @return string Returns the plugin id as a string.
 * 
 */
function plugin_id():string
{
	
	$json = get_context();
	return $json->id ?? '';
}

/**
 * Retrieves application level values. Works like a global variable.
 * Values are shared between plugins and not isolated.
 * 
 * @param string $key A key to the value you need to retrieve.
 * @return mixed Returns a mixed value saved earlier.
 * 
 */
function APP(string $key = ''):mixed
{
	global $APP;

	if(!empty($key))
	{
		return !empty($APP[$key]) ? $APP[$key] : null;
	}else{

		return $APP;
	}

	return null;
}

/**
 * Writes to the $APP global
 */
function APP_SET(string|array $key, mixed $value = ''): bool
{
    global $APP;

    if (!is_array($APP)) {
        $APP = [];
    }

    $setNested = function (array &$target, string $path, mixed $val): bool {
        if ($path === '') {
            return false;
        }

        $parts = explode('.', $path);
        $ref = &$target;
        $lastIndex = count($parts) - 1;

        foreach ($parts as $index => $part) {
            if ($part === '') {
                return false;
            }

            if ($index === $lastIndex) {
                $ref[$part] = $val;
                return true;
            }

            if (!isset($ref[$part]) || !is_array($ref[$part])) {
                $ref[$part] = [];
            }

            $ref = &$ref[$part];
        }

        return false;
    };

    if (is_array($key)) {
        foreach ($key as $k => $v) {
            if (!is_string($k) || $k === '') {
                continue;
            }

            $setNested($APP, $k, $v);
        }

        return true;
    }

    return $setNested($APP, $key, $value);
}

/**
 * Echoes loaded plugins on a given page.
 * Mostly used for debugging purposes.
 *  
 */
function show_plugins():void
{
	global $APP;
	
	$names = array_column($APP['plugins'] ?? [], 'name');
	dd($names ?? []);

}

/**
 * Splits the provided url string into segments.
 * Motly used internally by the Core.
 * 
 * @param string $url A URL to be split.
 * @return array Returns an array of individual segments of the URL.
 * 
 */
function split_url(string $url):array
{
	return explode("/", trim($url,'/'));
}


/**
 * Returns segments from the current URL.
 * Values are isolated between plugins to avoid collisions.
 * 
 * @param string $key A key to save your values to.
 * @return string Returns the value of a segment on the provided key.
 * @return array Returns an array of all segments in the URL if no key is provided.
 * 
 */
function URL(string $key = ''):string|array
{
	global $APP;

	if(is_numeric($key) || !empty($key))
	{
		if(isset($APP['URL'][$key]))
		{
			return $APP['URL'][$key];
		}
	}else{
		return $APP['URL'];
	}

	return '';
}

/**
 * Check if a plugin exists using its plugin id.
 * 
 * @param string $plugin_id The required plugin id
 * @return bool Returns false if the plugin does not exist
 * @return object Returns an object of its config,json file if the plugin exists
 * 
 */
function plugin_exists(string $plugin_id):bool|object 
{
	global $APP;

    // Discovery now knows whether a plugin is usable, not just installed.
    if (isset($APP['available_plugins'])) {
        return isset($APP['available_plugins'][$plugin_id])
            ? clone $APP['available_plugins'][$plugin_id] : false;
    }

	$folders = \Core\get_plugin_folders();
	$plugins = [];
	foreach ($folders as $folder)
	{
		$file = 'plugins/' . $folder . '/config.json';
		if(file_exists($file))
		{
			$json = json_decode(file_get_contents($file));
			
			if(is_object($json) && isset($json->id))
				if(!empty($json->active))
					$plugins[] = $json;

		}
	}

	$ids = array_column($plugins, 'id');
	$key = array_search($plugin_id, $ids);
	if($key !== false)
	{
		return $plugins[$key];
	}

	return false;
}

/**
 * Check if a route was matched on this particular request
 * 
 * @param string $route A route you wish to match e.g profile.edit
 * @return bool true or false
 * 
 */
function is_route(string $route = ''):bool
{

	if(empty($route))
		return true;

	global $APP;
	if(!empty($APP['matched_routes'][plugin_id()]))
		return in_array($route, $APP['matched_routes'][plugin_id()]);

	return false;
}

/**
 * Get the current route that was matched for current plugin
 * 
 * @return string The matched route
 * 
 */
function get_route_name():string
{

	global $APP;
	if(!empty($APP['matched_routes'][plugin_id()]))
		return $APP['matched_routes'][plugin_id()][0];

	return '';
}

/**
 * Return a specific value from the URL of the matched route 
 * 
 * @param string $key A key of the value you wish to get
 * @return string the value of the key
 * 
 */
function get_param(string $key = ''):string
{

	global $APP;
	if(isset($APP['matched_routes_params'][$key]))
		return $APP['matched_routes_params'][$key];

	return '';
}

/** Check for an eligible registered action or a not-yet-loaded declaration. Does not load files. */
function has_action(string $hook):bool
{
	global $ACTIONS;
	return \Core\thunder_hook_has_eligible_callbacks($ACTIONS[$hook] ?? [])
		|| \Core\LazyCallbacks::hasPending('action', $hook);
}

/** Check for an eligible registered filter or a not-yet-loaded declaration. Does not load files. */
function has_filter(string $hook):bool
{
	global $FILTER;
	return \Core\thunder_hook_has_eligible_callbacks($FILTER[$hook] ?? [])
		|| \Core\LazyCallbacks::hasPending('filter', $hook);
}

/**
 * Register a function to run when a specific hook is fired using do_action().
 *
 * @param string $hook Hook name.
 * @param mixed $func Callback to execute.
 * @param int $priority Lower values execute first.
 * @param string $route Optional registered route name.
 */
function add_action(string $hook, mixed $func, int $priority = 10, string $route = ''):void
{
	global $ACTIONS;
	global $APP;

	$requested_priority = $priority;
	$lazy_rank = \Core\LazyCallbacks::registration('action', $hook, $func);

	while(!empty($ACTIONS[$hook][$priority]))
		$priority++;

	$ACTIONS[$hook][$priority] = [
		'func' => $func,
		'context' => $APP['context'],
		'route' => $route,
		'requested_priority' => $requested_priority,
		'lazy_rank' => $lazy_rank,
	];
}

/**
 * Run callbacks registered for an action hook.
 */
function do_action(string $hook, array $data = []):void
{
	global $ACTIONS;
	global $APP;

	\Core\LazyCallbacks::loadFor('action', $hook);

	if(empty($ACTIONS[$hook]))
		return;

	$callbacks = \Core\LazyCallbacks::ordered($ACTIONS[$hook]);
	if(!\Core\thunder_hook_has_eligible_callbacks($ACTIONS[$hook]))
		return;

	$frame_index = \Core\thunder_hook_enter('action', $hook);

	try
	{
		foreach($callbacks as $priority => $func_data)
		{
			if(!\Core\thunder_hook_route_matches($func_data))
				continue;

			$cur_context = $APP['context'] ?? (object)[];
			$APP['context'] = $func_data['context'];
			$callback = \Core\thunder_hook_callback_frame('action', $hook, (int)(isset($func_data['lazy_rank']) ? $func_data['requested_priority'] : $priority), $func_data, $frame_index + 1);
			\Core\thunder_hook_begin_callback($frame_index, $callback);

			try
			{
				$func_data['func']($data);

				if($hook === 'view')
					$APP['route_handled'] = true;
			}catch(\Throwable $exception)
			{
				\Core\thunder_hook_capture_exception($exception);
				throw $exception;
			}finally
			{
				\Core\thunder_hook_end_callback($frame_index);
				$APP['context'] = $cur_context;
			}
		}
	}finally
	{
		\Core\thunder_hook_leave();
	}
}

/**
 * Get the current app context i.e the current plugin data.
 */
function get_context():object
{
	global $APP;
	return $APP['context'] ?? (object)[];
}

/**
 * Register a function to run when a specific filter hook is fired.
 */
function add_filter(string $hook, mixed $func, int $priority = 10, string $route = ''):void
{
	global $FILTER;
	global $APP;

	$requested_priority = $priority;
	$lazy_rank = \Core\LazyCallbacks::registration('filter', $hook, $func);

	while(!empty($FILTER[$hook][$priority]))
		$priority++;

	$FILTER[$hook][$priority] = [
		'func' => $func,
		'context' => $APP['context'],
		'route' => $route,
		'requested_priority' => $requested_priority,
		'lazy_rank' => $lazy_rank,
	];
}

/**
 * Run callbacks registered for a filter hook and return the altered data.
 */
function do_filter(string $hook, mixed $data = ''):mixed
{
	global $FILTER;
	global $APP;

	\Core\LazyCallbacks::loadFor('filter', $hook);

	if(empty($FILTER[$hook]))
		return $data;

	$callbacks = \Core\LazyCallbacks::ordered($FILTER[$hook]);
	if(!\Core\thunder_hook_has_eligible_callbacks($FILTER[$hook]))
		return $data;

	$frame_index = \Core\thunder_hook_enter('filter', $hook);

	try
	{
		foreach($callbacks as $priority => $func_data)
		{
			if(!\Core\thunder_hook_route_matches($func_data))
				continue;

			$cur_context = $APP['context'] ?? (object)[];
			$APP['context'] = $func_data['context'];
			$callback = \Core\thunder_hook_callback_frame('filter', $hook, (int)(isset($func_data['lazy_rank']) ? $func_data['requested_priority'] : $priority), $func_data, $frame_index + 1);
			\Core\thunder_hook_begin_callback($frame_index, $callback);

			try
			{
				$data = $func_data['func']($data);

				if($hook === 'view')
					$APP['route_handled'] = true;
			}catch(\Throwable $exception)
			{
				\Core\thunder_hook_capture_exception($exception);
				throw $exception;
			}finally
			{
				\Core\thunder_hook_end_callback($frame_index);
				$APP['context'] = $cur_context;
			}
		}
	}finally
	{
		\Core\thunder_hook_leave();
	}

	return $data;
}


/**
 * Display the provided data to the page as HTML. Good for debugging.
 * 
 * @param mixed $data The data to display.
 * @param bool $stop Whether or not to stop the script after displaying the data. Defaults to false.
 * @return void
 * 
 */
function dd(mixed $data, bool $stop = false):void
{
	echo "<pre><div style='margin:1px;background-color:#444;color:white;padding:5px 10px'>";
	print_r($data);
	echo "</div></pre>";

	if($stop)
		exit();
}

/**
 * Returns the current page segment from the URL. Same as URL(0).
 * Example: if(page() == 'home'){}
 */
function page():string
{
	return URL(0);
}

/**
 * Redirect the user to the specified page. The root path is prepended to the provided link.
 * 
 * @param string $url A URL to redirect to, without the root path e.g redirect('home');
 */
function redirect(string $url):void
{
	header("Location: ". ROOT .'/'. trim($url,'/'));
	die;
}

/**
 * Prepends the path for the current LOOK directory to the path provided.
 * The current LOOK is set in the config.json file of each plugin.
 * 
 * @param string $path A path to the view file
 * @return string A full path to the view file with LOOK directory prepended
 */
function current_look(string $path):string
{
	$json = get_context();
	$look = $json->look ?? 'main';
	return $json->path . "looks/{$look}/" . $path;

}

/**
 * Prepends the HTTP path for the current LOOK directory to the path provided.
 * The current LOOK is set in the config.json file of each plugin.
 * 
 * @param string $path A path to the asset file(css or js)
 * @return string A full HTTP path to the asset file with LOOK directory prepended
 */
function current_look_http(string $path):string
{
	$json = get_context();
	$look = $json->look ?? 'main';
	return ROOT .'/'.$json->path . "looks/{$look}/" . $path;

}

/**
 * Returns the plugin path to the file calling this function. Used mainly to get paths to PHP files
 * 
 * @param string $path A path to append to the plugin path
 * @return string A full path with plugin path prepended
 */
function plugin_path(string $path = ''):string
{
 	return get_context()->path . $path;
}

/**
 * Returns the plugin HTTP path to the file calling this function. Used mainly to get paths to css,js or image files
 * 
 * @param string $path A path to append to the plugin path
 * @return string A full path with plugin path prepended
 */
function plugin_http_path(string $path = '')
{

	return get_context()->http_path . $path;
}

/**
 * Returns an array of all roles the current user has.
 * Roles are added using the filter hook 'user_roles'.
 * 
 * @return array An array of roles
 */
function user_roles():array
{
	global $APP;

	if(empty($APP['user_roles']))
		$APP['user_roles'] = [];
	else
		return $APP['user_roles'];

	$APP['user_roles'] = do_filter('user_roles',$APP['user_roles']);

	return is_array($APP['user_roles']) ? array_unique($APP['user_roles']) : [];
}

/**
 * Check if current user has a specified role, e.g if(contains_role('admin')).
 * Roles are added using the filter hook 'user_roles'.
 * 
 * @param string $role A role to check for
 * @return bool Return true or false depending if the user has said role
 */
function contains_role(string $role):bool
{
	return in_array(strtolower($role), array_map('strtolower', user_roles()));
}

/**
 * Check if current user has a specified permission, e.g if(user_can('edit posts')).
 * Permissions are added using the filter hook 'user_permissions'.
 * 
 * @param string $permission A permission to check for
 * @return bool Return true or false depending if the user has said permission
 */
function user_can(?string $permission):bool
{
	if(empty($permission)) return true;

	$ses = new \Core\Session;
	
	if($permission == 'logged_in')
	{
		if($ses->is_logged_in())
			return true;

		return false;
	}

	if($permission == 'not_logged_in')
	{
		if(!$ses->is_logged_in())
			return true;

		return false;
	}
	
	if(in_array('admin', user_roles()))
		return true;

	global $APP;
	
	if(empty($APP['user_permissions'])){
		$APP['user_permissions'] = do_filter('user_permissions',[]);
	}
 
	if(in_array('all', $APP['user_permissions'][plugin_id()] ?? $APP['user_permissions']))
		return true;
	
	if(in_array($permission, $APP['user_permissions'][plugin_id()] ?? $APP['user_permissions']))
		return true;

	return false;
}


/**
 * A form helper to persist POST or GET variables as input values after a page refresh.
 * Mostly used for input type text or textarea, in their value attribute
 * 
 * @param string $key The array key to persist
 * @param string $default A value to display in the input on first page load
 * @param string $type Whether to get values from the GET or POST array
 * 
 * @return string A value from either the POST or GET array
 */  
function old_value(string $key, string $default = '',string $type = 'post'):string
{
	$array = $_POST;
	if($type == 'get')
		$array = $_GET;

	if(!empty($array[$key]))
		return $array[$key];

	return $default;
}

/**
 * A form helper to persist POST or GET variables as input values after a page refresh.
 * Mostly used for input type select and would be added to each option as an attribute
 * 
 * @param string $key The array key to persist
 * @param string $value A value of an option in the select input
 * @param string $default An option to select on first page load
 * @param string $type Whether to get values from the GET or POST array
 * 
 * @return string Returns an empty string or 'selected' if the option is selected
 */ 
function old_select(string $key, string $value, string $default = '',string $type = 'post'):string
{
	$array = $_POST;
	if($type == 'get')
		$array = $_GET;

	if(!empty($array[$key]))
	{
		if($array[$key] == $value)
			return ' selected ';
	}else
	{
		if($default == $value)
			return ' selected ';
	}

	return '';
}

/**
 * A form helper to persist POST or GET variables as input values after a page refresh.
 * Mostly used for input type radio or checkbox and would be added to each input as an attribute
 * 
 * @param string $key The array key to persist
 * @param string $value A value of an option in the select input
 * @param string $default An option to select on first page load
 * @param string $type Whether to get values from the GET or POST array
 * 
 * @return string Returns an empty string or 'checked' if the option is selected
 */ 
function old_checked(string $key, string $value, string $default = '',string $type = 'post'):string
{
	$array = $_POST;
	if($type == 'get')
		$array = $_GET;

	if(!empty($array[$key]))
	{
		if($array[$key] == $value)
			return ' checked ';
	}else
	{
		if($default == $value)
			return ' checked ';
	}

	return '';
}

/**
 * Creates a CSRF token that will be verified using the csrf_verify() function placed in a controller
 * The token can be returned as plain string or as a complete hidden HTML input
 * 
 * @param string $sesKey The input name to use when returned as an input
 * @param bool $returnAsInput Whether to return as a s tring or complete input. Default is input
 * @param int $hours How long to keep the token valid
 * @return string Returns a plain token or HTML input string
 */
function csrf($sesKey = 'csrf', $hours = 1, $return_input = true)
{
	$key = '';

	$ses = new \Core\Session;
	$key = hash('sha256', time() . rand(0,99));
	$expires = time() + ((60*60)*$hours);

	$data = $ses->get($sesKey);
	if(is_array($data))
	{
		$arr = [];
		$arr[] = [
			'key'=> $key,
			'expires'=>$expires
		];
		$ses->set($sesKey,array_merge($arr,$data));
	}else{
		$arr = [];
		$arr[] = [
			'key'=> $key,
			'expires'=>$expires
		];
		$ses->set($sesKey,$arr);
	}

	if($return_input)
		return "<input type='hidden' value='".esc($key)."' name='$sesKey' />";
	else
		return $key;
}


/**
 * Verify a CSRF token that was created using the csrf() function placed in a form
 * Example: if(csrf_verify($_POST)){ //success }
 * 
 * @param array $post Post data from a form. Usually the $_POST array
 * @param string $sesKey The name of the input containing the token
 * @return bool Returns true when the token is valid or false if not
 */ 
function csrf_verify($post, $sesKey = 'csrf')
{
	
	if(empty($post[$sesKey]))
		return false;

	$ses = new \Core\Session;
	$data = $ses->get($sesKey);

	if(is_array($data))
	{

		foreach ($data as $i => $arr) {
			if(!is_array($arr)) continue;

			if($arr['key'] === $post[$sesKey])
			{
				if($arr['expires'] > time()){
					unset($data[$i]);
					$ses->set($sesKey,$data);
					return true;
				}
				else{
					return false;
				}

			}

		}
		
	}

	return false;
}


/**
 * Return an absolute HTTP path to an image file or returns a placeholder image of the file does not exist.
 * 
 * @param string|null $path A relative path to the image
 * @param string $type The type of image you're trying to load. Used to know what kind of placeholder to load if the file does not exist
 * @return string An HTTP path to the image file
 */
function get_image(?string $path = '', string $type = 'post'):string
{
	$path = $path ?? '';

	if(file_exists($path))
		return ROOT . '/' . $path;
	
	if($type == 'post')
		return ROOT . '/assets/images/no_image.jpg';

	if($type == 'male')
		return ROOT . '/assets/images/user_male.jpg';

	if($type == 'female')
		return ROOT . '/assets/images/user_female.jpg';

	return ROOT . '/assets/images/no_image.jpg';
}

/**
 * Escapes HTML special characters. Same as built in htmlspecialchars function.
 * Used to escape data before displaying it on the page.
 * 
 * @param string|null $str A string to escape
 * @return string|null An escaped string
 */
function esc(?string $str): string
{
    return htmlspecialchars($str ?? '', ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}


/**
 * Return a more human readable date.
 * Example: 2025-01-10 will return 10th Jan, 2025
 * 
 * @param string|null $date A date to format
 * @return string A human readable date
 */
function get_date(?string $date):string
{
	$date = $date ?? '';
	return date("jS M, Y", strtotime($date));
}

/**
 * Save or retrieve a flash message. 
 * Mainly used to inform the user if actions their taking were successful or not.
 * 
 * @param string $type The type of message to save or retrieve. Can be any string.
 * @param string $msg The message to save. If provided, its a save, if omitted, its a read.
 * @param bool $erase Whether to delete the message or not after reading.
 * @return string|null Returns a saved message as null or string 
 */
function message(string $type, ?string $msg = '', bool $erase = false):?string
{

	$ses = new \Core\Session;
	if(!empty($msg))
	{
		$ses->set('message_'.$type,$msg);
	}else
	if(!empty($ses->get('message_'.$type)))
	{
		$msg = $ses->get('message_'.$type);

		if($erase)
			$ses->pop('message_'.$type);

		return $msg;
	}

	return '';
}

/**
 * Return path to class file from another plugin. Only use this if using hooks is not an option.
 * 
 * @param string $folder A folder name of the target plugin
 * @param string $class_name The name of the class to be targetted
 * @return string A path to the target class
 */
function class_path(string $folder, string $class_name):string
{
	return 'plugins/' . $folder. '/models/'. $class_name . '.php';
}

function missing_plugins()
{
	global $APP;
	return $APP['missing_plugins'] ?? []; 
}

function outdated_plugins()
{
	global $APP;
	return $APP['outdated_plugins'] ?? []; 
}

/**
 * Returns content where shortcodes have been replaced with actual content
 * 
 * */ 
function do_shortcode(string $content, array $context = []): string
{
    global $APP;

	$cur_context = $APP['context'] ?? (object)[];
    $new_content = preg_replace_callback('/\[([a-zA-Z0-9_-]+\.[a-zA-Z0-9_-]+)(.*?)\]/', function ($matches) use ($APP, $context) {

    	global $APP;
        $name = $matches[1];
        $raw_attrs = trim($matches[2]);

        if (empty($APP['shortcodes'][$name])) {
            return $matches[0];
        }

        $attrs = \Core\shortcode_parse_attrs($raw_attrs);
   	
		$APP['context'] = $APP['shortcodes'][$name]['context'];
        ob_start();
        call_user_func($APP['shortcodes'][$name]['func'], $attrs,$context);
        $result = ob_get_clean();
        if (is_array($result) || is_object($result)) {
            return '';
        }

        return (string) $result;

    }, $content);

	//give back previous context after runing function
	$APP['context'] = $cur_context;
    return $new_content;

}

/**
 * Adds a callback function to replace shortcodes with actual content
 * The callback should echo content to replace shortcodes with
 * 
 * */ 
function add_shortcode(string $name, callable $callback): void
{
    global $APP;
    $APP['shortcodes'][$name] = ['func'=>$callback,'context'=>$APP['context']];
}

/**
 * Read a nested array or object value using dot notation.
 *
 * Examples:
 * get_nested_value($data, 'user.profile.name');
 * get_nested_value($data, 'posts.0.title');
 * get_nested_value($data, 'settings.theme', 'default');
 *
 * @param mixed  $scope   The array, object, or ArrayAccess value to read.
 * @param string $path    Dot-separated path to the required value.
 * @param mixed  $default Value returned when the path does not exist.
 */
function get_nested_value(
    mixed $scope,
    string $path,
    mixed $default = null
): mixed {
    $segments = array_values(array_filter(
        explode('.', $path),
        static fn (string $segment): bool => $segment !== ''
    ));

    if ($segments === []) {
        return $default;
    }

    $value = $scope;

    foreach ($segments as $segment) {
        if (is_array($value)) {
            if (!array_key_exists($segment, $value)) {
                return $default;
            }

            $value = $value[$segment];
            continue;
        }

        if ($value instanceof \ArrayAccess) {
            if (!$value->offsetExists($segment)) {
                return $default;
            }

            $value = $value[$segment];
            continue;
        }

        if (is_object($value)) {
            if (
                !isset($value->{$segment})
                && !property_exists($value, $segment)
            ) {
                return $default;
            }

            $value = $value->{$segment};
            continue;
        }

        return $default;
    }

    return $value;
}

/*alias for get_nested_value*/
function get_val(string $path, mixed $default = null): mixed
{
    return get_nested_value(get_value(), $path, $default);
}
