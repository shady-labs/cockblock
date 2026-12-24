const views = { monitors: 'Monitors', infrastructure: 'Infrastructure', alerts: 'Alerts', status: 'Status Pages' };
const componentStates = { operational: 'Operational', degraded: 'Degraded', down: 'Down', maintenance: 'Under maintenance' };
const incidentStates = { investigating: 'Investigating', identified: 'Identified', monitoring: 'Monitoring', resolved: 'Resolved' };
const impactNames = { minor: 'Minor', major: 'Major', maintenance: 'Maintenance' };
const stateNames = { ...componentStates, ...incidentStates, pending: 'Pending', paused: 'Paused', delivered: 'Delivered', queued: 'Queued', failed: 'Failed' };
const typeNames = { http: 'HTTP', tcp: 'TCP', heartbeat: 'Heartbeat' };
const eventNames = { both: 'Outage and recovery', down: 'Outage', recovery: 'Recovery', test: 'Test', infrastructure: 'Infrastructure', infrastructure_recovery: 'All clear' };
const historyLimit = 20;
const checkStates = { operational: 'Operational', degraded: 'Degraded', down: 'Failed', pending: 'Pending' };
const items = { servers: [], monitors: [], hooks: [], deliveries: [], page: null, components: [], publishedMonitors: [], incidents: [] };
const session = { account: null, activeView: 'monitors', refreshNumber: 0, selectedServer: null };

export { checkStates, componentStates, eventNames, historyLimit, impactNames, incidentStates, items, session, stateNames, typeNames, views };
