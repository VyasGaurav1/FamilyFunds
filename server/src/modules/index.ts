export interface Module {
  register: (eventBus: any) => void;
}

export function registerModules(eventBus: any, context?: { app?: any; server?: any }) {
  const modules = [
    require('./balance'),
    require('./budget'),
    require('./rules'),
    require('./activity'),
    require('./notifications'),
    require('./analytics'),
    require('./insights'),
    require('./push'),
    require('./goals'),
    require('./approvals'),
    require('./realtime'),
    require('./webhooks'),
    require('./sms'),
    require('./ocr'),
    require('./ai'),
    require('./scheduler'),
    
    // Phase 3 Modules
    require('./smart-transaction'),
    require('./merchant'),
    require('./recurring'),
    require('./patterns'),
    require('./recommendations'),
    require('./observability'),
    
    // Phase 3.5 Module
    require('./intelligence-core'),
    
    // Phase 4 Module
    require('./fsal')
  ];

  for (const mod of modules) {
    if (mod.register) {
      mod.register(eventBus);
    }
    if (mod.initServer && context?.server) {
      mod.initServer(context.server);
    }
    if (mod.initRoutes && context?.app) {
      mod.initRoutes(context.app, eventBus);
    }
  }
}
