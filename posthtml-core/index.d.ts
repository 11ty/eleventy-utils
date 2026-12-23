export type Attributes = Record<string, string | number | boolean>;

export interface Element {
	tag?: string | false;
	attrs?: Attributes;
	content?: Node | Node[];
	closeAs?: "tag" | "slash" | "default";
}

export type Node = string | number | Element | Node[];

export type Matcher = string | RegExp | boolean | { [key: string]: Matcher } | Matcher[];

export declare const QUOTE_STYLE: { readonly SMART: 0; readonly SINGLE: 1; readonly DOUBLE: 2 };

export interface RenderOptions {
	singleTags?: Array<string | RegExp>;
	closingSingleTag?: "default" | "tag" | "slash" | "closeAs";
	quoteAllAttributes?: boolean;
	replaceQuote?: boolean;
	quoteStyle?: 0 | 1 | 2;
	singleQuoteJsonAttributes?: boolean;
}

export interface ProcessOptions extends RenderOptions {
	skipParse?: boolean;
	[key: string]: unknown;
}

export type Parser = (html: string, options?: ProcessOptions) => Node[];

export type ParserName = "htmlparser2" | "parse5";

export type NodeCallback = (node: Node) => Node;

export interface Tree<TMessage = unknown> extends Array<Node> {
	walk(cb: NodeCallback): this;
	match(expression: Matcher, cb: NodeCallback): this;
	matchSelector(selector: string, cb: NodeCallback): this;
	parser: Parser;
	render: typeof render;
	options: ProcessOptions;
	messages: TMessage[];
	source: unknown;
}

export type PluginCallback = (error?: unknown, result?: unknown) => void;

export type Plugin<TMessage = unknown> = (tree: Tree<TMessage>, callback: PluginCallback) => unknown;

export interface Result<TMessage = unknown> {
	readonly html: string;
	tree: Tree<TMessage>;
	messages: TMessage[];
}

// Structural types, as both libraries are optional.
export interface HtmlParser2Module {
	Parser: new (...args: any[]) => any;
}

export interface Parse5Module {
	parse: (...args: any[]) => any;
	parseFragment: (...args: any[]) => any;
}

export type ParserConfig =
	| { parser: ParserName | Parser; adapter?: undefined }
	| { parser: HtmlParser2Module; adapter: "htmlparser2" }
	| { parser: Parse5Module; adapter: "parse5" };

export type Config<TMessage = unknown> = ParserConfig & {
	plugins?: Plugin<TMessage> | Plugin<TMessage>[];
};

export interface PostHTML<TMessage = unknown> {
	parser: ParserConfig["parser"];
	adapter?: ParserName;
	plugins: Plugin<TMessage>[];
	use(...plugins: Plugin<TMessage>[]): this;
	process(input: string | Node, options?: ProcessOptions): Promise<Result<TMessage>>;
}

export declare function render(tree?: Node, options?: RenderOptions): string;
export declare function walk<T extends Node>(tree: T, cb: NodeCallback): T;
export declare function match<T extends Node>(tree: T, expression: Matcher, cb: NodeCallback): T;

export default function posthtml<TMessage = unknown>(config: Config<TMessage>): PostHTML<TMessage>;
