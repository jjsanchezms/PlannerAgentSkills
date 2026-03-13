import {
  AzureCliCredential,
  ClientSecretCredential,
  type TokenCredential,
} from "@azure/identity";
import { Client } from "@microsoft/microsoft-graph-client";
import {
  TokenCredentialAuthenticationProvider,
  type TokenCredentialAuthenticationProviderOptions,
} from "@microsoft/microsoft-graph-client/authProviders/azureTokenCredentials/index.js";

export interface GraphClientConfig {
  clientId?: string;
  tenantId?: string;
  clientSecret?: string;
}

/**
 * Creates an authenticated Microsoft Graph API client.
 *
 * Auth precedence:
 * 1. Client credentials (CLIENT_ID + TENANT_ID + CLIENT_SECRET) — app-level permissions
 * 2. Azure CLI credential (uses `az login` session) — delegated permissions, no app registration needed
 */
export function createGraphClient(config?: Partial<GraphClientConfig>): Client {
  const clientId = config?.clientId ?? process.env.CLIENT_ID;
  const tenantId = config?.tenantId ?? process.env.TENANT_ID;
  const clientSecret = config?.clientSecret ?? process.env.CLIENT_SECRET;

  let credential: TokenCredential;

  if (clientId && tenantId && clientSecret) {
    credential = new ClientSecretCredential(tenantId, clientId, clientSecret);
  } else {
    // Fall back to Azure CLI — uses the logged-in az session
    credential = new AzureCliCredential();
  }

  const authProvider = new TokenCredentialAuthenticationProvider(credential, {
    scopes: ["https://graph.microsoft.com/.default"],
  } as TokenCredentialAuthenticationProviderOptions);

  return Client.initWithMiddleware({ authProvider });
}
