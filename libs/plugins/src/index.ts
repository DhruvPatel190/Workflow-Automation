export interface IPlugin {
  name: string;
  version: string;
  triggers: Record<string, ITrigger>;
  actions: Record<string, IAction>;
}

export interface ITrigger {
  id: string;
  name: string;
  description: string;
  schema: Record<string, any>; // JSON schema for UI
  execute: (context: any) => Promise<any>;
}

export interface IAction {
  id: string;
  name: string;
  description: string;
  schema: Record<string, any>; // JSON schema for UI
  execute: (payload: any, credentials: any) => Promise<any>;
}
