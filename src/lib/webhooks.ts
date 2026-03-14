import axios from "axios";

export async function sendWebhookAlert(webhookUrl: string, payload: Record<string, unknown>) {
  try {
    await axios.post(webhookUrl, payload);
    return true;
  } catch (error) {
    console.error("Failed to send webhook alert:", error);
    return false;
  }
}
