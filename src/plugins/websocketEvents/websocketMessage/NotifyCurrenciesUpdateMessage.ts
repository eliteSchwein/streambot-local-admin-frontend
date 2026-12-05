import BaseMessage from "@/plugins/websocketEvents/websocketMessage/BaseMessage";

export default class NotifyCurrenciesUpdateMessage extends BaseMessage {
  method = 'notify_currencies_update'

  async handle(data: any) {
    this.store.setCurrencies(Array.isArray(data?.currencies) ? data.currencies : [])
  }
}
