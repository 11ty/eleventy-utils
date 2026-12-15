import { compileSelector } from "./selector.js";

export function walk(tree, cb) {
	return traverse(tree, cb);
}

export function match(tree, expression, cb) {
	let predicates = (Array.isArray(expression) ? expression : [expression]).map(compile);
	let count = predicates.length;
	return traverse(tree, (node) => {
		for (let i = 0; i < count; i++) {
			if (predicates[i](node)) return cb(node);
		}
		return node;
	});
}

export function matchSelector(tree, selector, cb) {
	let predicate = compileSelector(selector);
	return traverse(tree, (node) => (predicate(node) ? cb(node) : node));
}

function traverse(tree, cb) {
	if (Array.isArray(tree)) {
		for (let i = 0; i < tree.length; i++) {
			tree[i] = traverse(cb(tree[i]), cb);
		}
	} else if (tree && typeof tree === "object" && Object.hasOwn(tree, "content")) {
		traverse(tree.content, cb);
	}

	return tree;
}

// Compiles an expression once into a predicate with the same semantics as a recursive per-node comparison.
function compile(expected) {
	if (expected instanceof RegExp) {
		return (actual) => typeof actual === "string" && expected.test(actual);
	}

	if (typeof expected !== "object" || expected === null) {
		return (actual) => actual === expected;
	}

	if (Array.isArray(expected)) {
		let predicates = expected.map(compile);
		return (actual) => typeof actual === "object" && predicates.every((predicate) => Array.prototype.some.call(actual, (act) => predicate(act)));
	}

	let keys = Object.keys(expected);
	if (keys.length === 0) {
		return (actual) => typeof actual === "object";
	}
	// Fast path for the common `{ tag: "name" }` expression.
	if (keys.length === 1 && keys[0] === "tag" && typeof expected.tag === "string") {
		let tag = expected.tag;
		return (actual) => typeof actual === "object" && actual.tag === tag;
	}

	let checks = keys.map((key) => {
		let eo = expected[key];
		if (typeof eo === "object" && eo !== null) {
			let predicate = compile(eo);
			return (actual) => {
				let ao = actual[key];
				return ao !== null && predicate(ao);
			};
		}
		if (typeof eo === "boolean") {
			return (actual) => eo !== (actual[key] == null);
		}
		return (actual) => actual[key] === eo;
	});

	if (checks.length === 1) {
		let [check] = checks;
		return (actual) => typeof actual === "object" && check(actual);
	}
	return (actual) => {
		if (typeof actual !== "object") return false;
		for (let check of checks) {
			if (!check(actual)) return false;
		}
		return true;
	};
}
