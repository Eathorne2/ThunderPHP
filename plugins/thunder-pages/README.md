# Thunder Pages 1.2.1

Build static pages at a single URL segment such as `/about-us`. Publish trusted HTML, CSS and JavaScript, manage reusable sections and share named colors across pages.

## Installation

1. Use the ThunderPHP release with lazy callbacks and route aliases. Activate Thunder Admin 1.5.1 or newer and an authentication provider. Install GD for image processing. The migration targets MySQL or MariaDB.
2. Copy the `plugins/thunder-pages` directory into the project's `plugins` directory. Keep the ID and folder name. Back up existing code and data before updating.
3. From the application root, run the following commands.

```sh
php thunder validate
php thunder migrate thunder-pages
```

4. Allow PHP to create and write `uploads/thunder-pages/images`, `uploads/thunder-pages/used` and `uploads/thunder-pages/css`. Serve these as public static files only. Disable executable scripts and directory indexes there. Configure PHP post_max_size above upload_max_filesize, for example 12M and 8M respectively.
5. Sign in as an administrator. For another trusted developer, grant `view-admin-area` and `pages.manage`. Open **Pages** in Thunder Admin, by default at `/admin/pages`. Confirm the link is hidden for accounts without page management permission.

**Publishing code is a privileged operation.** Anyone with this permission can publish scripts with the site's origin, including scripts affecting signed-in visitors. Only grant it to people you would trust to deploy site code. Review pasted HTML and JS. Use a separate public origin or remove executable content before offering this to untrusted authors. The editor's isolation does not sanitize the published document.

## Upgrade from 1.0 or 1.1

Back up the database and uploads together. Replace the plugin directory, allow PHP to create the **used** folder under uploads/thunder-pages, and reload the admin page. No schema changes or framework updates are needed.

## Editing and images

- In Design, double-click a text run to change it. Click away or press Enter to commit. Escape cancels the edit. Inline editing preserves neighbouring markup. Use the code editor for structural changes.
- Use **Duplicate** and **Delete** in Element properties to change only the selected item. Select **Parent** first to target the whole card or row. Check custom selectors and scripts after cloning IDs. Undo and redo are available until saving. Linked sections stay locked.
- Filter the page block list or search the 70 built-in blocks by name, category and text. Combine search with a category. Update sample links, prices, forms and contact details before publishing. Search and signup examples need your own destination or service.
- In **Images**, preview a picture full screen and press Escape to close. Save a design before deleting an original. A draft, page, section or stylesheet referencing a local gallery URL gets an internal copy on save. Copies are shared by filename. Deleting an original upgrades remaining 1.0 references first. Reload any older open editors if their revision changed.
- Removing the final saved reference and saving, or deleting the final owning record, removes the internal copy. The gallery original stays until explicitly deleted. Both locations are public. Use gallery URLs for persistent links outside Pages. Gallery deletion cannot preserve external links, dynamic URL construction or unsaved work in another tab. Only literal local asset references are managed. Back up both folders.

## First page

Choose **New page**. Enter a title and a lowercase slug, then choose Fieldwork or Blank canvas. The sample studio, numbers and testimonial are fictional. Replace them before publishing.

- Select **Add block**, choose a category and click a block to preview it. Double-click or choose **Add block** to place it after the selected block. Use the arrows to move it. Duplicate and remove act on the selected block.
- Click an element on the canvas. Edit direct text, classes, IDs, titles, colors, alignment, size and spacing. Use **Parent** to select a containing element. Anchors expose their URL and new-tab option. Images expose source, alternative text and dimensions.
- Choose **View code** for the selected block or **Custom HTML** for a new one. Enter a body fragment, plain CSS and plain JS in their respective tabs. The block script runs in its own function after the markup. Use unique IDs when duplicating blocks. No PHP or shortcode execution is supported.
- In design mode scripts are paused. **Preview** runs inline scripts in a separate sandbox without same-origin access. External stylesheets, external scripts, form submissions and JS network requests are restricted there. Test dependencies separately on staging. Desktop, tablet and mobile buttons change the canvas's maximum width.
- **Save draft** keeps a new page private. **Publish** makes it live. Saving a published page updates the public page immediately. **Unpublish** returns it to draft. Use Duplicate to prepare changes privately. There is no automatic redirect from an old slug. Undo and redo apply to unsaved changes only. Reloading discards unsaved edits.

## Shared content

Create a header, footer or other group of blocks under **Sections**. Choose **Link section** while building a page. The page saves a reference. You can move, duplicate or detach that instance, but only the original section can be edited. Saving it updates all linked pages. Sections cannot contain other sections. Remove references before deleting sections or styles.

Create named stylesheets under **Shared CSS**. In the **Page** or **Section** inspector, check the stylesheets you want and add any local rules. Select **Settings** for global CSS, upload size and the color palette. For example:

```css
.notice {
    background: var(--accent);
    color: var(--ink);
}
```

Built-in names include ink, paper, accent, brand, muted, surface, white and warm. Add custom names such as ocean-blue. Use CSS variables to let a palette change update multiple designs at once.

The public renderer combines variables, base CSS, global CSS, shared styles, block styles, section overrides and page CSS. It removes repeated identical CSS fragments after normalizing line endings and trimming surrounding whitespace. It does not merge individual rules from different fragments or rewrite selectors. Block classes are global to the document. Use root-relative or absolute paths in CSS because the stylesheet lives under uploads.

A content hash names the generated CSS file. Changed CSS gets a fresh URL without a rebuild step. If the cache is unwritable, CSS is included inline. You can clear the generated CSS directory during maintenance. Keep the images directory. Images are public even when used on drafts, and deleting a page leaves its uploads intact. Back up the thunder_pages table and the uploads directory together. Uploaded image URLs use the configured site root. Review URLs when moving domains.

## Using Pages for the homepage

Disable the Home Page plugin and publish a page with the slug `home`. Thunder Pages serves that page at both the site root and `/home`. The default canonical URL is the site root. A custom canonical still takes precedence. If an active plugin claims either address, its route takes priority. The saved page stays in the database and can resume when the other plugin is disabled.

## Routing and integration

- This Foundation plugin uses `routes.on: ["all"]`. Its admin link comes from a lazy `admin_before_links` filter. The two management endpoints use `/@thunder-admin.admin/@base` and `/@thunder-admin.admin/@base/@base.api`. Rename the admin prefix in Thunder Admin and the Pages segment in Thunder Pages.
- The public handler waits for `before_404_redirect`. It accepts only unmatched GET and HEAD requests at a single segment. Ordinary views, named plugin routes, assets and unmatched nested paths keep the framework's normal handling. A plugin that unconditionally registers a view can prevent fall-through even when it outputs nothing.
- Slugs accept lowercase ASCII letters, numbers and single hyphens. The plugin checks active base aliases, literal route prefixes, global loading entries and real filesystem paths. It conservatively reserves named aliases even if they appear only in deeper routes. If a later plugin takes a path, its route wins. Rename the affected page.
- The optional developer function `route_base_urls()` returns a flat array of unique configured segments from eligible plugins. It reads the in-memory registry. The plugin falls back to the same registry on the existing alias release. Literal route prefixes are checked separately. You can merge the helper below into `app/core/functions.php` if your framework file has local changes.

```php
/** Unique base segments exported by eligible plugins, including named bases. */
function route_base_urls(): array
{
    $segments = [];
    foreach (APP('route_bases') ?? [] as $bases) {
        foreach ($bases as $value) $segments[] = $value;
    }
    return array_values(array_unique($segments));
}

```

## Deployment checks

Verify draft privacy, login permissions, CSRF handling, custom code and redirects on staging. The plugin uses revision checks for conflicting saves and one-use session tokens. After a session expires, preserve unsaved code before reloading. Current limits include 100 blocks per design, 1.5 MB serialized design data and 48 named colors. Uploads support JPEG, PNG and WebP with GD support, up to 8 MB and 16 megapixels. The default 1000 px cap is the longest edge, with no enlargement. Settings affect new uploads only.

This version serves standalone HTML documents. Dynamic blocks, version history, automatic URL redirects and scheduling are outside this release. Rolling back the migration drops all page, section, shared CSS and settings records.

## Page SEO

Open a page and select **SEO** beside Element and Page. Use **Save draft** or **Publish** as usual. On a published page, **Save changes** updates metadata immediately.

- The SEO title defaults to the page title. A custom title leaves the page list name and visible headings alone.
- Write a short, specific meta description. The live search preview is illustrative. Actual snippets may differ. Blank descriptions omit the description tags.
- Leave the canonical URL empty to follow your slug. If another URL is the preferred version of this content, enter its complete HTTP or HTTPS URL. Duplicating a page clears the override.
- **Request no indexing** adds a robots meta tag with noindex, follow. Use drafts for unpublished work. A public page with noindex can still be opened by anyone with its URL.
- Choose a gallery image and describe it for social previews. Open Graph and X cards use your SEO title and description. Uploaded images follow the same saved-copy rules as page content.

The plugin writes these tags into the public HTML head. Check the page source after publishing and confirm that the configured site URL points to your public domain.
