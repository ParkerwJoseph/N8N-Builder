export interface NativeActionTemplate {
  defaultParams: Record<string, unknown>;
}

export interface N8nConnector {
  app: string;
  nodeType: string;
  typeVersion?: number;
  aliases: string[];
  actionTemplates: Record<string, NativeActionTemplate>;
}

export const n8nConnectorCatalog: N8nConnector[] = [
  {
    app: "http",
    nodeType: "n8n-nodes-base.httpRequest",
    typeVersion: 4.2,
    aliases: ["http request", "httprequest", "request", "api request", "rest"],
    actionTemplates: {
      request: {
        defaultParams: {
          method: "GET",
          url: "={{$json.requestUrl || $json.url || 'https://example.com'}}",
          authentication: "none",
          sendHeaders: false,
          sendBody: false
        }
      },
      call_api: {
        defaultParams: {
          method: "GET",
          url: "={{$json.requestUrl || $json.url || 'https://example.com'}}",
          authentication: "none",
          sendHeaders: false,
          sendBody: false
        }
      }
    }
  },
  {
    app: "schedule",
    nodeType: "n8n-nodes-base.scheduleTrigger",
    typeVersion: 1.3,
    aliases: ["cron", "scheduler", "timer", "scheduled"],
    actionTemplates: {
      cron: {
        defaultParams: {
          rule: {
            interval: [
              {
                field: "cronExpression",
                expression: "={{$json.CRON_EXPRESSION || '0 * * * *'}}"
              }
            ]
          }
        }
      }
    }
  },
  {
    app: "slack",
    nodeType: "n8n-nodes-base.slack",
    aliases: ["slack app"],
    actionTemplates: {
      send_message: {
        defaultParams: {
          resource: "message",
          operation: "post",
          channel: "={{$json.SLACK_CHANNEL || '#general'}}",
          text: "={{$json.SLACK_TEXT || 'Message from n8n automation'}}"
        }
      }
    }
  },
  {
    app: "gmail",
    nodeType: "n8n-nodes-base.gmail",
    aliases: ["google mail"],
    actionTemplates: {
      send_email: {
        defaultParams: {
          resource: "message",
          operation: "send",
          to: "={{$json.RECIPIENT_EMAIL || 'you@example.com'}}",
          subject: "={{$json.EMAIL_SUBJECT || 'Automation Notification'}}",
          message: "={{$json.EMAIL_BODY || 'Workflow executed successfully.'}}"
        }
      }
    }
  },
  {
    app: "google sheets",
    nodeType: "n8n-nodes-base.googleSheets",
    aliases: ["googlesheets", "sheets"],
    actionTemplates: {
      append_row: {
        defaultParams: {
          operation: "append",
          documentId: "={{$json.SHEET_ID || 'GOOGLE_SHEET_ID'}}",
          sheetName: "={{$json.SHEET_NAME || 'Sheet1'}}"
        }
      }
    }
  },
  {
    app: "notion",
    nodeType: "n8n-nodes-base.notion",
    aliases: [],
    actionTemplates: {
      create_page: {
        defaultParams: {
          resource: "page",
          operation: "create",
          databaseId: "={{$json.NOTION_DATABASE_ID || 'DATABASE_ID'}}"
        }
      }
    }
  },
  {
    app: "airtable",
    nodeType: "n8n-nodes-base.airtable",
    aliases: [],
    actionTemplates: {
      create_record: {
        defaultParams: {
          operation: "create",
          base: "={{$json.AIRTABLE_BASE_ID || 'BASE_ID'}}",
          table: "={{$json.AIRTABLE_TABLE || 'Table 1'}}"
        }
      }
    }
  },
  {
    app: "discord",
    nodeType: "n8n-nodes-base.discord",
    aliases: [],
    actionTemplates: {
      send_message: {
        defaultParams: {
          resource: "message",
          operation: "send",
          content: "={{$json.DISCORD_TEXT || 'Workflow message'}}"
        }
      }
    }
  },
  {
    app: "github",
    nodeType: "n8n-nodes-base.github",
    aliases: [],
    actionTemplates: {
      create_issue: {
        defaultParams: {
          resource: "issue",
          operation: "create",
          owner: "={{$json.GITHUB_OWNER || 'OWNER'}}",
          repository: "={{$json.GITHUB_REPO || 'REPO'}}",
          title: "={{$json.ISSUE_TITLE || 'New issue from automation'}}"
        }
      }
    }
  },
  {
    app: "hubspot",
    nodeType: "n8n-nodes-base.hubspot",
    aliases: [],
    actionTemplates: {}
  },
  {
    app: "stripe",
    nodeType: "n8n-nodes-base.stripe",
    aliases: [],
    actionTemplates: {}
  },
  {
    app: "shopify",
    nodeType: "n8n-nodes-base.shopify",
    aliases: [],
    actionTemplates: {}
  },
  {
    app: "code",
    nodeType: "n8n-nodes-base.code",
    aliases: ["javascript", "js", "function", "function node"],
    actionTemplates: {
      transform_data: {
        defaultParams: {
          jsCode: "return items;"
        }
      },
      run_script: {
        defaultParams: {
          jsCode: "return items;"
        }
      }
    }
  },
  {
    app: "if",
    nodeType: "n8n-nodes-base.code",
    aliases: ["condition", "ifelse", "branch", "filter", "logic"],
    actionTemplates: {
      condition: {
        defaultParams: {
          jsCode:
            "return items.filter((item) => Boolean(item.json.condition ?? item.json.passesCondition ?? true));"
        }
      },
      check: {
        defaultParams: {
          jsCode:
            "return items.filter((item) => Boolean(item.json.condition ?? item.json.passesCondition ?? true));"
        }
      },
      filter: {
        defaultParams: {
          jsCode:
            "return items.filter((item) => Boolean(item.json.condition ?? item.json.passesCondition ?? true));"
        }
      }
    }
  },
  {
    app: "postgres",
    nodeType: "n8n-nodes-base.postgres",
    aliases: ["postgresql"],
    actionTemplates: {
      run_query: {
        defaultParams: {
          operation: "executeQuery",
          query: "={{$json.SQL_QUERY || 'SELECT NOW();'}}"
        }
      }
    }
  },
  {
    app: "mysql",
    nodeType: "n8n-nodes-base.mySql",
    aliases: [],
    actionTemplates: {
      run_query: {
        defaultParams: {
          operation: "executeQuery",
          query: "={{$json.SQL_QUERY || 'SELECT NOW();'}}"
        }
      }
    }
  },
  {
    app: "redis",
    nodeType: "n8n-nodes-base.redis",
    aliases: [],
    actionTemplates: {}
  },
  {
    app: "trello",
    nodeType: "n8n-nodes-base.trello",
    aliases: [],
    actionTemplates: {}
  },
  {
    app: "jira",
    nodeType: "n8n-nodes-base.jiraSoftware",
    aliases: ["jira software"],
    actionTemplates: {}
  },
  {
    app: "twilio",
    nodeType: "n8n-nodes-base.twilio",
    aliases: [],
    actionTemplates: {}
  },
  {
    app: "telegram",
    nodeType: "n8n-nodes-base.telegram",
    aliases: [],
    actionTemplates: {}
  },
  {
    app: "salesforce",
    nodeType: "n8n-nodes-base.salesforce",
    aliases: [],
    actionTemplates: {}
  },
  {
    app: "monday",
    nodeType: "n8n-nodes-base.mondayCom",
    aliases: ["monday.com", "mondaycom"],
    actionTemplates: {}
  },
  {
    app: "zendesk",
    nodeType: "n8n-nodes-base.zendesk",
    aliases: [],
    actionTemplates: {}
  },
  {
    app: "wordpress",
    nodeType: "n8n-nodes-base.wordpress",
    aliases: [],
    actionTemplates: {}
  },
  {
    app: "asana",
    nodeType: "n8n-nodes-base.asana",
    aliases: [],
    actionTemplates: {}
  },
  {
    app: "clickup",
    nodeType: "n8n-nodes-base.clickUp",
    aliases: ["click up"],
    actionTemplates: {}
  },
  {
    app: "dropbox",
    nodeType: "n8n-nodes-base.dropbox",
    aliases: [],
    actionTemplates: {}
  }
];
