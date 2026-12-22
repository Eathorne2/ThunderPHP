# Thunder Visual IDE 0.67.0

## Image Upload

Accepted formats control incoming files. Output format selects Same as upload (default), WebP, JPEG (.jpg), GIF or PNG independently. For example, accept JPEG and PNG, choose WebP and Resize, then set Longest edge to 1000. The filename, path, URL, MIME, size and dimensions describe the saved file. Original keeps the incoming filename.

Conversion uses Core\\Image::make_thumbnail_as for Resize, Crop and Fit, and save_as for Original dimensions. Enable GD support for the source and destination formats. Processing can flatten animated GIFs. Use Original dimensions with Same as upload to keep the original bytes. JPEG and WebP use the quality setting.

## Search

Try post or get for Request, auth for Session, xhr for AJAX, flash for Message or photo for Image Upload. The same aliases work in Flow Macro. Adding Request Input after searching for GET selects the GET source.

## Heading and Paragraph

Use Additional classes for space-separated names and Additional styles for inline CSS declarations. For example, use "page-title text-center" and "color: var(--primary); margin-bottom: 1rem;". Empty fields emit no attributes.

## Delete plugin folder

In an installed local IDE, select the Plugin node or open Run, choose Delete plugin folder and type the exact plugin ID. Back up manual edits, uploads and any other files you want to keep first. The whole installed folder is removed permanently. The editable IDE project, database and migration records are unchanged. Click Run afterwards to rebuild. Compile ZIP always exports just the current build.

The runner checks the local session, plugin ID, config and entry file, refuses the IDE itself, and checks for links and inaccessible directories before removing files. If the plugin ID was changed, the button targets only the new ID. A folder with a missing or modified entry file may need manual review.

Run also accepts nested and hyphenated function filenames.

## Shared function files

Choose Function Definition → Function file. Leave the field empty for automatic naming, or type helpers.php on the first function and choose the same suggestion on others. The compiler writes functions/helpers.php and includes it once. Paths are relative to functions/ and may include subfolders, such as admin/helpers. The .php extension is optional.

Clearing a filename restores automatic naming for that function. Explicit names stay fixed when you rename the function. Each node still owns its own graph. Files and line lookup work within shared files.

## Function Call

Use a Function Definition with a name such as greetCustomer and a comma-separated Parameters list. Both plain names and PHP parameters work, with or without outer parentheses.

    name, greeting = 'Welcome', punctuation = '!'
    string $name, string $greeting = 'Welcome', string $punctuation = '!'

Select the definition on Function Call. Connect individual ports or a single Arguments list. When skipping an optional parameter before a wired one, the compiler uses PHP named arguments. Alternatively, leave all argument ports unwired and enter PHP expressions in PHP arguments. The editor checks list structure and required ports. Raw PHP expressions still need valid PHP syntax.

Open examples/Function-Call-Lab.thunder.json and enter the example controller. Change the two String nodes or connect a third to greeting. Run the plugin at /function-lab.

## Standalone Views

An unconnected View now registers its action in plugin.php without a named route. It runs when the plugin is loaded and the hook fires. Explicit Route Scope settings still apply. A connected variant of the same file in another Look supplies its routing. Choose Fragment for a banner alongside other content. To replace a page entirely, also manage any other page hooks that output content.

Review older projects before running them. For a previously unconnected template used only by View to HTML or manual includes, select When unconnected → File only. This still generates the file.

## Form → Import from table

Choose a Create Table step from a migration in this project. Unconnected steps are marked and do not run as migrations. Select columns and review labels, types, required flags and validation. Matching inputs are preserved unless checked for a type and validation update. Existing custom inputs are kept. Unsupported SQL and binary columns need manual setup. Decimal values use a text field with numeric validation to allow fractional values.

Apply adds connected inputs in column order. Use Validate Form in a controller to run the rules. This is a one-time import and leaves migrations unchanged. Undo reverses the import in one step.

Generated pages now use width: min(90%, 1000px). Flow Macro measures each card and keeps roughly a quarter of the previous vertical gap, aligned to the canvas grid.

## Editorial headers

Search for Editorial headers in the Custom HTML snippet browser. Ten responsive mastheads join the original Editorial masthead. Select Mobile to try the Menu control. Each header uses one list of links for all screen sizes. Edit the sample destinations in the HTML. The menu responds to the space available to the header, including inside a narrow column. No JavaScript or external fonts are needed.


## 30 new HTML snippets

In a View, open a Custom HTML node and browse HTML snippets. Search by name or browse Main navigation, Text cards, Image only, Story galleries, Product cards, Footers and Page sections. Preview at mobile width before applying. Applying replaces that node’s HTML, CSS and JS. Undo is available.

The samples use Look colours and embedded illustrations. To use a real image, attach an image Asset to the same Look, choose it on a View Asset node in Auto mode, set its alt text and wire it to photo1, photo2 and so on. Unconnected slots keep the sample artwork. Replace the sample links, prices, contact details and text before publishing. Product links need your own shop routes.


## Expand the View preview

In a View, click Preview page. Window view fills the browser window and keeps the browser controls available. Full screen requests native browser fullscreen for the preview. If unavailable, the preview expands within the window. Use Restore or Exit full screen to return. The width selector remains available. Choose Fit window to use all available space. Switching modes resizes the current preview without reloading the page.

## File paths

File is relative to the node’s output directory. Use forward slashes without a leading slash or extension. Each part starts with a letter and may contain letters, digits, underscores or hyphens. Choose a separate Route path for the URL.

| File | Controller or hook | View with main Look |
| --- | --- | --- |
| list | controllers/list.php | looks/main/list.php |
| admin/list | controllers/admin/list.php | looks/main/admin/list.php |
| frontend/list | controllers/frontend/list.php | looks/main/frontend/list.php |

Nested folders work too. CSS follows the View name under the Look’s assets directory. JavaScript uses its own File there. Pagination and captured view fragments retain their pagination and fragments directories.

Existing projects with plain filenames use the new locations immediately. To retain a previous location, add frontend/ explicitly to the relevant File fields across all Looks. Run overwrites matching files and leaves obsolete files in place. Check any handwritten includes or paths based on __DIR__. Use plugin_path('entries.json') for plugin-relative data, as shown in the updated JSON Inbox projects.

## Custom Pagination

Add **Custom Pagination** in Plugin architecture and connect a Look to it. Set a unique filename for that Look. You can also choose Customize pagination on an existing Pagination Template. Applying keeps the node ID, filename, connections and View selections. Restore template gallery brings back the previous preset.

Use Edit HTML to change each part. All changes stay in the editor until you choose Apply pagination. The preview uses sample values for 120 records, including first, middle and last page states. Reset section affects only the open section.

- Layout needs @items@ once. Optional @summary@ follows the Pager summary setting. Use @scope@ for the unique class shared with the CSS section.
- Link needs a single anchor with href="@url@" and @label@ as link text. The framework supplies numbers, Prev, Next and their destinations.
- Current needs @label@ inside an element with aria-current="page".
- Disabled needs @label@ inside an element with aria-disabled="true".
- Ellipsis needs @label@ for the gap text.
- CSS can be empty. Prefix selectors with .@scope@ to keep multiple pagers independent. Use Look colours such as var(--primary). Optional @type@ in item markup gives the framework item type.

Example layout and link, entered in separate sections

```html
<nav class="@scope@" aria-label="Pagination">
  <div class="pages">@items@</div>
  <small>@summary@</small>
</nav>
```

```html
<a class="page @type@" href="@url@">@label@</a>
```

Select a renderer on the View or override it on Display Pager. Automatic selection uses the first connected pagination node for that Look. The Bootstrap option remains available. The compiler escapes dynamic values. Use trusted HTML and CSS.

Open examples/Custom-Pagination-Lab.thunder.json and run /pagination-lab for two styles sharing one Pager without a database. Use Preview page for a static sample.

## Custom forms

In a View, select Form and choose Customize form or open its code editor. Apply custom form changes its appearance while retaining the same form ID, settings, field order and connections. Existing Validate Form nodes, form macros and migration imports continue to use its connected inputs.

```html
<form @form@ class="enquiry">
  @csrf@
  <h2>Send us a message</h2>
  <section>@include:content@</section>
  <footer>@submit@ @include:buttons@</footer>
</form>
```

Keep each marker exactly once. Bind form can add missing markers and replace fixed action, method and enctype attributes. Review the result before applying. When pasting existing HTML, set those values in Properties. Keep managed fields as connected input nodes so they participate in validation and macros.

- Put @form@ in the opening tag for action, method and encoding. The class from Properties is combined with classes in your markup.
- @csrf@ generates a CSRF field on POST. Verify it in the receiving controller. GET leaves the marker empty.
- @include:content@ renders the connected fields and blocks. Consecutive standard inputs retain their responsive grid. Custom inputs use their own layout.
- @submit@ renders a submit button with the configured text when Show default submit button is enabled. Switch it off if your pasted form includes its own button.
- @include:buttons@ inserts anything connected to buttons. Keep the marker even with nothing connected.

Form CSS adds page-level styles. Target a unique class such as .enquiry. Use Restore standard form to remove just this template and its CSS. The editor checks the form and its slots. Test any extra controls you add in your browser.

Open examples/Custom-Form-Lab.thunder.json and run GET /custom-form-lab to test a contact form with custom layout, input styles, a separate reset button and server validation. The example stores no messages.


## Controller loops

Open examples/Controller-Loop-Lab.thunder.json and Run /loop-lab. The three controllers demonstrate skipping 2 and stopping before 5, collecting numbered customer names and counting down from 3. No database is required. In the standalone IDE, use Files to inspect the generated controllers.

1. Connect Start or another flow step to For Each, For Loop or While.
2. Connect Loop Body to the first step to repeat. Leave the final step free. The compiler closes the loop automatically.
3. Optionally connect Empty to steps for zero iterations. A pass that hits Continue or Break still counts.
4. Connect the green After Loop port to the step that should run once afterward. Return and Exit still terminate execution.

For Each accepts an iterable on array. Item and Key retain the current element and its original key. A missing wire is a compile error. A non-iterable value behaves like an empty array. For Loop accepts Repetitions or a connected count, converted to a non-negative integer. Every Index starts at 1. Rename outputs in PHP variables. Loop values belong to the body. Nested loops use distinct variable names.

While checks its condition before each pass. Read changing state using Variable / Constant and Compare. A value already produced by a previous flow step may remain fixed. Maximum iterations defaults to 1000. Reaching the cap stops the loop. Clear the field only when the condition or a Break reliably ends the loop.

Break leaves the nearest enclosing loop. Continue skips the remainder of that pass. To keep values, connect Collect Results on the body flow and wire a value to its value port. Use Results after the loop. Each collector starts with an empty array and appends once per visit, so placing a guard before it filters out skipped rows. An inner collector resets for each new run of the inner loop.

Trace Run reports iteration numbers in Debug and marks the current pass on the loop node. The trace buffer retains the most recent 300 events. The Flow Macro accepts For Each, For Loop, While, Break, Continue and Collect Results.


## Expand generated code

Use the four-corner Expand button in the bottom code panel, Files, Method Chain or the Collapse to Custom PHP preview. The code fills the browser window with its syntax colours and line numbers. Use Restore or Escape to return. Scrolling in the expanded preview updates your reading position. In Files, click a line and restore to see the source node. The bottom panel also keeps its separate canvas-sized maximize option.


## Custom inputs

In a View, select an Input or Textarea Input and click Customize input. You can also add Custom input from the library. Apply custom input keeps the node, wires, validation, data keys and macro support. Restore standard input removes the custom HTML and CSS and reuses the saved responsive widths. Undo can reverse this change.

```html
<div class="contact-field">
  <label for="contact-@name@">@label@</label>
  <input @field@ id="contact-@name@" autocomplete="email">
  <small role="alert">@error@</small>
</div>
```

Set Type to email in Properties for this example. When pasting your own HTML, click Bind field and review before applying. Binding replaces fixed submission attributes, removes disabled and form overrides and adds a missing error marker. It uses the current node settings, so copy any desired name, type, default or rows into Properties. Keep one enabled input or empty textarea. Add other fields as separate nodes.

- @field@ goes inside the opening tag. It supplies name, type, class and escaped value as appropriate. Textareas get rows and body content. Passwords and uploads omit values.
- @error@ belongs in visible HTML text. Set Error key to a path such as errors.email. With no key, the marker outputs nothing.
- @name@ and @label@ are optional escaped text. Use unique IDs when reusing fields.
- Input CSS adds page-level rules. Target your own classes. Custom inputs skip the responsive grid and built-in control styling. On pages with custom inputs, default control styles are scoped to standard fields and submit buttons. The form container and page theme remain.
- Checks cover the field and markers. They cannot determine whether your CSS hides a control or error. Use Preview page to check layout and Run to test server validation.

Open examples/Custom-Input-Lab.thunder.json to compare standard and custom inputs on one form. Submit the form empty on /custom-input-lab to test errors. The example stores no records.


## Flow Macro

Open a controller, hook, function or method graph. Select Start or clear the selection to find Flow Macro in Properties. You can also right-click the canvas to place the sketch near the pointer.

Each nonblank line adds one unwired node. Only the name and node search are required.

    Get ID | URL value | Origin: route | Key: id
    Look up record | model | Model: Post | Method: findById | Result: record
    Check for a missing record | empty check | Variable: record
    Choose a branch | if

Type a partial name or use words in a different order. The preview picks the highest ranked match. Choose another type in its dropdown to write the selection back into the script. Click a line number to edit that line. Expand Available properties to see accepted field names. Match property names and dropdown labels without worrying about capitalization.

Use the first colon to separate a property from its value. Additional colons stay in the value. Write \| for a single pipe inside a value. PHP || is preserved. To use an empty expression, write Expression: with nothing after it.

Missing definitions and unrecognized properties are flagged. You can leave them for later. Missing node names or unresolved node types must be fixed before adding. Save TXT preserves the editable script. Open loads it again. The Example script uses a Post model with the default findById and deleteById methods.

Add nodes creates and selects the whole group in source order. Undo removes the batch. Connect values, conditions and flow ports before running. A line that describes a condition is a node label only.

## Model field filters

New models have prepareInsertData(array $fields) and prepareUpdateData(array $fields). For an existing model, choose Add missing methods in its properties. Feed the POST array into the fields port of a Model Method Call. Use the result for validation or further edits. These helpers return arrays and do not perform a database write.

Set Allowed insert and Allowed update separately. An empty list permits every field. Filtering keys does not validate values. For server-managed fields such as profile image paths, use a trusted value instead of accepting that key directly from POST.

In Method chain, the filterForInsert and filterForUpdate quick templates create standalone filtering methods. The Before query controls still prepare data for a write.

## Classes, connections and recipes

Class Method Call supports Shared and Fresh, plus a connected object input that overrides the dropdown. Shared uses one instance per class in each execution graph. A call on the enclosing class uses $this. Older explicitly named instances remain Fresh. Open Help next to a selected method to inspect its parameters and implementation.

Port names appear in teal in connection tooltips. The Combos tab includes static pages, reusable shells, request guards, POST trimming, JSON loading, upload forms, delete confirmation and loops.

In My recipes, Export and Delete apply to one saved recipe. Export all includes every graph mode. Import either JSON file on another installation. Duplicate names receive numbered suffixes. Deletion leaves existing canvas nodes intact. Recipes preserve internal wires. Include related resources or reselect external dependencies in the destination project. Review imported code before running it.

## Model Method Call instances

Choose Model instance in the node properties.

- Shared creates one object per model definition on first use in an execution graph. Change the Shared model variable in PHP variables to rename it for the whole graph. In a method of that same model, Shared uses $this.
- Fresh constructs a separate object for that call. Later Shared calls still use the original object.
- A connected model input takes priority. Wire in a specific object to use a separate chain of calls.

Connect flow ports to control execution order when one call depends on earlier state. Unfinished filters and custom properties can persist on a shared model. ThunderPHP get() resets query state, while count() queries a clone. For independent operations after a partially built query, use Fresh. Sharing does not cache method results or share objects across requests.

Select Files to see constructor placement. If the first use depends on a branch, the compiler uses PHP ??= so a later path constructs the object only if it is missing. The individual node preview shows the call and identifies its shared receiver.

Existing projects pick up sharing when opened. Calls with a previously named instance retain Fresh mode so existing handwritten PHP still has its variable. Review custom methods that previously assumed a clean object every time.

Try examples/Customer-Directory-v1.2.thunder.json. Open the listing controller to see countAll() and getAllOrdered() reuse $customerModel. Switch one to Fresh and compare the generated PHP.

Connection tooltips attach after the canvas creates its SVG and reattach on every redraw.

## Find Usages and connection labels

Select a node and click Find Usages in Properties. Filter results by node, graph or field and click a result to open it. The IDE checks wires, saved identifiers and recognized names in the project, including nested graphs. Matches by name can refer to unrelated features. Dynamic PHP, arbitrary SQL, composed URLs and external assets need manual inspection.

Hover over a wire to see the source node and output followed by the receiving node and input. Unnamed ports use out and in. Clicking still disconnects the wire.

## Review related edits

Change a property and leave the field, or press Enter in a single-line input. If related edits are available, review the before and after excerpts. The original change is retained when you close the preview. Apply checked changes to save them with the edit. Undo reverses the edit and its accepted references together.

- Edit a Create Table column using its row editor, or change an Add Column name or Rename Column destination. Matching model insert and update lists are preselected. Check relevant form names, error keys, default values and request fields yourself. Different forms can share an input name.
- Rename a PHP variable in the execution graph. Connected ports already follow variable names. Check matching Variable / Constant, Isset, Empty Check and Unset references. Inspect any proposed edits to PHP expressions or code, including strings and comments.
- Edit loop aliases to check local template references, or a Page Value Set key to review page data references across Views. A shared template may serve multiple pages.
- Change a Route path to check redirects, connected strings, form actions and quoted navigation links. Parameterized paths and paths shared with another route require review. Each HTTP method has its own Route definition. Changing a route name checks matching quoted names.

This workflow is for individual property edits. Bulk Find & Replace has its own preview. Check generated files before Run. Migration changes to a project do not alter an existing database until appropriate migrations are applied.

## Migration table edits

Edit Table on a migration step and press Enter or leave the field. If any models use the original table name, the IDE lists them before updating them. OK changes all exact matches together. Cancel leaves the models alone. Undo restores the edit and accepted model updates in one step. The settings editor and Find & Replace support the same prompt. Explicit edits to models in a batch take precedence.

Check the other migration steps mentioned in the prompt, including foreign keys. Raw SQL, PHP, previous migrations and live tables are left alone. For an already deployed database, plan a separate migration to rename the table.

## NOT Gate and guard clauses

Wire a value to NOT Gate in Controller Flow. The result is a boolean using PHP logical negation. Connect it to If / Else or any value input. The result variable can be renamed.

When only the false or failure branch has steps, the compiler automatically inverts the condition. This also works for existing projects. Trace builds retain both branches so the debugger can report the path taken.

Open Customer-Directory-v1.2.thunder.json and inspect the Add controller. NOT Gate converts isPost to showForm. Validate Form returns early on failure.

## Reuse a page shell

1. In Plugin architecture, add Shared Custom HTML and connect the output of a Look to it. Name the source and edit HTML, CSS and JavaScript there.
2. Try `<main><h1>@var:title@</h1>@include:content@</main>`.
3. Inside a View with the same Look, add Import Shared HTML and choose the source. Connect a String or Variable to `var:title` and your page body to `include:content`. Connect the import to Page Output.
4. Repeat in another View. Use Edit shared source to go back. The source lists linked Views. Select one to jump to its imports.

Each instance has its own ports. All normal Custom HTML syntax works, including PHP slots and port-free expressions. Compilation expands the template in each View and includes identical CSS and JavaScript once per View. Changing the source updates every import on the next build. If you remove a wired slot, restore the name or disconnect its wire in each affected View.

## Customer Directory example

Open Customer-Directory-v1.2.thunder.json in this release. The four pages share Directory shell. Use this example in a development environment. It has no login or authorization checks. It uses the same plugin ID, routes and migration as version 1.0. Run replaces matching files. Use test records and photos.

- Array Map trims the allowed POST fields before validation. Custom mode takes one PHP expression using `$item`. Keys are preserved.
- Try / Catch surrounds each model write. Catch receives a Throwable and its message. After runs on normal completion of either path. A false return needs a separate check.
- Delete File accepts a trusted ROOTPATH-relative path including its configured folder. Missing or empty paths are no-ops. Use Deleted to distinguish an actual removal, and Error for failures. The example treats cleanup as best effort.
- Image Preview goes between a file Input and Form. It displays a local preview. The Image Upload node still validates and resizes the file on the server.
- Confirm Dialog wraps the delete form. Cancel stops submission in JavaScript. Server-side CSRF checks still apply.

Use Run to test the last two controls. The static preview disables JavaScript.

## Has Files

In Controller Flow, connect the result of Has Files to the condition on If / Else. It generates `!empty($_FILES)`. An unselected file field can still create an entry. Use Request Method → has_file with a field name to check whether a filename was supplied. Use the uploaded output of File Upload or Image Upload to confirm a file was saved.

## Repeated runs and edits

Run reuses one test tab during the current IDE session. Closing it, leaving the site in that tab or reloading the IDE can start a new one. If installation fails, an existing test page stays open.

Find & Replace stays open after Apply. It clears both text fields, keeps your scope and search options, then focuses Find. Each batch has its own Undo entry. Choose Done to exit.

Pagination previews and generated templates use Prev for the default Previous label. Custom labels remain unchanged.

## Images in Custom HTML

In View or Controller Custom HTML, use the stored relative path from Image Upload in an image tag.

```html
<img src="{{ image: user.image }}" alt="{{ user.name }}">
```

The compiler emits <?=esc(get_image(get_val('user.image')))?> for the URL. Inside @foreach ($users as $user), it reads the current row with get_nested_value($user, 'image'). The preview uses sample data. ThunderPHP resolves the URL and missing-image fallback at runtime. No port is created.

## Upload storage and paths

Image Upload and File Upload now have one Storage textbox. It defaults to uploads/ relative to the directory containing index.php. For uploads/photos, the path port returns uploads/photos/filename.jpg. Store this value in the database and pass it to get_image() for public images. The absolutePath port includes the filesystem root. Use it for local file operations. The url port includes ROOT for public uploads.

New uploads are public by default. For sensitive documents or custom MIME types, enable Private storage. This changes the base to a sibling directory named after the project with a -private suffix. The PHP process must be able to write there. Keep that directory outside all web mappings. Private paths are relative to that directory and url is empty.

Existing nodes retain their configured relative folders and privacy setting. The generated base directory changes. Public uploads no longer have an implied public/ prefix. Private uploads now use the sibling directory. Existing files and database values are not moved. Reconnect path consumers that need an absolute filename to absolutePath.

## Altering tables

Use a new Migration File for each change to an existing schema. Connect Start to the first operation and chain the rest. Inspect both methods in Files before using Run, which can apply database changes.

- Add Column, Modify Column, Rename Column and Drop Column take separate names and SQL definitions. Include any modifiers you intend to preserve.
- Add Index and Add Unique Index accept comma-separated columns. Drop Index needs the actual index name.
- Add Foreign Key and Drop Foreign Key use the constraint name. New constraints default to RESTRICT on delete and CASCADE on update.
- Additions generate their own reverse operations. Renames reverse the names and reuse the new definition unless you provide the previous one. For Modify Column and the drop operations, fill in the previous schema to generate a rollback. Recreating a column cannot recover deleted data.

## Migration Step

Use this for custom PHP statements inside the migration. Enter PHP without tags or function wrappers. Up runs in wire order. Down runs in reverse order. A blank Down leaves that step unchanged during rollback.

For example, after creating tv_lab_contacts, put this in Up.

```php
$this->addColumnToTable('tv_lab_contacts', 'nickname VARCHAR(80) NULL');
```

Put the reverse operation in Down.

```php
$this->dropColumn('tv_lab_contacts', 'nickname');
```

The built-in Add Column node generates the same pair. The framework's addColumn() queues a column for createTable(). Use addColumnToTable() for an existing table. Custom PHP is not parsed for model column suggestions.

Open Migration-Lab.thunder.json to inspect the two ordered files. Run only on a test database where tv_lab_contacts is unused.

## Values and uploads

- Connect View String to a title or @var port for escaped literal text without a paragraph wrapper.
- Array Push appends by default. Type a literal key without quotes or connect a dynamic key. A connected key takes priority. Use the output array for subsequent operations.
- See the current Storage settings above for updated upload paths.

## Custom form styling and buttons

Class accepts space-separated CSS classes on a Form, Input or Textarea Input. The classes apply directly to the HTML control. You can also use Class as a Form Macro heading.

Enctype defaults to Auto. For a file input written inside Custom HTML, choose POST and multipart/form-data explicitly.

Connect Custom HTML to the buttons port to place it after the built-in submit button, inside the form. Turn off Show default submit button to use only your own controls. Use type="submit" for saving and type="button" for actions that should leave the form open.

```html
<button type="submit" class="btn btn-primary">Save</button>
<button type="reset" class="btn btn-secondary">Reset</button>
```

## Image Upload and File Upload

Attach either node to a POST controller after CSRF and form validation. Use one node per file input. Enter its HTML name in File input name. Each upload saves immediately, so check other fields first. A later failure does not roll back earlier uploads.

Image Upload defaults to JPEG, PNG and WebP, 8 MB, a 1000 px longest edge and uploads/. GIF is optional. GD needs support for the selected format. Processing animated images can flatten them. Choose Keep original to preserve animation. Crop enlarges small sources by default. With enlargement disabled, a source too small for the requested crop returns a field error.

File Upload defaults to PDF, 10 MB and uploads/. Extra types use one MIME type followed by extensions on each line, for example application/epub+zip epub. Custom types require private storage. Request checks the detected MIME against the selected extension. Server limits and MIME detection still apply.

Both nodes use Core\Request and return success, uploaded, path (relative), absolutePath, url (blank for private files), filename, original, mime, size in bytes, errors and the first error. Image Upload also returns final width and height. Optional empty fields pass with uploaded false. Files never overwrite existing names. Use access controls on routes before accepting uploads.

Errors follow Core\Validate, for example ['photo' => ['Choose a file.']]. Connect errors to Merge Arrays alongside Validate Form errors and use Page Value Set with key errors. Use errors.photo on the input. For duplicate keys Merge Arrays keeps the last list, so use array_merge_recursive to retain both lists when validating the same field twice.

Open Upload-Lab.thunder.json for two local examples at /upload-lab/photo and /upload-lab/document.

## Find & replace across a View

Select a View in Plugin Architecture and choose Find & replace in Properties or the right-click menu. HTML only searches every Custom HTML node in that View, including muted nodes, disconnected nodes and nodes in collapsed folders.

Choose CSS, JavaScript, all three code fields, or Custom HTML node names for a different scope. The two broader View options include the View’s own settings. Results show the first five matching line numbers in each original code field. Uncheck fields to skip them, then apply the batch. One Undo restores all edits.

## Constants in Custom HTML

In View and Controller Custom HTML nodes, combine an escaped PHP constant with page or loop data without adding ports.

```html
<a href="{{ const: ROOT }}/customers">{{ user.name }}</a>
```

Constant names preserve case. You can also use {{const:APP_NAME}} or {{ const: App\Config::TITLE }}. The IDE preview shows [ROOT] as a placeholder. PHP renders missing or non-scalar constants as empty text. Only reference values intended for public output.

## Window mode

Press W or choose Window mode from the toolbar or canvas menu to fill the browser's content area while keeping its tabs and address bar visible. The canvas has the same node library (N), floating Properties (P) and right-click controls as full screen.

- Press F to enter full screen. Press F again or use the browser's Escape action to return to the previous layout.
- From full screen, W switches directly to Window mode.
- From Window mode, W restores the normal editor. Restore editor on the canvas toolbar exits either canvas mode directly.
- If the browser blocks full screen, the canvas stays in Window mode.

## Model macro

Select a Model and choose Model macro. Open Customer-Methods.txt or insert an example. Review the generated PHP, then Apply. Each method chain stays editable. Model Method Call lists methods defined on the model, including generated convenience methods. Existing calls to inherited methods still compile.

Use Add existing methods to append a selected method, all chains or all model methods. Download the script as a reusable .txt file. On the next model, adjust column names and check its allowed insert and update columns. The macro uses the destination model's table and field permissions. Unlisted methods remain untouched. Updating matching methods is optional. Undo restores the whole batch.

```text
method newest
orderBy id DESC
limit $limit:int=10
get

method findCustomer
use findRecord

method changeCustomer
filterUpdateData
where id = $id:int
update $fields:array
```

- Start each method with a heading. Blank lines and comment lines beginning with # are optional. A new heading ends the previous chain.
- Use double quotes around strings and values with spaces. A parameter such as $email:string creates a Model Method Call port. Add a default with =. Use contains:$query for a LIKE search. Example conditional step: when present where status = $status:string
- Insert template shows the editable steps behind a shortcut. Use exists after first for a boolean result. Add filterInsertData or filterUpdateData to run field filtering before a write.
- Methods made with the graph editor export as PHP blocks beginning with php methodName(parameters) and ending with end on its own line. Import creates a Custom PHP node from the generated code. Layout, separate nodes, and connections inside the original graph require the full project JSON. Check class names and other dependencies before reusing a method in another plugin. Only run trusted scripts.

## Method chain field filters

Select a model and open Method chain. The left list labels chainable methods, final methods and helpers that run before the query. Click a helper for details. Double-click it or press + to enable filtering on its matching write. If the chain has no final step yet, the helper adds the matching insert or update. Updates still need a required where condition.

You can also tick the filter checkbox on an insert or update step. The helper uses that step’s fields argument. An array parameter keeps its name. A property, array literal or PHP expression is evaluated once and the filtered result is assigned to a local variable. An empty result resets the builder and returns false for insert or 0 for update.

The filters use the model's Allowed insert columns and Allowed update columns. An empty list lets every field through. The optional step filters before any query code. The existing model-level checks at write time remain active. Remove the optional step without removing the write using Remove on the Runs first banner.

Open Write-Filter-Lab.thunder.json and inspect createCustomer and changeCustomer on the Customer model. Insert allows name and email. Update allows email only. This example demonstrates method generation and has no route or database setup.

## Textarea Input

In View Builder, add Textarea Input and connect it to the Form content port. You can also change an existing Input’s Type to textarea. Rows controls the initial height and defaults to 4. The field supports vertical resizing, responsive widths, validation, dotted error and default paths, and literal multiline defaults. Create Table imports it as TEXT by default and uses the configured maximum when provided.

Form Macro accepts textarea in the Type block and a positive whole number in the Rows block. Use ~ to skip other fields.

## Cross-plugin actions and filters

Use the ThunderPHP release with lazy callback loading, as described in Local Docs 1.0.7. Run Customer-Services.thunder.json first and enable its generated plugin. Then run Billing-Demo.thunder.json and open /billing-demo. The billing controller calls customers.title. Its View calls the same filter for a heading and fires customers.get to render the provider’s customer card. The example uses fictional data. The GET form reloads the page.

Select an Action Hook, Filter Hook or custom-named View in Plugin architecture. Check Available to other plugins for cross-plugin use. For an Action Hook connected to a View, set this on the View that owns the callback. The compiler registers shared callbacks without named-route restrictions in callbacks.php and lists unique names under config.json callbacks.actions and callbacks.filters. Local listeners stay in plugin.php. Lifecycle names cannot be shared. Unchecking the last shared listener omits both the file and manifest block. Run removes a previous generated callbacks.php identified by its IDE marker. For a manual ZIP upgrade remove obsolete generated files yourself.

Sharing makes the listener available to other plugins on any URL. The caller must still dispatch the hook. Validate input and check permissions and record ownership in the listener. A callback cannot depend on the provider's plugin.php running first. Generated callbacks load declaration files on invocation.

## Trigger hooks

Search for do_action or do_filter in either graph. Controller nodes use the data port. Run Action Hook is an execution step. Run Filter Hook exposes its result for downstream use.

In a View, connect a Variable to data or type a PHP expression. A connected value wins. Actions expect an array. Connect the output to page content, head or an @include slot. A filter prints escaped text by default. Choose Save to PHP variable to keep arrays or objects and read the result later in the same template. Use trusted HTML only for markup you control. The visual preview shows placeholders because it cannot execute PHP.

## Namespace migration

A plugin ID of customer-services becomes CustomerServices in plugin.php, callbacks.php, functions, models and classes. Generated calls use fully qualified names. The CLI migration namespace stays Migration. Review handwritten PHP and collapsed code for references to the old ThunderPlugins namespace before running older projects.

## Run controller PHP before a View

Connect the bottom of a Controller or Action Hook to the top of a View. The View supplies the action name and priority. The compiler registers one callback that requires the controller PHP and then the active Look template in the same scope. The original hook settings stay on the controller and take effect again if you disconnect it. A Filter Hook still returns a filtered value and cannot connect to a View.

- For an existing Action Hook, click Add hook view. This copies its name and priority into a new connected View.
- For a new embedded card, choose Custom View Hook in the architecture library. Set Hook name to the action your host calls, such as customers.get. Double-click to build HTML, forms and other View content.
- Automatic output uses a page for view and a fragment for custom actions. A fragment includes its own stylesheet, content and scripts. Its page title and head are omitted. Use Render as to override this. Keep formats consistent across Views grouped in one callback.
- Connect routes to the controller to restrict that flow. A direct route on a View also renders it on that route. A controller without its own routes follows direct routes on its View. Without any route restriction a connected pair runs globally within plugin scope. A standalone custom-named View also listens globally. An unconnected regular View stays available as a template.
- The host must fire custom actions. A route restriction only limits when the listener runs. Use Hook Data Argument in the controller to read the payload. The callback receives $data and assigns the configured argument variable where necessary.
- For each route, action and priority, connected PHP files run once each before the View files. Repeated links to the same relative View file are deduplicated across Looks. Distinct actions or priorities create separate callbacks. A PHP return in an included controller ends that file and rendering continues. Exit stops the request.

## Customer Hook Lab

Open Customer-Hook-Lab.thunder.json and run /customer-hook-lab. The page calls customers.get with a sample customer. The controller stores the payload using Page Value Set. The embedded View reads customer.name, customer.city and customer.email and renders a card with a form. The GET button reloads the example. It does not persist edits.

## Reusable forms and validation

Select a Form and open Form macro. Load Validation under current values, or type one line per input. A line replaces the entire rule list on that input. Use ~ to skip an input and "" to remove its rules. Use the Validate Form controller node to run these rules against submitted data.

```text
Label
Full name
Email

Validation
required | max:100
required | email => Please enter a valid email | max:180
```

Use custom:rule_name:parameter for registered rules. For regex alternatives and literal pipes use JSON on one line, for example [{"rule":"regex","param":"/^(A|B)$/","message":"Choose A or B"}]. Download full macro saves all supported input properties including the preview. Open macro loads the text for review before Apply. This file describes inputs in order. Form action, button, controller logic and HTML layout remain project settings.

## Create Table → Import from form

Select a source form. Append keeps unrelated columns and lets you update matching names. Replace removes unrelated columns while preserving the current primary key, id, date_created and date_updated. Review removed columns before applying. Import is a one-time copy into the migration node. It does not execute SQL. Use a new migration to modify an already deployed table.

New Create Table nodes include automatic creation and update timestamps. Existing migrations are unchanged. Text uses max length or VARCHAR(255), with longer defaults for URLs and shorter ones for phone numbers. Long text becomes TEXT, MEDIUMTEXT or LONGTEXT. Number uses DECIMAL(12,2), integer uses INT, boolean uses TINYINT(1), and dates use DATE. Password columns reserve 255 characters for hashes and file paths reserve 512. Hash passwords before storage. Required fields use NOT NULL unless nullable. Validation rules such as unique do not create database indexes.

## Find & replace

Right-click a folder or selection and choose Find & replace. Ctrl+H opens it on a selected node or group on the canvas. Collapsed folders include their members. Choose whether to include nested graphs. Search in includes node names and folder names by default. Choose Node names only to rename cards without editing code. A single Custom HTML node searches its name and HTML. Selecting it alongside other nodes searches editable properties including CSS and JavaScript.

Searches use literal text. Review the highlighted matches and untick any properties to leave alone. Dropdowns accept existing options. Invalid choices are flagged and excluded. A simple HTML slot rename preserves its wire. Removing a connected slot requires disconnecting it first. Undo restores the batch in one step.

## Form macro
 
The preview keeps one row per input. Select a property tab to review its old and new values. New inputs are marked separately.
 
Paste several lists together, separated by blank lines. If the longest list exceeds the connected input count, Apply creates and connects the extra inputs in display order. You can also start with an empty form. New nodes appear below the graph. New field names use the label when available and otherwise follow the pattern field_5. Use a Name block to specify exact names. Preview, Apply and Undo cover the entire script.

Open the view in Form-Macro-Lab.thunder.json, select the form and click Form macro in Properties. The preview lists connected inputs in display order. Try this script.

```text
Label
First Name
Last Name
Email
DOB

Type
text
text
email
date

Name
first_name
last_name
email
dob
```

Separate blocks with a blank line. Property headings ignore case. Each block starts at the first input. Short blocks leave later inputs alone. Use ~ to skip a row and "" to clear text. Load current values inserts an editable block. You can also edit Default value, Error key, Desktop, Tablet, Phone, Node name and Error variable. Automatic old.name and errors.name paths follow Name edits unless explicitly supplied. Review the preview before applying. An invalid block stops the whole script.

The lab is a layout exercise. It has no controller to store submitted data.

## Earlier features

## Custom HTML in PHP graphs

Add Custom HTML in a controller, function or method. Its html output is a PHP string. Give that output a variable name in Properties, connect it directly to a function argument, or wire it into Set Variable → expression. Put Set Variable in the execution chain. A wire takes priority over the typed PHP expression and disconnecting restores it. A connected string stays a string.

- @var:name@ accepts a text or scalar value and escapes it. Unwired values use the same scope or page data lookup as Views.
- @include:details@ and @php:content@ insert trusted markup or a computed result without escaping. Never use these for untrusted user input. A connected string is never evaluated as PHP.
- Each distinct slot creates one input. Repeating it reuses the same wire. Removing the last occurrence disconnects that input.
- {{ user.name }}, @foreach and @if use View template rules and page data. Use Page Value Set for a collection before rendering a loop. Keep embedded template PHP trusted.
- CSS and JS are included inline in the returned string. Simple CSS theme variables are resolved from the configured Look. Leave JS empty for emails and print. The controller does not display the result automatically.

Open examples/Controller-HTML-Lab.thunder.json and run /controller-html-lab. Change Customer or Amount in the Build receipt controller. Payment details feeds the layout's include port, Set Variable stores the receipt in $html, and showReceipt(string $html) prints it. No View, PDF library or database is required.

## HTML and PDF nodes

- **HTML String** creates an editable HTML string. Use Expand for a full-screen editor. Double braces like {{ user.name }} escape a nested scalar from a connected data array or object, or from page values if data is disconnected. Use trusted markup. PHP tags and control directives here are literal text.
- **View to HTML** captures a View body without sending it to the browser. Use Page Value Set before capture. The View can be unrouted. The selected filename follows the active Look, so add a matching View to each Look. The generated fragment under looks/<look>/fragments omits the page shell, head and generated scripts. Optional custom CSS resolves simple Look color variables. Use print-friendly markup and avoid scripts, exit, redirects or manual buffer handling inside captured views.
- Both nodes expose html. Set its variable name in Properties or wire html directly to a parameter on Function Call, Model Method Call or Class Method Call. To join markup, use Concatenate.
- **Create PDF · mPDF** creates a document with a paper size, orientation and optional title. **Write PDF HTML · mPDF** appends trusted HTML and passes the same PDF object onward. Connect flow as well as pdf. You can repeat this step.
- **Output PDF · mPDF** displays or downloads the document and exits. Run before any other output. **PDF to String · mPDF** returns binary bytes for storage or attachments. Wire bytes to File Put Contents with a trusted path. Avoid exposing untrusted HTML, CSS or resource URLs to mPDF.

## Invoice PDF Lab

Open examples/Invoice-PDF-Lab.thunder.json and run /pdf-lab for the browser preview. The invoice uses sample values and line items. The sample total is a fixed display value. Select Open PDF to request /pdf-lab/invoice. The export controller captures the same template and passes $html to sendInvoice(string $html). Open the function graph to edit the footer, filename or destination.

mPDF is a separate dependency. If it is not already autoloaded, run `composer require mpdf/mpdf` in the framework root or generated plugin directory. The generated code checks the plugin and framework vendor/autoload.php files. The IDE and project ZIPs do not bundle vendor files. The preview is independent of mPDF. Browser and PDF rendering may differ.

## Model method builder

Select a Model in Plugin architecture. In Properties, use **+ Method chain** for the visual builder or **Add** for a blank execution graph. The existing default methods keep their graph editors.

1. Name your method or load one of the 16 quick templates. Check the example columns against your schema. For migration suggestions use the same table name in Model and Create Table.
2. Click a method on the left for its ThunderPHP signature, description and example. Double-click or press + to add it. New filters go before the result step. Drag a step by its name, use the arrows, copy, disable or remove it.
3. Choose arguments. For a parameter, enter its name without a dollar sign, select a type and optionally set a default. String defaults are plain text. Use [] for an empty array default. Use matching names, types and defaults to share one parameter across steps. Search parameters wrap text in % for LIKE.
4. For conditional steps select a test on the first parameter. A supplied value includes zero. An empty check follows PHP empty(). Required parameters come before optional ones.
5. Finish with a result such as get(), first(), paginate() or toSql(), or a write method. The numbered PHP preview updates as you work. Update and delete need a required filter. Verify which rows match before running a write. Set allowed columns on the Model. Use trusted PHP expressions and array literals.
6. Save and select your method in Model Method Call. Parameter ports follow the signature. Connect any required ports. Skipping optional ports uses the PHP defaults. Edit chain keeps the original method ID. Changing a parameter name can disconnect its old port and prompts before removal.

Convert to graph is one-way. It turns the chain into individual Custom PHP steps and a Return node. Undo restores the previous saved state. Save the chain before converting to preserve the current draft. Closing the editor without saving discards the draft.

## Model Chain Lab

Open examples/Model-Chain-Lab.thunder.json. Select Post and edit previewPosts(). Compare it with listByStatus(). The preview ends in toSql() and prints SQL placeholders at /model-chain-lab without executing a database query. Try changing the order from DESC to ASC or changing the controller's limit. The other example methods assume your own posts schema. The lab supplies no migration.

## Execution badges in PHP graphs

- Orange Flow marks Start and steps controlled by execution wires.
- Blue Data supplies a value when needed.
- Purple Dual supports either explicit timing or on-demand use.

A dot on Dual and dimmed flow and next ports indicate a value dependency of a reachable step. This shows how the graph is wired. At runtime, the selected branch determines which values are needed. Both ports remain clickable. For precise timing, connect flow before the result is used. An outgoing next wire alone cannot start execution.

Hover a badge or dimmed port for details, or select the card to read the explanation in Properties. Try the JSON-Inbox-Keys example. File Get Contents runs on demand when File Exists is true. File Put Contents uses explicit timing.

## Filter Array Keys

In a PHP graph, connect an array, select Keep only listed keys or Remove listed keys, then enter a comma-separated list such as name, email or 0, 2. Connect result to the next node. Strings are matched as top-level keys, so a dot is literal. Spaces around entries are trimmed. Blank entries, duplicates and missing keys are ignored. The order follows the input. Empty Keep returns an empty array. Empty Remove retains all entries.

The compiler filters by original key with array_intersect_key or array_diff_key, then uses array_splice on the filtered copy to renumber numeric keys from zero. String keys remain named. Choose Preserve original keys for numeric IDs. For example, removing positions 1 and 3 from [A, B, C, D] gives [A, C]. Preserving the keys leaves A at 0 and C at 2. Such a sparse array encodes as a JSON object.

Open examples/JSON-Inbox-Keys.thunder.json and enter the save controller. Filter Array Keys passes only name and note from POST to Array Push. This version shares the same route, plugin folder and entries.json with the earlier JSON Inbox examples.

## Select Value

In a PHP graph, connect a condition, a value for If true and a value for If false. Wire result to the consumer. For fixed choices, connect String, Number, Boolean or Null nodes. The selected value keeps its PHP type. Use If / Else for branching an execution flow.

The compiler uses a ternary when both choices are already available. When a choice requires work it generates a conditional block so only the selected path runs. Steps explicitly connected to the execution flow keep their timing.

Compare examples/JSON-Inbox-Select.thunder.json with examples/JSON-Inbox.thunder.json. In the new version File Exists controls Select Value. File Get Contents supplies If true and the String '[]' supplies If false. A read failure is passed to the decoder and stops the update. Both examples use the same plugin ID, route and entries.json, so test one version at a time with sample data.

## Canvas navigation

Hold the right mouse button and drag to pan within the scrollbar limits. A right-click with less than five pixels of movement opens the canvas menu. Roll the wheel to zoom at the pointer.

## Mouse wheel zoom

Roll the wheel over the graph to zoom toward the pointer. Hold Alt for vertical scrolling or Shift for horizontal scrolling. The percentage resets zoom to 100%. Fit graph still works for very large projects. At the edges, the viewport stops at its scroll limits.

## JSON Inbox

Open examples/JSON-Inbox.thunder.json. Run the GET route /json-inbox, then submit two sample entries. Inspect plugins/json-inbox/entries.json. The plugin folder needs write access. The form posts to the same URL and includes CSRF verification. The submission excludes csrf, _csrf, csrf_token and _token. Refreshing a POST may resubmit it.

Only a missing file starts with '[]'. An unreadable file, invalid JSON, a non-list root or an encoding error stops the update. Use dummy data only. The file may be publicly accessible. This single-user exercise rewrites the whole file without a transaction or atomic replacement. Concurrent submissions can overwrite each other. Keep important data elsewhere.

## Default Value

Connect JSON Decode → result to Default Value → value. Send the result of Default Value to the next consumer. Choose a literal in Properties or wire a second value to fallback. A wire takes precedence. Nodes used only to compute the fallback run only when needed. Steps already wired into the execution flow keep their timing.

- Falsy uses PHP `?:` and replaces null, false, zero, "0", empty text and empty arrays.
- Null only uses `??` and keeps valid JSON values like false and 0. For example, `$displayName = $decoded ?? 'Guest';`
- Null or false, False only and Null or empty text use strict comparisons.

JSON null and malformed JSON can both decode to null. Use the decoder’s success output to distinguish them.

## Join Flow

Connect the green **After If** output of If / Else to the first shared step. Keep branch-specific work on true and false. The shared step runs once after whichever path completes. An early Return or Exit skips it.

To mark that point explicitly, select the decision and click **Join Flow after branch** in Properties. This inserts a Join Flow node and keeps the existing continuation connected. Attach shared steps to its next output. One incoming wire covers both paths. For nested decisions, choose the decision whose scope you want to leave. Validation and CSRF branches use **After branch**.

Open `examples/Fallback-Lab.thunder.json` and run /fallback-lab. Try null, "Joy" with quotes, then invalid JSON in the String node. The status changes with decoder success and the greeting uses the shared result.

## Collapse to Custom PHP

In a PHP flow, select two or more connected cards. Right-click the selection or use Properties → Collapse to Custom PHP. You can also select a folder containing a flow. Review the numbered PHP, check any extra inputs listed, name the new block and confirm. Cancel leaves everything in place. Ctrl/Cmd+Z restores the selection, folders and wires. Save a recipe first if you want to reopen the original nodes after closing the editor.

The compiler checks the generated flow before replacing cards. It accepts a continuous chain, a connected group of values with a consumer, steps within one branch or a decision with all its branches. It can include private input nodes to preserve execution order. The preview names these additions. Start stays on the graph. Connect unused nodes, clear watches or breakpoints and keep Debug Log outside the selection. If the generated PHP would change, the editor leaves the graph alone.

The new Custom PHP card retains external flow and value wires. Keep the PHP variables shown on input and output sockets when editing. The block becomes the source for its code, so later changes to model signatures, forms and similar settings may require manual edits. Debugging and source navigation now target the block as a single step.


Search Controller Flow for **Create Folder** or **mkdir()**. Enter a trusted path such as uploads/photos or wire a path into the node. The wire takes precedence. The default settings create missing parent folders and request 0755 permissions. The server's umask may restrict permissions.

Use **success** before saving a file. It is true when the folder was created or already exists. Use **created** to run a step only for new folders. An existing regular file at the target path makes both outputs false.


- Redirect now uses the ThunderPHP helper. Replace old blank Redirect nodes or those containing `current_url()` with Refresh to reload the page. Check absolute destinations because the helper prefixes ROOT.
- File Exists in Controller Flow accepts a literal filename or a connected path. The connection takes precedence. Its boolean result can drive If / Else. PHP also returns true for existing directories.


Opening node code or expanding HTML, CSS or JavaScript fills the browser viewport. Scroll inside the editor to keep Close and Apply edits visible. Read-only code views use the same layout.

## Automatic migrations during Run

Install the complete folder, including `runner.php`. Use a development database and back it up first. Run and Trace Run list the project’s migration files in the replacement confirmation. Confirming also authorizes applying pending changes to the configured database. Review the Up steps carefully, especially Drop Table and custom SQL.

1. Before publishing, Run compares generated migration PHP against the installed files by content. Identical files retain their timestamps. Moving a card without changing the generated PHP does not trigger migrations.
2. After publishing, Run calls Thunder’s built-in `migrate <plugin-id> <filename>` for each new or changed migration in filename order. Each call uses Thunder’s normal batch numbering. The runner ignores other projects and leftover files. The reserved selector `all` cannot be used as a plugin ID with migrations.
3. Thunder uses the filename to identify applied migrations. If you edit an already applied file, Thunder skips it. Add a new Migration File with a new name for schema changes. Run never invokes rollback or refresh.
4. Open Debug to review results and jump to migration nodes. If migration fails, navigation stops and the installer attempts to restore the old files. Database writes and migration history may persist, including a file that Thunder recorded despite a printed SQL error. Check the database and tracker before retrying.

Compile ZIP and the standalone HTML editor do not execute migrations. For a database reset or an unchanged pending migration, use the project's normal Thunder CLI workflow.


## Custom HTML templates

```html
@foreach ($users as $user)
  <div>{{ user.name }}</div>
@endforeach

@if (!empty($user))
  <div>{{user.name}}</div>
@else
  <div>Guest</div>
@endif
```

- `{{ user.name }}` and `{{user.name}}` both emit `<?=esc(get_val('user.name'))?>` for page data. Neither creates a port. Keep `@var:user.name@` when you want a wire.
- Within a loop, `{{ user.name }}` reads the current row with `<?=esc(get_nested_value($user, 'name'))?>`. Included HTML cards inherit the row. Inner loops can use `@foreach ($user.skills as $skill)`. To show a key, use `@foreach ($users as $key => $user)` and `{{ key }}`.
- Use `@if`, `@elseif`, `@else` and `@endif` with trusted PHP conditions. Use PHP array or object access inside conditions. Bare variables such as `$users` can come from PHP locals or page data set by Page Value Set. Keep each directive pair on one card. Braces accept value paths only. They escape HTML text and quoted attributes. Inline scripts, styles, PHP blocks and HTML comments are left alone by the new syntax.
- Static previews show one illustrative iteration and the first branch. Run in ThunderPHP to evaluate PHP conditions and show actual records. Open `examples/Template-Lab.thunder.json` for a working directory with nested loops and a separate signed-in user.


## JSON in Controller Flow

- **JSON to Array** (`json_decode`) accepts JSON text on `json`. Connect `result` to your next operation and `success` to If / Else. Objects decode into associative arrays by default. Turn off Associative arrays to keep objects as PHP objects. Valid scalars and null keep their native types. Very large integers default to strings to avoid precision loss.
- **Array to JSON** (`json_encode`) takes `data` and outputs `json` text. Use Pretty print for indentation. Unicode and slash escaping are configurable. Connect the output to File Put Contents, Page Value Set or another string input. JSON Response encodes data itself, so feed it the original array to avoid double encoding.
- Both nodes expose `success` and `error`. The error is null on success. Both work on the execution path or as value sources. For a JSON object with numeric keys or an empty object, keep objects as objects if you need to preserve the original JSON structure.

Open `examples/JSON-Lab.thunder.json` and Run. The controller parses a sample string and formats it for the view. Remove its final brace and Run again to see the error branch.


Each Look color has a text field beside its picker. Type or paste six hex digits with or without #. For shorthand such as #abc, press Enter or leave the field to expand it to #aabbcc. Invalid input leaves the saved color unchanged. The new custom color row works the same way.


## Page Output and PHP file nodes

Open `examples/Page-Head-Lab.thunder.json` and enter the View. The controller sets `message` for the tab title, description metadata and page content.

- **title** accepts one Variable. Set its key to a page value such as `product.name`. Output escapes the value and uses the existing Title field when the variable is missing, null, muted or disconnected. A new title wire replaces the previous one.
- **head** accepts multiple Custom HTML or inline PHP cards. Put tags directly in the HTML field, without another head wrapper. Use `@var:product.name@` for escaped page data. Cards render after the stylesheet, ordered top to bottom, then left to right. For routes composed from several views, the first rendered view supplies the document head.
- **content** remains the page body. Preview uses placeholders for dynamic values. Run the installed plugin to see actual PHP values.
- In Controller mode search for `file_get_contents()` or `file_put_contents()`. Supply a trusted path in Properties or through a wire. The reader returns the contents and a success flag. Connect a string to the writer’s data input. It overwrites by default. Enable append to keep existing data. Bytes and success are separate outputs. Check success before using a read result as write data.


## Copying cards and folders

Select cards with Shift-click or a selection box. Use Ctrl+C, Ctrl+V and Ctrl+D for Copy, Paste and Duplicate. On macOS use Cmd. You can also right-click a selection, then right-click an empty spot and choose **Paste here**. Keyboard paste finds room near the visible corner. Duplicate places a copy to the right and keeps the existing clipboard. One Undo removes the whole insertion.

The clipboard lives in the current editor tab. Paste into the same type of graph. Copies include internal connections, folder contents, collapse state, nested graphs and debug settings. External wires and fixed Plugin, Output and Start cards stay behind. Review names, references and external dependencies after pasting. Use Save recipe to keep a reusable copy between sessions.

## Preflight and runtime tools

**Debug → Preflight** checks the project without installation. It runs the compiler, checks PHP flows for additional errors, and flags disconnected steps and variable references with no visible assignment. Click a result to see the related nodes. Static checks cannot infer arbitrary PHP, database schema or every execution path.

Open **examples/Breakpoint-Lab.thunder.json** and choose **Debug → Trace Run** on localhost. Return to the IDE while the new tab loads. The If / Else node has a red breakpoint. Check `$trailChoice` and `$isRiver` and click **Continue**. Try River and Forest to compare branches.

- Set a breakpoint or up to ten comma-separated watches in **Debug · Trace Run** in the properties of a PHP flow card. Use local variable names and dotted paths such as `user.name, rows.0.title`. Watches read arrays and public object properties. A missing value appears as null. Arrays and objects are summarized. Watch events follow ordinary statements and precede branch decisions and exits. Breakpoints show values on entry, after required inputs have been evaluated. Re-run after edits.
- The IDE polls while breakpoints are enabled. PHP releases the session lock during a pause. Use a development server with concurrent workers, a shared writable temp directory and active sessions. The built-in PHP server, sent headers or unavailable pause resources produce hit-only events. Pauses share a 20-second budget per request. Stop tracing also releases the pause. Execution continues, including pending writes. Avoid pausing inside transactions.
- Filter by **SQL queries** for prepared statements executed via generated query, Query Builder and model connections on compatible PDO drivers. Events include SQL, execution duration and binding count where available. Bind values and result sets are omitted. Separate custom connections, direct PDO exec calls and preparation failures may be absent. SQL literals and watch data may still contain sensitive information. Use test data only.
- Breakpoints, watches and SQL instrumentation apply to Trace Run only. To remove the instrumentation from your development installation, Run again with tracing turned off.


## Debug console and execution tracing

Compile and Run select the cards connected to a build error, open their graph and expand collapsed folders. Related cards share a red outline and exclamation mark. With motion enabled they jiggle briefly. Debug lists issues and lets you return to their source. Some errors, such as server permissions or networking failures, have no card.

1. Install this update in `plugins/thunder-visual-ide`, including `debug.php` and `runner.php`. Use localhost with ThunderPHP sessions enabled.
2. Open `examples/Trace-Lab.thunder.json`. Choose Debug → Trace Run, review the replacement warning and confirm. The same option is available in Run.
3. Choose Forest and River on the example page. Return to Debug. The controller graph shows green markers on the latest path and the selected branch on If / Else. Click a console event to navigate. In a controller, Debug Log records a checkpoint and an optional connected value without stopping PHP. The log summarizes arrays and objects. Never log credentials or sensitive values.
4. The timeline includes route callbacks, PHP controller flow, functions, model and class methods, view file entry, PHP warnings and errors. It does not trace browser JavaScript or each HTML element. Times are relative to trace initialization. The console checks the session on focus, on refresh and while open. Events generally become available after the request releases the PHP session.
5. Stop tracing ends collection. Run again with tracing unchecked to replace instrumented files. Normal builds and exported ZIPs omit trace calls. A trace is local to one browser session, expires after 15 minutes and buffers up to 300 events on the server. Clear resets the visible console. Run again after changing the graph. The standalone editor can locate compile errors but needs the installed plugin to execute PHP.

## Finding a node from an error

Open Files. Paste a PHP error with a file and line number, enter a path such as `controllers/hello.php:12`, or select a file and click a line. If multiple Looks share a filename, choose the intended path. Go to node opens the graph, expands a hidden folder and selects the source card. Run also offers this shortcut for PHP syntax errors returned by the local installer.

The lookup uses the current build. Open the saved project revision that generated the failing files. Manual changes to deployed files can shift their lines. Shared lines can point to several cards. Generated wrappers use the file owner. Uploaded files and ZIP entries link to their importing node. The Files lookup adds no tracking code to the plugin.

Custom HTML has separate expand buttons for HTML, CSS and JavaScript. Apply edits updates only the chosen field. Removing a slot from HTML disconnects its wire. Undo restores the previous edit.

## Version 0.15.1

- Canvas text stays unselected during node and box selection drags. You can still copy code from the dock, file previews and Properties.
- Dragging tracks both scroll axes at the current zoom, even when the mouse stays still. Motion has a slightly longer follow delay. Snapping happens only on release.
- Use the back arrow beside Plugin architecture to leave a nested graph.
- Select multiple cards or a folder and click the star in Properties or Save recipe in the canvas menu. Open My recipes in the same graph mode to insert another copy. Recipes live in this browser and preserve relative positions, internal wires, folder state and nested graphs. Fixed anchors such as Start stay with their canvas. Connect external dependencies separately and check filename or variable conflicts when reusing a recipe.
- Minimize a folder to pull nearby rows and columns into available space. Expanding restores untouched neighbors and shifts new occupants right or down. Other folders move as units. Automatic shifts preserve view rendering order. Each toggle is a single undo step.

## Version 0.14.2

Dragging is continuous in both modes. Cards snap to the grid on release. Scrollbar changes resize the canvas in place so cards and wires stay attached during the drag.

Use the lightning bolt beside zoom or **Node motion** in the canvas menu to switch between animated and immediate movement. The browser remembers your choice. Motion starts enabled unless the system requests reduced motion.

Add a card, drag it in circles for a few seconds, then release it. Repeat with several selected nodes or a folder. The small FPS indicator estimates how often the editor updates moving nodes. It samples animation callbacks during sustained movement and does not measure GPU presentation. Compare the same graph at the same zoom with motion on and off.

The project format and generated plugin code are unchanged. Try the standalone HTML first to leave your installed IDE untouched. The plugin ZIP uses the same plugin ID as v0.14.0. To roll back an installation, replace the IDE files with the v0.14.0 package and reload.

Extract the thunder-visual-ide folder into your local ThunderPHP plugins directory, or install the ZIP with your plugin manager. Enable the plugin and visit /visual-ide. The IDE runs in the browser and needs no database, package manager or CDN. You can also open index.html locally alongside the assets folder. Use a modern desktop browser.

## Version 0.14.0

- Dragging a library item places it under the pointer on the grid. Click-to-add still looks for space.
- Line numbers appear alongside generated files, code editors, SQL previews and help examples. Copying code leaves out the numbers.
- Add **ZIP Package** on the main canvas and select a trusted ZIP. Leave the folder blank for the plugin root or enter a path such as `vendor/bootstrap`. For example, `css/bootstrap.min.css` then exports as `vendor/bootstrap/css/bootstrap.min.css`. Existing folders in the archive are preserved. No Look connection is needed.
- Use standard UTF-8 ZIPs with stored or Deflate compression, up to 20 MiB compressed, 16 MiB expanded and 1,000 entries. No encrypted archives, links, ZIP64, duplicate files or directory traversal. Empty directories are skipped. Use Save for a JSON backup if browser storage fills up. Compile ZIP preserves files of any type. Run only installs supported static web files from packages. Review all files before installing.
- In controller flow, search for `dd()` or Display Data. Connect a value and the execution wire.
- Existing Model nodes can use **Add missing methods** to get `getAllOrdered()`. Connect Create Pager’s limit and offset directly, or specify the order column and direction too. The default sort is descending by id. Use trusted column names.
- Menus and Buttons each have three theme-aware snippets. Replace sample links and attach actions as needed.

## Version 0.13.2

Loop properties supply the PHP variable names. Enter `users` for the page data, `user` for the item, `key` for its array key and `index` for the one-based position. This produces `$users = get_val('users') ?? [];` and `foreach (is_iterable($users) ? $users : [] as $key => $user):`. Within the row, `@var:user.name@` becomes `<?=esc(get_nested_value($user, 'name'))?>`.

A source such as `team.users` normally uses `$users`. Prefix a source with `$` to read an existing local PHP variable. Fixed-count loops also use the chosen position name. Consecutive loops can reuse names. Nested loops temporarily save and restore overlapping aliases. Choose different aliases when both items must be accessible inside a nested row.

## Version 0.13.1

Generated Views use the ThunderPHP helpers get_val(), get_nested_value() and esc(). Make sure your framework defines them before running compiled projects. No helper definitions are duplicated in the generated files.

- @var:user.name@ generates <?=esc(get_val('user.name'))?>. Values are read from the page data supplied through set_value().
- @var:posts.0.title@ reads the title of the first post. Use a scalar or null at the end of a display path. For a collection, use an Array Loop.
- A loop item named user takes precedence over page data named user. Local item paths use get_nested_value() with the current item. Preview still uses sample rows.
- Form defaults, validation errors and pager keys also support get_val() paths. Validation messages that are arrays still show the first message.

## Version 0.13.0

### Add several nodes

Open the node library with N or from the canvas menu. Click items repeatedly or press Enter in search. The library keeps your search, tab and scroll position. A toast shows what was added. Press Escape or use the close button to return to the graph. Undo removes one addition at a time.

### Use a file from the current Look

1. In Plugin architecture, connect a Look to an Asset with an uploaded file or to a Code Asset.
2. Enter a View assigned to the same Look. Add View Asset and choose the file in Properties.
3. In Custom HTML, type `@include:photo@` and wire the View Asset to the photo slot.

Auto generates an image, stylesheet, script, audio player, video player or download link according to the extension. URL only lets you supply the enclosing markup, for example `<img src="@include:photo@" alt="Staff portrait">`. Download link forces a download link. Preview embeds images, media and CSS locally and leaves scripts disabled.

The selection follows the architecture node when its file is renamed. If a connected selection becomes unavailable, choose a replacement in the current Look. Compiling a connected missing reference reports an error.

### Snippets

Tables includes Invoice items, Team directory and Team row. Wire Team row to an Array Loop with item name user and connect the Loop to the rows slot in Team directory. Accordions includes Workshop FAQ and Expandable record. Both use native details elements. Profile pages includes Staff profile with a photo slot and Creator portfolio with a work slot.

Open examples/Team-Studio.thunder.json and run /team-studio to see the profile, asset, team table and FAQ together.

## Version 0.12.0

### Separate insert and update columns

In Model properties, set Insert columns and Update columns independently. Use commas, new lines or the suggestions from a matching Create Table node. A blank list permits all columns for that operation. Projects with the old single list start with that list copied into both settings.

The compiler uses Thunder's `$fillableInsert` and `$fillableUpdate`. Upsert filters incoming rows with the insert list. For conflicts it limits automatic updates to allowed non-key fields. An explicit update outside the permitted fields or an empty set of eligible updates raises an exception. Raw SQL and independent database objects are outside these model settings.

### Redirect and Refresh

Redirect calls `redirect($url);` followed by `exit;`. Enter a path relative to ROOT, a PHP variable such as `$url`, or connect the URL input. Refresh uses `header("Location: ".current_url());` followed by `exit;`.

### Responsive inputs

Connect Input nodes directly to Form content. In each Input, choose 1 through 12 columns. Each row fits 12 columns and wraps automatically. Desktop starts at 900px, tablet at 600px and phone covers smaller widths. By default tablet follows desktop and phone uses all 12 columns. Use Page preview to switch viewport widths. No Bootstrap installation is needed.

Open examples/Responsive-Studio.thunder.json and enter the signup View. The name inputs use 6 + 6, email and phone use 8 + 4 on desktop, and all four stack on phones. In the Contact model, email is insert-only. The sample validates the form without saving contact records.

## Version 0.11.0

### Model shortcuts

New models include nine editable custom methods. Model Method Call lists custom methods first. Select a model to start with getAll(). Open Help to inspect a method, or open its graph from the model to change its Return expression. Existing projects keep their methods. Use Add missing methods on the model to add any absent defaults without replacing matching names.

| Method | Use |
| --- | --- |
| `getAll()` | Fetch all rows |
| `findById($id)` | Fetch the first matching record |
| `getAllOrdered($orderBy = 'id', $direction = 'DESC', $limit = 20, $offset = 0)` | Fetch a sorted page using a zero-based offset |
| `getLatest($limit = 10)` | Sort by descending id and limit results |
| `getPage($perPage = 15, $page = 1)` | Get the paginator result with rows in data |
| `countAll()` | Count rows |
| `createRecord($fields)` | Insert a field array |
| `updateById($id, $fields)` | Update by id |
| `deleteById($id)` | Delete by id |

These methods assume an id column for lookup, ordering, update and deletion. Adapt the expressions for a different key. Supply validated, permitted fields for insert and update. Deletion is permanent.

### Callback priorities and custom hooks

Controller, Action Hook and Filter Hook have a whole-number Priority property. The default is 10. Lower numbers run earlier among callbacks for the same hook. Connect one or more Routes to restrict registration by route. Unconnected callbacks have no named route restriction. Plugin route scopes still apply.

Add an Action Hook or Filter Hook on the architecture canvas to register a callback. Set the hook name, choose a unique filename, then open its graph. Hook Data Argument reads the supplied value using the callback variable. A filter returns the result of a Return node. A path that reaches the end of the file returns the current callback variable.

Use Run Action Hook and Run Filter Hook in a controller graph to trigger those names. Open examples/Hook-Studio.thunder.json and run /hook-studio to see a title pass through studio_title and studio_ready before it reaches the View.

## Version 0.10.0

### Models

Models inherit 35 Query Builder methods. Existing custom method graphs remain editable. Expand Inherited methods in Model properties to browse the list. In a controller, add Model Method Call and choose the model. The built-in list and custom methods appear separately.

For a filtered list, set the first call to `where` with Args `'active', 1` and result `query`. Connect its result to the model input of a second call set to `get` with result `rows`. A blank model input constructs a new model. Args accepts PHP expressions. Named ports provide common argument forms. Use Args for additional variations. For update and delete, connect a filtered query first. The compiler requires a connected model input for these two built-ins. Check the actual filter before running.

### Looks and forms

Every Look provides --danger, --warning and --success. Existing custom colors take precedence. Field errors use --danger. Input properties show a summary and help button per validation rule, including parameters, examples and the PHP for that rule. Use Validate Form to process the data on the server.

### Migrations

Connect Start to Create Table. Use Add column, choose a preset or set the type, length, nullability, default, unsigned, auto increment and primary key. Click a line to edit it. Advanced SQL accepts one column per line. The visual editor retains unsupported definitions in SQL mode.

Create Table generates createTable() in up() and dropTable() in down(). For a standalone removal, connect Drop Table in the ordered migration graph, enter the table name and select Up or Down. Up runs on application and Down runs on rollback. Dropping removes the table and its contents. A standalone drop has no automatic inverse. Compile generates migration files. Run checks new and edited migration files using Thunder’s migration tracker.

## Version 0.9.1

In a View, open HTML snippets from the Properties of a Custom HTML node or right-click the node. Update node replaces its HTML, CSS and JavaScript. The node retains its name, position, output connections and matching inputs. The browser indicates how many inputs will disconnect. Undo restores the previous node and connections. Use the node library or right-click empty canvas to add a separate copy.

Full screen fills the IDE window with the preview. Use Exit full screen or Escape to return to the same selection. Mobile width is available in either mode.

User cards include Contact portrait, Creator stats and Team badge. Image galleries include Square grid, Featured mosaic and Filmstrip. Preview art is embedded for offline use. Populate the gallery page value with a list of rows containing a url field, or replace the image tokens with your own URLs. Edit alt text and captions in the HTML. For example, use `set_value(['gallery' => [['url' => '/images/one.jpg'], ['url' => '/images/two.jpg']]]);` with additional rows up to the number of images in your layout.

The Route name field follows the plugin ID and active route order until edited. Clear a custom name to restore automatic naming. The compiler checks for duplicate names and uses each name consistently in config.json and the registered hooks.

## Version 0.9.0

### View loops and HTML snippets

Open examples/Loop-Studio.thunder.json and enter the team View. Use Preview to see the example data or Run to visit /loop-studio in ThunderPHP.

Connect Custom HTML to the Loop content port. Send Loop to Page output or to an @include:rows@ slot on another HTML node.

- Fixed count repeats the block a whole number of times. Zero renders nothing. Use `@var:index@` for the position starting at 1.
- For each item reads `users` from `get_val('users')` or `$users` from a local PHP variable. Set the item name to `user` and use `@var:user.name@` or `@var:user.team.title@` inside the block. Keys work with arrays and objects. Use `@var:key@` for the original key. Rename the item, index and key in Properties.
- Nested loops can read an outer item's collection such as `user.contacts`. You can also use dotted page values outside loops. Connected variable nodes override a matching token.
- Optional JSON rows only affect Preview. The preview shows up to 50 items per loop and 500 total loop iterations. Without sample data an unresolved array shows a placeholder row. Generated PHP uses the real collection.

In a View, open HTML snippets from the node library, Properties or the canvas context menu. Search by category or name and toggle mobile width. The isolated preview uses the View's Look colors and skips PHP and scripts. Add to canvas creates an editable copy. Connect it to place it on the page.

Select Custom HTML and choose Save as snippet to store its HTML, CSS and JavaScript in a category in this browser. Connected nodes are excluded. Inserted copies travel with your saved project. Personal categories stay in browser storage.

## Version 0.8.0

### Code colors and method help

The code dock, Files, Inspect editor, code fields and method examples highlight PHP, HTML, JavaScript, CSS, JSON and SQL offline. Highlighting is visual only. Compilation always reads the graph. Tab inserts four spaces while editing a code block and Shift+Tab moves focus back.

Select a Request, Session, Query Builder, Image, Pager or Validator Method card. The description changes with the method dropdown. Choose Help beside it to compare the documented signature, when supplied, with a PHP example and the code for your current node. A call example shows one supported way to use a method and may omit optional parameters. Examples are for reading and are never executed by the help window. Connect an Arguments list to override the Args text.

### Image Lab without Custom PHP

Open examples/Image-Lab-Nodes.thunder.json and run GET /image-lab. This uses the same plugin ID and routes as the previous Image Lab. Running it replaces matching files. Use this example on a local development site with PHP GD and a writable public/uploads folder. Processed uploads persist in a publicly accessible folder. Add access control and storage limits before deploying.

1. **Check Image Upload** accepts a Request Method files result or reads the configured field itself. It checks the HTTP upload status, file size, JPEG or PNG image header and pixel count. Defaults are 8 MB and 16 million pixels. Connect fail to a Page Value Set node using the error output.
2. On pass, connect the checked upload to **Save Resized Image**. Optionally connect Image Processor to control quality and a number to override Max edge. The default limit is 1000 pixels on the longest side. Smaller images keep their dimensions.
3. Save Resized Image stages the original outside the public upload directory, checks the processed output, copies it into the configured uploads subfolder under a random name and cleans up temporary files. Its outputs include URL, filesystem path, original and final dimensions, size and error. Share the URL with the View and keep the filesystem path on the server.

### PHP variable names

Select a node and open **Properties → PHP variables**. The placeholder shows the name the compiler uses by default. Enter a name such as photo or $photo. Clear the field to restore automatic naming. Existing projects keep their original generated names until you edit them.

- Each output has its own field. Rename a pager, limit, offset and page independently. Wired consumers use the updated names. Page keys, field names and port labels stay the same.
- Shared service and raw body names marked **whole graph** apply across one execution graph. Function and method graphs have their own scope. A model or class call can also name its instance. Leave Instance empty to keep the inline constructor.
- Explicit assignments keep their Variable property. A function or method call's Result property names its assignment. Connected result names the separate output used by wires. Giving both the same name avoids an extra assignment.
- Use unique names for generated results. The editor checks PHP identifier syntax and conflicts with known controller variables. Update manually written PHP expressions and variable references yourself. The compiler does not parse those for renames.
- Duplicating a card resets its generated variable overrides to avoid duplicate assignments. Saved projects preserve your overrides.

Open examples/Named-Variables.thunder.json and inspect the check and listing controllers. This is the Form Studio project with renamed outputs and the same plugin ID and routes. Running it can replace an installed Form Studio build.

### Try Form Studio

Open examples/Form-Studio.thunder.json and Run the GET /form-studio route. Submit an empty first name, then try a valid name and email. The POST controller verifies CSRF and validates the connected fields. No database is needed and no submissions are saved. The two pagers demonstrate different templates on the same object, using a sample total of 120 rows.

### Server validation

1. Open a View, create a Form and give it a node name. Connect Input nodes to its content, directly or inside connected layout slots. Connect the form to the page. Free-form HTML is not parsed for validation.
2. In each Input's properties choose Add rule. The first rule fills empty default bindings with old.firstname and errors.firstname for a field named firstname. Renaming the field updates those standard bindings. For a literal containing dots, use =example.com. Existing plain keys still work.
3. Choose from the 23 built-in rules or enter a registered custom rule name. Add one rule per row. Parameters accept lengths, numbers, regular expressions with delimiters, field names, comma-separated lists, or a condition such as account_type,business. Each row has an optional error message. For unique, enter a table or a JSON object such as {"table":"users","column":"email","where":{"deleted":0},"whereNot":{"status":"archived"}}. Update rules support primary_key, ignore_value and ignore_from_data. Use a trusted record ID when excluding a row.
4. In the controller, select Validate Form and pick a form by Look, View and name. Connect an array to data. Request Input with an empty key returns all POST or GET fields. Verify CSRF before processing POST. For file uploads use POST and supply the file data expected by your validator. File controls enable multipart encoding automatically.
5. Use pass and fail for execution. The node also outputs valid, errors, validator and rules. It stores errors and eligible scalar field values under errors and old for this request. Clear either key to disable that binding. File and password fields are excluded. Redirecting starts a new request.
6. For manual control, use Create Validator and Validator Method, or the existing Validate branch node. Create Pager, Pager Method, Image Processor and Image Method provide the corresponding objects and method calls.

### Pagination

Create Pager shares the object under its page key (pager by default for new nodes). Link it to execution or use its output. On a View, connect Display Pager to Page output or a layout slot. Its key accepts a page key or a PHP variable such as $pager. Older Create Pager cards have an empty page key to preserve their behavior.

Attach Pagination Template cards to a Look. Browse six designs in Properties. The first connected template is the default. Pick another on a View or override it per Display Pager. Bootstrap uses the built-in framework renderer. Each custom display clones the pager before applying its renderer so other displays stay independent. The templates compile to looks/<folder>/pagination/ and the associated styles use Look colors in each view's CSS.

A standalone $pager->display(); in Inline PHP or its own PHP block uses the View setting. For arbitrary PHP control flow or another object variable, use Display Pager or set the renderer explicitly.

### Looks and routes

Open examples/Look-Switcher.thunder.json and run /look-demo. Switch **Plugin → Active Look** from main to night and run again. Both versions use welcome.php, with separate palettes and assets. The demo uses a static route without a controller.

- Add a Look for each folder. Names must be unique, including across letter case. Each Look owns its presets and custom colors. Renaming the folder also updates the Plugin and View selections.
- Select **Look** on each View. New views default to main when available. Preview uses that Look's colors. Connect assets to their Look and JavaScript to its View. Compile and Run include every unmuted Look, its manifest, all unmuted views (even unrouted ones), and associated files.
- Wire a Route directly to each Controller and View it uses. The compiler uses each connected filename once, even if you wire several Looks. One wire is enough if every Look has the same relative path. ThunderPHP resolves the active folder with current_look(). Files, Compile ZIP and Run warn about missing route views. Missing files are skipped with is_file(), so a route with no available views can render a blank page. Multiple matching views share one HTML document in connection order. The first provides the title.
- A Controller with no route wires is global. Disconnecting its last route makes it global immediately. Mute it to exclude it. A controller connected only to muted routes stays scoped. Explicit Route Scope limits still apply.
- Files opens the generated source for your selection or its parent graph. For a script shared across Looks, the active copy is preferred when available.
- Older projects move Theme colors into the Look and reconnect controller-linked views directly to the corresponding routes. Review any previously unconnected controllers before running.

Open examples/Shared-Form.thunder.json to try GET and POST on /contact and /enquiry. The two GET routes share a controller, the two POST routes share another, and all four use the same form. The demo does not save submissions.

### Full screen

Press **F** or use the toolbar to enter or leave full screen. When browser full screen is unavailable the canvas fills the window. Your previous code panel layout returns when you leave.

Right-click the canvas and choose **Node library** to add a node near that point. **N** opens the same searchable library at the centre of the viewport. Press Enter in search to insert the first match.

Click a node to see Properties. Drag the header to move the panel. Close it with × to keep your selection, then press **P** or choose **Properties** in the right-click menu to reopen it. The menu also includes undo, redo, fit, code, generated files, folder actions, Save, Open, Run and Compile ZIP.

### Try Controller Lab

Save your current draft first. Open Controller-Lab.thunder.json and double-click **Choose a greeting**. Use Fit graph if needed. Follow Start to the decision, then follow the blue wires to see which values determine the result. Inspect Files → controllers/greeting.php. With the installed editor, Run opens /flow-lab. The Friendly and Formal links reload the page with different GET values. The example needs no migration.

### Card titles and colors

The large title uses a meaningful property until you set **Node name**. This display label is stored in the project independently of PHP names and filenames. Clear it to restore the automatic title. Rename visual folders using their Name property. The smaller label always identifies the type. Open and the old visible file chooser used the same input. Open is now the only visible control.

Theme colors include primary, background, surface, text, secondary, accent and border. Use Add color to define your own variable, for example highlight. Use var(--highlight) in CSS. Existing projects receive the three new defaults. Changing preset keeps user-defined colors. Removing a custom color does not rewrite any references to it.

### Controller connections

- **Gold** carries execution. Connect next from Start to flow. Each execution output accepts one destination. Click a wire to remove it. Reconnecting replaces the existing destination.
- **Blue** carries values. Click a named bottom output, then a named top input. A result can supply several inputs. Value-only nodes are evaluated when consumed. Connect flow on a method, file or pager node to specify exactly when it runs. Use that result later on the same execution path.
- **If / Else** has true and false outputs. **CSRF Verify** and **Validate** have pass and fail. Use the green After If or After branch output for the common continuation. Return, Exit, Refresh, Redirect and JSON Response end that path. No merge node is needed. Values assigned only within one branch should be consumed in that branch. For a value you need after the decision, set the same variable on both paths and read it after next.
- **Controller → Hook variable** changes the callback argument, which Hook Data Argument reads. Hook data is scoped to controller callbacks. PHP inside reusable methods and functions should use their own parameters.
- Structured nodes show generated PHP through Inspect. Edit the fields in Properties. Use Custom PHP for free-form statements. Set Variable and Echo accept PHP expressions without a terminating semicolon. Use String when you want literal text. Escape any untrusted data before printing.
- The compiler checks flow versus value ports, missing required inputs, and cycles. The value ports carry PHP values. Match runtime types when wiring services, arrays, strings, objects and numbers. An unconnected node can be kept on the canvas as a draft.

### Common patterns

- **Arrays and Arguments** use Count to configure ordered inputs, up to 64. Array keys are comma separated with blank slots for numeric indexes. Example keys are name,email,role. Use Array Column for lists of arrays or objects, including nested paths like contact.email. Array Push returns the updated copy. Assign Variable saves it to a named variable. Merge Arrays applies PHP array_merge in port order.
- **Calls** accept individual parameter sockets based on the definition or an Arguments array. Supply positional arguments in order and omit only trailing optional parameters. The Args field accepts raw comma-separated PHP expressions when no argument wire is used. Recheck call sites after editing a signature. A port is removed when its parameter is removed. Helper Call offers common framework helpers.
- **Services** for Request, Session and Query Builder are shared per execution graph. The request input sources post and get read their respective methods. input aliases post, while all reads the combined request. Blank keys read the complete source. Configure the fallback as a PHP expression. Connect Query Builder Service to Query Builder Method, select table and enter a quoted table name, then chain where and get using the result ports. Use a fixed table name and bound values.
- **Forms** can connect Request Input using post and a blank key to both CSRF Verify and Validate. Connect pass to Validate. Enter a PHP rules array or connect one. Route the errors output to a Page Value Set on fail. A JSON Response sets the configured HTTP status and exits. For mixed HTML and JSON routes the framework still expects an active View for each route in the architecture.
- **Files and raw input** provide named outputs. Test success to distinguish false from zero bytes or an empty file. Use trusted file paths and URLs. Run executes the generated application with the PHP process permissions.
- **Charts** require an array of labels and one Chart Dataset or an array of datasets. Chart Builder stores a Chart.js configuration using set_value. Supply Chart.js as an asset and instantiate it in a trusted View using your stored key. The editor does not bundle Chart.js.
- **Pagination** uses Create Pager with a total row count, limit and extras. Use limit, offset and page outputs for queries and connect the pager output to Display Pager or Pager Method. Display Pager prints immediately.
- **Image Processor** sets compression, quality and upscaling. Connect its image output to Image Method. Supply the arguments required by the selected method. For methods returning a success flag, use the original processor for further operations.

## Run locally

Install this version in the same ThunderPHP project you want to run against. Open the framework URL ending in /visual-ide with localhost, 127.0.0.1 or [::1]. Run needs a direct loopback connection, a PHP session and write access to the plugins directory. The standalone HTML version provides editing and ZIP export only.

1. Select an active Route to target it. If you select anything else, Run uses the first active route in project order. If there are none, Run installs the plugin skeleton and opens /home. An active route must have an active View.
2. Click Run. Review the destination and file list. Fill any path parameters. A POST route will receive an empty POST request, which can trigger application logic. For forms, usually run the GET page first.
3. Confirm with Write files & run. The IDE opens or reuses the test tab. It navigates after installation and any migration checks succeed. Allow popups for the local site. If the browser blocks the tab, the IDE cancels the write.

**Matching files in plugins/<plugin-id>/ are overwritten.** Pick a unique ID unless you intend to replace files in an existing plugin. Other files remain, including obsolete outputs from renamed nodes. The IDE cannot overwrite itself. Save your project JSON separately. Only run trusted code. A broken plugin can affect the entire development site. Back up existing plugins before experimenting.

The dark workspace is independent of Look colors. The generated page and its preview still use your project colors.

## Try the example

1. Start with Hello Thunder. Choose Files and inspect config.json and plugin.php.
2. Double-click Controller. Select Set value, change the message and watch its PHP update. Use the code button to turn that step into a custom PHP block. Enter statements without PHP tags.
3. Click Plugin architecture, then open View. The heading supplies @include:header@ and the variable reads the controller's message. Select Custom HTML and click Preview page to inspect the static layout. The preview substitutes placeholders for variables and disables scripts, PHP and external assets.
4. Open JavaScript to edit the click handler for the Say hello button.
5. Save a .thunder.json project, then Compile ZIP. Install the generated hello-thunder folder in a local ThunderPHP site and visit /hello. Choose a distinct plugin ID and path if either is already in use.

## Working with graphs

- Drag a library item onto the canvas or click it. Drag cards to reposition. Click a bottom output, then a top input. Click the wire to remove it. Escape cancels selection. The zoom controls include Fit graph.
- A Plugin node holds configuration. Choose the active Look on the Plugin. View filenames may repeat across Looks. The Page with logic combo creates a branch automatically included in the project.
- Each route uses a named hook. The first release supports GET and POST with a static first segment and optional later placeholders, for example /posts/{slug}. Avoid overlapping patterns. Controller and script flows run from Start, one step at a time. Mute skips steps. Muting a route excludes its named hooks.
- Views compile upstream from Page output. Connect several elements to content on forms or pages. Higher nodes come first, then left to right. Custom HTML accepts @include:header@ for content, @php:calc@ for Inline PHP and @var:message@ for a Variable. Names start with a letter or underscore. Unconnected variables read the matching get_val path. Other empty ports produce empty strings. Editing away a port drops its wires. Use the modal to apply larger edits in one step. Identical CSS and JS snippets are emitted once per page.
- Input defaults read get_val by field name, falling back to the default value. Set the error key in your controller for validation messages. POST forms include csrf(). Implement verification, permissions, validation and submission handling in your controller before writing data. The query node is for fixed SQL. Use parameterized queries in custom PHP for user input.
- Ctrl/Cmd+C, V, D, Z, Y and S copy, paste, duplicate, undo, redo and save. Delete removes an editable node. Copying an architecture node includes its child graph. The star saves a reusable node in My recipes for the current mode.
- The code dock shows generated files for active architecture nodes and snippets inside graphs. The architecture editor edits node JSON. Start and Page output are protected. Files shows the complete generated source, read-only. Plugin-wide nodes apply automatically. Mute any you want to exclude.

## Storage and limits

One browser draft is autosaved per origin and path. Save downloads the editable project. Open replaces the draft. Save before changing projects or switching browsers. Browser recipes and panel preferences stay local. Compile ZIP generates a fresh plugin entirely in memory. It never reads back exported source or writes to server folders. Review code before installing a generated plugin, especially from shared projects. Use a private development environment. The editor has no login screen. Keep it off public servers.

The editor supports Tab indentation. The static preview does not execute PHP or JavaScript. Run uses the PHP tokenizer when available before writing files. Check your application with real inputs before deploying it.

## Changes in 0.3.2

- Right-click a node or selection and choose **Add to folder**. Pick a folder from this canvas, including minimized folders, or create a new one. Folder counts appear next to the names. Moving cards keeps their connections. Undo restores previous membership.
- The three-dot button beside zoom opens the same actions without right-clicking. The editor intercepts ordinary secondary clicks on the canvas and leaves text fields alone.
- The code dock slides over the canvas in both directions. Press Escape to restore the dock while keeping your selection. The animation respects reduced-motion settings.

## Changes in 0.3.1

The Plugin node now holds metadata only. The IDE removes old Plugin wires when opening a project. Previously disconnected plugin-wide nodes now participate unless muted. Check unused routes and duplicate looks before building. The canvas uses a custom right-click menu. Text fields and code editors retain browser menus.

The expand button in the code panel fills the centre column and leaves the side panels accessible. Use minus to restore the panel. Escape also returns to the canvas.

### Selecting and organising cards

- Drag across empty canvas space to draw a selection. Shift-click or Ctrl/Cmd-click to toggle individual cards. Ctrl/Cmd+A selects all visible cards. Drag any selected card to move the set.
- Right-click the canvas and choose **Group as folder**, or use Ctrl/Cmd+G. Rename the folder in Properties. Click Minimize or double-click the header to hide all member cards and all wires touching them. Expand restores the original connections.
- To populate an empty Visual Folder from the library, select cards and use **Move to folder** in Properties. Each card belongs to at most one folder. Folder nesting is unavailable. Drag a folder to move its contents. Ungroup keeps all member nodes and their connections.
- Folders are editor metadata. Folding and unfolding do not change execution or output. In a view, moving elements above or below other elements still changes their render order.

### Architecture nodes

Place **All Permissions**, **Route Scope**, **Class Definition**, **Function Definition**, **Model** and **Migration File** on the main canvas. They apply automatically, including inside minimized folders. Connect **Asset** and **Code Asset** to the Look output. Visual Folders need no connection.

- **All Permissions** exports objects containing name, slug, group and description. Use Add permission to create a row. The suggested slug is editable. Identical entries merge across active catalogs. Conflicting entries with the same slug stop compilation. Has Permission offers catalog slugs and also accepts external slugs. Older lists are converted automatically with blank groups and descriptions.
- **Route Scope** adds top-level prefixes to routes.on or routes.off. With a global controller and no explicit on list, the compiler leaves on empty so other pages can also load the plugin. Check for conflicting inclusions and exclusions before running.
- **Class Definition** and **Model** have a Methods list in Properties. Add a method, enter a name and optional PHP parameters, and choose Edit graph. Double-clicking the definition opens its first method. Connect steps from Start. Use Return with an expression such as $this->table. Models extend the framework's Model class and specify a table.
- **Function Definition** has its own execution graph. The plugin ID determines the shared PHP namespace. Connect a Function Call, Class Method Call or Model Method Call in a PHP graph and select an active definition and method. Enter arguments as PHP expressions without enclosing parentheses. Results are stored in a local variable unless the result field is blank. Method calls create a new instance without constructor arguments.
- **Migration File** uses a timestamp and descriptive slug. Open the node and connect Create Table or Migration Step cards in order from Start. Give each custom step PHP for both directions. The compiler emits up() in graph order and down() in reverse. Review migration files before applying them separately with the Thunder CLI.
- **Asset** embeds an uploaded file into the project. Common image, audio, video, font, document, text, CSS, JS and archive formats are supported. Use .bin for other binary data. Large uploads may exceed browser storage or server POST limits. Save a project JSON copy.
- **Code Asset** provides editable CSS or JavaScript. Each asset writes to looks/<look>/assets/. Use the reference shown in Properties inside a link, script or image in Custom HTML. Assets are included in the output folder and are loaded only where referenced.

### Workshop example

Save your current project before opening Studio-Workshop.thunder.json. Choose Fit graph to see all four columns. The PHP & database folder contains a model with two methods, a class, a function and a migration. Open the controller to trace the calls, then inspect Files. The /workshop page uses a model method that needs no new table. No migration is applied by the editor.
