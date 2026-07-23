export const copy = {
  brand: 'JetLinks Edge Browser',
  gatewayTitle: '边缘网关',
  gatewaySubtitle: '选择局域网中的网关并打开管理页面',
  scan: '扫描网关',
  rescan: '重新扫描',
  stopScan: '停止扫描',
  scanning: '正在扫描可达网段',
  empty: '暂未发现网关，请确认网关已启动并与本机网络互通',
  searchPlaceholder: '搜索网关名称、IP 或端口',
  searchEmpty: '没有匹配的网关',
  clearSearch: '清除搜索',
  online: '可访问',
  openGateway: '打开管理页面',
  port: '管理端口',
  address: '可用地址',
  discoverySource: '发现方式',
  multicast: '局域网组播',
  tcpScan: '路由扫描',
  scanScope: '扫描范围',
  localInterfaces: '本机网络',
  hevcAvailable: 'H.265 硬解可用',
  hevcLimited: 'H.265 播放可用',
  hevcUnavailable: 'H.265 播放不可用',
  hevcPending: '正在检测 H.265',
  hevcAvailableTip: '浏览器已报告 H.265 流畅且节能，当前设备优先使用硬件解码',
  hevcLimitedTip: '浏览器支持 H.265 播放，但未确认当前设备启用了硬件解码',
  hevcUnavailableTip: '当前设备未报告 H.265 MSE 解码能力，请检查显卡与驱动',
  backToGateways: '返回网关列表',
  back: '后退',
  forward: '前进',
  reload: '刷新',
  devTools: '开发者工具',
  moreTools: '更多工具',
  clearCache: '清理缓存',
  clearSiteData: '清除站点数据',
  clearSiteDataConfirmTitle: '清除当前网关的站点数据？',
  clearSiteDataConfirm: '确认清除',
  cancel: '取消',
  cacheCleared: '已清理所有网关页面缓存，当前页面已刷新',
  cacheClearFailed: '缓存清理失败，请重试',
  siteDataClearFailed: '站点数据清除失败，请重试',
  addressPlaceholder: '输入网关地址'
} as const

export const resultCountText = (count: number): string => `已发现 ${count} 个网关`
export const openPagesText = (count: number): string => `已打开页面 ${count}`
export const clearSiteDataConfirmText = (title: string): string =>
  `将清除 ${title} 的登录状态和本地数据，并重新加载页面。`
export const siteDataClearedText = (title: string): string => `已清除 ${title} 的站点数据`
export const scanProgressText = (scanned: number, total: number): string =>
  total > 0 ? `已检查 ${scanned} / ${total} 个地址` : '正在等待网关响应'
export const scanDurationText = (durationMs: number): string => `用时 ${(durationMs / 1000).toFixed(1)} 秒`
