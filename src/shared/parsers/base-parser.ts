/**
 * Base Parser
 * Abstract base class for all document parsers
 */

import {
  Document,
  ParseResult,
  ParserConfig,
  InputFormat,
  DocumentSection,
  ContentBlock,
  ParseError
} from '../types';
import { logger } from '../utils';

export abstract class BaseParser {
  protected config: ParserConfig;

  constructor(config: ParserConfig) {
    this.config = config;
  }

  /**
   * Parse content into a Document structure
   */
  abstract parse(content: string): Promise<ParseResult>;

  /**
   * Detect the input format from content
   */
  protected detectFormat(content: string): InputFormat {
    // Check for Markdown indicators
    if (this.hasMarkdownSyntax(content)) {
      return InputFormat.MARKDOWN;
    }

    // Check for code comment patterns
    if (this.hasCodeCommentSyntax(content)) {
      return InputFormat.CODE_COMMENTS;
    }

    // Default to plain text
    return InputFormat.PLAIN_TEXT;
  }

  /**
   * Check if content contains Markdown syntax
   */
  protected hasMarkdownSyntax(content: string): boolean {
    const markdownPatterns = [
      /^#{1,6}\s+/m,           // Headers
      /\*\*.*?\*\*/,            // Bold
      /\*.*?\*/,                // Italic
      /\[.*?\]\(.*?\)/,         // Links
      /^```/m,                  // Code blocks
      /^[-*+]\s+/m,            // Unordered lists
      /^\d+\.\s+/m             // Ordered lists
    ];

    return markdownPatterns.some(pattern => pattern.test(content));
  }

  /**
   * Check if content contains code comment syntax
   */
  protected hasCodeCommentSyntax(content: string): boolean {
    const commentPatterns = [
      /\/\/.*$/m,              // Single-line comments (C-style)
      /\/\*[\s\S]*?\*\//,      // Multi-line comments (C-style)
      /#.*$/m,                 // Hash comments (Python, Bash, etc.)
      /<!--[\s\S]*?-->/        // XML/HTML comments
    ];

    return commentPatterns.some(pattern => pattern.test(content));
  }

  /**
   * Extract code blocks from content
   */
  protected extractCodeBlocks(content: string): Array<{ language: string; code: string; start: number; end: number }> {
    const blocks: Array<{ language: string; code: string; start: number; end: number }> = [];

    // Markdown fenced code blocks
    const fencedRegex = /```(\w+)?\n([\s\S]*?)```/g;
    let match;

    while ((match = fencedRegex.exec(content)) !== null) {
      blocks.push({
        language: match[1] || 'plaintext',
        code: match[2].trim(),
        start: match.index,
        end: match.index + match[0].length
      });
    }

    return blocks;
  }

  /**
   * Extract headings from content
   */
  protected extractHeadings(content: string): Array<{ level: number; text: string; line: number }> {
    const headings: Array<{ level: number; text: string; line: number }> = [];
    const lines = content.split('\n');

    lines.forEach((line, index) => {
      // Markdown-style headings
      const mdMatch = line.match(/^(#{1,6})\s+(.+)$/);
      if (mdMatch) {
        headings.push({
          level: mdMatch[1].length,
          text: mdMatch[2].trim(),
          line: index + 1
        });
      }
    });

    return headings;
  }

  /**
   * Create error result
   */
  protected createErrorResult(error: string, details?: any): ParseResult {
    logger.error('Parse error', { error, details });

    return {
      success: false,
      errors: [{
        message: error,
        severity: 'error'
      }]
    };
  }

  /**
   * Create success result
   */
  protected createSuccessResult(document: Document, warnings?: string[]): ParseResult {
    return {
      success: true,
      document,
      warnings
    };
  }

  /**
   * Validate parsed content
   */
  protected validate(document: Document): ParseError[] {
    const errors: ParseError[] = [];

    if (!document.title || document.title.trim() === '') {
      errors.push({
        message: 'Document must have a title',
        severity: 'error'
      });
    }

    if (!document.sections || document.sections.length === 0) {
      errors.push({
        message: 'Document must have at least one section',
        severity: 'warning'
      });
    }

    return errors;
  }
}
