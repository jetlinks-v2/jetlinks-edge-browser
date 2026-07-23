import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import type {
  EdgeAgent,
  HevcSupport,
  NetworkInterfaceInfo,
  ScanCompleteEvent,
  ScanSubnet
} from '../../../shared/contracts'

export function useDiscovery() {
  const agents = ref<EdgeAgent[]>([])
  const interfaces = ref<NetworkInterfaceInfo[]>([])
  const subnets = ref<ScanSubnet[]>([])
  const scanning = ref(false)
  const scannedHosts = ref(0)
  const totalHosts = ref(0)
  const durationMs = ref(0)
  const error = ref('')
  const hevcSupport = ref<HevcSupport | null>(null)
  const disposers: Array<() => void> = []

  const progress = computed(() =>
    totalHosts.value > 0 ? Math.min(100, Math.round((scannedHosts.value / totalHosts.value) * 100)) : 0
  )

  async function start(): Promise<void> {
    error.value = ''
    durationMs.value = 0
    await window.edgeBrowser.discovery.start()
  }

  async function stop(): Promise<void> {
    await window.edgeBrowser.discovery.stop()
    scanning.value = false
  }

  function acceptComplete(event: ScanCompleteEvent): void {
    scanning.value = false
    agents.value = event.agents
    scannedHosts.value = event.scannedHosts
    durationMs.value = event.durationMs
  }

  onMounted(async () => {
    disposers.push(
      window.edgeBrowser.discovery.onStarted((event) => {
        agents.value = []
        interfaces.value = event.interfaces
        subnets.value = event.subnets
        totalHosts.value = event.totalHosts
        scannedHosts.value = 0
        scanning.value = true
      }),
      window.edgeBrowser.discovery.onProgress((event) => {
        scannedHosts.value = event.scanned
        totalHosts.value = event.total
      }),
      window.edgeBrowser.discovery.onAgent((agent) => {
        const index = agents.value.findIndex((item) => item.id === agent.id)
        if (index >= 0) {
          agents.value[index] = agent
        } else {
          agents.value.push(agent)
        }
      }),
      window.edgeBrowser.discovery.onComplete(acceptComplete),
      window.edgeBrowser.discovery.onError((event) => {
        scanning.value = false
        error.value = event.message
      })
    )

    agents.value = await window.edgeBrowser.discovery.getAgents()
    void window.edgeBrowser.media.getHevcSupport().then((support) => {
      hevcSupport.value = support
    })
    await start()
  })

  onBeforeUnmount(() => {
    disposers.forEach((dispose) => dispose())
    void window.edgeBrowser.discovery.stop()
  })

  return {
    agents,
    interfaces,
    subnets,
    scanning,
    scannedHosts,
    totalHosts,
    durationMs,
    error,
    hevcSupport,
    progress,
    start,
    stop
  }
}
