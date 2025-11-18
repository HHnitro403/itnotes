/**
 * Template Manager
 * Manages document templates for different IT documentation types
 */

import {
  TemplateType,
  Document,
  DocumentSection,
  DocumentCategory,
  DocumentSettings
} from '../types';
import { generateDocumentId, generateSectionId, logger } from '../utils';

export interface Template {
  type: TemplateType;
  name: string;
  description: string;
  sections: Array<{
    title: string;
    category: DocumentCategory;
    placeholder: string;
  }>;
  defaultSettings: DocumentSettings;
}

export class TemplateManager {
  private templates: Map<TemplateType, Template> = new Map();

  constructor() {
    this.initializeTemplates();
  }

  /**
   * Initialize built-in templates
   */
  private initializeTemplates(): void {
    // Runbook Template
    this.templates.set(TemplateType.RUNBOOK, {
      type: TemplateType.RUNBOOK,
      name: 'IT Runbook',
      description: 'Operational procedures and standard operating procedures for IT systems',
      sections: [
        {
          title: 'Overview',
          category: DocumentCategory.GENERAL,
          placeholder: 'Brief description of the system or service'
        },
        {
          title: 'Prerequisites',
          category: DocumentCategory.SETUP_PROCEDURES,
          placeholder: 'Required permissions, access, tools, and knowledge'
        },
        {
          title: 'Normal Operations',
          category: DocumentCategory.GENERAL,
          placeholder: 'Day-to-day operational procedures'
        },
        {
          title: 'Monitoring',
          category: DocumentCategory.GENERAL,
          placeholder: 'What to monitor and how to monitor it'
        },
        {
          title: 'Common Issues',
          category: DocumentCategory.SOFTWARE_TROUBLESHOOTING,
          placeholder: 'Frequently encountered problems and their solutions'
        },
        {
          title: 'Emergency Procedures',
          category: DocumentCategory.SOFTWARE_TROUBLESHOOTING,
          placeholder: 'Steps to take during outages or critical incidents'
        },
        {
          title: 'Escalation',
          category: DocumentCategory.GENERAL,
          placeholder: 'When and how to escalate issues'
        },
        {
          title: 'References',
          category: DocumentCategory.GENERAL,
          placeholder: 'Links to documentation, wikis, and other resources'
        }
      ],
      defaultSettings: {
        includeTableOfContents: true,
        includePageNumbers: true,
        syntaxHighlighting: true,
        codeLineNumbers: true,
        theme: 'professional',
        fontSize: 11,
        fontFamily: 'Arial'
      }
    });

    // Troubleshooting Guide Template
    this.templates.set(TemplateType.TROUBLESHOOTING_GUIDE, {
      type: TemplateType.TROUBLESHOOTING_GUIDE,
      name: 'Troubleshooting Guide',
      description: 'Step-by-step guide for diagnosing and resolving IT issues',
      sections: [
        {
          title: 'Problem Description',
          category: DocumentCategory.SOFTWARE_TROUBLESHOOTING,
          placeholder: 'Detailed description of the problem'
        },
        {
          title: 'Symptoms',
          category: DocumentCategory.SOFTWARE_TROUBLESHOOTING,
          placeholder: 'Observable symptoms and error messages'
        },
        {
          title: 'Root Cause Analysis',
          category: DocumentCategory.SOFTWARE_TROUBLESHOOTING,
          placeholder: 'Analysis of what causes this issue'
        },
        {
          title: 'Diagnostic Steps',
          category: DocumentCategory.SOFTWARE_TROUBLESHOOTING,
          placeholder: 'Step-by-step diagnostic procedures'
        },
        {
          title: 'Solution',
          category: DocumentCategory.SOFTWARE_TROUBLESHOOTING,
          placeholder: 'Detailed solution steps'
        },
        {
          title: 'Verification',
          category: DocumentCategory.SOFTWARE_TROUBLESHOOTING,
          placeholder: 'How to verify the issue is resolved'
        },
        {
          title: 'Prevention',
          category: DocumentCategory.GENERAL,
          placeholder: 'How to prevent this issue in the future'
        },
        {
          title: 'Related Issues',
          category: DocumentCategory.SOFTWARE_TROUBLESHOOTING,
          placeholder: 'Links to related problems or documentation'
        }
      ],
      defaultSettings: {
        includeTableOfContents: true,
        includePageNumbers: true,
        syntaxHighlighting: true,
        codeLineNumbers: true,
        theme: 'professional',
        fontSize: 11,
        fontFamily: 'Arial'
      }
    });

    // Knowledge Base Article Template
    this.templates.set(TemplateType.KNOWLEDGE_BASE, {
      type: TemplateType.KNOWLEDGE_BASE,
      name: 'Knowledge Base Article',
      description: 'General knowledge documentation for IT topics',
      sections: [
        {
          title: 'Summary',
          category: DocumentCategory.GENERAL,
          placeholder: 'Brief overview of the topic'
        },
        {
          title: 'Details',
          category: DocumentCategory.GENERAL,
          placeholder: 'Detailed information and explanation'
        },
        {
          title: 'Examples',
          category: DocumentCategory.GENERAL,
          placeholder: 'Code examples, configuration samples, or use cases'
        },
        {
          title: 'Best Practices',
          category: DocumentCategory.GENERAL,
          placeholder: 'Recommended approaches and tips'
        },
        {
          title: 'Common Pitfalls',
          category: DocumentCategory.SOFTWARE_TROUBLESHOOTING,
          placeholder: 'Things to avoid and common mistakes'
        },
        {
          title: 'Additional Resources',
          category: DocumentCategory.GENERAL,
          placeholder: 'Links to external documentation and resources'
        }
      ],
      defaultSettings: {
        includeTableOfContents: true,
        includePageNumbers: true,
        syntaxHighlighting: true,
        codeLineNumbers: true,
        theme: 'professional',
        fontSize: 12,
        fontFamily: 'Arial'
      }
    });

    // Setup Guide Template
    this.templates.set(TemplateType.SETUP_GUIDE, {
      type: TemplateType.SETUP_GUIDE,
      name: 'Setup/Installation Guide',
      description: 'Step-by-step installation and configuration guide',
      sections: [
        {
          title: 'Introduction',
          category: DocumentCategory.SETUP_PROCEDURES,
          placeholder: 'What will be installed/configured'
        },
        {
          title: 'System Requirements',
          category: DocumentCategory.HARDWARE,
          placeholder: 'Hardware and software prerequisites'
        },
        {
          title: 'Prerequisites',
          category: DocumentCategory.SETUP_PROCEDURES,
          placeholder: 'Software dependencies and required access'
        },
        {
          title: 'Installation Steps',
          category: DocumentCategory.SETUP_PROCEDURES,
          placeholder: 'Step-by-step installation instructions'
        },
        {
          title: 'Configuration',
          category: DocumentCategory.SETUP_PROCEDURES,
          placeholder: 'Post-installation configuration steps'
        },
        {
          title: 'Verification',
          category: DocumentCategory.SETUP_PROCEDURES,
          placeholder: 'How to verify the installation was successful'
        },
        {
          title: 'Troubleshooting',
          category: DocumentCategory.SOFTWARE_TROUBLESHOOTING,
          placeholder: 'Common installation issues and solutions'
        },
        {
          title: 'Next Steps',
          category: DocumentCategory.GENERAL,
          placeholder: 'What to do after installation is complete'
        }
      ],
      defaultSettings: {
        includeTableOfContents: true,
        includePageNumbers: true,
        syntaxHighlighting: true,
        codeLineNumbers: true,
        theme: 'professional',
        fontSize: 11,
        fontFamily: 'Arial'
      }
    });

    // Incident Report Template
    this.templates.set(TemplateType.INCIDENT_REPORT, {
      type: TemplateType.INCIDENT_REPORT,
      name: 'Incident Report',
      description: 'Post-incident analysis and documentation',
      sections: [
        {
          title: 'Incident Summary',
          category: DocumentCategory.GENERAL,
          placeholder: 'Brief overview of the incident'
        },
        {
          title: 'Timeline',
          category: DocumentCategory.GENERAL,
          placeholder: 'Chronological timeline of events'
        },
        {
          title: 'Impact',
          category: DocumentCategory.GENERAL,
          placeholder: 'Systems and users affected'
        },
        {
          title: 'Root Cause',
          category: DocumentCategory.SOFTWARE_TROUBLESHOOTING,
          placeholder: 'Identified root cause of the incident'
        },
        {
          title: 'Resolution Steps',
          category: DocumentCategory.SOFTWARE_TROUBLESHOOTING,
          placeholder: 'Actions taken to resolve the incident'
        },
        {
          title: 'Lessons Learned',
          category: DocumentCategory.GENERAL,
          placeholder: 'What was learned from this incident'
        },
        {
          title: 'Action Items',
          category: DocumentCategory.GENERAL,
          placeholder: 'Follow-up actions to prevent recurrence'
        }
      ],
      defaultSettings: {
        includeTableOfContents: true,
        includePageNumbers: true,
        syntaxHighlighting: true,
        codeLineNumbers: true,
        theme: 'professional',
        fontSize: 11,
        fontFamily: 'Arial'
      }
    });

    logger.info('Initialized templates', { count: this.templates.size });
  }

  /**
   * Get template by type
   */
  getTemplate(type: TemplateType): Template | undefined {
    return this.templates.get(type);
  }

  /**
   * Get all available templates
   */
  getAllTemplates(): Template[] {
    return Array.from(this.templates.values());
  }

  /**
   * Create document from template
   */
  createFromTemplate(type: TemplateType, title: string): Document | null {
    const template = this.templates.get(type);

    if (!template) {
      logger.error('Template not found', { type });
      return null;
    }

    const sections: DocumentSection[] = template.sections.map(sectionDef => ({
      id: generateSectionId(),
      title: sectionDef.title,
      category: sectionDef.category,
      content: [
        {
          id: `${generateSectionId()}_text`,
          type: 'text' as const,
          content: `[${sectionDef.placeholder}]`,
          formatted: false
        }
      ]
    }));

    const document: Document = {
      id: generateDocumentId(),
      title,
      description: template.description,
      template: type,
      sections,
      metadata: {
        created: new Date(),
        modified: new Date()
      },
      settings: { ...template.defaultSettings }
    };

    logger.info('Created document from template', { type, title });

    return document;
  }

  /**
   * Apply template to existing document (merge structure)
   */
  applyTemplate(document: Document, type: TemplateType): Document {
    const template = this.templates.get(type);

    if (!template) {
      logger.error('Template not found', { type });
      return document;
    }

    // Update document template type and settings
    const updatedDocument: Document = {
      ...document,
      template: type,
      settings: {
        ...template.defaultSettings,
        ...document.settings
      }
    };

    logger.info('Applied template to document', { type, documentId: document.id });

    return updatedDocument;
  }
}

// Export singleton instance
export const templateManager = new TemplateManager();
