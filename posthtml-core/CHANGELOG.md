# Changelog

## v1.2.0

- Adds support for `(tree, callback)` plugins, using the same `plugin.length === 2` check as posthtml.

## v1.1.0

- Lowers the minimum Node version from 22.15 to 18.
- Widens the peer dependency ranges to `htmlparser2` 10, 11 and 12, and `parse5` 8.0.0+.

## v1.0.0

First release, forked from `@11ty/posthtml@1.1.0`.

- `posthtml({ parser, plugins })` replaces `posthtml(plugins)`, and throws without a `parser`: `"htmlparser2"`, `"parse5"` or a function.
- Adds `adapter: "htmlparser2"` or `adapter: "parse5"` to use your own copy of either library as `parser`.
- Removes the built-in parser, the `parse` export and the `htmlparser2` dependency.
