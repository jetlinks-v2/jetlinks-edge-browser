export const ipcChannels = {
  discoveryStart: 'discovery:start',
  discoveryStop: 'discovery:stop',
  discoveryGetAgents: 'discovery:get-agents',
  discoveryStarted: 'discovery:started',
  discoveryProgress: 'discovery:progress',
  discoveryAgent: 'discovery:agent',
  discoveryComplete: 'discovery:complete',
  discoveryError: 'discovery:error',
  browserOpen: 'browser:open',
  browserClose: 'browser:close',
  browserActivate: 'browser:activate',
  browserNavigate: 'browser:navigate',
  browserBack: 'browser:back',
  browserForward: 'browser:forward',
  browserReload: 'browser:reload',
  browserSetBounds: 'browser:set-bounds',
  browserState: 'browser:state'
} as const
