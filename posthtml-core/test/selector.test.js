import { describe, it } from "node:test";
import assert from "node:assert/strict";

import posthtmlCore from "../index.js";
import matchSelectorPackage from "../../posthtml-match-selector/index.js";

const posthtml = (plugins) => posthtmlCore({ parser: "htmlparser2", plugins });

const FIXTURE = `<!doctype html><link rel="stylesheet" href="a.css"><link rel="alternate stylesheet" href="c.css"><style>a {}</style><script data-bundle>1</script>
<main id="main" class="a b c"><h1>One</h1><h2 id="two">Two</h2><h3 id="">Three</h3><h4 class="b a">Four</h4><h5 class="c">Five</h5><h6 data-x="foo">Six</h6>
<p id="p" data-x="a.b">Text</p><p data-x="aXb">Text</p><a href="https://example.com/doc.pdf" lang="en">Link</a><a href="/local" lang="en-US">Link</a></main>`;

async function matches(html, callback) {
	let found = [];
	await posthtml([(tree) => void callback(tree, (node) => (found.push(node), node))]).process(html, { recognizeNoValueAttribute: true });
	return found;
}

let select = (selector, html = FIXTURE) => matches(html, (tree, cb) => tree.matchSelector(selector, cb));

describe("tree.matchSelector", () => {
	for (let selector of [
		"[id],h1,h2,h3,h4,h5,h6",
		"script",
		'style,link[rel="stylesheet"]',
		"[data-bundle]",
		"#main",
		"main#main",
		"h4.a.b",
		".c",
		"[rel~=stylesheet]",
		"[lang|=en]",
		"a[href^=https]",
		"a[href$=pdf]",
		"a[href*='example']",
		"[data-x!=foo]",
		"[data-x=a.b]",
		"link[rel='stylesheet'][href]",
		" h1 , [ rel = 'stylesheet' ] ",
	]) {
		it(`same matches as posthtml-match-selector: ${selector}`, async () => {
			let expected = await matches(FIXTURE, (tree, cb) => tree.match(matchSelectorPackage(selector), cb));
			assert.ok(expected.length > 0);
			assert.deepEqual(await select(selector), expected);
		});
	}

	it("replaces nodes and returns the tree", async () => {
		let { html } = await posthtml([(tree) => tree.matchSelector("p.a", () => ({ tag: "b" }))]).process('<p class="a"></p><p></p>');
		assert.equal(html, "<b></b><p></p>");
	});

	it("can be borrowed for a node", async () => {
		let found = [];
		await posthtml([
			(tree) => void tree.matchSelector("div", (node) => (tree.matchSelector.call(node, "p", (p) => (found.push(p.content[0]), p)), node)),
		]).process("<p>a</p><div><p>b</p></div>");
		assert.deepEqual(found, ["b"]);
	});

	it("allows several conditions on one attribute", async () => {
		assert.equal((await select("a[href^=https][href$=pdf]")).length, 1);
		assert.equal((await select(".a[class$=c]")).length, 1);
	});

	it("does not match inherited attribute names", async () => {
		assert.equal((await select("[constructor]", '<p a="b"></p><p constructor="x"></p>')).length, 1);
	});

	it("supports non-ASCII names", async () => {
		assert.equal((await select(".café", '<p class="café"></p><p class="caf"></p>')).length, 1);
	});

	it("throws on unsupported syntax", async () => {
		for (let selector of ["*", "div *", "", " ", "a,", ",a", "div p", "ul > li", "a:hover", "a::before", "[x=a i]", '[x="a]', "#", ".", "[]", "[x]div", ".a\\:b"]) {
			await assert.rejects(select(selector), { message: /^Unsupported selector/ }, JSON.stringify(selector));
		}
	});
});
