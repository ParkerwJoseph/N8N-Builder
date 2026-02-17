export type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

export interface EndpointDocTemplate {
  actionAliases: string[];
  method: HttpMethod;
  url: string;
  docsUrl: string;
  evidenceSnippets: string[];
  requiredHeaders?: Record<string, string>;
}

export interface AppDocsCatalogEntry {
  appAliases: string[];
  endpointTemplates: EndpointDocTemplate[];
}

export const developerDocsCatalog: AppDocsCatalogEntry[] = [
  {
    appAliases: ["gohighlevel", "go high level", "highlevel", "leadconnector", "ghl"],
    endpointTemplates: [
      {
        actionAliases: ["create_contact", "add_contact", "create contact", "upsert_contact"],
        method: "POST",
        url: "https://services.leadconnectorhq.com/contacts/",
        docsUrl: "https://marketplace.gohighlevel.com/docs/ghl/contacts/create-contact/",
        evidenceSnippets: ["Create Contact", "POST", "/contacts/"],
        requiredHeaders: {
          Accept: "application/json",
          Version: "2021-07-28"
        }
      }
    ]
  }
];
