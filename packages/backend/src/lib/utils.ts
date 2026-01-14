import { createHash } from 'crypto';

/**
 * Compute an MD5 hash of the given content with an optional prefix
 * @param content - The content to hash
 * @param prefix - Optional prefix to add before the hash
 * @returns The prefixed MD5 hash of the content
 */
export function computeMdHashId(content: string, prefix: string = ''): string {
  content = content.trim();
  return prefix + createHash('md5').update(content).digest('hex');
} 