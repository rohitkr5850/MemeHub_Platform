import { randomUUID } from 'node:crypto';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const moduleDir = path.dirname(fileURLToPath(import.meta.url));
export const uploadsDir = path.resolve(moduleDir, '../../uploads');
const imageTypes = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
};

export async function storeImageData(data, prefix = 'image') {
  if (typeof data !== 'string') throw new Error('Image data must be a data URL');
  const match = data.match(/^data:(image\/(?:jpeg|png|webp|gif));base64,([a-z\d+/]+=*)$/i);
  if (!match) throw new Error('Use a JPEG, PNG, WebP, or GIF image');

  const mimeType = match[1].toLowerCase();
  const bytes = Buffer.from(match[2], 'base64');
  if (!bytes.length || bytes.length > 15 * 1024 * 1024) {
    throw new Error('Image size must be 15 MB or less');
  }

  await mkdir(uploadsDir, { recursive: true });
  const filename = `${prefix}-${randomUUID()}.${imageTypes[mimeType]}`;
  await writeFile(path.join(uploadsDir, filename), bytes, { flag: 'wx' });
  const serverUrl = process.env.SERVER_URL
    || process.env.RENDER_EXTERNAL_URL
    || `http://localhost:${process.env.PORT || 5001}`;
  return `${serverUrl.replace(/\/$/, '')}/uploads/${filename}`;
}

export async function removeLocalUpload(imageUrl) {
  let pathname;
  try {
    pathname = new URL(imageUrl, 'http://localhost').pathname;
  } catch {
    return;
  }
  if (!pathname.startsWith('/uploads/')) return;
  const filename = path.basename(pathname);
  try {
    await unlink(path.join(uploadsDir, filename));
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
}
