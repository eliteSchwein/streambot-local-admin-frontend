import BaseMessage from "@/plugins/websocketEvents/websocketMessage/BaseMessage";

export default class NotifyInteractionLogUpdateMessage extends BaseMessage {
  method = 'notify_interaction_log_update'
  async handle() { this.store.interactionLogRevision++ }
}
