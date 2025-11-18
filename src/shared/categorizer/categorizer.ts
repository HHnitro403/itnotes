/**
 * Document Categorizer
 * Intelligently categorizes IT documentation content
 */

import { DocumentCategory, DocumentSection, Document } from '../types';
import { logger } from '../utils';

interface CategoryMatch {
  category: DocumentCategory;
  confidence: number;
  keywords: string[];
}

interface CategoryKeywords {
  category: DocumentCategory;
  keywords: string[];
  patterns: RegExp[];
}

export class DocumentCategorizer {
  private categoryDefinitions: CategoryKeywords[] = [
    {
      category: DocumentCategory.NETWORKING,
      keywords: [
        'network', 'ip', 'subnet', 'router', 'switch', 'firewall', 'dns', 'dhcp',
        'tcp', 'udp', 'port', 'vlan', 'vpn', 'ethernet', 'wifi', 'wireless',
        'gateway', 'nat', 'routing', 'ping', 'traceroute', 'netstat', 'ifconfig',
        'ipconfig', 'arp', 'cisco', 'juniper', 'interface', 'bandwidth', 'latency'
      ],
      patterns: [
        /\b\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}\b/,  // IP addresses
        /\b(tcp|udp)\/\d+\b/i,                       // Port references
        /\b(vlan|subnet|network)\s+\d+/i
      ]
    },
    {
      category: DocumentCategory.HARDWARE,
      keywords: [
        'hardware', 'cpu', 'memory', 'ram', 'disk', 'ssd', 'hdd', 'motherboard',
        'bios', 'uefi', 'gpu', 'pci', 'usb', 'raid', 'server', 'desktop',
        'laptop', 'thermal', 'cooling', 'fan', 'power supply', 'psu', 'storage',
        'drive', 'peripheral', 'monitor', 'keyboard', 'mouse'
      ],
      patterns: [
        /\b\d+\s*(gb|tb|mb)\b/i,                    // Storage sizes
        /\b\d+\s*ghz\b/i,                            // CPU frequencies
        /\braid\s*[0-9]+/i
      ]
    },
    {
      category: DocumentCategory.SOFTWARE_TROUBLESHOOTING,
      keywords: [
        'error', 'bug', 'issue', 'problem', 'troubleshoot', 'debug', 'fix',
        'crash', 'hang', 'freeze', 'slow', 'performance', 'exception', 'failure',
        'corrupt', 'repair', 'restore', 'recovery', 'workaround', 'solution',
        'resolve', 'diagnostic', 'log', 'trace', 'stack trace'
      ],
      patterns: [
        /error\s+code\s*:?\s*\d+/i,
        /exception\s*:?\s*\w+/i,
        /\bfailed\s+to\b/i,
        /\bcannot\b|\bunable to\b/i
      ]
    },
    {
      category: DocumentCategory.SETUP_PROCEDURES,
      keywords: [
        'install', 'setup', 'configure', 'deployment', 'installation', 'config',
        'initialize', 'provision', 'prerequisite', 'requirement', 'step',
        'procedure', 'guide', 'howto', 'tutorial', 'walkthrough', 'getting started'
      ],
      patterns: [
        /step\s+\d+/i,
        /\binstall(ation|ing)?\b/i,
        /\bsetup\s+(guide|procedure)/i
      ]
    },
    {
      category: DocumentCategory.SECURITY,
      keywords: [
        'security', 'vulnerability', 'exploit', 'patch', 'update', 'authentication',
        'authorization', 'encryption', 'ssl', 'tls', 'certificate', 'firewall',
        'antivirus', 'malware', 'password', 'credential', 'access control',
        'permission', 'privilege', 'audit', 'compliance', 'backup'
      ],
      patterns: [
        /\bcve-\d{4}-\d+/i,                         // CVE identifiers
        /\bsha\d+\b|\bmd5\b/i,                      // Hash algorithms
        /\b(ssl|tls)\s+\d\.\d/i
      ]
    },
    {
      category: DocumentCategory.DATABASE,
      keywords: [
        'database', 'sql', 'query', 'table', 'index', 'schema', 'mysql', 'postgresql',
        'oracle', 'mssql', 'mongodb', 'nosql', 'redis', 'backup', 'restore',
        'replication', 'transaction', 'stored procedure', 'view', 'trigger'
      ],
      patterns: [
        /\b(select|insert|update|delete)\s+/i,
        /\bfrom\s+\w+\s+where\b/i,
        /\bcreate\s+(table|index|database)\b/i
      ]
    },
    {
      category: DocumentCategory.CLOUD,
      keywords: [
        'cloud', 'aws', 'azure', 'gcp', 'ec2', 's3', 'lambda', 'kubernetes',
        'docker', 'container', 'vm', 'virtual machine', 'iaas', 'paas', 'saas',
        'scalability', 'load balancer', 'autoscaling', 'serverless', 'microservice'
      ],
      patterns: [
        /\b(aws|azure|gcp)\s+/i,
        /\b(docker|kubernetes|k8s)\b/i
      ]
    },
    {
      category: DocumentCategory.SCRIPTING,
      keywords: [
        'script', 'automation', 'bash', 'powershell', 'python', 'perl', 'ruby',
        'command', 'cmdlet', 'function', 'variable', 'loop', 'condition',
        'pipeline', 'cron', 'scheduled task', 'batch'
      ],
      patterns: [
        /\$\w+\s*=/,                                // Variable assignments
        /function\s+\w+/i,
        /\b(if|for|while|foreach)\s*\(/i
      ]
    }
  ];

  /**
   * Categorize a document section based on its content
   */
  categorizeSection(section: DocumentSection): CategoryMatch[] {
    const content = this.extractTextContent(section);
    return this.categorizeText(content);
  }

  /**
   * Categorize entire document and update section categories
   */
  categorizeDocument(document: Document): Document {
    logger.info('Categorizing document sections');

    const categorizedSections = document.sections.map(section => {
      const matches = this.categorizeSection(section);

      if (matches.length > 0) {
        // Use the highest confidence category
        const bestMatch = matches[0];
        return {
          ...section,
          category: bestMatch.category
        };
      }

      return section;
    });

    return {
      ...document,
      sections: categorizedSections
    };
  }

  /**
   * Categorize text content
   */
  categorizeText(text: string): CategoryMatch[] {
    const lowerText = text.toLowerCase();
    const matches: CategoryMatch[] = [];

    for (const def of this.categoryDefinitions) {
      let score = 0;
      const foundKeywords: string[] = [];

      // Check keywords
      for (const keyword of def.keywords) {
        const regex = new RegExp(`\\b${keyword}\\b`, 'gi');
        const keywordMatches = text.match(regex);

        if (keywordMatches) {
          score += keywordMatches.length;
          foundKeywords.push(keyword);
        }
      }

      // Check patterns (weighted higher)
      for (const pattern of def.patterns) {
        const patternMatches = text.match(pattern);
        if (patternMatches) {
          score += patternMatches.length * 2;
        }
      }

      if (score > 0) {
        // Calculate confidence (normalize to 0-1)
        const wordCount = text.split(/\s+/).length;
        const confidence = Math.min(score / (wordCount * 0.1), 1);

        matches.push({
          category: def.category,
          confidence,
          keywords: foundKeywords.slice(0, 5) // Top 5 keywords
        });
      }
    }

    // Sort by confidence
    matches.sort((a, b) => b.confidence - a.confidence);

    return matches;
  }

  /**
   * Extract text content from section
   */
  private extractTextContent(section: DocumentSection): string {
    const textParts: string[] = [section.title];

    for (const block of section.content) {
      switch (block.type) {
        case 'text':
          textParts.push(block.content);
          break;
        case 'heading':
          textParts.push(block.content);
          break;
        case 'code':
          textParts.push(block.codeBlock.code);
          break;
        case 'list':
          textParts.push(...block.items);
          break;
        case 'table':
          textParts.push(...block.headers);
          block.rows.forEach(row => textParts.push(...row));
          break;
      }
    }

    return textParts.join(' ');
  }

  /**
   * Get category suggestions for content
   */
  suggestCategories(content: string, limit: number = 3): CategoryMatch[] {
    const matches = this.categorizeText(content);
    return matches.slice(0, limit);
  }

  /**
   * Get all available categories with descriptions
   */
  getAvailableCategories(): Array<{ category: DocumentCategory; description: string }> {
    return [
      {
        category: DocumentCategory.NETWORKING,
        description: 'Network configuration, troubleshooting, and infrastructure'
      },
      {
        category: DocumentCategory.HARDWARE,
        description: 'Hardware specifications, maintenance, and issues'
      },
      {
        category: DocumentCategory.SOFTWARE_TROUBLESHOOTING,
        description: 'Software errors, bugs, and resolution procedures'
      },
      {
        category: DocumentCategory.SETUP_PROCEDURES,
        description: 'Installation and configuration guides'
      },
      {
        category: DocumentCategory.SECURITY,
        description: 'Security policies, vulnerabilities, and hardening'
      },
      {
        category: DocumentCategory.DATABASE,
        description: 'Database administration and queries'
      },
      {
        category: DocumentCategory.CLOUD,
        description: 'Cloud infrastructure and services'
      },
      {
        category: DocumentCategory.SCRIPTING,
        description: 'Automation scripts and commands'
      },
      {
        category: DocumentCategory.GENERAL,
        description: 'General IT documentation'
      }
    ];
  }
}

// Export singleton instance
export const categorizer = new DocumentCategorizer();
