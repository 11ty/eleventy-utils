import { describe, it } from "node:test";
import assert from "node:assert/strict";
import * as htmlparser2 from "htmlparser2";

import adapter from "../src/adapters/htmlparser2.js";

const parse = adapter(htmlparser2);

describe("htmlparser2 adapter", () => {
	it("textarea content is raw text", () => {
		assert.deepEqual(parse("<textarea><b></textarea>"), [{ tag: "textarea", content: ["<b>"] }]);
	});

	it("recognizeNoValueAttribute", () => {
		assert.deepEqual(parse('<a href download="">', { recognizeNoValueAttribute: true }), [
			{ tag: "a", attrs: { href: true, download: "" } },
		]);
		assert.deepEqual(parse("<a href>"), [{ tag: "a", attrs: { href: "" } }]);
	});

	it("recognizeNoValueAttribute keeps values of attributes named like Object.prototype members", () => {
		assert.deepEqual(parse('<a constructor="x" toString="y" hidden>', { recognizeNoValueAttribute: true }), [
			{ tag: "a", attrs: { constructor: "x", toString: "y", hidden: true } },
		]);
		assert.deepEqual(parse("<a constructor>", { recognizeNoValueAttribute: true }), [{ tag: "a", attrs: { constructor: true } }]);
	});

	it("keeps entities encoded", () => {
		assert.deepEqual(parse('<p title="&quot;a&amp;b&quot;">&lt;&amp;</p>'), [
			{ tag: "p", attrs: { title: '"a&amp;b"' }, content: ["&lt;&amp;"] },
		]);
	});

	it("doctype and directives inside elements", () => {
		assert.deepEqual(parse("<!DOCTYPE html><div><?php x ?></div>", { directives: [{ name: /^\?php$/, start: "<", end: ">" }] }), [
			"<!DOCTYPE html>",
			{ tag: "div", content: ["<?php x ?>"] },
		]);
	});
});
