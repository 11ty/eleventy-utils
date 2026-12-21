<p align="center"><img src="https://www.11ty.dev/img/logo-github.png" alt="eleventy Logo"></p>

# 11ty Ecosystem Utilities

- [`@11ty/eleventy-utils` in `utils/`](./utils/)
- [`@11ty/lodash-custom` in `lodash-custom/`](./lodash-custom/) (only used by core)
- [`@11ty/node-version-check` in `node-version-check/`](./node-version-check/)
- [`@11ty/dependency-tree` in `parse-deps/`](./parse-deps/)
  - Features from both [`@11ty/dependency-tree-esm`](https://www.npmjs.com/package/@11ty/dependency-tree-esm) and [`@11ty/dependency-tree-typescript`](https://www.npmjs.com/package/@11ty/dependency-tree-typescript) are now available in `@11ty/dependency-tree` v5.0.0+.
- [`@11ty/chokidar-with-glob-support` in `chokidar-with-glob-support/`](./chokidar-with-glob-support/)
- [`@11ty/posthtml-core` in `posthtml-core/`](./posthtml-core/)
- [`@11ty/posthtml-urls` in `posthtml-urls/`](./posthtml-urls/)

## Secondary

- [`@11ty/posthtml` in `posthtml/`](./posthtml/) (`@11ty/posthtml-core` preferred)
- [`@11ty/posthtml-match-selector` in `posthtml-match-selector/`](./posthtml-match-selector/) (now bundled with `@11ty/posthtml` and `@11ty/posthtml-core`)


## Tests

```
npm run test
```

- We use the native NodeJS [test runner](https://nodejs.org/api/test.html#test-runner) and ([assertions](https://nodejs.org/api/assert.html#assert))
