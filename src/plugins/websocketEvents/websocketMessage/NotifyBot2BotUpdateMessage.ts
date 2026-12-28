import BaseMessage from "@/plugins/websocketEvents/websocketMessage/BaseMessage";

export default class NotifyBot2BotUpdateMessage extends BaseMessage {
  method = 'notify_bot2bot_update'
  async handle(data: any) { this.store.setBot2Bot(data) }
}
