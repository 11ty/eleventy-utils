# Changelog

## v1.0.0

First release, forked from `@11ty/posthtml@1.1.0`.

- `posthtml({ parser, plugins })` replaces `posthtml(plugins)`, and throws without a `parser`: `"htmlparser2"`, `"parse5"` or a function.
- Adds `adapter: "htmlparser2"` or `adapter: "parse5"` to use your own copy of either library as `parser`.
- Removes the built-in parser, the `parse` export and the `htmlparser2` dependency.
