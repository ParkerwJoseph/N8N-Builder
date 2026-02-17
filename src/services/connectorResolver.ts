import { n8nConnectorCatalog, type N8nConnector } from "../catalog/n8nAppCatalog.js";

function normalize(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]/g, "");
}

export interface ConnectorResolution {
  known: boolean;
  connector?: N8nConnector;
  app: string;
  action: string;
}

export function resolveConnector(app: string, action: string): ConnectorResolution {
  const appNorm = normalize(app);
  const connector = n8nConnectorCatalog.find((item) => {
    if (normalize(item.app) === appNorm) {
      return true;
    }
    return item.aliases.some((alias) => normalize(alias) === appNorm);
  });

  if (!connector) {
    return { known: false, app, action };
  }

  return { known: true, connector, app, action };
}
