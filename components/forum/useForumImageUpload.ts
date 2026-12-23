"use client";

import { useCallback, useState } from "react";
import {
  ForumImageUploadError,
  uploadForumImageFile,
} from "@/lib/media/upload-image";

export function useForumImageUpload() {
  const [uploading, setUploading] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const uploadFile = useCallback(
    async (file: File): Promise<{ url: string; key: string } | null> => {
      setUploading((count) => count + 1);
      try {
        const result = await uploadForumImageFile(file);
        setError(null);
        return { url: result.url, key: result.key };
      } catch (cause) {
        setError(
          cause instanceof ForumImageUploadError
            ? cause.message
            : "Falha de rede ao enviar a imagem.",
        );
        return null;
      } finally {
        setUploading((count) => Math.max(0, count - 1));
      }
    },
    [],
  );

  const clearError = useCallback(() => setError(null), []);

  return { uploadFile, uploading, error, clearError };
}
