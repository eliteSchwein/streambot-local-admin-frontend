<template>
  <v-card
    class="overflow-auto mx-auto"
    max-height="100%"
    max-width="100%"
    elevation="0"
    color="transparent"
  >
    <template v-if="entries.length === 0">
      <v-alert
        class="mt-5 mx-5"
        type="info"
        color="gray-darken-3"
        text="There are currently no active connections!"
      ></v-alert>
    </template>
    <template v-else>
      <div
        class="mt-5 mx-5">
        <v-expansion-panels
        >
          <v-expansion-panel
            v-for="{ client, name, endpoints } in entries"
            :key="client"
            color="grey-darken-3"
          >
            <v-expansion-panel-title>
              <span>{{ name || client }}</span>
              <span v-if="name" class="ml-2 text-caption text-medium-emphasis">{{ client }}</span>
            </v-expansion-panel-title>
            <v-expansion-panel-text class="pa-0">
              <v-table>
                <thead>
                <tr>
                  <th class="text-left" style="width: 220px">
                    Active Endpoints
                  </th>
                </tr>
                </thead>
                <tbody>
                <tr>
                  <td>
                    <div class="d-flex flex-wrap ga-1 py-2">
                      <v-chip v-for="endpoint in endpoints" :key="endpoint" size="small" variant="tonal">
                        {{ endpoint }}
                      </v-chip>
                    </div>
                  </td>
                </tr>
                </tbody>
              </v-table>

              <v-card-actions>
                <v-spacer></v-spacer>
                <v-btn
                  prepend-icon="mdi-lan-disconnect"
                  color="error"
                  @click="disconnectClient(client)"
                >
                  Disconnect
                </v-btn>
              </v-card-actions>
            </v-expansion-panel-text>
          </v-expansion-panel>
        </v-expansion-panels>
      </div>
    </template>
  </v-card>
</template>

<script lang="ts">
import {mapState} from "pinia";
import {useAppStore} from "@/stores/app";
import { getWebsocketClient } from "@/plugins/websocketInstance";

export default {
  computed: {
    ...mapState(useAppStore, ['getConnections', 'getConnectionNames']),
    /** Named clients first, so the overlays and panels are easy to find. */
    entries(): Array<{ client: string; name: string; endpoints: string[] }> {
      return Object.entries(this.getConnections)
        .map(([client, endpoints]) => ({ client, name: this.getConnectionNames[client] ?? '', endpoints }))
        .sort((a, b) => Number(!a.name) - Number(!b.name)
          || a.name.localeCompare(b.name)
          || a.client.localeCompare(b.client, undefined, { numeric: true }))
    },
  },
  methods: {
    disconnectClient(client: string) {
      getWebsocketClient()?.send('disconnect_connection', {'client': client})
    }
  }
}
</script>

<style lang="scss">
</style>
