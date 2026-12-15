import { describe, it } from "node:test";
import assert from "node:assert/strict";

import posthtml from "@11ty/posthtml-core";

async function process(input, plugins) {
	let { html } = await posthtml({ parser: "parse5", plugins }).process(input, { recognizeNoValueAttribute: true });
	return html;
}

describe("parse5 adapter", () => {
	for (let [name, input, expected = input] of [
		["implied tbody", "<table><tr><td>x</table>", "<table><tbody><tr><td>x</td></tr></tbody></table>"],
		["foster parenting", "<table><div>x</div></table>", "<div>x</div><table></table>"],
		["misnested formatting", "<b><p>x</b>y</p>", "<b></b><p><b>x</b>y</p>"],
		["implied document elements", "<!doctype html><p>x", "<!doctype html><html><head></head><body><p>x</p></body></html>"],
		["<header> is a fragment", "<header>x</header>"],
		["entities", '<a href="?a=1&b=2" title="&quot;">&copy; &amp; &lt;b&gt; &nbsp;</a>', '<a href="?a=1&amp;b=2" title="&quot;">© &amp; &lt;b&gt; &nbsp;</a>'],
		["attributes without a value", '<a hidden download="">x</a>'],
		["raw text", "<script>a && b < c</script><style>a > b {}</style>"],
		["noscript text stays escaped", "<noscript>&lt;b&gt;<img></noscript>"],
		["SVG", '<svg viewBox="0 0 1 1"><style>a &gt; b {}</style><use xlink:href="#a"></use></svg>'],
		["template content", "<template><tr><td>x</td></tr></template>"],
		["leading newlines in pre", "<pre>\n\nx</pre>"],
		["comments", "<!-- a --><p>x</p>"],
	]) {
		it(name, async () => {
			assert.equal(await process(input), expected);
		});
	}

	it("works with plugins and tree.parser", async () => {
		let plugin = (tree) =>
			tree.matchSelector("td", (node) => {
				node.content = tree.parser("<i>y");
				return node;
			});
		assert.equal(await process("<table><td>x</table>", [plugin]), "<table><tbody><tr><td><i>y</i></td></tr></tbody></table>");
	});
});
