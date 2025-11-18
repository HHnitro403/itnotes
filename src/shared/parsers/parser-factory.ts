/**
 * Parser Factory
 * Creates appropriate parser based on input format
 */

import { InputFormat, ParserConfig } from '../types';
import { BaseParser } from './base-parser';
import { MarkdownParser } from './markdown-parser';
import { PlainTextParser } from './plaintext-parser';
import { CodeCommentParser } from './code-parser';
import { logger } from '../utils';

export class ParserFactory {
  /**
   * Create parser based on input format
   */
  static createParser(config: ParserConfig): BaseParser {
    logger.debug('Creating parser', { format: config.inputFormat });

    switch (config.inputFormat) {
      case InputFormat.MARKDOWN:
        return new MarkdownParser(config);

      case InputFormat.PLAIN_TEXT:
        return new PlainTextParser(config);

      case InputFormat.CODE_COMMENTS:
        return new CodeCommentParser(config);

      default:
        logger.warn('Unknown input format, defaulting to plain text', {
          format: config.inputFormat
        });
        return new PlainTextParser(config);
    }
  }

  /**
   * Auto-detect format and create appropriate parser
   */
  static createAutoParser(content: string): BaseParser {
    const format = this.detectFormat(content);

    const config: ParserConfig = {
      inputFormat: format,
      autoDetectLanguage: true,
      extractDiagrams: true,
      preserveFormatting: true
    };

    return this.createParser(config);
  }

  /**
   * Detect input format from content
   */
  private static detectFormat(content: string): InputFormat {
    // Check for Markdown
    if (this.hasMarkdownSyntax(content)) {
      return InputFormat.MARKDOWN;
    }

    // Check for code comments
    if (this.hasCodeCommentSyntax(content)) {
      return InputFormat.CODE_COMMENTS;
    }

    // Default to plain text
    return InputFormat.PLAIN_TEXT;
  }

  /**
   * Check if content has Markdown syntax
   */
  private static hasMarkdownSyntax(content: string): boolean {
    const markdownPatterns = [
      /^#{1,6}\s+/m,
      /\*\*.*?\*\*/,
      /\[.*?\]\(.*?\)/,
      /^```/m,
      /^[-*+]\s+/m,
      /^\d+\.\s+/m
    ];

    return markdownPatterns.some(pattern => pattern.test(content));
  }

  /**
   * Check if content has code comment syntax
   */
  private static hasCodeCommentSyntax(content: string): boolean {
    const commentPatterns = [
      /\/\/.*$/m,
      /\/\*[\s\S]*?\*\//,
      /#.*$/m,
      /<!--[\s\S]*?-->/
    ];

    const codePatterns = [
      /\bfunction\s+\w+\s*\(/,
      /\bclass\s+\w+/,
      /\bdef\s+\w+\s*\(/,
      /\bpublic\s+\w+/,
      /\bprivate\s+\w+/
    ];

    const hasComments = commentPatterns.some(pattern => pattern.test(content));
    const hasCode = codePatterns.some(pattern => pattern.test(content));

    return hasComments && hasCode;
  }
}
