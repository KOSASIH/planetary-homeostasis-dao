import json
import time
import random
import threading
import paho.mqtt.client as mqtt
import numpy as np
import logging
from datetime import datetime
import ssl
import os

# Logging setup
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

# Configuration
CONFIG_FILE = 'sensors/simulators/config.json'
MQTT_BROKER = os.getenv('MQTT_BROKER', 'mqtt.eclipse.org')
MQTT_PORT = int(os.getenv('MQTT_PORT', 1883))
MQTT_USER = os.getenv('MQTT_USER', 'sensor1')
MQTT_PASS = os.getenv('MQTT_PASS', 'entropy123')
TOPIC_PREFIX = 'homeostasis/sensors/'
NUM_SENSORS = 10  # Simulate 10 sensors
PUBLISH_INTERVAL = 10  # Seconds
TLS_ENABLED = os.getenv('TLS_ENABLED', 'false').lower() == 'true'

# Load config
def load_config():
    try:
        with open(CONFIG_FILE, 'r') as f:
            return json.load(f)
    except FileNotFoundError:
        return {
            "sensors": [
                {"id": i, "location": f"Zone-{i}", "type": "entropy" if i % 2 == 0 else "resource"}
                for i in range(1, NUM_SENSORS + 1)
            ]
        }

config = load_config()

# MQTT Client Setup
client = mqtt.Client()
if MQTT_USER:
    client.username_pw_set(MQTT_USER, MQTT_PASS)
if TLS_ENABLED:
    client.tls_set(ca_certs=None, certfile=None, keyfile=None, cert_reqs=ssl.CERT_REQUIRED,
                   tls_version=ssl.PROTOCOL_TLS, ciphers=None)
    client.tls_insecure_set(False)

def on_connect(client, userdata, flags, rc):
    if rc == 0:
        logger.info("Connected to MQTT Broker")
    else:
        logger.error(f"Failed to connect, return code {rc}")

def on_publish(client, userdata, mid):
    logger.debug(f"Message published with mid: {mid}")

client.on_connect = on_connect
client.on_publish = on_publish
client.connect(MQTT_BROKER, MQTT_PORT, 60)
client.loop_start()

# Physics-based entropy simulation
def simulate_entropy(sensor_id, sensor_type, location):
    base_entropy = 1000  # Baseline entropy level
    trend = np.sin(time.time() / 3600) * 50  # Daily cycle
    noise = np.random.normal(0, 20)  # Gaussian noise
    anomaly = random.random() < 0.05  # 5% chance of anomaly
    if anomaly:
        base_entropy += random.uniform(100, 500)  # Spike for events like pollution
    
    entropy_level = base_entropy + trend + noise
    resource_availability = 100 - (entropy_level / 10) + random.uniform(-10, 10)  # Inverse relation
    
    # Advanced: Use thermodynamic model (simplified Gibbs free energy)
    temperature = 298 + random.uniform(-10, 10)  # Kelvin
    gibbs_energy = -entropy_level * temperature  # ΔG = -TΔS approximation
    efficiency = max(0, 1 - abs(gibbs_energy) / 10000)  # Efficiency factor
    
    return {
        "sensorId": sensor_id,
        "timestamp": datetime.utcnow().isoformat(),
        "location": location,
        "type": sensor_type,
        "entropyLevel": round(entropy_level, 2),
        "resourceAvailability": round(resource_availability, 2),
        "temperatureK": round(temperature, 2),
        "gibbsEnergy": round(gibbs_energy, 2),
        "efficiency": round(efficiency, 4),
        "anomalyDetected": anomaly
    }

# Publish data for a sensor
def publish_sensor_data(sensor):
    topic = f"{TOPIC_PREFIX}{sensor['id']}"
    data = simulate_entropy(sensor['id'], sensor['type'], sensor['location'])
    payload = json.dumps(data)
    result = client.publish(topic, payload, qos=1, retain=False)
    result.wait_for_publish()
    logger.info(f"Published to {topic}: {payload}")

# Threaded simulation for multiple sensors
def run_simulation():
    threads = []
    for sensor in config['sensors']:
        def sensor_loop(s):
            while True:
                publish_sensor_data(s)
                time.sleep(PUBLISH_INTERVAL)
        thread = threading.Thread(target=sensor_loop, args=(sensor,))
        threads.append(thread)
        thread.start()
    
    # Keep main thread alive
    for thread in threads:
        thread.join()

# AI feedback loop (simulate adjusting based on predictions)
def ai_feedback_adjustment():
    # In real integration, call backend AI API
    logger.info("AI feedback: Adjusting simulation for entropy trends")
    # Example: Increase anomaly rate if global entropy > 1200
    global_entropy = random.uniform(900, 1300)
    if global_entropy > 1200:
        logger.warning("High entropy detected; increasing anomaly simulation")

if __name__ == '__main__':
    logger.info("Starting Planetary Homeostasis Sensor Simulator")
    ai_feedback_adjustment()
    try:
        run_simulation()
    except KeyboardInterrupt:
        logger.info("Shutting down simulator")
        client.loop_stop()
        client.disconnect()
