const HTML_NAMESPACE = "http://www.w3.org/1999/xhtml";
const RAW_TEXT = new Set(["script", "style", "xmp", "iframe", "noembed", "noframes", "plaintext"]);
const DROPS_FIRST_NEWLINE = new Set(["pre", "textarea", "listing"]);

// A heuristic: documents that omit all of these tags are parsed as fragments.
const DOCUMENT_START = /^\s*(?:<!--[\s\S]*?-->\s*)*<(?:!doctype|html|head|body)(?=[\s/>])/i;

// parse5 decodes entities but posthtml trees hold encoded text.
function escapeAttribute(value) {
	return value.replaceAll("&", "&amp;").replaceAll("\u00a0", "&nbsp;");
}

function escapeText(value) {
	return escapeAttribute(value).replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

function parse(parse5, source, options) {
	function sourceOf({ startOffset, endOffset }) {
		return source.slice(startOffset, endOffset);
	}

	function convert(node) {
		if (node.nodeName === "#text") {
			let { tagName, namespaceURI } = node.parentNode;
			return namespaceURI === HTML_NAMESPACE && RAW_TEXT.has(tagName) ? node.value : escapeText(node.value);
		}
		if (node.nodeName === "#comment") {
			return `<!--${node.data}-->`;
		}
		if (node.nodeName === "#documentType") {
			return sourceOf(node.sourceCodeLocation);
		}

		let result = { tag: node.tagName };
		for (let { prefix, name, value } of node.attrs) {
			let key = prefix ? `${prefix}:${name}` : name;
			let location = node.sourceCodeLocation?.attrs?.[key];
			let hasNoValue = options.recognizeNoValueAttribute && location && !sourceOf(location).includes("=");
			result.attrs ??= {};
			result.attrs[key] = hasNoValue ? true : escapeAttribute(value);
		}

		let content = (node.content ?? node).childNodes.map(convert);
		// The HTML parser ignores one leading newline here, so it is doubled to survive the next parse.
		if (DROPS_FIRST_NEWLINE.has(node.tagName) && typeof content[0] === "string" && content[0].startsWith("\n")) {
			content[0] = "\n" + content[0];
		}
		if (content.length > 0) {
			result.content = content;
		}
		return result;
	}

	let parseOptions = { sourceCodeLocationInfo: true, scriptingEnabled: false };
	let root = DOCUMENT_START.test(source) ? parse5.parse(source, parseOptions) : parse5.parseFragment(source, parseOptions);
	return root.childNodes.map(convert);
}

export default function adapter(parse5) {
	return (html, options = {}) => parse(parse5, html, options);
}
