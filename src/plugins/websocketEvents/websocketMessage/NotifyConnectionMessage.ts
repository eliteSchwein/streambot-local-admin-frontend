import BaseMessage from "@/plugins/websocketEvents/websocketMessage/BaseMessage.ts";

export default class NotifyConnectionMessage extends BaseMessage {
  method = 'notify_connection'

  async handle(data: any) {
    // A closed connection arrives as `null` in the delta.
    this.store.setConnections(Object.fromEntries(
      Object.entries<string[] | null>(data ?? {}).filter((entry): entry is [string, string[]] => entry[1] !== null),
    ))
  }
}
