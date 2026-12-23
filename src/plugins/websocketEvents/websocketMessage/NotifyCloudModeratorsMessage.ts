import BaseMessage from "@/plugins/websocketEvents/websocketMessage/BaseMessage";

export default class NotifyCloudModeratorsMessage extends BaseMessage {
  method = 'notify_cloud_moderators'
  async handle(data: any) { this.store.setCloudModerators(data?.moderators) }
}
