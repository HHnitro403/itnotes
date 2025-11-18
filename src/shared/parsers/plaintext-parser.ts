/**
 * Plain Text Parser
 * Parses plain text content with intelligent section detection
 */

import {
  Document,
  ParseResult,
  DocumentSection,
  ContentBlock,
  TextBlock,
  CodeContentBlock,
  HeadingBlock,
  ListBlock,
  TemplateType,
  DocumentCategory,
  SupportedLanguage
} from '../types';
import { BaseParser } from './base-parser';
import { generateDocumentId, generateSectionId, generateBlockId, logger } from '../utils';

export class PlainTextParser extends BaseParser {
  async parse(content: string): Promise<ParseResult> {
    try {
      logger.info('Parsing plain text content');

      const lines = content.split('\n');

      // Extract title (first non-empty line or first line that looks like a title)
      const title = this.extractTitle(lines);

      // Build sections
      const sections = this.buildSections(lines);

      // Create document
      const document: Document = {
        id: generateDocumentId(),
        title: title || 'Untitled Document',
        template: TemplateType.KNOWLEDGE_BASE,
        sections,
        metadata: {
          created: new Date(),
          modified: new Date()
        },
        settings: {
          includeTableOfContents: true,
          includePageNumbers: true,
          syntaxHighlighting: true,
          codeLineNumbers: true,
          theme: 'professional',
          fontSize: 12,
          fontFamily: 'Arial'
        }
      };

      // Validate
      const validationErrors = this.validate(document);
      if (validationErrors.some(e => e.severity === 'error')) {
        return {
          success: false,
          errors: validationErrors
        };
      }

      logger.info('Plain text parsing completed successfully');
      return this.createSuccessResult(
        document,
        validationErrors.filter(e => e.severity === 'warning').map(e => e.message)
      );
    } catch (error) {
      return this.createErrorResult('Failed to parse plain text content', error);
    }
  }

  /**
   * Extract document title from lines
   */
  private extractTitle(lines: string[]): string | null {
    // Look for first non-empty line that could be a title
    for (const line of lines) {
      const trimmed = line.trim();
      if (trimmed.length > 0 && trimmed.length < 100) {
        // Check if it looks like a title (all caps, followed by underline, etc.)
        if (
          trimmed === trimmed.toUpperCase() ||
          /^=+$/.test(lines[lines.indexOf(line) + 1]?.trim() || '') ||
          /-{3,}/.test(lines[lines.indexOf(line) + 1]?.trim() || '')
        ) {
          return trimmed;
        }
        // Otherwise, use first line as title
        return trimmed;
      }
    }
    return null;
  }

  /**
   * Build sections from lines
   */
  private buildSections(lines: string[]): DocumentSection[] {
    const sections: DocumentSection[] = [];
    let currentSection: DocumentSection | null = null;
    let currentParagraph: string[] = [];
    let inCodeBlock = false;
    let codeBlockLines: string[] = [];
    let codeBlockLanguage: SupportedLanguage = SupportedLanguage.BASH;

    const flushParagraph = () => {
      if (currentParagraph.length > 0 && currentSection) {
        const text = currentParagraph.join('\n').trim();
        if (text) {
          currentSection.content.push(this.createTextBlock(text));
        }
        currentParagraph = [];
      }
    };

    const flushCodeBlock = () => {
      if (codeBlockLines.length > 0 && currentSection) {
        currentSection.content.push(this.createCodeBlock(
          codeBlockLines.join('\n'),
          codeBlockLanguage
        ));
        codeBlockLines = [];
      }
    };

    let skipFirstLine = false;

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const trimmed = line.trim();

      // Skip title line
      if (i === 0 && !skipFirstLine) {
        skipFirstLine = true;
        continue;
      }

      // Detect section headers
      if (this.isSectionHeader(line, lines[i + 1])) {
        flushParagraph();
        flushCodeBlock();

        // Save previous section
        if (currentSection) {
          sections.push(currentSection);
        }

        // Create new section
        currentSection = {
          id: generateSectionId(),
          title: trimmed || `Section ${sections.length + 1}`,
          category: DocumentCategory.GENERAL,
          content: []
        };

        // Skip underline if present
        if (lines[i + 1] && /^[=\-]{3,}$/.test(lines[i + 1].trim())) {
          i++;
        }
        continue;
      }

      // Detect code blocks (indented lines or lines that look like code)
      if (this.looksLikeCode(line)) {
        if (!inCodeBlock) {
          flushParagraph();
          inCodeBlock = true;
          codeBlockLanguage = this.detectLanguageFromCode(line);
        }
        codeBlockLines.push(line);
        continue;
      } else if (inCodeBlock) {
        // End of code block
        flushCodeBlock();
        inCodeBlock = false;
      }

      // Detect lists
      if (this.isListItem(trimmed)) {
        flushParagraph();

        if (!currentSection) {
          currentSection = this.createDefaultSection(sections.length);
        }

        // Collect list items
        const listItems: string[] = [];
        const isOrdered = /^\d+[\.)]\s/.test(trimmed);

        while (i < lines.length && this.isListItem(lines[i].trim())) {
          const item = lines[i].trim().replace(/^[-*+•]\s+|^\d+[\.)]\s+/, '');
          listItems.push(item);
          i++;
        }
        i--; // Back up one line

        currentSection.content.push(this.createListBlock(listItems, isOrdered));
        continue;
      }

      // Empty line - paragraph break
      if (trimmed === '') {
        flushParagraph();
        continue;
      }

      // Regular text
      if (!currentSection) {
        currentSection = this.createDefaultSection(sections.length);
      }

      currentParagraph.push(line);
    }

    // Flush remaining content
    flushParagraph();
    flushCodeBlock();

    if (currentSection) {
      sections.push(currentSection);
    }

    // If no sections were created, create a default one
    if (sections.length === 0) {
      sections.push(this.createDefaultSection(0));
    }

    return sections;
  }

  /**
   * Check if line is a section header
   */
  private isSectionHeader(line: string, nextLine?: string): boolean {
    const trimmed = line.trim();

    // All caps line
    if (trimmed.length > 0 && trimmed === trimmed.toUpperCase() && trimmed.length < 100) {
      return true;
    }

    // Underlined header
    if (nextLine && /^[=\-]{3,}$/.test(nextLine.trim())) {
      return true;
    }

    // Numbered section (e.g., "1. Introduction", "Section 1:")
    if (/^\d+[\.)]\s+[A-Z]/.test(trimmed) || /^Section\s+\d+/i.test(trimmed)) {
      return true;
    }

    return false;
  }

  /**
   * Check if line looks like code
   */
  private looksLikeCode(line: string): boolean {
    // Indented (4+ spaces or tab)
    if (/^(\t|    )/.test(line)) {
      return true;
    }

    const trimmed = line.trim();

    // Common code patterns
    const codePatterns = [
      /^(function|def|class|public|private|protected|const|let|var|import|export)\s+/,
      /^(if|else|while|for|foreach|switch|case)\s*\(/,
      /[{};]$/,
      /^\$|^>|^\w+@\w+:/,  // Shell prompts
      /^\w+\s*=\s*.+;?$/,   // Variable assignments
      /^\/\/|^#|^\/\*/     // Comments
    ];

    return codePatterns.some(pattern => pattern.test(trimmed));
  }

  /**
   * Detect programming language from code
   */
  private detectLanguageFromCode(code: string): SupportedLanguage {
    const trimmed = code.trim();

    // PowerShell indicators
    if (/^\$|Get-|Set-|New-|Remove-/i.test(trimmed)) {
      return SupportedLanguage.POWERSHELL;
    }

    // Bash indicators
    if (/^(#!\/bin\/bash|sudo|apt|yum|chmod|chown)/.test(trimmed)) {
      return SupportedLanguage.BASH;
    }

    // Python indicators
    if (/^(def |import |from |class |\s+return)/.test(trimmed)) {
      return SupportedLanguage.PYTHON;
    }

    // Java/C# indicators
    if (/^(public |private |protected |class |interface )/.test(trimmed)) {
      return SupportedLanguage.JAVA;
    }

    // Default to bash
    return SupportedLanguage.BASH;
  }

  /**
   * Check if line is a list item
   */
  private isListItem(line: string): boolean {
    return /^[-*+•]\s+/.test(line) || /^\d+[\.)]\s+/.test(line);
  }

  /**
   * Create default section
   */
  private createDefaultSection(index: number): DocumentSection {
    return {
      id: generateSectionId(),
      title: index === 0 ? 'Content' : `Section ${index + 1}`,
      category: DocumentCategory.GENERAL,
      content: []
    };
  }

  /**
   * Create text block
   */
  private createTextBlock(text: string): TextBlock {
    return {
      id: generateBlockId(),
      type: 'text',
      content: text,
      formatted: false
    };
  }

  /**
   * Create code block
   */
  private createCodeBlock(code: string, language: SupportedLanguage): CodeContentBlock {
    return {
      id: generateBlockId(),
      type: 'code',
      codeBlock: {
        language,
        code: code.trim(),
        lineNumbers: true
      }
    };
  }

  /**
   * Create list block
   */
  private createListBlock(items: string[], ordered: boolean): ListBlock {
    return {
      id: generateBlockId(),
      type: 'list',
      items,
      ordered
    };
  }
}
