/**
 * Document Types and Interfaces
 * Core data structures for the IT Notes Documentation Generator
 */

/**
 * Supported input formats
 */
export enum InputFormat {
  MARKDOWN = 'markdown',
  PLAIN_TEXT = 'plaintext',
  CODE_COMMENTS = 'code_comments'
}

/**
 * Supported output formats
 */
export enum OutputFormat {
  PDF = 'pdf',
  HTML = 'html',
  MARKDOWN = 'markdown'
}

/**
 * Document categories for IT documentation
 */
export enum DocumentCategory {
  NETWORKING = 'networking',
  HARDWARE = 'hardware',
  SOFTWARE_TROUBLESHOOTING = 'software_troubleshooting',
  SETUP_PROCEDURES = 'setup_procedures',
  SECURITY = 'security',
  DATABASE = 'database',
  CLOUD = 'cloud',
  SCRIPTING = 'scripting',
  GENERAL = 'general'
}

/**
 * Template types for different IT documentation needs
 */
export enum TemplateType {
  RUNBOOK = 'runbook',
  TROUBLESHOOTING_GUIDE = 'troubleshooting_guide',
  KNOWLEDGE_BASE = 'knowledge_base',
  SETUP_GUIDE = 'setup_guide',
  INCIDENT_REPORT = 'incident_report',
  CUSTOM = 'custom'
}

/**
 * Supported programming languages for syntax highlighting
 */
export enum SupportedLanguage {
  POWERSHELL = 'powershell',
  BASH = 'bash',
  CSHARP = 'csharp',
  JAVA = 'java',
  CPP = 'cpp',
  PYTHON = 'python',
  JAVASCRIPT = 'javascript',
  TYPESCRIPT = 'typescript',
  SQL = 'sql',
  YAML = 'yaml',
  JSON = 'json',
  XML = 'xml'
}

/**
 * Represents a code block with language and content
 */
export interface CodeBlock {
  language: SupportedLanguage;
  code: string;
  caption?: string;
  lineNumbers?: boolean;
}

/**
 * Represents a Mermaid diagram
 */
export interface MermaidDiagram {
  type: 'flowchart' | 'sequence' | 'class' | 'state' | 'er' | 'network';
  content: string;
  caption?: string;
}

/**
 * Content block types
 */
export type ContentBlockType = 'text' | 'code' | 'diagram' | 'list' | 'table' | 'heading';

/**
 * Base content block interface
 */
export interface BaseContentBlock {
  id: string;
  type: ContentBlockType;
}

/**
 * Text content block
 */
export interface TextBlock extends BaseContentBlock {
  type: 'text';
  content: string;
  formatted?: boolean;
}

/**
 * Code content block
 */
export interface CodeContentBlock extends BaseContentBlock {
  type: 'code';
  codeBlock: CodeBlock;
}

/**
 * Diagram content block
 */
export interface DiagramBlock extends BaseContentBlock {
  type: 'diagram';
  diagram: MermaidDiagram;
}

/**
 * List content block
 */
export interface ListBlock extends BaseContentBlock {
  type: 'list';
  items: string[];
  ordered: boolean;
}

/**
 * Table content block
 */
export interface TableBlock extends BaseContentBlock {
  type: 'table';
  headers: string[];
  rows: string[][];
}

/**
 * Heading content block
 */
export interface HeadingBlock extends BaseContentBlock {
  type: 'heading';
  level: 1 | 2 | 3 | 4 | 5 | 6;
  content: string;
}

/**
 * Union type for all content blocks
 */
export type ContentBlock =
  | TextBlock
  | CodeContentBlock
  | DiagramBlock
  | ListBlock
  | TableBlock
  | HeadingBlock;

/**
 * Document section with categorized content
 */
export interface DocumentSection {
  id: string;
  title: string;
  category: DocumentCategory;
  content: ContentBlock[];
  subsections?: DocumentSection[];
  metadata?: {
    author?: string;
    lastModified?: Date;
    tags?: string[];
  };
}

/**
 * Complete document structure
 */
export interface Document {
  id: string;
  title: string;
  description?: string;
  template: TemplateType;
  sections: DocumentSection[];
  metadata: {
    created: Date;
    modified: Date;
    author?: string;
    version?: string;
    tags?: string[];
  };
  settings?: DocumentSettings;
}

/**
 * Document generation settings
 */
export interface DocumentSettings {
  includeTableOfContents: boolean;
  includePageNumbers: boolean;
  syntaxHighlighting: boolean;
  codeLineNumbers: boolean;
  theme: 'light' | 'dark' | 'professional';
  fontSize: number;
  fontFamily: string;
}

/**
 * Parse result from input parser
 */
export interface ParseResult {
  success: boolean;
  document?: Document;
  errors?: ParseError[];
  warnings?: string[];
}

/**
 * Parse error details
 */
export interface ParseError {
  line?: number;
  column?: number;
  message: string;
  severity: 'error' | 'warning';
}

/**
 * Generation result from output generator
 */
export interface GenerationResult {
  success: boolean;
  outputPath?: string;
  outputBuffer?: Buffer;
  format: OutputFormat;
  errors?: string[];
  metadata?: {
    fileSize?: number;
    pageCount?: number;
    generationTime?: number;
  };
}

/**
 * Parser configuration
 */
export interface ParserConfig {
  inputFormat: InputFormat;
  autoDetectLanguage: boolean;
  extractDiagrams: boolean;
  preserveFormatting: boolean;
}

/**
 * Generator configuration
 */
export interface GeneratorConfig {
  outputFormat: OutputFormat;
  template: TemplateType;
  settings: DocumentSettings;
  outputPath?: string;
}
