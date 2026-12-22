export interface Matcher {
	tag?: string;
	attrs?: Record<string, string | boolean | RegExp>;
}

export interface Options {
	/** When `false`, invalid selectors match nothing instead of throwing (default: `true`). */
	throwOnInvalid?: boolean;
	/** When `true`, empty selectors (`""`, `"a,"`, `",a"`) match every element, same as `posthtml-match-helper` v2 (default: `false`). */
	emptyMatchesAll?: boolean;
	/** When `true`, tag, class and id names can contain the unescaped characters that `posthtml-match-helper` v2 accepts (`svg:path`, `.w-50%`, `#fn:1`), so `a:hover` is a tag name and does not throw (default: `false`). */
	allowUnescapedNames?: boolean;
}

declare function matchSelector(selector: string, options?: Options): Matcher | Matcher[];
declare function matchSelector(selector: string[], options?: Options): Matcher[];

export = matchSelector;
