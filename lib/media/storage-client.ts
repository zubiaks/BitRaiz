import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
  HeadObjectCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { detectMime } from "./validation";

export interface StoredObject {
  key: string;
  contentType: string;
  body: Buffer;
  metadata?: Record<string, string>;
}

export interface PresignedUpload {
  url: string;
  method: "PUT";
  headers: Record<string, string>;
  publicUrl: string;
}

export interface VerifiedImage {
  contentType: string;
  size: number;
  mime: string;
}

export interface StorageClient {
  put(obj: StoredObject): Promise<{ url: string }>;
  presignPut(input: {
    key: string;
    contentType: string;
    expiresIn?: number;
  }): Promise<PresignedUpload>;
  verifyImage(key: string, maxBytes: number): Promise<VerifiedImage | null>;
  delete(key: string): Promise<void>;
  exists(key: string): Promise<boolean>;
}

export class InMemoryStorageClient implements StorageClient {
  private store = new Map<string, StoredObject>();

  async put(obj: StoredObject): Promise<{ url: string }> {
    this.store.set(obj.key, obj);
    return { url: `memory://${obj.key}` };
  }

  async presignPut(input: {
    key: string;
    contentType: string;
    expiresIn?: number;
  }): Promise<PresignedUpload> {
    return {
      url: `memory://${input.key}`,
      method: "PUT",
      headers: { "Content-Type": input.contentType },
      publicUrl: `memory://${input.key}`,
    };
  }

  async verifyImage(
    key: string,
    maxBytes: number,
  ): Promise<VerifiedImage | null> {
    const obj = this.store.get(key);
    if (!obj || obj.body.length > maxBytes) return null;
    const mime = detectMime(obj.body);
    if (!mime) return null;
    return {
      contentType: obj.contentType,
      size: obj.body.length,
      mime,
    };
  }

  async delete(key: string): Promise<void> {
    this.store.delete(key);
  }

  async exists(key: string): Promise<boolean> {
    return this.store.has(key);
  }

  get(key: string): StoredObject | undefined {
    return this.store.get(key);
  }

  clear(): void {
    this.store.clear();
  }
}

export class NeonStorageClient implements StorageClient {
  private client: S3Client;
  private bucket: string;
  private publicBase: string;

  constructor() {
    this.client = new S3Client({
      region: process.env.AWS_REGION as string,
      endpoint: process.env.AWS_ENDPOINT_URL_S3 as string,
      credentials: {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID as string,
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY as string,
      },
      forcePathStyle: true,
    });
    this.bucket = process.env.NEON_MEDIA_BUCKET?.trim() || "media";
    this.publicBase = (process.env.AWS_ENDPOINT_URL_S3 as string).replace(
      /\/+$/,
      "",
    );
  }

  private publicUrlFor(key: string): string {
    return `${this.publicBase}/${this.bucket}/${key}`;
  }

  async put(obj: StoredObject): Promise<{ url: string }> {
    await this.client.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: obj.key,
        Body: obj.body,
        ContentType: obj.contentType,
        Metadata: obj.metadata,
        CacheControl: "public, max-age=31536000, immutable",
      }),
    );
    return { url: this.publicUrlFor(obj.key) };
  }

  async presignPut(input: {
    key: string;
    contentType: string;
    expiresIn?: number;
  }): Promise<PresignedUpload> {
    const url = await getSignedUrl(
      this.client,
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: input.key,
        ContentType: input.contentType,
      }),
      { expiresIn: input.expiresIn ?? 60 },
    );
    return {
      url,
      method: "PUT",
      headers: { "Content-Type": input.contentType },
      publicUrl: this.publicUrlFor(input.key),
    };
  }

  async verifyImage(
    key: string,
    maxBytes: number,
  ): Promise<VerifiedImage | null> {
    try {
      const response = await this.client.send(
        new GetObjectCommand({ Bucket: this.bucket, Key: key }),
      );
      const body = response.Body
        ? Buffer.from(await response.Body.transformToByteArray())
        : Buffer.alloc(0);
      if (body.length === 0 || body.length > maxBytes) return null;
      const mime = detectMime(body);
      if (!mime) return null;
      return {
        contentType: response.ContentType ?? mime,
        size: body.length,
        mime,
      };
    } catch {
      return null;
    }
  }

  async delete(key: string): Promise<void> {
    await this.client.send(
      new DeleteObjectCommand({ Bucket: this.bucket, Key: key }),
    );
  }

  async exists(key: string): Promise<boolean> {
    try {
      await this.client.send(
        new HeadObjectCommand({ Bucket: this.bucket, Key: key }),
      );
      return true;
    } catch {
      return false;
    }
  }
}

export function storageClientFromEnv(): StorageClient | null {
  if (
    !process.env.AWS_ACCESS_KEY_ID?.trim() ||
    !process.env.AWS_SECRET_ACCESS_KEY?.trim() ||
    !process.env.AWS_ENDPOINT_URL_S3?.trim() ||
    !process.env.AWS_REGION?.trim()
  ) {
    return null;
  }
  return new NeonStorageClient();
}
