import BaseMessage from "@/plugins/websocketEvents/websocketMessage/BaseMessage";

export default class NotifyIntegrationsUpdateMessage extends BaseMessage {
  method = 'notify_integrations_update'

  async handle(data: any) {
    const previous: any = this.store.integrations ?? {}

    // This message only carries the stored AI settings. The runtime state (models,
    // running, progress, error) comes from notify_ollama_update and must survive it.
    this.store.setIntegrations({
      ...data,
      ollama: {
        ...previous.ollama,
        ...data?.ollama,
      },
    })
  }
}
