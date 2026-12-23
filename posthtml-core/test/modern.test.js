import { describe, it } from "node:test";
import assert from "node:assert/strict";

import * as htmlparser2 from "htmlparser2";
import * as parse5 from "parse5";
import posthtmlCore, { render } from "../index.js";

const posthtml = (plugins) => posthtmlCore({ parser: "htmlparser2", plugins });

const BUILD_AWESOME_OPTIONS = { xmlMode: false, recognizeNoValueAttribute: true, closingSingleTag: "closeAs" };

describe("Renderer", () => {
	it("does not mutate nodes", () => {
		let tree = [{ tag: "p", content: "text" }, { tag: "br" }];
		assert.equal(render(tree), "<p>text</p><br>");
		assert.deepEqual(tree, [{ tag: "p", content: "text" }, { tag: "br" }]);
	});

	it("escapes JSON-looking attribute values by default", () => {
		let tree = { tag: "div", attrs: { "data-x": '{"a":1}' } };
		assert.equal(render(tree), '<div data-x="{&quot;a&quot;:1}"></div>');
		assert.equal(render(tree, { singleQuoteJsonAttributes: true }), `<div data-x='{"a":1}'></div>`);
	});

	it("quote styles", () => {
		let tree = { tag: "img", attrs: { alt: 'say "hi"', width: 10 } };
		assert.equal(render(tree), '<img alt="say &quot;hi&quot;" width="10">');
		assert.equal(render(tree, { quoteStyle: 1 }), `<img alt='say &quot;hi&quot;' width='10'>`);
		assert.equal(render(tree, { quoteStyle: 0, replaceQuote: false }), `<img alt='say "hi"' width="10">`);
		assert.equal(render({ tag: "a", attrs: { href: "/x", title: "a b", hidden: "" } }, { quoteAllAttributes: false }), '<a href=/x title="a b" hidden></a>');
	});

	it("singleTags RegExp entries add to the void elements", () => {
		let tree = [{ tag: "br" }, { tag: "my-icon" }];
		assert.equal(render(tree, { singleTags: [/^my-/], closingSingleTag: "slash" }), "<br /><my-icon />");
	});

	it("closeAs", () => {
		let options = { closingSingleTag: "closeAs" };
		assert.equal(render([{ tag: "meta", closeAs: "slash" }, { tag: "br" }], options), "<meta /><br>");
		assert.equal(render({ tag: "br", closeAs: "nope" }, options), "<br>");
		assert.equal(render({ tag: "meta", closeAs: "slash" }), "<meta>");
	});
});

describe("Processor", () => {
	it("requires a parser", () => {
		for (let config of [undefined, {}, [], [() => {}], () => {}, { parser: "nope" }, { parser: "constructor" }]) {
			assert.throws(() => posthtmlCore(config), { message: /requires a `parser`/ });
		}
	});

	it("uses the parser for process() and tree.parser", async () => {
		let calls = [];
		let parser = (...args) => {
			calls.push(args);
			return [{ tag: "p", content: [args[0]] }];
		};
		let options = {};
		let { html } = await posthtmlCore({ parser, plugins: (tree) => void tree.push(...tree.parser("b")) }).process("a", options);
		assert.equal(html, "<p>a</p><p>b</p>");
		assert.deepEqual(calls, [["a", options], ["b"]]);
	});

	it("loads parsers by name", async () => {
		let plugins = (tree) => void tree.push(...tree.parser("<i>y"));
		let input = "<table><tr><td>x</table>";
		assert.equal((await posthtmlCore({ parser: "htmlparser2", plugins }).process(input)).html, "<table><tr><td>x</td></tr></table><i>y</i>");
		assert.equal((await posthtmlCore({ parser: "parse5", plugins }).process(input)).html, "<table><tbody><tr><td>x</td></tr></tbody></table><i>y</i>");
	});

	it("uses a supplied library with a named adapter", async () => {
		let used = [];
		class Parser extends htmlparser2.Parser {
			constructor(...args) {
				super(...args);
				used.push("htmlparser2");
			}
		}
		let parseFragment = (...args) => {
			used.push("parse5");
			return parse5.parseFragment(...args);
		};
		let input = "<table><tr><td>x</table>";
		assert.equal((await posthtmlCore({ parser: { Parser }, adapter: "htmlparser2" }).process(input)).html, "<table><tr><td>x</td></tr></table>");
		assert.equal(
			(await posthtmlCore({ parser: { ...parse5, parseFragment }, adapter: "parse5" }).process(input)).html,
			"<table><tbody><tr><td>x</td></tr></tbody></table>",
		);
		assert.deepEqual(used, ["htmlparser2", "parse5"]);
	});

	it("requires an adapter when parser is a module", () => {
		for (let parser of [parse5, htmlparser2]) {
			assert.throws(() => posthtmlCore({ parser }), { message: /requires an `adapter`/ });
		}
	});

	it("validates adapter", () => {
		assert.throws(() => posthtmlCore({ parser: parse5, adapter: "nope" }), { message: /`adapter` must be/ });
		for (let parser of [undefined, null, "parse5", htmlparser2.Parser]) {
			assert.throws(() => posthtmlCore({ parser, adapter: "htmlparser2" }), { message: /imported `htmlparser2` module/ });
		}
	});

	it("skipParse does not call the parser", async () => {
		let parser = () => assert.fail();
		let { html } = await posthtmlCore({ parser }).process([{ tag: "p" }], { skipParse: true });
		assert.equal(html, "<p></p>");
	});

	it("rejects on parser throws", async () => {
		let parser = () => {
			throw new Error("FooBar");
		};
		await assert.rejects(posthtmlCore({ parser }).process("a"), /FooBar/);
	});

	it("tree API is not enumerable", async () => {
		let { tree } = await posthtml().process("<p>a</p>");
		assert.deepEqual(Object.keys(tree), ["0"]);
		assert.equal(JSON.stringify(tree), '[{"tag":"p","content":["a"]}]');
	});

	it("messages are per process call", async () => {
		let ph = posthtml([(tree) => void tree.messages.push("hi")]);
		await ph.process("");
		let { messages } = await ph.process("");
		assert.deepEqual(messages, ["hi"]);
	});

	it("supports (tree, callback) plugins", async () => {
		let { html } = await posthtml([
			(tree, done) => {
				setImmediate(done, null, { tag: "main", content: [...tree] });
				return "ignored";
			},
			(tree, done) => {
				tree.match({ tag: "p" }, (node) => ({ ...node, tag: "b" }));
				done();
			},
			(tree) => void tree.push("end"),
		]).process("<p>a</p>");
		assert.equal(html, "<main><b>a</b></main>end");
	});

	it("rejects on (tree, callback) plugin errors", async () => {
		await assert.rejects(posthtml([(tree, done) => done(new Error("FooBar"))]).process(""), /FooBar/);
		await assert.rejects(
			posthtml([
				(tree, done) => {
					throw new Error("FooBar");
				},
			]).process(""),
			/FooBar/,
		);
	});

	it("render options apply when a plugin returns a new root", async () => {
		let { html } = await posthtml([(tree) => ({ tag: "main", content: tree })]).process("<br>", { closingSingleTag: "slash" });
		assert.equal(html, "<main><br /></main>");
	});

	it("Build Awesome options round trip", async () => {
		let input = '<!doctype html><a href>x</a><input disabled><meta charset="utf-8"><textarea><b></textarea><img src="a.png" alt="">';
		let { html } = await posthtml([
			(tree) =>
				tree.match({ tag: "meta" }, (node) => {
					node.closeAs = "slash";
					return node;
				}),
		]).process(input, BUILD_AWESOME_OPTIONS);
		assert.equal(html, '<!doctype html><a href>x</a><input disabled><meta charset="utf-8" /><textarea><b></textarea><img src="a.png" alt="">');
	});
});
