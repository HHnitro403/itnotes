/**
 * Markdown Parser
 * Parses Markdown content into structured documents
 */

import { marked, Token, Tokens } from 'marked';
import {
  Document,
  ParseResult,
  DocumentSection,
  ContentBlock,
  TextBlock,
  CodeContentBlock,
  HeadingBlock,
  ListBlock,
  TableBlock,
  TemplateType,
  DocumentCategory,
  SupportedLanguage
} from '../types';
import { BaseParser } from './base-parser';
import { generateDocumentId, generateSectionId, generateBlockId, logger } from '../utils';

export class MarkdownParser extends BaseParser {
  async parse(content: string): Promise<ParseResult> {
    try {
      logger.info('Parsing Markdown content');

      // Parse markdown into tokens
      const tokens = marked.lexer(content);

      // Extract document title (first h1)
      const title = this.extractTitle(tokens);

      // Build sections from tokens
      const sections = this.buildSections(tokens);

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

      logger.info('Markdown parsing completed successfully');
      return this.createSuccessResult(
        document,
        validationErrors.filter(e => e.severity === 'warning').map(e => e.message)
      );
    } catch (error) {
      return this.createErrorResult('Failed to parse Markdown content', error);
    }
  }

  /**
   * Extract document title from tokens
   */
  private extractTitle(tokens: Token[]): string | null {
    const firstHeading = tokens.find(
      token => token.type === 'heading' && (token as Tokens.Heading).depth === 1
    ) as Tokens.Heading | undefined;

    return firstHeading?.text || null;
  }

  /**
   * Build document sections from tokens
   */
  private buildSections(tokens: Token[]): DocumentSection[] {
    const sections: DocumentSection[] = [];
    let currentSection: DocumentSection | null = null;
    let skipFirstH1 = true;

    for (const token of tokens) {
      // Start new section on h2
      if (token.type === 'heading') {
        const heading = token as Tokens.Heading;

        // Skip first h1 (used as document title)
        if (heading.depth === 1 && skipFirstH1) {
          skipFirstH1 = false;
          continue;
        }

        if (heading.depth === 2) {
          // Save previous section
          if (currentSection) {
            sections.push(currentSection);
          }

          // Create new section
          currentSection = {
            id: generateSectionId(),
            title: heading.text,
            category: DocumentCategory.GENERAL,
            content: []
          };
        } else if (currentSection) {
          // Add as content block to current section
          const block = this.createHeadingBlock(heading);
          currentSection.content.push(block);
        }
      } else if (currentSection) {
        // Add other content to current section
        const block = this.tokenToContentBlock(token);
        if (block) {
          currentSection.content.push(block);
        }
      }
    }

    // Add last section
    if (currentSection) {
      sections.push(currentSection);
    }

    // If no sections were created, create a default one
    if (sections.length === 0 && tokens.length > 0) {
      const defaultSection: DocumentSection = {
        id: generateSectionId(),
        title: 'Content',
        category: DocumentCategory.GENERAL,
        content: tokens
          .map(token => this.tokenToContentBlock(token))
          .filter((block): block is ContentBlock => block !== null)
      };
      sections.push(defaultSection);
    }

    return sections;
  }

  /**
   * Create heading content block
   */
  private createHeadingBlock(heading: Tokens.Heading): HeadingBlock {
    return {
      id: generateBlockId(),
      type: 'heading',
      level: Math.min(heading.depth, 6) as 1 | 2 | 3 | 4 | 5 | 6,
      content: heading.text
    };
  }

  /**
   * Convert marked token to ContentBlock
   */
  private tokenToContentBlock(token: Token): ContentBlock | null {
    switch (token.type) {
      case 'paragraph':
        return this.createTextBlock((token as Tokens.Paragraph).text);

      case 'code':
        return this.createCodeBlock(token as Tokens.Code);

      case 'list':
        return this.createListBlock(token as Tokens.List);

      case 'table':
        return this.createTableBlock(token as Tokens.Table);

      case 'heading':
        return this.createHeadingBlock(token as Tokens.Heading);

      default:
        // For other types, try to extract text
        if ('text' in token) {
          return this.createTextBlock(String(token.text));
        }
        return null;
    }
  }

  /**
   * Create text content block
   */
  private createTextBlock(text: string): TextBlock {
    return {
      id: generateBlockId(),
      type: 'text',
      content: text,
      formatted: true
    };
  }

  /**
   * Create code content block
   */
  private createCodeBlock(codeToken: Tokens.Code): CodeContentBlock {
    const language = this.mapLanguage(codeToken.lang || 'plaintext');

    return {
      id: generateBlockId(),
      type: 'code',
      codeBlock: {
        language,
        code: codeToken.text,
        lineNumbers: true
      }
    };
  }

  /**
   * Create list content block
   */
  private createListBlock(listToken: Tokens.List): ListBlock {
    const items = listToken.items.map(item => item.text);

    return {
      id: generateBlockId(),
      type: 'list',
      items,
      ordered: listToken.ordered
    };
  }

  /**
   * Create table content block
   */
  private createTableBlock(tableToken: Tokens.Table): TableBlock {
    const headers = tableToken.header.map(cell => cell.text);
    const rows = tableToken.rows.map(row => row.map(cell => cell.text));

    return {
      id: generateBlockId(),
      type: 'table',
      headers,
      rows
    };
  }

  /**
   * Map language strings to SupportedLanguage enum
   */
  private mapLanguage(lang: string): SupportedLanguage {
    const langMap: { [key: string]: SupportedLanguage } = {
      'powershell': SupportedLanguage.POWERSHELL,
      'ps1': SupportedLanguage.POWERSHELL,
      'bash': SupportedLanguage.BASH,
      'sh': SupportedLanguage.BASH,
      'shell': SupportedLanguage.BASH,
      'csharp': SupportedLanguage.CSHARP,
      'cs': SupportedLanguage.CSHARP,
      'c#': SupportedLanguage.CSHARP,
      'java': SupportedLanguage.JAVA,
      'cpp': SupportedLanguage.CPP,
      'c++': SupportedLanguage.CPP,
      'python': SupportedLanguage.PYTHON,
      'py': SupportedLanguage.PYTHON,
      'javascript': SupportedLanguage.JAVASCRIPT,
      'js': SupportedLanguage.JAVASCRIPT,
      'typescript': SupportedLanguage.TYPESCRIPT,
      'ts': SupportedLanguage.TYPESCRIPT,
      'sql': SupportedLanguage.SQL,
      'yaml': SupportedLanguage.YAML,
      'yml': SupportedLanguage.YAML,
      'json': SupportedLanguage.JSON,
      'xml': SupportedLanguage.XML
    };

    return langMap[lang.toLowerCase()] || SupportedLanguage.BASH;
  }
}
