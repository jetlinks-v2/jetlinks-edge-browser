<template>
  <div class="discovery-view">
    <header class="app-header">
      <div class="app-header__left">
        <div class="brand">
          <img class="brand__logo" :src="jetlinksLogo" alt="" />
          <span class="brand__name">{{ copy.brand }}</span>
        </div>
        <a-input v-model:value="searchText" allow-clear class="gateway-search" :placeholder="copy.searchPlaceholder">
          <template #prefix><SearchOutlined /></template>
        </a-input>
      </div>
      <div class="app-header__actions">
        <a-button v-if="openPagesCount > 0" @click="$emit('resume')">
          <template #icon><GlobalOutlined /></template>
          {{ openPagesText(openPagesCount) }}
        </a-button>
        <a-tooltip :title="hevcTooltip">
          <a-badge :status="hevcBadge.status" :text="hevcBadge.text" />
        </a-tooltip>
        <a-button v-if="scanning" @click="$emit('stop')">
          <template #icon><StopOutlined /></template>
          {{ copy.stopScan }}
        </a-button>
        <a-button v-else type="primary" @click="$emit('scan')">
          <template #icon><ScanOutlined /></template>
          {{ agents.length > 0 ? copy.rescan : copy.scan }}
        </a-button>
      </div>
    </header>

    <main class="discovery-main">
      <section class="discovery-heading">
        <div>
          <h1>{{ copy.gatewayTitle }}</h1>
          <p>{{ copy.gatewaySubtitle }}</p>
        </div>
        <div class="discovery-heading__status">
          <strong>{{ resultText }}</strong>
          <span v-if="durationMs > 0">{{ scanDurationText(durationMs) }}</span>
        </div>
      </section>

      <a-alert v-if="error" type="error" show-icon :message="error" class="discovery-error" />

      <section v-if="scanning" class="scan-progress" aria-live="polite">
        <div class="scan-progress__labels">
          <span>{{ copy.scanning }}</span>
          <span>{{ scanProgressText(scannedHosts, totalHosts) }}</span>
        </div>
        <a-progress :percent="progress" :show-info="false" size="small" />
      </section>

      <section v-if="filteredAgents.length > 0" class="agent-grid">
        <AgentCard v-for="agent in filteredAgents" :key="agent.id" :agent="agent" @open="$emit('open', $event)" />
      </section>

      <section v-else-if="agents.length > 0" class="empty-state">
        <a-empty :description="copy.searchEmpty">
          <a-button @click="searchText = ''">{{ copy.clearSearch }}</a-button>
        </a-empty>
      </section>

      <section v-else-if="!scanning" class="empty-state">
        <a-empty :description="copy.empty">
          <a-button type="primary" @click="$emit('scan')">
            <template #icon><ScanOutlined /></template>
            {{ copy.scan }}
          </a-button>
        </a-empty>
      </section>

      <section v-if="interfaces.length > 0 || subnets.length > 0" class="network-scope">
        <div class="network-scope__group">
          <span class="network-scope__label">{{ copy.localInterfaces }}</span>
          <a-tag v-for="item in interfaces" :key="`${item.name}-${item.address}`">
            {{ item.name }} · {{ item.address }}
          </a-tag>
        </div>
        <div class="network-scope__group">
          <span class="network-scope__label">{{ copy.scanScope }}</span>
          <a-tag v-for="item in visibleSubnets" :key="item.cidr" color="blue">{{ item.cidr }}</a-tag>
          <a-tag v-if="subnets.length > visibleSubnets.length">+{{ subnets.length - visibleSubnets.length }}</a-tag>
        </div>
      </section>
    </main>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { GlobalOutlined, ScanOutlined, SearchOutlined, StopOutlined } from '@ant-design/icons-vue'
import type { EdgeAgent, HevcSupport, NetworkInterfaceInfo, ScanSubnet } from '../../../shared/contracts'
import jetlinksLogo from '../assets/jetlinks.png'
import AgentCard from '../components/AgentCard.vue'
import { copy, openPagesText, resultCountText, scanDurationText, scanProgressText } from '../copy'

const props = defineProps<{
  agents: EdgeAgent[]
  interfaces: NetworkInterfaceInfo[]
  subnets: ScanSubnet[]
  scanning: boolean
  scannedHosts: number
  totalHosts: number
  durationMs: number
  progress: number
  error: string
  hevcSupport: HevcSupport | null
  openPagesCount: number
}>()

defineEmits<{
  scan: []
  stop: []
  open: [agent: EdgeAgent]
  resume: []
}>()

const searchText = ref('')
const filteredAgents = computed(() => {
  const keyword = searchText.value.trim().toLowerCase()
  if (!keyword) {
    return props.agents
  }
  return props.agents.filter((agent) =>
    [agent.hostname, String(agent.httpPort), ...agent.addresses].some((value) => value.toLowerCase().includes(keyword))
  )
})
const resultText = computed(() =>
  searchText.value.trim()
    ? `${resultCountText(filteredAgents.value.length)} / 共 ${props.agents.length} 个`
    : resultCountText(props.agents.length)
)
const visibleSubnets = computed(() => props.subnets.slice(0, 8))
const hevcBadge = computed(() => {
  if (!props.hevcSupport) {
    return { status: 'processing' as const, text: copy.hevcPending }
  }
  if (props.hevcSupport.hardwarePreferred) {
    return { status: 'success' as const, text: copy.hevcAvailable }
  }
  return props.hevcSupport.supported
    ? { status: 'warning' as const, text: copy.hevcLimited }
    : { status: 'error' as const, text: copy.hevcUnavailable }
})
const hevcTooltip = computed(() => {
  if (!props.hevcSupport) {
    return copy.hevcPending
  }
  if (props.hevcSupport.hardwarePreferred) {
    return copy.hevcAvailableTip
  }
  return props.hevcSupport.supported ? copy.hevcLimitedTip : copy.hevcUnavailableTip
})
</script>
