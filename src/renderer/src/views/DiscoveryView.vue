<template>
  <div class="discovery-view">
    <header class="app-header">
      <div class="brand">
        <span class="brand__mark"><DeploymentUnitOutlined /></span>
        <span class="brand__name">{{ copy.brand }}</span>
      </div>
      <div class="app-header__actions">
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
          <strong>{{ resultCountText(agents.length) }}</strong>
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

      <section v-if="agents.length > 0" class="agent-grid">
        <AgentCard v-for="agent in agents" :key="agent.id" :agent="agent" @open="$emit('open', $event)" />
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
import { computed } from 'vue'
import { DeploymentUnitOutlined, ScanOutlined, StopOutlined } from '@ant-design/icons-vue'
import type { EdgeAgent, HevcSupport, NetworkInterfaceInfo, ScanSubnet } from '../../../shared/contracts'
import AgentCard from '../components/AgentCard.vue'
import { copy, resultCountText, scanDurationText, scanProgressText } from '../copy'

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
}>()

defineEmits<{
  scan: []
  stop: []
  open: [agent: EdgeAgent]
}>()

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
