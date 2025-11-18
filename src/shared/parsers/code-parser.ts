/**
 * Code Comment Parser
 * Extracts documentation from code comments
 */

import {
  Document,
  ParseResult,
  DocumentSection,
  ContentBlock,
  TextBlock,
  CodeContentBlock,
  TemplateType,
  DocumentCategory,
  SupportedLanguage
} from '../types';
import { BaseParser } from './base-parser';
import { generateDocumentId, generateSectionId, generateBlockId, logger } from '../utils';

interface CommentBlock {
  type: 'single' | 'multi' | 'doc';
  content: string;
  startLine: number;
  endLine: number;
  language: SupportedLanguage;
}

export class CodeCommentParser extends BaseParser {
  async parse(content: string): Promise<ParseResult> {
    try {
      logger.info('Parsing code comments');

      // Detect language
      const language = this.detectLanguage(content);

      // Extract comment blocks
      const commentBlocks = this.extractComments(content, language);

      // Extract code blocks (non-comment code)
      const codeBlocks = this.extractCodeSections(content, commentBlocks);

      // Build sections from comments and code
      const sections = this.buildSections(commentBlocks, codeBlocks, language);

      // Generate title from first comment or use default
      const title = this.extractTitleFromComments(commentBlocks) || 'Code Documentation';

      // Create document
      const document: Document = {
        id: generateDocumentId(),
        title,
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
          fontFamily: 'Consolas'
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

      logger.info('Code comment parsing completed successfully');
      return this.createSuccessResult(
        document,
        validationErrors.filter(e => e.severity === 'warning').map(e => e.message)
      );
    } catch (error) {
      return this.createErrorResult('Failed to parse code comments', error);
    }
  }

  /**
   * Detect programming language from code
   */
  private detectLanguage(content: string): SupportedLanguage {
    // PowerShell
    if (/function\s+\w+-\w+|param\s*\(|\$\w+\s*=/.test(content)) {
      return SupportedLanguage.POWERSHELL;
    }

    // Bash
    if (/^#!/m.test(content) || /\b(sudo|apt|yum|chmod)\b/.test(content)) {
      return SupportedLanguage.BASH;
    }

    // C#
    if (/\bnamespace\b|\busing\s+System\b|public\s+class/.test(content)) {
      return SupportedLanguage.CSHARP;
    }

    // Java
    if (/\bpublic\s+class\b|\bimport\s+java\./.test(content)) {
      return SupportedLanguage.JAVA;
    }

    // C++
    if (/#include\s*<|std::|cout|cin/.test(content)) {
      return SupportedLanguage.CPP;
    }

    // Python
    if (/\bdef\s+\w+\s*\(|\bimport\s+\w+|\bfrom\s+\w+\s+import/.test(content)) {
      return SupportedLanguage.PYTHON;
    }

    // JavaScript/TypeScript
    if (/\bfunction\s+\w+\s*\(|\bconst\s+\w+\s*=|\blet\s+\w+\s*=/.test(content)) {
      return SupportedLanguage.JAVASCRIPT;
    }

    return SupportedLanguage.BASH;
  }

  /**
   * Extract comment blocks from code
   */
  private extractComments(content: string, language: SupportedLanguage): CommentBlock[] {
    const blocks: CommentBlock[] = [];
    const lines = content.split('\n');

    let inMultiLineComment = false;
    let multiLineStart = -1;
    let multiLineContent: string[] = [];

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];

      // Multi-line comment start (C-style)
      if (!inMultiLineComment && /\/\*/.test(line)) {
        inMultiLineComment = true;
        multiLineStart = i;
        multiLineContent = [line];
        continue;
      }

      // Multi-line comment end
      if (inMultiLineComment && /\*\//.test(line)) {
        multiLineContent.push(line);
        const content = this.cleanCommentContent(multiLineContent.join('\n'), 'multi');

        blocks.push({
          type: this.isDocComment(multiLineContent.join('\n')) ? 'doc' : 'multi',
          content,
          startLine: multiLineStart,
          endLine: i,
          language
        });

        inMultiLineComment = false;
        multiLineContent = [];
        continue;
      }

      // Inside multi-line comment
      if (inMultiLineComment) {
        multiLineContent.push(line);
        continue;
      }

      // Single-line comments
      const singleLineMatch = this.matchSingleLineComment(line, language);
      if (singleLineMatch) {
        // Check if next lines are also comments (group them)
        const commentGroup = [singleLineMatch];
        let j = i + 1;

        while (j < lines.length) {
          const nextMatch = this.matchSingleLineComment(lines[j], language);
          if (nextMatch) {
            commentGroup.push(nextMatch);
            j++;
          } else {
            break;
          }
        }

        if (commentGroup.length > 0) {
          blocks.push({
            type: 'single',
            content: commentGroup.join('\n'),
            startLine: i,
            endLine: j - 1,
            language
          });

          i = j - 1;
        }
      }
    }

    return blocks;
  }

  /**
   * Match single-line comment
   */
  private matchSingleLineComment(line: string, language: SupportedLanguage): string | null {
    // C-style single-line comments
    const cStyleMatch = line.match(/\/\/\s*(.*)$/);
    if (cStyleMatch) {
      return cStyleMatch[1].trim();
    }

    // Hash comments (Python, Bash, etc.)
    if ([SupportedLanguage.PYTHON, SupportedLanguage.BASH].includes(language)) {
      const hashMatch = line.match(/#\s*(.*)$/);
      if (hashMatch) {
        return hashMatch[1].trim();
      }
    }

    return null;
  }

  /**
   * Clean comment content (remove comment markers)
   */
  private cleanCommentContent(content: string, type: 'single' | 'multi'): string {
    if (type === 'multi') {
      return content
        .replace(/\/\*+|\*+\//g, '')
        .split('\n')
        .map(line => line.replace(/^\s*\*\s?/, '').trim())
        .filter(line => line.length > 0)
        .join('\n');
    }

    return content;
  }

  /**
   * Check if comment is a documentation comment
   */
  private isDocComment(content: string): boolean {
    return /\/\*\*|\/\/\/|##/.test(content);
  }

  /**
   * Extract code sections (non-comment code)
   */
  private extractCodeSections(
    content: string,
    commentBlocks: CommentBlock[]
  ): Array<{ code: string; startLine: number; endLine: number }> {
    const lines = content.split('\n');
    const codeSections: Array<{ code: string; startLine: number; endLine: number }> = [];
    const commentLines = new Set<number>();

    // Mark comment lines
    commentBlocks.forEach(block => {
      for (let i = block.startLine; i <= block.endLine; i++) {
        commentLines.add(i);
      }
    });

    // Extract code sections
    let codeStart = -1;
    let codeLines: string[] = [];

    for (let i = 0; i < lines.length; i++) {
      if (!commentLines.has(i) && lines[i].trim().length > 0) {
        if (codeStart === -1) {
          codeStart = i;
        }
        codeLines.push(lines[i]);
      } else if (codeStart !== -1) {
        codeSections.push({
          code: codeLines.join('\n'),
          startLine: codeStart,
          endLine: i - 1
        });
        codeStart = -1;
        codeLines = [];
      }
    }

    // Add last code section
    if (codeStart !== -1) {
      codeSections.push({
        code: codeLines.join('\n'),
        startLine: codeStart,
        endLine: lines.length - 1
      });
    }

    return codeSections;
  }

  /**
   * Build sections from comments and code
   */
  private buildSections(
    commentBlocks: CommentBlock[],
    codeBlocks: Array<{ code: string; startLine: number; endLine: number }>,
    language: SupportedLanguage
  ): DocumentSection[] {
    const sections: DocumentSection[] = [];
    let currentSection: DocumentSection | null = null;

    // Interleave comments and code
    const allBlocks = [
      ...commentBlocks.map(c => ({ ...c, blockType: 'comment' as const })),
      ...codeBlocks.map(c => ({ ...c, blockType: 'code' as const, language }))
    ].sort((a, b) => a.startLine - b.startLine);

    for (const block of allBlocks) {
      if (block.blockType === 'comment') {
        // Start new section for doc comments
        if (block.type === 'doc' || currentSection === null) {
          if (currentSection) {
            sections.push(currentSection);
          }

          const title = this.extractSectionTitle(block.content) || `Section ${sections.length + 1}`;

          currentSection = {
            id: generateSectionId(),
            title,
            category: DocumentCategory.GENERAL,
            content: []
          };
        }

        // Add comment as text block
        if (currentSection && block.content.trim()) {
          currentSection.content.push({
            id: generateBlockId(),
            type: 'text',
            content: block.content,
            formatted: false
          } as TextBlock);
        }
      } else if (block.blockType === 'code') {
        if (!currentSection) {
          currentSection = {
            id: generateSectionId(),
            title: 'Code',
            category: DocumentCategory.GENERAL,
            content: []
          };
        }

        // Add code block
        currentSection.content.push({
          id: generateBlockId(),
          type: 'code',
          codeBlock: {
            language: block.language,
            code: block.code,
            lineNumbers: true
          }
        } as CodeContentBlock);
      }
    }

    if (currentSection) {
      sections.push(currentSection);
    }

    return sections;
  }

  /**
   * Extract title from first comment
   */
  private extractTitleFromComments(blocks: CommentBlock[]): string | null {
    if (blocks.length > 0) {
      const firstLine = blocks[0].content.split('\n')[0];
      if (firstLine.length > 0 && firstLine.length < 100) {
        return firstLine;
      }
    }
    return null;
  }

  /**
   * Extract section title from comment
   */
  private extractSectionTitle(content: string): string | null {
    const firstLine = content.split('\n')[0].trim();
    if (firstLine.length > 0 && firstLine.length < 100) {
      return firstLine;
    }
    return null;
  }
}
