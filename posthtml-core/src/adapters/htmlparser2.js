const DEFAULT_OPTIONS = {
	lowerCaseTags: false,
	lowerCaseAttributeNames: false,
	decodeEntities: false,
};

const DEFAULT_DIRECTIVES = [{ name: "!doctype", start: "<", end: ">" }];

function isDirective(directive, name) {
	if (directive.name instanceof RegExp) {
		return new RegExp(directive.name.source, "i").test(name);
	}
	return name === directive.name;
}

function parse(Parser, html, options) {
	let stack = [];
	let results = [];
	let parent;
	let recognizeNoValue = Boolean(options.recognizeNoValueAttribute);
	let lowerCaseTags = options.lowerCaseTags;
	// Created only when a tag has a no-value attribute, without a prototype so names like `constructor` are safe.
	let noValueAttributes;
	let directives = DEFAULT_DIRECTIVES.concat(options.directives ?? []);
	let htmlParser;

	let append = (child) => {
		if (parent === undefined) {
			results.push(child);
		} else if (parent.content === undefined) {
			parent.content = [child];
		} else {
			parent.content.push(child);
		}
	};

	function onprocessinginstruction(name, data) {
		// htmlparser2 excludes the closing question mark from XML instructions.
		if (options.xmlMode && html[htmlParser.endIndex] === "?" && html[htmlParser.endIndex + 1] === ">") {
			data += "?";
		}

		name = name.toLowerCase();
		for (let directive of directives) {
			if (isDirective(directive, name)) {
				append(directive.start + data + directive.end);
				if (stack.length === 0) return;
			}
		}
	}

	function oncomment(data) {
		// In HTML mode, htmlparser2 reports processing instructions and non-doctype declarations as bogus comments.
		let start = htmlParser.startIndex;
		let isInstruction = html.startsWith("<?", start);
		let isDeclaration = html.startsWith("<!", start) && !html.startsWith("<!--", start) && !html.startsWith("<![CDATA[", start);

		if (isInstruction || isDeclaration) {
			let instruction = isDeclaration ? `!${data}` : data;
			onprocessinginstruction(instruction.split(/[\s/]/, 1)[0], instruction);
			return;
		}

		append(`<!--${data}-->`);
	}

	function onattribute(name, value, quote) {
		// `quote` is `undefined` only when the attribute has no value.
		if (quote === undefined) {
			(noValueAttributes ??= Object.create(null))[name] = true;
		}
	}

	function onopentag(tag, attrs) {
		let node = { tag: lowerCaseTags ? tag.toLowerCase() : tag };

		// htmlparser2 hands over a fresh object per tag, so it is adopted rather than copied.
		let hasAttrs = false;
		for (let key in attrs) {
			hasAttrs = true;
			let value = attrs[key];
			if (noValueAttributes !== undefined && noValueAttributes[key]) {
				attrs[key] = true;
			} else if (value.includes("&quot;")) {
				attrs[key] = value.replaceAll("&quot;", '"');
			}
		}
		if (hasAttrs) {
			node.attrs = attrs;
		}

		// `onopentag` fires after all of this tag’s attributes.
		noValueAttributes = undefined;
		stack.push(node);
		parent = node;
	}

	function onclosetag() {
		let node = stack.pop();
		if (node) {
			parent = stack.length > 0 ? stack[stack.length - 1] : undefined;
			append(node);
		}
	}

	function ontext(text) {
		// htmlparser2 can split one text run across several callbacks.
		let siblings = parent?.content;
		if (siblings !== undefined) {
			let last = siblings[siblings.length - 1];
			if (typeof last === "string" && !last.startsWith("<!--")) {
				siblings[siblings.length - 1] = last + text;
				return;
			}
		}

		append(text);
	}

	let handlers = { onprocessinginstruction, oncomment, onopentag, onclosetag, ontext };
	if (recognizeNoValue) {
		handlers.onattribute = onattribute;
	}

	htmlParser = new Parser(handlers, { ...DEFAULT_OPTIONS, ...options });
	htmlParser.write(html);
	htmlParser.end();

	return results;
}

export default function adapter({ Parser }) {
	return (html, options = {}) => parse(Parser, html, options);
}
