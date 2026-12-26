import BaseMessage from "@/plugins/websocketEvents/websocketMessage/BaseMessage";

export default class NotifyDashboardCardsUpdateMessage extends BaseMessage {
  method = 'notify_dashboard_cards_update'
  async handle(data: any) { this.store.setDashboardCards(data?.cards) }
}
