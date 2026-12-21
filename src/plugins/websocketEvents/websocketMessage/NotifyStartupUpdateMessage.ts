import BaseMessage from "@/plugins/websocketEvents/websocketMessage/BaseMessage";

export default class NotifyStartupUpdateMessage extends BaseMessage {
  method = 'notify_startup_update'

  async handle(data: unknown) {
    this.store.setStartupComponents(data)
  }
}
