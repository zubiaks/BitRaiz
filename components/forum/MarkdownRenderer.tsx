import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeSanitize, { defaultSchema } from "rehype-sanitize";
import rehypePrettyCode from "rehype-pretty-code";
import { createHighlighter } from "shiki";
import Pre from "./Pre";

const sanitizeSchema = {
  ...defaultSchema,
  attributes: {
    ...defaultSchema.attributes,
    img: [
      ...(defaultSchema.attributes?.img ?? []),
      "alt",
      "title",
      "width",
      "height",
      "loading",
      "decoding",
    ],
  },
  protocols: {
    ...defaultSchema.protocols,
    src: ["https"],
  },
};

const LANGUAGES = [
  "bash",
  "shell",
  "sh",
  "zsh",
  "js",
  "jsx",
  "ts",
  "tsx",
  "json",
  "python",
  "py",
  "nginx",
  "dockerfile",
  "yaml",
  "yml",
  "html",
  "css",
  "scss",
  "sql",
  "diff",
  "toml",
  "ini",
  "xml",
  "c",
  "cpp",
  "java",
  "go",
  "rust",
  "php",
  "ruby",
  "markdown",
  "md",
];

const highlighterPromise = createHighlighter({
  themes: ["github-light", "github-dark-dimmed"],
  langs: LANGUAGES,
});

async function getHighlighterCached() {
  return highlighterPromise;
}

export default async function MarkdownRenderer({ source }: { source: string }) {
  const highlighter = await getHighlighterCached();

  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm]}
      rehypePlugins={[
        [rehypeSanitize, sanitizeSchema],
        [
          rehypePrettyCode,
          {
            highlighter,
            theme: { light: "github-light", dark: "github-dark-dimmed" },
          },
        ],
      ]}
      components={{ pre: Pre }}
    >
      {source}
    </ReactMarkdown>
  );
}
