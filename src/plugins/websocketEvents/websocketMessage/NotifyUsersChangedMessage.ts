import BaseMessage from "@/plugins/websocketEvents/websocketMessage/BaseMessage";

export default class NotifyUsersChangedMessage extends BaseMessage {
  method = 'notify_users_changed'

  async handle(data: any) {
    this.store.applyUsersChanged(data)
  }
}
