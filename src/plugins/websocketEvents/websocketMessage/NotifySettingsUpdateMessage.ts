import BaseMessage from "@/plugins/websocketEvents/websocketMessage/BaseMessage";

/** The bot sends a removed entry as `null`; no setting has `null` as its value. */
function withoutRemoved(value: any): any {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return value

  return Object.fromEntries(
    Object.entries(value)
      .filter(([, entry]) => entry !== null)
      .map(([key, entry]) => [key, withoutRemoved(entry)])
  )
}

export default class NotifySettingsUpdateMessage extends BaseMessage {
  method = 'notify_settings_update'

  async handle(data: any) {
    this.store.setSettings(withoutRemoved(data))
  }
}
