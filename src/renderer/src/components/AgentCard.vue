<template>
  <a-card class="agent-card" :bordered="true">
    <template #title>
      <div class="agent-card__title">
        <span class="agent-card__name">{{ agent.hostname }}</span>
        <a-badge status="success" :text="copy.online" />
      </div>
    </template>

    <dl class="agent-card__details">
      <div class="agent-card__row">
        <dt>{{ copy.address }}</dt>
        <dd>
          <a-space :size="4" wrap>
            <a-typography-text v-for="address in visibleAddresses" :key="address" code>
              {{ address }}
            </a-typography-text>
          </a-space>
        </dd>
      </div>
      <div class="agent-card__row">
        <dt>{{ copy.port }}</dt>
        <dd>{{ agent.httpPort }}</dd>
      </div>
      <div class="agent-card__row">
        <dt>{{ copy.discoverySource }}</dt>
        <dd>
          <a-space :size="4" wrap>
            <a-tag v-for="source in agent.sources" :key="source" :color="source === 'multicast' ? 'green' : 'blue'">
              {{ source === 'multicast' ? copy.multicast : copy.tcpScan }}
            </a-tag>
          </a-space>
        </dd>
      </div>
    </dl>

    <a-button type="primary" block @click="$emit('open', agent)">
      <template #icon><LoginOutlined /></template>
      {{ copy.openGateway }}
    </a-button>
  </a-card>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { LoginOutlined } from '@ant-design/icons-vue'
import type { EdgeAgent } from '../../../shared/contracts'
import { copy } from '../copy'

const props = defineProps<{ agent: EdgeAgent }>()
defineEmits<{ open: [agent: EdgeAgent] }>()

const visibleAddresses = computed(() => props.agent.addresses.slice(0, 3))
</script>
