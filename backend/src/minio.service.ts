import { Injectable } from '@nestjs/common';
import * as Minio from 'minio';

@Injectable()
export class MinioService {
  private readonly client: Minio.Client;
  private readonly bucket: string;

  constructor() {
    this.client = new Minio.Client({
      endPoint: process.env.MINIO_ENDPOINT ?? '127.0.0.1',
      port: Number(process.env.MINIO_PORT ?? 19007),
      useSSL: false,
      accessKey: process.env.MINIO_ACCESS_KEY ?? 'permitflow_minio',
      secretKey: process.env.MINIO_SECRET_KEY ?? 'permitflow_minio_secret',
    });
    this.bucket = process.env.MINIO_BUCKET ?? 'permitflow-docs';
  }

  async uploadBuffer(objectKey: string, data: Buffer, contentType: string): Promise<void> {
    const exists = await this.client.bucketExists(this.bucket);
    if (!exists) {
      await this.client.makeBucket(this.bucket, 'us-east-1');
    }
    await this.client.putObject(this.bucket, objectKey, data, data.length, { 'Content-Type': contentType });
  }
}
