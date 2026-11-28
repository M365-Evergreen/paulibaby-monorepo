import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { htmlToMarkdown } from "../src/components/HtmlToMarkdown.logic.ts";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const appRoot = path.resolve(__dirname, "..");

describe("htmlToMarkdown", () => {
  it("converts headings with atx and setext styles", () => {
    const html = "<h1>Main Heading</h1><h2>Sub Heading</h2>";

    const atx = htmlToMarkdown(html, {
      headingStyle: "atx",
      bulletListMarker: "-",
      codeBlockStyle: "fenced",
    });
    assert.equal(atx, "# Main Heading\n\n## Sub Heading");

    const setext = htmlToMarkdown(html, {
      headingStyle: "setext",
      bulletListMarker: "-",
      codeBlockStyle: "fenced",
    });
    assert.match(setext, /^Main Heading\n=+\n\nSub Heading\n-+$/);
  });

  it("supports -, *, and + bullet list markers", () => {
    const html = "<ul><li>One</li><li>Two</li></ul>";

    for (const marker of ["-", "*", "+"] as const) {
      const md = htmlToMarkdown(html, {
        headingStyle: "atx",
        bulletListMarker: marker,
        codeBlockStyle: "fenced",
      });
      const escaped = marker === "*" || marker === "+" ? `\\${marker}` : marker;
      assert.match(md, new RegExp(`^${escaped}\\s+One\\n${escaped}\\s+Two$`));
    }
  });

  it("formats fenced and indented code blocks", () => {
    const html = "<pre><code>const x = 1;</code></pre>";

    const fenced = htmlToMarkdown(html, {
      headingStyle: "atx",
      bulletListMarker: "-",
      codeBlockStyle: "fenced",
    });
    assert.equal(fenced, "```\nconst x = 1;\n```");

    const indented = htmlToMarkdown(html, {
      headingStyle: "atx",
      bulletListMarker: "-",
      codeBlockStyle: "indented",
    });
    assert.equal(indented, "    const x = 1;");
  });

  it("strips dangerous script, style, iframe, object, and embed tags", () => {
    const html = [
      "<p>Safe text</p>",
      "<script>alert('xss')</script>",
      "<style>body { color: red; }</style>",
      '<iframe src="https://example.com">fallback</iframe>',
      '<object data="payload.swf">obj</object>',
      '<embed src="payload.swf" />',
    ].join("");

    const md = htmlToMarkdown(html, {
      headingStyle: "atx",
      bulletListMarker: "-",
      codeBlockStyle: "fenced",
    });

    assert.equal(md, "Safe text");
    assert.doesNotMatch(md, /alert|xss|color: red|example\.com|payload\.swf/);
  });
});

describe("apps/tools deployment config (zero-AI)", () => {
  it("configures wrangler.jsonc as a static-assets SPA with no AI or worker bindings", () => {
    const raw = fs.readFileSync(path.join(appRoot, "wrangler.jsonc"), "utf8");
    const stripped = raw
      .replace(/^\s*\/\/.*$/gm, "")
      .replace(/\/\*[\s\S]*?\*\//g, "");
    const config = JSON.parse(stripped) as Record<string, unknown>;

    assert.equal(config.name, "paulibaby-tools");
    assert.match(String(config.compatibility_date), /^\d{4}-\d{2}-\d{2}$/);
    assert.deepEqual(config.assets, {
      directory: "./dist",
      not_found_handling: "single-page-application",
    });
    assert.deepEqual(config.observability, { enabled: true });

    for (const forbidden of ["main", "ai", "durable_objects", "d1_databases", "r2_buckets"]) {
      assert.equal(forbidden in config, false, `Unexpected key in wrangler.jsonc: ${forbidden}`);
    }
  });

  it("keeps package.json scripts and dependencies free of AI tooling", () => {
    const pkg = JSON.parse(fs.readFileSync(path.join(appRoot, "package.json"), "utf8")) as {
      scripts: Record<string, string>;
      dependencies?: Record<string, string>;
      devDependencies?: Record<string, string>;
    };

    assert.equal(pkg.scripts.build, "vite build");
    assert.equal(pkg.scripts.typecheck, "tsc -p tsconfig.json");
    assert.equal(pkg.scripts.preview, "vite preview");
    assert.equal(pkg.scripts.deploy, "vite build && wrangler deploy");

    const deps = Object.keys({
      ...(pkg.dependencies ?? {}),
      ...(pkg.devDependencies ?? {}),
    });
    assert.deepEqual(deps.sort(), ["@paulibaby/ui", "react", "react-dom", "turndown"]);
  });
});
