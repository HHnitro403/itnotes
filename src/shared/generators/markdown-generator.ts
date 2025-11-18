/**
 * Markdown Generator
 * Generates clean Markdown output
 */

import {
  Document,
  GenerationResult,
  ContentBlock,
  DocumentSection
} from '../types';
import { BaseGenerator } from './base-generator';
import { logger } from '../utils';

export class MarkdownGenerator extends BaseGenerator {
  async generate(document: Document): Promise<GenerationResult> {
    try {
      logger.info('Generating Markdown output');

      const startTime = Date.now();

      // Validate document
      const validationErrors = this.validate(document);
      if (validationErrors.length > 0) {
        return this.createErrorResult(validationErrors.join(', '));
      }

      // Generate Markdown
      const markdown = this.buildMarkdown(document);

      // Convert to buffer
      const buffer = Buffer.from(markdown, 'utf-8');

      const generationTime = Date.now() - startTime;

      logger.info('Markdown generation completed', { generationTime });

      return this.createSuccessResult(buffer, this.config.outputPath, {
        generationTime
      });
    } catch (error) {
      return this.createErrorResult('Failed to generate Markdown', error);
    }
  }

  getFileExtension(): string {
    return '.md';
  }

  /**
   * Build complete Markdown document
   */
  private buildMarkdown(document: Document): string {
    let md = '';

    // Title
    md += `# ${document.title}\n\n`;

    // Description
    if (document.description) {
      md += `${document.description}\n\n`;
    }

    // Metadata
    md += '---\n\n';
    if (document.metadata.author) {
      md += `**Author:** ${document.metadata.author}\n\n`;
    }
    md += `**Created:** ${document.metadata.created.toLocaleDateString()}\n\n`;
    if (document.metadata.version) {
      md += `**Version:** ${document.metadata.version}\n\n`;
    }
    if (document.metadata.tags && document.metadata.tags.length > 0) {
      md += `**Tags:** ${document.metadata.tags.join(', ')}\n\n`;
    }
    md += '---\n\n';

    // Table of Contents
    if (this.config.settings.includeTableOfContents) {
      md += this.buildTableOfContents(document);
    }

    // Sections
    for (const section of document.sections) {
      md += this.buildSection(section);
    }

    // Footer
    md += '\n---\n\n';
    md += `*Generated on ${new Date().toLocaleDateString()}*\n`;

    return md;
  }

  /**
   * Build table of contents
   */
  private buildTableOfContents(document: Document): string {
    const toc = this.generateTableOfContents(document);

    let md = '## Table of Contents\n\n';

    for (const item of toc) {
      const indent = '  '.repeat(item.level - 1);
      const anchor = this.createAnchor(item.title);
      md += `${indent}- [${item.title}](#${anchor})\n`;
    }

    md += '\n';

    return md;
  }

  /**
   * Build section Markdown
   */
  private buildSection(section: DocumentSection): string {
    let md = `## ${section.title}\n\n`;

    // Category badge
    const category = this.formatCategory(section.category);
    md += `*Category: ${category}*\n\n`;

    // Content blocks
    for (const block of section.content) {
      md += this.buildContentBlock(block);
    }

    md += '\n';

    return md;
  }

  /**
   * Build content block Markdown
   */
  private buildContentBlock(block: ContentBlock): string {
    switch (block.type) {
      case 'text':
        return `${block.content}\n\n`;

      case 'heading':
        const hashes = '#'.repeat(Math.min(block.level + 2, 6));
        return `${hashes} ${block.content}\n\n`;

      case 'code':
        return this.buildCodeBlock(block);

      case 'list':
        return this.buildListBlock(block);

      case 'table':
        return this.buildTableBlock(block);

      case 'diagram':
        return this.buildDiagramBlock(block);

      default:
        return '';
    }
  }

  /**
   * Build code block
   */
  private buildCodeBlock(block: any): string {
    const { language, code, caption } = block.codeBlock;

    let md = '';

    if (caption) {
      md += `**${caption}**\n\n`;
    }

    md += `\`\`\`${language}\n${code}\n\`\`\`\n\n`;

    return md;
  }

  /**
   * Build list block
   */
  private buildListBlock(block: any): string {
    let md = '';

    block.items.forEach((item: string, index: number) => {
      if (block.ordered) {
        md += `${index + 1}. ${item}\n`;
      } else {
        md += `- ${item}\n`;
      }
    });

    md += '\n';

    return md;
  }

  /**
   * Build table block
   */
  private buildTableBlock(block: any): string {
    let md = '';

    // Headers
    md += '| ' + block.headers.join(' | ') + ' |\n';

    // Separator
    md += '| ' + block.headers.map(() => '---').join(' | ') + ' |\n';

    // Rows
    for (const row of block.rows) {
      md += '| ' + row.join(' | ') + ' |\n';
    }

    md += '\n';

    return md;
  }

  /**
   * Build diagram block
   */
  private buildDiagramBlock(block: any): string {
    const { content, caption } = block.diagram;

    let md = '';

    if (caption) {
      md += `**${caption}**\n\n`;
    }

    md += `\`\`\`mermaid\n${content}\n\`\`\`\n\n`;

    return md;
  }

  /**
   * Create anchor from title
   */
  private createAnchor(title: string): string {
    return title
      .toLowerCase()
      .replace(/[^\w\s-]/g, '')
      .replace(/\s+/g, '-');
  }

  /**
   * Format category name
   */
  private formatCategory(category: string): string {
    return category.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
  }
}
