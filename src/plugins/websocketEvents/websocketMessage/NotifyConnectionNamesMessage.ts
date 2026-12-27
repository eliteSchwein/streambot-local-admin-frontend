import BaseMessage from "@/plugins/websocketEvents/websocketMessage/BaseMessage.ts";

export default class NotifyConnectionNamesMessage extends BaseMessage {
  method = 'notify_connection_names'

  async handle(data: any) {
    this.store.setConnectionNames(data ?? {})
  }
}
