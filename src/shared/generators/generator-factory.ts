/**
 * Generator Factory
 * Creates appropriate generator based on output format
 */

import { OutputFormat, GeneratorConfig } from '../types';
import { BaseGenerator } from './base-generator';
import { HtmlGenerator } from './html-generator';
import { MarkdownGenerator } from './markdown-generator';
import { PdfGenerator } from './pdf-generator';
import { logger } from '../utils';

export class GeneratorFactory {
  /**
   * Create generator based on output format
   */
  static createGenerator(config: GeneratorConfig): BaseGenerator {
    logger.debug('Creating generator', { format: config.outputFormat });

    switch (config.outputFormat) {
      case OutputFormat.HTML:
        return new HtmlGenerator(config);

      case OutputFormat.MARKDOWN:
        return new MarkdownGenerator(config);

      case OutputFormat.PDF:
        return new PdfGenerator(config);

      default:
        logger.warn('Unknown output format, defaulting to HTML', {
          format: config.outputFormat
        });
        return new HtmlGenerator(config);
    }
  }

  /**
   * Get available output formats
   */
  static getAvailableFormats(): Array<{ format: OutputFormat; description: string; extension: string }> {
    return [
      {
        format: OutputFormat.PDF,
        description: 'Portable Document Format - Professional, print-ready documents',
        extension: '.pdf'
      },
      {
        format: OutputFormat.HTML,
        description: 'HTML - Web-friendly format with syntax highlighting',
        extension: '.html'
      },
      {
        format: OutputFormat.MARKDOWN,
        description: 'Markdown - Plain text format, easy to edit and version control',
        extension: '.md'
      }
    ];
  }
}
