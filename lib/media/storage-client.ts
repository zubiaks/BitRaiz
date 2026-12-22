import {
  S3Client,
  PutObjectCommand,
  DeleteObjectCommand,
  HeadObjectCommand,
} from "@aws-sdk/client-s3";

export interface StoredObject {
  key: string;
  contentType: string;
  body: Buffer;
  metadata?: Record<string, string>;
}

export interface StorageClient {
  put(obj: StoredObject): Promise<{ url: string }>;
  delete(key: string): Promise<void>;
  exists(key: string): Promise<boolean>;
}

export class InMemoryStorageClient implements StorageClient {
  private store = new Map<string, StoredObject>();

  async put(obj: StoredObject): Promise<{ url: string }> {
    this.store.set(obj.key, obj);
    return { url: `memory://${obj.key}` };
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
    return { url: `${this.publicBase}/${this.bucket}/${obj.key}` };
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
