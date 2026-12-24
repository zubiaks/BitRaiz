"use client";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeRaw from "rehype-raw";
import rehypeSanitize from "rehype-sanitize";
import Pre from "./Pre";
import { sanitizeSchema } from "@/lib/forum/markdown-schema";

export default function ClientMarkdownPreview({ source }: { source: string }) {
  return (
    <div className="prose">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeRaw, [rehypeSanitize, sanitizeSchema]]}
        components={{ pre: Pre }}
      >
        {source}
      </ReactMarkdown>
    </div>
  );
}
