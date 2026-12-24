import BaseMessage from "@/plugins/websocketEvents/websocketMessage/BaseMessage";

export default class NotifyMcpActivityMessage extends BaseMessage {
  method = 'notify_mcp_activity'
  async handle(data: any) { this.store.setMcpActivity(data?.entries) }
}
