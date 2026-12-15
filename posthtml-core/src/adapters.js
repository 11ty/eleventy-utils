// Literal `import()` specifiers keep these visible to bundlers.
const ADAPTERS = {
	htmlparser2: {
		adapter: () => import("./adapters/htmlparser2.js"),
		library: () => import("htmlparser2"),
	},
	parse5: {
		adapter: () => import("./adapters/parse5.js"),
		library: () => import("parse5"),
	},
};

export function isAdapterName(name) {
	return typeof name === "string" && Object.hasOwn(ADAPTERS, name);
}

export async function loadParser(name, library) {
	let [{ default: adapter }, parser] = await Promise.all([ADAPTERS[name].adapter(), library ?? ADAPTERS[name].library()]);
	return adapter(parser);
}
