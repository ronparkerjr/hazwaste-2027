# HazWaste Solutions, combined site (preview)

Static site: Mock 1's look with Mock 2's quote flow. Every page is `noindex, nofollow`.

- `style.css`, `inner.css`: page layouts. `bold.css`: the look, loaded last.
- `quote.js`: reading typed items, the truck, the quote form. `page.js`: everything shared.
- `config.js`: the address quote requests are sent to. **Empty for now, so nothing is sent** and the form says so.

The quote form sends one multipart POST: contact and location fields, `item_N_quantity`, `item_N_container`,
`item_N_contents` for each item, `sds_sheet_N` and `photo_N` for each file. Any 2xx reply counts as delivered.
