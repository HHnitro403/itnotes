/**
 * PDF Generator
 * Generates PDF output using pdf-lib
 */

import { PDFDocument, rgb, StandardFonts, PDFPage, PDFFont, RGB } from 'pdf-lib';
import {
  Document,
  GenerationResult,
  ContentBlock,
  DocumentSection
} from '../types';
import { BaseGenerator } from './base-generator';
import { logger } from '../utils';

interface TextStyle {
  font: PDFFont;
  size: number;
  color: RGB;
}

export class PdfGenerator extends BaseGenerator {
  private pdfDoc!: PDFDocument;
  private currentPage!: PDFPage;
  private currentY: number = 0;
  private pageMargin = 50;
  private lineHeight = 1.5;
  private pageNumber = 0;

  // Fonts
  private fonts: {
    regular: PDFFont;
    bold: PDFFont;
    italic: PDFFont;
    mono: PDFFont;
  } | null = null;

  async generate(document: Document): Promise<GenerationResult> {
    try {
      logger.info('Generating PDF output');

      const startTime = Date.now();

      // Validate document
      const validationErrors = this.validate(document);
      if (validationErrors.length > 0) {
        return this.createErrorResult(validationErrors.join(', '));
      }

      // Initialize PDF
      await this.initializePdf();

      // Build PDF content
      await this.buildPdf(document);

      // Add page numbers if requested
      if (this.config.settings.includePageNumbers) {
        this.addPageNumbers();
      }

      // Serialize PDF
      const pdfBytes = await this.pdfDoc.save();
      const buffer = Buffer.from(pdfBytes);

      const generationTime = Date.now() - startTime;
      const pageCount = this.pdfDoc.getPageCount();

      logger.info('PDF generation completed', { generationTime, pageCount });

      return this.createSuccessResult(buffer, this.config.outputPath, {
        generationTime,
        pageCount
      });
    } catch (error) {
      return this.createErrorResult('Failed to generate PDF', error);
    }
  }

  getFileExtension(): string {
    return '.pdf';
  }

  /**
   * Initialize PDF document and fonts
   */
  private async initializePdf(): Promise<void> {
    this.pdfDoc = await PDFDocument.create();

    // Load fonts
    this.fonts = {
      regular: await this.pdfDoc.embedFont(StandardFonts.Helvetica),
      bold: await this.pdfDoc.embedFont(StandardFonts.HelveticaBold),
      italic: await this.pdfDoc.embedFont(StandardFonts.HelveticaOblique),
      mono: await this.pdfDoc.embedFont(StandardFonts.Courier)
    };

    // Create first page
    this.addNewPage();
  }

  /**
   * Add a new page
   */
  private addNewPage(): void {
    this.currentPage = this.pdfDoc.addPage();
    this.currentY = this.currentPage.getHeight() - this.pageMargin;
    this.pageNumber++;
  }

  /**
   * Build PDF content
   */
  private async buildPdf(document: Document): Promise<void> {
    if (!this.fonts) throw new Error('Fonts not initialized');

    // Title
    this.drawText(document.title, {
      font: this.fonts!.bold,
      size: 24,
      color: rgb(0.17, 0.24, 0.31)
    });
    this.currentY -= 20;

    // Description
    if (document.description) {
      this.drawText(document.description, {
        font: this.fonts!.italic,
        size: 12,
        color: rgb(0.4, 0.4, 0.4)
      });
      this.currentY -= 15;
    }

    // Metadata
    this.drawHorizontalLine();
    this.currentY -= 10;

    if (document.metadata.author) {
      this.drawText(`Author: ${document.metadata.author}`, {
        font: this.fonts!.regular,
        size: 10,
        color: rgb(0.5, 0.5, 0.5)
      });
      this.currentY -= 5;
    }

    this.drawText(`Created: ${document.metadata.created.toLocaleDateString()}`, {
      font: this.fonts!.regular,
      size: 10,
      color: rgb(0.5, 0.5, 0.5)
    });
    this.currentY -= 10;

    this.drawHorizontalLine();
    this.currentY -= 20;

    // Table of Contents
    if (this.config.settings.includeTableOfContents) {
      this.drawTableOfContents(document);
      this.currentY -= 30;
    }

    // Sections
    for (const section of document.sections) {
      await this.drawSection(section);
    }
  }

  /**
   * Draw table of contents
   */
  private drawTableOfContents(document: Document): void {
    if (!this.fonts) return;

    this.drawText('Table of Contents', {
      font: this.fonts!.bold,
      size: 16,
      color: rgb(0.17, 0.24, 0.31)
    });
    this.currentY -= 15;

    const toc = this.generateTableOfContents(document);

    for (const item of toc) {
      const indent = 15 * item.level;
      this.checkPageBreak(15);

      this.drawText(item.title, {
        font: this.fonts!.regular,
        size: 11,
        color: rgb(0.2, 0.4, 0.8)
      }, indent);

      this.currentY -= 5;
    }
  }

  /**
   * Draw section
   */
  private async drawSection(section: DocumentSection): Promise<void> {
    if (!this.fonts) return;

    this.checkPageBreak(50);

    // Section title
    this.drawText(section.title, {
      font: this.fonts!.bold,
      size: 18,
      color: rgb(0.17, 0.24, 0.31)
    });
    this.currentY -= 10;

    // Category badge
    const category = this.formatCategory(section.category);
    this.drawCategoryBadge(category);
    this.currentY -= 20;

    // Content blocks
    for (const block of section.content) {
      await this.drawContentBlock(block);
    }

    this.currentY -= 20;
  }

  /**
   * Draw content block
   */
  private async drawContentBlock(block: ContentBlock): Promise<void> {
    if (!this.fonts) return;

    switch (block.type) {
      case 'text':
        this.drawParagraph(block.content);
        break;

      case 'heading':
        this.checkPageBreak(30);
        const size = Math.max(16 - (block.level * 2), 11);
        this.drawText(block.content, {
          font: this.fonts!.bold,
          size,
          color: rgb(0.2, 0.29, 0.37)
        });
        this.currentY -= 15;
        break;

      case 'code':
        this.drawCodeBlock(block);
        break;

      case 'list':
        this.drawList(block);
        break;

      case 'table':
        this.drawTable(block);
        break;

      case 'diagram':
        this.drawDiagramPlaceholder(block);
        break;
    }
  }

  /**
   * Draw paragraph with word wrapping
   */
  private drawParagraph(text: string): void {
    if (!this.fonts) return;

    const style: TextStyle = {
      font: this.fonts!.regular,
      size: this.config.settings.fontSize,
      color: rgb(0.2, 0.2, 0.2)
    };

    const maxWidth = this.currentPage.getWidth() - (this.pageMargin * 2);
    const lines = this.wrapText(text, maxWidth, style);

    for (const line of lines) {
      this.checkPageBreak(style.size * this.lineHeight);
      this.drawText(line, style);
      this.currentY -= style.size * this.lineHeight;
    }

    this.currentY -= 10;
  }

  /**
   * Draw code block
   */
  private drawCodeBlock(block: any): void {
    if (!this.fonts) return;

    const { code, caption } = block.codeBlock;

    this.checkPageBreak(100);

    // Caption
    if (caption) {
      this.drawText(caption, {
        font: this.fonts!.bold,
        size: 10,
        color: rgb(0.3, 0.3, 0.3)
      });
      this.currentY -= 15;
    }

    // Code background
    const lines = code.split('\n');
    const codeHeight = lines.length * 12 * this.lineHeight + 20;

    this.checkPageBreak(codeHeight);

    const bgY = this.currentY - codeHeight + 10;
    const bgWidth = this.currentPage.getWidth() - (this.pageMargin * 2);

    this.currentPage.drawRectangle({
      x: this.pageMargin,
      y: bgY,
      width: bgWidth,
      height: codeHeight,
      color: rgb(0.95, 0.95, 0.95),
      borderColor: rgb(0.8, 0.8, 0.8),
      borderWidth: 1
    });

    // Code text
    this.currentY -= 10;
    for (const line of lines) {
      this.checkPageBreak(12 * this.lineHeight);
      this.drawText(line || ' ', {
        font: this.fonts!.mono,
        size: 10,
        color: rgb(0.1, 0.1, 0.1)
      }, 10);
      this.currentY -= 12 * this.lineHeight;
    }

    this.currentY -= 20;
  }

  /**
   * Draw list
   */
  private drawList(block: any): void {
    if (!this.fonts) return;

    block.items.forEach((item: string, index: number) => {
      this.checkPageBreak(20);

      const bullet = block.ordered ? `${index + 1}.` : '•';
      const text = `${bullet} ${item}`;

      this.drawText(text, {
        font: this.fonts!.regular,
        size: this.config.settings.fontSize,
        color: rgb(0.2, 0.2, 0.2)
      }, 10);

      this.currentY -= this.config.settings.fontSize * this.lineHeight;
    });

    this.currentY -= 10;
  }

  /**
   * Draw table (simplified)
   */
  private drawTable(block: any): void {
    if (!this.fonts) return;

    this.checkPageBreak(100);

    const cellPadding = 5;
    const cellHeight = 20;
    const tableWidth = this.currentPage.getWidth() - (this.pageMargin * 2);
    const colWidth = tableWidth / block.headers.length;

    // Draw headers
    let x = this.pageMargin;
    block.headers.forEach((header: string) => {
      this.currentPage.drawRectangle({
        x,
        y: this.currentY - cellHeight,
        width: colWidth,
        height: cellHeight,
        color: rgb(0.17, 0.24, 0.31)
      });

      this.currentPage.drawText(header, {
        x: x + cellPadding,
        y: this.currentY - cellHeight + cellPadding + 5,
        size: 10,
        font: this.fonts!.bold,
        color: rgb(1, 1, 1)
      });

      x += colWidth;
    });

    this.currentY -= cellHeight;

    // Draw rows
    block.rows.forEach((row: string[]) => {
      this.checkPageBreak(cellHeight + 5);

      x = this.pageMargin;
      row.forEach((cell: string) => {
        this.currentPage.drawRectangle({
          x,
          y: this.currentY - cellHeight,
          width: colWidth,
          height: cellHeight,
          borderColor: rgb(0.8, 0.8, 0.8),
          borderWidth: 1
        });

        const cellText = cell.length > 30 ? cell.substring(0, 27) + '...' : cell;

        this.currentPage.drawText(cellText, {
          x: x + cellPadding,
          y: this.currentY - cellHeight + cellPadding + 5,
          size: 9,
          font: this.fonts!.regular,
          color: rgb(0.2, 0.2, 0.2)
        });

        x += colWidth;
      });

      this.currentY -= cellHeight;
    });

    this.currentY -= 20;
  }

  /**
   * Draw diagram placeholder
   */
  private drawDiagramPlaceholder(block: any): void {
    if (!this.fonts) return;

    this.checkPageBreak(100);

    const { caption } = block.diagram;

    if (caption) {
      this.drawText(caption, {
        font: this.fonts!.bold,
        size: 11,
        color: rgb(0.3, 0.3, 0.3)
      });
      this.currentY -= 15;
    }

    // Placeholder box
    const boxHeight = 100;
    this.currentPage.drawRectangle({
      x: this.pageMargin,
      y: this.currentY - boxHeight,
      width: this.currentPage.getWidth() - (this.pageMargin * 2),
      height: boxHeight,
      borderColor: rgb(0.7, 0.7, 0.7),
      borderWidth: 2,
      opacity: 0.1
    });

    this.drawText('[Diagram]', {
      font: this.fonts!.italic,
      size: 12,
      color: rgb(0.5, 0.5, 0.5)
    }, (this.currentPage.getWidth() / 2) - this.pageMargin);

    this.currentY -= boxHeight + 20;
  }

  /**
   * Draw text at current position
   */
  private drawText(text: string, style: TextStyle, xOffset: number = 0): void {
    this.currentPage.drawText(text, {
      x: this.pageMargin + xOffset,
      y: this.currentY,
      size: style.size,
      font: style.font,
      color: style.color
    });
  }

  /**
   * Draw horizontal line
   */
  private drawHorizontalLine(): void {
    const width = this.currentPage.getWidth() - (this.pageMargin * 2);
    this.currentPage.drawLine({
      start: { x: this.pageMargin, y: this.currentY },
      end: { x: this.pageMargin + width, y: this.currentY },
      thickness: 1,
      color: rgb(0.8, 0.8, 0.8)
    });
  }

  /**
   * Draw category badge
   */
  private drawCategoryBadge(category: string): void {
    if (!this.fonts) return;

    const badgeWidth = 150;
    const badgeHeight = 20;

    this.currentPage.drawRectangle({
      x: this.pageMargin,
      y: this.currentY - badgeHeight,
      width: badgeWidth,
      height: badgeHeight,
      color: rgb(0.2, 0.6, 0.86)
    });

    this.currentPage.drawText(category.toUpperCase(), {
      x: this.pageMargin + 10,
      y: this.currentY - badgeHeight + 6,
      size: 9,
      font: this.fonts!.bold,
      color: rgb(1, 1, 1)
    });
  }

  /**
   * Check if page break is needed
   */
  private checkPageBreak(requiredSpace: number): void {
    if (this.currentY - requiredSpace < this.pageMargin) {
      this.addNewPage();
    }
  }

  /**
   * Wrap text to fit width
   */
  private wrapText(text: string, maxWidth: number, style: TextStyle): string[] {
    const words = text.split(' ');
    const lines: string[] = [];
    let currentLine = '';

    for (const word of words) {
      const testLine = currentLine ? `${currentLine} ${word}` : word;
      const width = style.font.widthOfTextAtSize(testLine, style.size);

      if (width > maxWidth && currentLine) {
        lines.push(currentLine);
        currentLine = word;
      } else {
        currentLine = testLine;
      }
    }

    if (currentLine) {
      lines.push(currentLine);
    }

    return lines;
  }

  /**
   * Add page numbers to all pages
   */
  private addPageNumbers(): void {
    if (!this.fonts) return;

    const pages = this.pdfDoc.getPages();
    const totalPages = pages.length;

    pages.forEach((page, index) => {
      const pageNum = index + 1;
      const text = `Page ${pageNum} of ${totalPages}`;
      const textWidth = this.fonts!.regular.widthOfTextAtSize(text, 9);
      const x = (page.getWidth() - textWidth) / 2;

      page.drawText(text, {
        x,
        y: 30,
        size: 9,
        font: this.fonts!.regular,
        color: rgb(0.5, 0.5, 0.5)
      });
    });
  }

  /**
   * Format category name
   */
  private formatCategory(category: string): string {
    return category.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
  }
}
