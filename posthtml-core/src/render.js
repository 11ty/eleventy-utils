const VOID_ELEMENTS = [
	"area",
	"base",
	"br",
	"col",
	"command",
	"embed",
	"hr",
	"img",
	"input",
	"keygen",
	"link",
	"menuitem",
	"meta",
	"param",
	"source",
	"track",
	"wbr",
];

const UNQUOTABLE = /[\t\n\f\r "'`=<>]/;

export const QUOTE_STYLE = {
	SMART: 0,
	SINGLE: 1,
	DOUBLE: 2,
};

// The `is-json` heuristic upstream posthtml-render used, kept for `singleQuoteJsonAttributes`.
function looksLikeJson(value) {
	value = value.replace(/\s/g, "");
	if (/^\{.*\}$/.test(value)) {
		return /".*?":/.test(value);
	}
	if (/^\[.*\]$/.test(value)) {
		return looksLikeJson(value.slice(1, -1).replace(/},{/g, "}\n{").split("\n").at(-1));
	}
	return false;
}

function quote(name, value, style) {
	if (style === QUOTE_STYLE.SINGLE || (style !== QUOTE_STYLE.DOUBLE && String(value).includes('"'))) {
		return ` ${name}='${value}'`;
	}
	return ` ${name}="${value}"`;
}

const ENDINGS = { tag: null, slash: " />", default: ">" };

export function render(tree, options = {}) {
	let {
		singleTags = [],
		closingSingleTag,
		quoteAllAttributes = true,
		replaceQuote = true,
		quoteStyle = QUOTE_STYLE.DOUBLE,
		singleQuoteJsonAttributes = false,
	} = options;

	let voidNames = new Set(VOID_ELEMENTS);
	let voidPatterns = [];
	for (let entry of singleTags) {
		if (entry instanceof RegExp) {
			voidPatterns.push(entry);
		} else {
			voidNames.add(String(entry).toLowerCase());
		}
	}

	// Global or sticky patterns keep state between `test` calls, so their results are not cached.
	let voidCache = voidPatterns.some((pattern) => pattern.global || pattern.sticky) ? undefined : new Map();
	let isVoid = (tag) => {
		let result = voidCache?.get(tag);
		if (result === undefined) {
			result = voidNames.has(tag.toLowerCase()) || voidPatterns.some((pattern) => pattern.test(tag));
			voidCache?.set(tag, result);
		}
		return result;
	};

	let useCloseAs = closingSingleTag === "closeAs";
	let voidEnding = closingSingleTag === "tag" || closingSingleTag === "slash" ? closingSingleTag : "default";
	let fastQuotes = quoteAllAttributes && quoteStyle === QUOTE_STYLE.DOUBLE && !singleQuoteJsonAttributes;

	function renderAttrs(attrs) {
		let out = "";
		for (let name in attrs) {
			if (!Object.hasOwn(attrs, name)) continue;
			let value = attrs[name];
			if (value === true) {
				out += " " + name;
			} else if (typeof value === "string") {
				if (fastQuotes) {
					out += " " + name + '="' + (replaceQuote && value.includes('"') ? value.replaceAll('"', "&quot;") : value) + '"';
				} else if (singleQuoteJsonAttributes && looksLikeJson(value)) {
					out += ` ${name}='${value}'`;
				} else if (quoteAllAttributes || UNQUOTABLE.test(value)) {
					out += quote(name, replaceQuote ? value.replaceAll('"', "&quot;") : value, quoteStyle);
				} else if (value === "") {
					out += ` ${name}`;
				} else {
					out += ` ${name}=${value}`;
				}
			} else if (typeof value === "number") {
				out += quote(name, value, quoteStyle);
			}
		}
		return out;
	}

	let out = "";

	function renderNode(node) {
		if (typeof node === "string") {
			out += node;
			return;
		}
		if (node === false || node == null || Number.isNaN(node)) {
			return;
		}
		if (Array.isArray(node)) {
			for (let i = 0; i < node.length; i++) {
				renderNode(node[i]);
			}
			return;
		}
		if (typeof node === "number") {
			out += String(node);
			return;
		}
		if (typeof node !== "object") {
			return;
		}

		if (node.tag === false) {
			renderNode(node.content || []);
			return;
		}

		let tag = typeof node.tag === "string" ? node.tag : "div";
		out += "<" + tag;
		if (node.attrs) {
			out += renderAttrs(node.attrs);
		}

		let isVoidTag = isVoid(tag);
		let closeAs = useCloseAs && Object.hasOwn(ENDINGS, node.closeAs) ? node.closeAs : undefined;
		let ending = closeAs ?? (isVoidTag ? voidEnding : undefined);
		if (ending === undefined) {
			out += ">";
			renderNode(node.content || []);
			out += "</" + tag + ">";
		} else {
			out += ending === "tag" ? "></" + tag + ">" : ENDINGS[ending];
			renderNode(node.content || []);
		}
	}

	renderNode(tree);
	return out;
}
