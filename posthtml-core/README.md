# @11ty/posthtml-core

A zero-dependency, ESM-only fork of [`@11ty/posthtml`](../posthtml/) that requires you to bring your own parser.

```js
import posthtml, { render, walk, match } from "@11ty/posthtml-core";

let { html, tree, messages } = await posthtml({ parser: "htmlparser2", plugins: [myPlugin] })
	.use((tree) => tree.match({ tag: "img" }, (node) => node))
	.process(input, { closingSingleTag: "closeAs" });
```

## Parsers

Install `htmlparser2` or `parse5` yourself and pass its name as `parser`, or pass your own function.

### `"htmlparser2"`

Same output and parser options as `@11ty/posthtml` with `htmlparser2@12`. Versions 10 and 11 also work, but version 10 parses some HTML differently (e.g. `<h1><h2>` stays nested).

### `"parse5"`

- Output is normalized to the HTML spec: implied elements are added, names are lowercased and entities are re-encoded.
- Input that does not start with a doctype, `<html>`, `<head>` or `<body>` is parsed as a fragment.
- `recognizeNoValueAttribute` is the only supported parser option.

### Use your own copy

Pass the imported module as `parser` and its name as `adapter`.

```js
import * as parse5 from "parse5";

posthtml({ parser: parse5, adapter: "parse5" });
```

### Custom parsers

`parser(html, options)` is a synchronous function that returns an array of [posthtml nodes](https://github.com/posthtml/posthtml-parser#posthtml-ast-format), used for `process()` and `tree.parser`.

- Text and attribute values must stay HTML-encoded, as the renderer does not escape them (except `"` in attribute values).
- `options` are the `process()` options, or whatever a plugin passes to `tree.parser`.

## Compatibility

Everything else works the same as [`@11ty/posthtml`](../posthtml/), plus support for posthtml’s `(tree, callback)` plugins.

Requires Node 18 or newer (`require()` needs Node 20.19+ or 22.12+). On Node 18, use `htmlparser2@10` or `parse5@8.0.0`, as newer versions require Node 20.19+ (directly or through `entities`).
