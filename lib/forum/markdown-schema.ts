import { defaultSchema } from "rehype-sanitize";

/**
 * Schema partilhado pelo renderizador servidor (Shiki) e pelo preview cliente.
 * Permite HTML de spoiler/detalhes, mas continua a restringir imagens a HTTPS.
 */
export const sanitizeSchema = {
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
    video: [
      "src",
      "controls",
      "width",
      "height",
      "poster",
      "preload",
      "playsinline",
    ],
    source: ["src", "type"],
    details: ["open"],
    summary: [],
  },
  protocols: {
    ...defaultSchema.protocols,
    src: ["https"],
  },
};
