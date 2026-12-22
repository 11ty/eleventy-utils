# @11ty/posthtml-match-selector

> [!NOTE]
> This moved into [`@11ty/posthtml`](https://github.com/11ty/eleventy-utils/tree/main/posthtml) core as `tree.matchSelector(selector, callback)` (v1.1.0 or newer), so you only need this package with upstream `posthtml`.

A zero-dependency drop-in for the default export of `posthtml-match-helper`, turning CSS selectors into posthtml `tree.match` matchers.

```js
const matchSelector = require("@11ty/posthtml-match-selector");
// or: import matchSelector from "@11ty/posthtml-match-selector";

tree.match(matchSelector("style,link[rel=\"stylesheet\"]"), node => node);
```

- Supports tag, `#id`, compound `.class`, `[attr]`, `[attr=value]` (quotes optional), `~= |= ^= $= *=` and `!=` (value does not contain).
- Operators and classes match with string comparisons, not RegExps built from selector values, so `[data-x=a.b]` does not match `aXb` and class order does not matter.
- These matchers subclass `RegExp` with a custom `test()` because posthtml only accepts strings, booleans and `instanceof RegExp`.
- `*`, combinators, pseudo-classes and other unsupported syntax throw an `Error`.
- Use `matchSelector(selector, { throwOnInvalid: false })` to match nothing instead of throwing; valid selectors in a comma-separated list still match.
- Use `matchSelector(selector, { emptyMatchesAll: true })` for empty selectors (`""`, `a,` and `,a`) to match every element, same as `posthtml-match-helper` v2.
- Use `matchSelector(selector, { allowUnescapedNames: true })` to allow the unescaped characters that `posthtml-match-helper` v2 accepts in tag, class and id names (`svg:path`, `.md:w-1/2`, `.w-50%`, `#fn:1`); `a:hover` is then a tag name and does not throw.

Requires Node 18 or newer.
