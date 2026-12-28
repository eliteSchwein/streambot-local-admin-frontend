import BaseMessage from "@/plugins/websocketEvents/websocketMessage/BaseMessage.ts";

export default class NotifyVariableUpdateMessage extends BaseMessage {
  method = 'notify_variables_update'

  async handle(data:any) {
    // A deleted variable arrives as `null` in the delta; the bot never stores `null` itself.
    const values = Object.fromEntries(
      Object.entries(data?.values ?? {}).filter(([, value]) => value !== null),
    )
    this.store.setVariables({ ...data, values })
  }
}
