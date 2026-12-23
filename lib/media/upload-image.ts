export type ForumImageUploadResult = {
  url: string;
  key: string;
  size: number;
  contentType: string;
};

export const FORUM_IMAGE_MAX_BYTES = 2 * 1024 * 1024;
export const FORUM_IMAGE_MIME_TYPES = [
  "image/png",
  "image/jpeg",
  "image/webp",
] as const;

export class ForumImageUploadError extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = "ForumImageUploadError";
    this.code = code;
  }
}

function validate(file: File): void {
  if (!(FORUM_IMAGE_MIME_TYPES as readonly string[]).includes(file.type)) {
    throw new ForumImageUploadError(
      "formato-invalido",
      "Só PNG, JPEG ou WebP são permitidos.",
    );
  }
  if (file.size <= 0) {
    throw new ForumImageUploadError("ficheiro-vazio", "A imagem está vazia.");
  }
  if (file.size > FORUM_IMAGE_MAX_BYTES) {
    throw new ForumImageUploadError(
      "ficheiro-grande",
      "A imagem não pode exceder 2 MB.",
    );
  }
}

async function proxyUpload(file: File): Promise<ForumImageUploadResult> {
  const form = new FormData();
  form.append("file", file);
  form.append("kind", "forum");

  const res = await fetch("/api/media/upload", {
    method: "POST",
    body: form,
  });
  if (!res.ok) {
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    throw new ForumImageUploadError(
      data.error ?? `upload-${res.status}`,
      "Não foi possível enviar a imagem.",
    );
  }
  const data = (await res.json()) as { url?: string; key?: string };
  if (!data.url || !data.key) {
    throw new ForumImageUploadError(
      "resposta-invalida",
      "Resposta inválida do servidor.",
    );
  }
  return {
    url: data.url,
    key: data.key,
    size: file.size,
    contentType: file.type,
  };
}

export async function uploadForumImageFile(
  file: File,
  signal?: AbortSignal,
): Promise<ForumImageUploadResult> {
  validate(file);

  const presignRes = await fetch("/api/media/upload-url", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ contentType: file.type, size: file.size }),
    signal,
  });

  if (!presignRes.ok) {
    const data = (await presignRes.json().catch(() => ({}))) as {
      error?: string;
    };
    throw new ForumImageUploadError(
      data.error ?? `upload-url-${presignRes.status}`,
      "Não foi possível preparar o upload.",
    );
  }

  const presign = (await presignRes.json()) as {
    uploadUrl: string;
    method?: string;
    headers?: Record<string, string>;
    key: string;
  };

  let putOk = false;
  try {
    const putRes = await fetch(presign.uploadUrl, {
      method: presign.method ?? "PUT",
      headers: presign.headers,
      body: file,
      signal,
    });
    putOk = putRes.ok;
  } catch {
    putOk = false;
  }

  if (!putOk) {
    // O bucket pode não ter CORS para PUT; cai para o proxy server-side.
    return proxyUpload(file);
  }

  const confirmRes = await fetch("/api/media/confirm", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ key: presign.key }),
    signal,
  });

  if (!confirmRes.ok) {
    const data = (await confirmRes.json().catch(() => ({}))) as {
      error?: string;
    };
    throw new ForumImageUploadError(
      data.error ?? `confirm-${confirmRes.status}`,
      "A imagem não pôde ser validada.",
    );
  }

  const data = (await confirmRes.json()) as ForumImageUploadResult;
  return data;
}
