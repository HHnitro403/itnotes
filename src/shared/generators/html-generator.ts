/**
 * HTML Generator
 * Generates HTML output with syntax highlighting
 */

import hljs from 'highlight.js';
import {
  Document,
  GenerationResult,
  ContentBlock,
  DocumentSection,
  SupportedLanguage
} from '../types';
import { BaseGenerator } from './base-generator';
import { logger } from '../utils';

export class HtmlGenerator extends BaseGenerator {
  async generate(document: Document): Promise<GenerationResult> {
    try {
      logger.info('Generating HTML output');

      const startTime = Date.now();

      // Validate document
      const validationErrors = this.validate(document);
      if (validationErrors.length > 0) {
        return this.createErrorResult(validationErrors.join(', '));
      }

      // Generate HTML
      const html = this.buildHtml(document);

      // Convert to buffer
      const buffer = Buffer.from(html, 'utf-8');

      const generationTime = Date.now() - startTime;

      logger.info('HTML generation completed', { generationTime });

      return this.createSuccessResult(buffer, this.config.outputPath, {
        generationTime
      });
    } catch (error) {
      return this.createErrorResult('Failed to generate HTML', error);
    }
  }

  getFileExtension(): string {
    return '.html';
  }

  /**
   * Build complete HTML document
   */
  private buildHtml(document: Document): string {
    const theme = this.config.settings.theme || 'professional';
    const styles = this.generateStyles(theme);
    const head = this.buildHead(document, styles);
    const body = this.buildBody(document);

    return `<!DOCTYPE html>
<html lang="en">
${head}
${body}
</html>`;
  }

  /**
   * Build HTML head section
   */
  private buildHead(document: Document, styles: string): string {
    return `<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${this.escapeHtml(document.title)}</title>
  <style>${styles}</style>
</head>`;
  }

  /**
   * Build HTML body section
   */
  private buildBody(document: Document): string {
    let bodyHtml = '<body>\n<div class="container">\n';

    // Title
    bodyHtml += `  <header>\n    <h1 class="document-title">${this.escapeHtml(document.title)}</h1>\n`;

    // Description
    if (document.description) {
      bodyHtml += `    <p class="document-description">${this.escapeHtml(document.description)}</p>\n`;
    }

    // Metadata
    if (document.metadata.author) {
      bodyHtml += `    <p class="document-meta">Author: ${this.escapeHtml(document.metadata.author)}</p>\n`;
    }

    bodyHtml += '  </header>\n\n';

    // Table of Contents
    if (this.config.settings.includeTableOfContents) {
      bodyHtml += this.buildTableOfContents(document);
    }

    // Sections
    bodyHtml += '  <main>\n';
    for (const section of document.sections) {
      bodyHtml += this.buildSection(section);
    }
    bodyHtml += '  </main>\n';

    // Footer
    bodyHtml += this.buildFooter(document);

    bodyHtml += '</div>\n</body>';

    return bodyHtml;
  }

  /**
   * Build table of contents
   */
  private buildTableOfContents(document: Document): string {
    const toc = this.generateTableOfContents(document);

    let tocHtml = '  <nav class="toc">\n';
    tocHtml += '    <h2>Table of Contents</h2>\n';
    tocHtml += '    <ul>\n';

    for (const item of toc) {
      const indent = '      ' + '  '.repeat(item.level - 1);
      tocHtml += `${indent}<li><a href="#${item.id}">${this.escapeHtml(item.title)}</a></li>\n`;
    }

    tocHtml += '    </ul>\n';
    tocHtml += '  </nav>\n\n';

    return tocHtml;
  }

  /**
   * Build section HTML
   */
  private buildSection(section: DocumentSection): string {
    let sectionHtml = `    <section id="${section.id}" class="section category-${section.category}">\n`;
    sectionHtml += `      <h2 class="section-title">${this.escapeHtml(section.title)}</h2>\n`;
    sectionHtml += `      <span class="category-badge">${this.formatCategory(section.category)}</span>\n`;

    // Content blocks
    for (const block of section.content) {
      sectionHtml += this.buildContentBlock(block);
    }

    sectionHtml += '    </section>\n\n';

    return sectionHtml;
  }

  /**
   * Build content block HTML
   */
  private buildContentBlock(block: ContentBlock): string {
    switch (block.type) {
      case 'text':
        return `      <p class="text-block">${this.escapeHtml(block.content)}</p>\n`;

      case 'heading':
        const level = Math.min(block.level + 2, 6); // h3-h6 (h1 is doc title, h2 is section)
        return `      <h${level} class="heading-block">${this.escapeHtml(block.content)}</h${level}>\n`;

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
   * Build code block with syntax highlighting
   */
  private buildCodeBlock(block: any): string {
    const { language, code, caption } = block.codeBlock;

    let html = '      <div class="code-block">\n';

    if (caption) {
      html += `        <div class="code-caption">${this.escapeHtml(caption)}</div>\n`;
    }

    // Syntax highlighting
    let highlightedCode: string;
    try {
      const langMap: { [key: string]: string } = {
        [SupportedLanguage.POWERSHELL]: 'powershell',
        [SupportedLanguage.BASH]: 'bash',
        [SupportedLanguage.CSHARP]: 'csharp',
        [SupportedLanguage.JAVA]: 'java',
        [SupportedLanguage.CPP]: 'cpp',
        [SupportedLanguage.PYTHON]: 'python',
        [SupportedLanguage.JAVASCRIPT]: 'javascript',
        [SupportedLanguage.TYPESCRIPT]: 'typescript',
        [SupportedLanguage.SQL]: 'sql',
        [SupportedLanguage.YAML]: 'yaml',
        [SupportedLanguage.JSON]: 'json',
        [SupportedLanguage.XML]: 'xml'
      };

      const hljsLang = langMap[language] || 'plaintext';
      highlightedCode = hljs.highlight(code, { language: hljsLang }).value;
    } catch (error) {
      // Fallback to escaped plain text
      highlightedCode = this.escapeHtml(code);
    }

    html += `        <pre><code class="language-${language}">${highlightedCode}</code></pre>\n`;
    html += '      </div>\n';

    return html;
  }

  /**
   * Build list block
   */
  private buildListBlock(block: any): string {
    const tag = block.ordered ? 'ol' : 'ul';
    let html = `      <${tag} class="list-block">\n`;

    for (const item of block.items) {
      html += `        <li>${this.escapeHtml(item)}</li>\n`;
    }

    html += `      </${tag}>\n`;

    return html;
  }

  /**
   * Build table block
   */
  private buildTableBlock(block: any): string {
    let html = '      <table class="table-block">\n';

    // Headers
    html += '        <thead>\n          <tr>\n';
    for (const header of block.headers) {
      html += `            <th>${this.escapeHtml(header)}</th>\n`;
    }
    html += '          </tr>\n        </thead>\n';

    // Rows
    html += '        <tbody>\n';
    for (const row of block.rows) {
      html += '          <tr>\n';
      for (const cell of row) {
        html += `            <td>${this.escapeHtml(cell)}</td>\n`;
      }
      html += '          </tr>\n';
    }
    html += '        </tbody>\n';

    html += '      </table>\n';

    return html;
  }

  /**
   * Build diagram block (placeholder for Mermaid)
   */
  private buildDiagramBlock(block: any): string {
    const { type, content, caption } = block.diagram;

    let html = '      <div class="diagram-block">\n';

    if (caption) {
      html += `        <div class="diagram-caption">${this.escapeHtml(caption)}</div>\n`;
    }

    html += `        <div class="mermaid">\n${content}\n        </div>\n`;
    html += '      </div>\n';

    return html;
  }

  /**
   * Build footer
   */
  private buildFooter(document: Document): string {
    const date = document.metadata.created.toLocaleDateString();
    return `  <footer>\n    <p>Generated on ${date}</p>\n  </footer>\n`;
  }

  /**
   * Format category name
   */
  private formatCategory(category: string): string {
    return category.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
  }

  /**
   * Generate CSS styles
   */
  private generateStyles(theme: string): string {
    const baseStyles = `
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }

    body {
      font-family: ${this.config.settings.fontFamily}, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
      font-size: ${this.config.settings.fontSize}pt;
      line-height: 1.6;
      color: #333;
      background: #f5f5f5;
    }

    .container {
      max-width: 900px;
      margin: 0 auto;
      padding: 40px 20px;
      background: white;
      box-shadow: 0 2px 10px rgba(0,0,0,0.1);
    }

    header {
      border-bottom: 3px solid #2c3e50;
      padding-bottom: 20px;
      margin-bottom: 30px;
    }

    .document-title {
      font-size: 2.5em;
      color: #2c3e50;
      margin-bottom: 10px;
    }

    .document-description {
      font-size: 1.2em;
      color: #666;
      margin-bottom: 10px;
    }

    .document-meta {
      color: #999;
      font-size: 0.9em;
    }

    .toc {
      background: #f8f9fa;
      border-left: 4px solid #2c3e50;
      padding: 20px;
      margin: 30px 0;
    }

    .toc h2 {
      color: #2c3e50;
      margin-bottom: 15px;
      font-size: 1.5em;
    }

    .toc ul {
      list-style: none;
    }

    .toc li {
      margin: 8px 0;
    }

    .toc a {
      color: #3498db;
      text-decoration: none;
      transition: color 0.2s;
    }

    .toc a:hover {
      color: #2980b9;
      text-decoration: underline;
    }

    .section {
      margin: 40px 0;
      padding: 20px;
      border-left: 4px solid #3498db;
      background: #fafafa;
    }

    .section-title {
      color: #2c3e50;
      font-size: 1.8em;
      margin-bottom: 15px;
    }

    .category-badge {
      display: inline-block;
      background: #3498db;
      color: white;
      padding: 4px 12px;
      border-radius: 3px;
      font-size: 0.75em;
      text-transform: uppercase;
      font-weight: bold;
      margin-bottom: 15px;
    }

    .heading-block {
      color: #34495e;
      margin: 20px 0 10px 0;
    }

    .text-block {
      margin: 15px 0;
      line-height: 1.8;
    }

    .code-block {
      margin: 20px 0;
      background: #282c34;
      border-radius: 5px;
      overflow: hidden;
    }

    .code-caption {
      background: #1e2127;
      color: #abb2bf;
      padding: 8px 15px;
      font-size: 0.9em;
      border-bottom: 1px solid #3e4451;
    }

    .code-block pre {
      margin: 0;
      padding: 15px;
      overflow-x: auto;
    }

    .code-block code {
      font-family: 'Consolas', 'Monaco', 'Courier New', monospace;
      font-size: 0.9em;
      color: #abb2bf;
      line-height: 1.5;
    }

    .list-block {
      margin: 15px 0;
      padding-left: 30px;
    }

    .list-block li {
      margin: 8px 0;
    }

    .table-block {
      margin: 20px 0;
      width: 100%;
      border-collapse: collapse;
      border: 1px solid #ddd;
    }

    .table-block th,
    .table-block td {
      padding: 12px;
      text-align: left;
      border: 1px solid #ddd;
    }

    .table-block th {
      background: #2c3e50;
      color: white;
      font-weight: bold;
    }

    .table-block tr:nth-child(even) {
      background: #f8f9fa;
    }

    .diagram-block {
      margin: 20px 0;
      padding: 20px;
      background: white;
      border: 1px solid #ddd;
      border-radius: 5px;
    }

    .diagram-caption {
      font-weight: bold;
      color: #2c3e50;
      margin-bottom: 10px;
    }

    footer {
      margin-top: 50px;
      padding-top: 20px;
      border-top: 1px solid #ddd;
      text-align: center;
      color: #999;
      font-size: 0.9em;
    }

    @media print {
      body {
        background: white;
      }

      .container {
        box-shadow: none;
        max-width: 100%;
      }

      .section {
        page-break-inside: avoid;
      }
    }

    /* Highlight.js theme override for dark code blocks */
    .hljs {
      background: #282c34;
      color: #abb2bf;
    }
    `;

    return baseStyles;
  }
}
