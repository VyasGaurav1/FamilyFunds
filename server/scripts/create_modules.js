const fs = require('fs');
const path = require('path');

const modules = [
  'balance',
  'budget',
  'rules',
  'activity',
  'notifications',
  'analytics',
  'goals',
  'approvals',
  'realtime',
  'webhooks',
  'sms',
  'ocr',
  'ai',
  'scheduler'
];

const modulesDir = path.join(__dirname, '../src/modules');

modules.forEach(mod => {
  const dir = path.join(modulesDir, mod);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  
  const file = path.join(dir, 'index.ts');
  if (!fs.existsSync(file)) {
    fs.writeFileSync(file, `export function register(eventBus: any) {
  // TODO: Subscribe to events for ${mod} module
}
`);
  }
});

console.log('Modules created');
