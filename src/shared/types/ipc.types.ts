/**
 * IPC Communication Types
 * Defines the contract between main and renderer processes
 */

import {
  Document,
  InputFormat,
  OutputFormat,
  TemplateType,
  ParseResult,
  GenerationResult,
  ParserConfig,
  GeneratorConfig
} from './document.types';

/**
 * IPC Channel names
 */
export enum IPCChannel {
  // Document operations
  PARSE_DOCUMENT = 'document:parse',
  GENERATE_DOCUMENT = 'document:generate',
  SAVE_DOCUMENT = 'document:save',
  LOAD_DOCUMENT = 'document:load',

  // File operations
  SELECT_INPUT_FILE = 'file:select-input',
  SELECT_OUTPUT_PATH = 'file:select-output',
  READ_FILE = 'file:read',
  WRITE_FILE = 'file:write',

  // Template operations
  GET_TEMPLATES = 'template:get-all',
  GET_TEMPLATE = 'template:get',

  // Category operations
  AUTO_CATEGORIZE = 'category:auto',

  // Preview operations
  PREVIEW_DOCUMENT = 'preview:document',

  // Error handling
  ERROR = 'error'
}

/**
 * Parse document request
 */
export interface ParseDocumentRequest {
  content: string;
  config: ParserConfig;
}

/**
 * Parse document response
 */
export interface ParseDocumentResponse {
  result: ParseResult;
}

/**
 * Generate document request
 */
export interface GenerateDocumentRequest {
  document: Document;
  config: GeneratorConfig;
}

/**
 * Generate document response
 */
export interface GenerateDocumentResponse {
  result: GenerationResult;
}

/**
 * Select file request
 */
export interface SelectFileRequest {
  title: string;
  filters?: Array<{
    name: string;
    extensions: string[];
  }>;
  defaultPath?: string;
}

/**
 * Select file response
 */
export interface SelectFileResponse {
  filePath?: string;
  canceled: boolean;
}

/**
 * Read file request
 */
export interface ReadFileRequest {
  filePath: string;
  encoding?: BufferEncoding;
}

/**
 * Read file response
 */
export interface ReadFileResponse {
  content: string;
  error?: string;
}

/**
 * Write file request
 */
export interface WriteFileRequest {
  filePath: string;
  content: string | Buffer;
  encoding?: BufferEncoding;
}

/**
 * Write file response
 */
export interface WriteFileResponse {
  success: boolean;
  error?: string;
}

/**
 * Get templates response
 */
export interface GetTemplatesResponse {
  templates: Array<{
    type: TemplateType;
    name: string;
    description: string;
  }>;
}

/**
 * Get template request
 */
export interface GetTemplateRequest {
  type: TemplateType;
}

/**
 * Get template response
 */
export interface GetTemplateResponse {
  template: any; // Template structure
  error?: string;
}

/**
 * Auto categorize request
 */
export interface AutoCategorizeRequest {
  content: string;
}

/**
 * Auto categorize response
 */
export interface AutoCategorizeResponse {
  categories: Array<{
    category: string;
    confidence: number;
    keywords: string[];
  }>;
}

/**
 * Error response
 */
export interface ErrorResponse {
  message: string;
  code?: string;
  details?: any;
}

/**
 * Type-safe IPC event map
 */
export interface IPCEventMap {
  [IPCChannel.PARSE_DOCUMENT]: {
    request: ParseDocumentRequest;
    response: ParseDocumentResponse;
  };
  [IPCChannel.GENERATE_DOCUMENT]: {
    request: GenerateDocumentRequest;
    response: GenerateDocumentResponse;
  };
  [IPCChannel.SELECT_INPUT_FILE]: {
    request: SelectFileRequest;
    response: SelectFileResponse;
  };
  [IPCChannel.SELECT_OUTPUT_PATH]: {
    request: SelectFileRequest;
    response: SelectFileResponse;
  };
  [IPCChannel.READ_FILE]: {
    request: ReadFileRequest;
    response: ReadFileResponse;
  };
  [IPCChannel.WRITE_FILE]: {
    request: WriteFileRequest;
    response: WriteFileResponse;
  };
  [IPCChannel.GET_TEMPLATES]: {
    request: void;
    response: GetTemplatesResponse;
  };
  [IPCChannel.GET_TEMPLATE]: {
    request: GetTemplateRequest;
    response: GetTemplateResponse;
  };
  [IPCChannel.AUTO_CATEGORIZE]: {
    request: AutoCategorizeRequest;
    response: AutoCategorizeResponse;
  };
  [IPCChannel.ERROR]: {
    request: never;
    response: ErrorResponse;
  };
}
