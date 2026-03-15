// ─── Send WhatsApp via proxy using AT HTTP commands ───────────
void sendWhatsApp(const String& toNumber, const String& message) {
    String payload = "{\"to\":\"" + toNumber + "\",\"message\":\"" + message + "\"}";

    // Full HTTP url (not HTTPS — no SSL needed!)
    String url = "http://proxy-whatsapp-production.up.railway.app/send";

    Serial.println("Starting HTTP via AT commands...");

    sendAT("AT+HTTPTERM", 2000);
    delay(500);
    sendAT("AT+HTTPINIT", 2000);
    sendAT("AT+HTTPPARA=\"CID\",1", 2000);

    String urlCmd = "AT+HTTPPARA=\"URL\",\"" + url + "\"";
    sendAT(urlCmd.c_str(), 2000);

    sendAT("AT+HTTPSSL=0", 2000);  // ← NO SSL — plain HTTP!

    sendAT("AT+HTTPPARA=\"CONTENT\",\"application/json\"", 2000);

    String dataCmd = "AT+HTTPDATA=" + String(payload.length()) + ",10000";
    sendAT(dataCmd.c_str(), 3000);

    Serial.println("Sending payload...");
    SerialAT.print(payload);
    delay(3000);

    sendAT("AT+HTTPACTION=1", 10000);
    delay(5000);

    String resp = sendAT("AT+HTTPREAD", 5000);

    if (resp.indexOf("messages") > 0 || resp.indexOf("wamid") > 0) {
        Serial.println("✅ WhatsApp sent!");
    } else {
        Serial.println("❌ Failed:");
        Serial.println(resp);
    }

    sendAT("AT+HTTPTERM", 2000);
}