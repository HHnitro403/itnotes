/**
 * ID Generator Utility
 * Generates unique IDs for documents, sections, and content blocks
 */

/**
 * Generates a unique ID with optional prefix
 */
export function generateId(prefix: string = ''): string {
  const timestamp = Date.now().toString(36);
  const randomPart = Math.random().toString(36).substring(2, 9);
  return prefix ? `${prefix}_${timestamp}_${randomPart}` : `${timestamp}_${randomPart}`;
}

/**
 * Generates a document ID
 */
export function generateDocumentId(): string {
  return generateId('doc');
}

/**
 * Generates a section ID
 */
export function generateSectionId(): string {
  return generateId('sec');
}

/**
 * Generates a content block ID
 */
export function generateBlockId(): string {
  return generateId('blk');
}
