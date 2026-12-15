const WHITESPACE = " \t\n\f\r";
// Every ASCII character that cannot be in an unescaped CSS name.
const NAME_END = WHITESPACE + "!\"#$%&'()*+,./:;<=>?@[\\]^`{|}~";
const ATTR_NAME_END = WHITESPACE + "\"'~|^$*!=[]\\";
const UNQUOTED_VALUE_END = WHITESPACE + "\"']\\";

const OPERATORS = {
	"=": (actual, value) => actual === value,
	"~=": (actual, value) => actual.split(/\s/).includes(value),
	"|=": (actual, value) => actual === value || actual.startsWith(`${value}-`),
	"^=": (actual, value) => actual.startsWith(value),
	"$=": (actual, value) => actual.endsWith(value),
	"*=": (actual, value) => actual.includes(value),
	// Not CSS: the attribute exists and does not contain the value, same as posthtml-match-helper.
	"!=": (actual, value) => !actual.includes(value),
};

function attribute(name, operator, value) {
	return ({ attrs }) => {
		if (!attrs || !Object.hasOwn(attrs, name)) return false;
		let actual = attrs[name];
		return operator ? typeof actual === "string" && OPERATORS[operator](actual, value) : actual != null;
	};
}

// Compiles a selector into a predicate for tree nodes.
export function compileSelector(selector) {
	let pos = 0;

	function fail() {
		throw new Error(`Unsupported selector "${selector}": use comma-separated tag, #id, .class and [attr] selectors.`);
	}

	function skipWhitespace() {
		while (pos < selector.length && WHITESPACE.includes(selector[pos])) pos++;
	}

	function readUntil(stops) {
		let start = pos;
		while (pos < selector.length && !stops.includes(selector[pos])) pos++;
		return selector.slice(start, pos);
	}

	function readAttribute() {
		skipWhitespace();
		let name = readUntil(ATTR_NAME_END) || fail();
		skipWhitespace();

		let value;
		let operator = Object.keys(OPERATORS).find((op) => selector.startsWith(op, pos));
		if (operator) {
			pos += operator.length;
			skipWhitespace();
			let quote = selector[pos];
			if (quote === '"' || quote === "'") {
				pos++;
				value = readUntil(quote + "\\");
				if (selector[pos++] !== quote) fail();
			} else {
				value = readUntil(UNQUOTED_VALUE_END) || fail();
			}
			skipWhitespace();
		}

		if (selector[pos++] !== "]") fail();
		return attribute(name, operator, value);
	}

	function readCompound() {
		let checks = [];
		skipWhitespace();

		let tag = readUntil(NAME_END);
		if (tag) {
			checks.push((node) => node.tag === tag);
		}

		while ("#.[".includes(selector[pos] ?? " ")) {
			let char = selector[pos++];
			if (char === "[") {
				checks.push(readAttribute());
			} else {
				let name = readUntil(NAME_END) || fail();
				checks.push(char === "#" ? attribute("id", "=", name) : attribute("class", "~=", name));
			}
		}

		skipWhitespace();
		return checks.length > 0 ? checks : fail();
	}

	let alternatives = [readCompound()];
	while (selector[pos] === ",") {
		pos++;
		alternatives.push(readCompound());
	}
	if (pos < selector.length) fail();

	return (node) => node !== null && typeof node === "object" && alternatives.some((checks) => checks.every((check) => check(node)));
}
