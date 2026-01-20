#include <WiFi.h>
#include <PubSubClient.h>
#include <DHT.h>
#include <ArduinoJson.h>

// Pin definitions
#define DHTPIN 4          // DHT22 data pin
#define DHTTYPE DHT22     // DHT sensor type
DHT dht(DHTPIN, DHTTYPE);

// WiFi and MQTT settings
const char* ssid = "YOUR_WIFI_SSID";          // Replace with your WiFi
const char* password = "YOUR_WIFI_PASSWORD";  // Replace with your WiFi
const char* mqtt_server = "mqtt.eclipse.org"; // Public MQTT broker (use private in prod)
const char* mqtt_user = "sensor1";            // Basic auth
const char* mqtt_pass = "entropy123";         // Basic auth
const int mqtt_port = 1883;
const char* topic = "homeostasis/sensors/1";  // Unique sensor ID

WiFiClient espClient;
PubSubClient client(espClient);

// Global variables
unsigned long lastMsg = 0;
#define MSG_BUFFER_SIZE  (50)
char msg[MSG_BUFFER_SIZE];
int value = 0;

// Connect to WiFi
void setup_wifi() {
  delay(10);
  Serial.println("Connecting to WiFi...");
  WiFi.mode(WIFI_STA);
  WiFi.begin(ssid, password);
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }
  Serial.println("WiFi connected");
  Serial.println("IP address: ");
  Serial.println(WiFi.localIP());
}

// MQTT reconnect
void reconnect() {
  while (!client.connected()) {
    Serial.print("Attempting MQTT connection...");
    if (client.connect("ESP32Client", mqtt_user, mqtt_pass)) {
      Serial.println("connected");
      client.subscribe(topic);  // Subscribe for commands (e.g., calibration)
    } else {
      Serial.print("failed, rc=");
      Serial.print(client.state());
      Serial.println(" try again in 5 seconds");
      delay(5000);
    }
  }
}

// MQTT callback for incoming messages
void callback(char* topic, byte* payload, unsigned int length) {
  Serial.print("Message arrived [");
  Serial.print(topic);
  Serial.print("] ");
  for (int i = 0; i < length; i++) {
    Serial.print((char)payload[i]);
  }
  Serial.println();
  // Handle commands, e.g., "calibrate" -> reset sensor
  if (strcmp((char*)payload, "calibrate") == 0) {
    Serial.println("Calibrating sensor...");
    // Add calibration logic here
  }
}

void setup() {
  Serial.begin(115200);
  dht.begin();
  setup_wifi();
  client.setServer(mqtt_server, mqtt_port);
  client.setCallback(callback);
}

void loop() {
  if (!client.connected()) {
    reconnect();
  }
  client.loop();

  unsigned long now = millis();
  if (now - lastMsg > 10000) {  // Publish every 10 seconds
    lastMsg = now;
    ++value;

    // Read sensor data (or simulate)
    float h = dht.readHumidity();
    float t = dht.readTemperature();
    if (isnan(h) || isnan(t)) {
      Serial.println("Failed to read from DHT sensor!");
      h = random(30, 70);  // Simulate humidity
      t = random(20, 30);  // Simulate temperature
    }

    // Calculate entropy proxy (e.g., based on temperature variance)
    float entropyLevel = t * 10 + random(-50, 50);  // Simplified entropy calc
    float resourceAvailability = h * 10;            // Proxy for resources

    // Create JSON payload
    StaticJsonDocument<200> doc;
    doc["sensorId"] = 1;
    doc["timestamp"] = now;
    doc["entropyLevel"] = entropyLevel;
    doc["resourceAvailability"] = resourceAvailability;
    doc["temperature"] = t;
    doc["humidity"] = h;

    char buffer[256];
    serializeJson(doc, buffer);

    Serial.print("Publishing message: ");
    Serial.println(buffer);
    client.publish(topic, buffer);

    // Deep sleep for energy efficiency (comment out for testing)
    // esp_sleep_enable_timer_wakeup(10 * 1000000);  // 10 seconds
    // esp_deep_sleep_start();
  }
}
