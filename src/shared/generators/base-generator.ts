/**
 * Base Generator
 * Abstract base class for all output generators
 */

import {
  Document,
  GenerationResult,
  GeneratorConfig,
  OutputFormat
} from '../types';
import { logger } from '../utils';

export abstract class BaseGenerator {
  protected config: GeneratorConfig;

  constructor(config: GeneratorConfig) {
    this.config = config;
  }

  /**
   * Generate output from document
   */
  abstract generate(document: Document): Promise<GenerationResult>;

  /**
   * Get output file extension
   */
  abstract getFileExtension(): string;

  /**
   * Create error result
   */
  protected createErrorResult(error: string, details?: any): GenerationResult {
    logger.error('Generation error', { error, details });

    return {
      success: false,
      format: this.config.outputFormat,
      errors: [error]
    };
  }

  /**
   * Create success result
   */
  protected createSuccessResult(
    outputBuffer: Buffer,
    outputPath?: string,
    metadata?: any
  ): GenerationResult {
    return {
      success: true,
      outputBuffer,
      outputPath,
      format: this.config.outputFormat,
      metadata: {
        fileSize: outputBuffer.length,
        ...metadata
      }
    };
  }

  /**
   * Validate document before generation
   */
  protected validate(document: Document): string[] {
    const errors: string[] = [];

    if (!document.title) {
      errors.push('Document must have a title');
    }

    if (!document.sections || document.sections.length === 0) {
      errors.push('Document must have at least one section');
    }

    return errors;
  }

  /**
   * Escape HTML special characters
   */
  protected escapeHtml(text: string): string {
    const map: { [key: string]: string } = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#039;'
    };

    return text.replace(/[&<>"']/g, m => map[m]);
  }

  /**
   * Generate table of contents
   */
  protected generateTableOfContents(document: Document): Array<{ level: number; title: string; id: string }> {
    const toc: Array<{ level: number; title: string; id: string }> = [];

    document.sections.forEach((section, index) => {
      toc.push({
        level: 1,
        title: section.title,
        id: section.id
      });

      // Add subsections if present
      if (section.subsections) {
        section.subsections.forEach(subsection => {
          toc.push({
            level: 2,
            title: subsection.title,
            id: subsection.id
          });
        });
      }
    });

    return toc;
  }
}
