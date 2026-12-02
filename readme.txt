=== CoderEmbassy AWAC — Accessibility for WooCommerce ===
Contributors: codersaleh
Tags: woocommerce, accessibility, wcag, audit, a11y
Requires at least: 6.5
Tested up to: 7.1
Requires PHP: 7.4
Stable tag: 1.0.3
Requires Plugins: woocommerce
WC requires at least: 8.3
WC tested up to: 10.9
License: GPLv2 or later
License URI: https://www.gnu.org/licenses/gpl-2.0.html

Find accessibility problems in your WooCommerce store. Local scans, saved evidence and manual checks. No overlay, no data sent out.



== Description ==

**AWAC helps you find and track accessibility barriers in your WooCommerce store, so you can fix them.**

It scans your shop, product, cart and checkout journeys on your own server, shows you exactly what it found and where, and gives you a checklist for the things a scanner cannot judge. Everything stays on your site.

**Be clear about what it is.** AWAC reports what it observed and what it could not check. It does not claim your store is legally compliant, fully conformant or "WCAG certified", and it does not give you a compliance score. Automated checks only cover part of WCAG; a person who understands accessibility still needs to review your store.

**No overlay.** AWAC does not add an accessibility widget or overlay to your storefront.

🌐[Demo](#)| 📄[Documentation](https://plugin.coderembassy.com/docs/awac-pro) 🚀 |[Get Pro Version](https://plugin.coderembassy.com/plugins/awac-pro)

https://www.youtube.com/watch?v=aCS0jox9mhY

= Free Version =

* **Audit your WooCommerce journeys.** Same-site scans of an initial set of pages in your store.
* **Local checks.** The axe-core engine plus WooCommerce-aware rules, run on your own server.
* **Issues.** A list of problems with the evidence behind each one, so you can see what to fix.
* **Manual checks.** Human review checklists for what automated tools cannot judge.
* **Reports.** Printable, readable reports of your findings.
* **History.** Redacted excerpts, lifecycle history, dismissal notes and retention controls.
* **Accessible admin.** Keyboard navigation, focus management, dark mode and semantic reports.
* **Safe by design.** A safe-mode boundary for remediation features. Scan links are short-lived and same-site.


= Pro =

* **Targeted Fixes** - Preview a dry-run, approve it, apply it, and revert one fix or all fixes for an issue. Unknown or unsupported markup fails closed instead of guessing.
* **Alt Review** - A local queue of product gallery images. Write reviewed alt text, mark an image decorative, or reuse text from another image. Nothing is auto-generated and every change can be undone.
* **State Checks** - Review evidence for five WooCommerce interaction contracts, including cart announcements, mini-cart focus and checkout errors. Missing evidence is never shown as a pass.
* **Change Watch** - Eligible content changes queue same-origin re-scans. An administrator starts each scan, so nothing runs unattended. Critical findings can trigger an email alert.
* **Evidence Exports** - Download findings, human reviews and fix history as JSON or CSV, grouped by EN 301 549 where it applies. The printable semantic report stays in the free plugin.
* **Local-first by Design** - Scan content and findings stay in your WordPress database. Safe Mode keeps remediation inert whenever you need it to be.


= Privacy =

AWAC does not send scanned page content or accessibility findings to CoderEmbassy or to any scanning service.

Scan evidence is stored locally for the retention period you set. AWAC checks daily through WordPress cron and deletes expired scan runs, pages, occurrences and issue evidence that is no longer attached to a retained occurrence. Cleanup runs when WordPress cron is triggered by site traffic. Reversible remediation history is kept because its recorded "before" state may still be needed to undo a change. Uninstalling keeps your evidence unless you explicitly enable permanent removal in `wp-config.php`.

== Installation ==

1. Install and activate WooCommerce.
2. Upload the plugin to `/wp-content/plugins/`, or install it from **Plugins → Add New**.
3. Activate **CoderEmbassy AWAC**.
4. Open **WooCommerce → AWAC**, review **Settings**, then start with an **Audit**.

== Frequently Asked Questions ==

= Does AWAC make my store compliant? =

No. AWAC helps you identify and track accessibility barriers. Automated checks cover only part of WCAG, and a human evaluation is required.

= Does AWAC use an overlay? =

No. AWAC does not add an accessibility overlay or widget. Any remediation is targeted, reversible and subject to the plugin's safety controls.

= Does scanning place orders or contact payment gateways? =

No. The scan runner uses isolated session handling. It does not submit a real order and does not capture payment-iframe content.

= Does AWAC send my pages or results to an outside service? =

No. Scanning and storage happen on your own site. Nothing is sent to CoderEmbassy or to a scanning service.

= Where are the results kept, and for how long? =

In your own WordPress database, for the retention period you choose in Settings. Expired scan evidence is deleted daily through WordPress cron. Uninstalling keeps the evidence unless you enable permanent removal in `wp-config.php`.

= Do I need WooCommerce? =

Yes. AWAC is built for WooCommerce shopping journeys and requires WooCommerce to be active.

== Screenshots ==

1. The dashboard: open barriers, affected pages and recent scan runs, with a reminder that automated findings are only part of an accessibility review.
2. Audit: pick a page from your store's shopping flow (home, shop, cart, checkout, product pages) and run a private guest scan.
3. Issues: each finding with its rule, impact and page, and the redacted evidence behind it.
4. Manual Checks: guided human-review checks such as keyboard-only checkout and focus order.
5. Accessibility progress report: a printable, evidence-based summary of findings.
6. Settings: how long scan data is kept and the default audit viewport.
7. The same admin in dark mode.

== Changelog ==

= 1.0.3 =
* Clearer wording on the Audit screen.
* Fixed: evidence for WooCommerce variation findings now shows as readable code instead of escaped text.
* Fixed: the Dashboard counts now refresh after a scan without reloading the page.

= 1.0.2 =
* Adjusted ARIA attributes in the admin screens.

= 1.0.1 =
* Preserves reversible remediation history when expired scan evidence is removed.

= 1.0.0 =
* Initial release.
* Enforces the configured scan-evidence retention period with daily local cleanup.
