import { render, QUOTE_STYLE } from "./src/render.js";
import { walk, match, matchSelector } from "./src/api.js";
import { isAdapterName, loadParser } from "./src/adapters.js";

export { render, walk, match, QUOTE_STYLE };

// `this`-based so plugins can borrow them, e.g. `tree.match.call(node, …)`.
const TREE_METHODS = {
	walk(cb) {
		return walk(this, cb);
	},
	match(expression, cb) {
		return match(this, expression, cb);
	},
	matchSelector(selector, cb) {
		return matchSelector(this, selector, cb);
	},
};

function attachApi(tree, api) {
	if (tree && typeof tree === "object") {
		for (let [name, value] of Object.entries(api)) {
			Object.defineProperty(tree, name, { value, writable: true, configurable: true });
		}
	}
}

function runPlugin(plugin, tree) {
	// Same check as posthtml: two declared parameters means `(tree, callback)`, and the return value is ignored.
	if (plugin.length === 2) {
		return new Promise((resolve, reject) => {
			plugin(tree, (error, result) => (error ? reject(error) : resolve(result)));
		});
	}
	return plugin(tree);
}

class PostHTML {
	constructor({ parser, adapter, plugins = [] } = {}) {
		if (adapter !== undefined) {
			if (!isAdapterName(adapter)) {
				throw new Error('@11ty/posthtml-core `adapter` must be "htmlparser2" or "parse5".');
			}
			if (typeof parser !== "object" || parser === null) {
				throw new Error(`@11ty/posthtml-core requires \`parser\` to be the imported \`${adapter}\` module when using \`adapter\`.`);
			}
		} else if (typeof parser === "object" && parser !== null) {
			throw new Error('@11ty/posthtml-core requires an `adapter` ("htmlparser2" or "parse5") when `parser` is a module.');
		} else if (typeof parser !== "function" && !isAdapterName(parser)) {
			throw new Error('@11ty/posthtml-core requires a `parser`: "htmlparser2", "parse5" or a function.');
		}
		this.parser = parser;
		this.adapter = adapter;
		this.plugins = [].concat(plugins);
	}

	use(...plugins) {
		this.plugins.push(...plugins);
		return this;
	}

	async process(input, options = {}) {
		let messages = [];
		let parser = this.parser;
		if (this.adapter) {
			parser = await loadParser(this.adapter, parser);
		} else if (typeof parser === "string") {
			parser = await loadParser(parser);
		}
		let tree = [].concat(options.skipParse ? input || [] : parser(input, options));
		let api = { ...TREE_METHODS, parser, render, options, messages, source: input };

		for (let plugin of this.plugins) {
			attachApi(tree, api);
			let result = await runPlugin(plugin, tree);
			if (result) {
				tree = options.skipParse ? result : [].concat(result);
			}
		}
		attachApi(tree, api);

		return {
			get html() {
				return render(tree, options);
			},
			tree,
			messages,
		};
	}
}

export default function posthtml(config) {
	return new PostHTML(config);
}
