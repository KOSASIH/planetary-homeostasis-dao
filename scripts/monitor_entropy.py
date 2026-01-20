import time
import json
import requests
import logging
import matplotlib.pyplot as plt
from datetime import datetime
import smtplib
from email.mime.text import MIMEText
import os
from dotenv import load_dotenv

# Load environment
load_dotenv()

# Configuration
BACKEND_URL = os.getenv('BACKEND_URL', 'http://localhost:3001')
ALERT_EMAIL = os.getenv('ALERT_EMAIL', 'alerts@phd.org')
SMTP_SERVER = os.getenv('SMTP_SERVER', 'smtp.gmail.com')
SMTP_PORT = int(os.getenv('SMTP_PORT', 587))
SMTP_USER = os.getenv('SMTP_USER')
SMTP_PASS = os.getenv('SMTP_PASS')
ENTROPY_THRESHOLD_HIGH = 1100  # ERU
ENTROPY_THRESHOLD_LOW = 900
MONITOR_INTERVAL = 60  # Seconds
LOG_FILE = 'entropy_monitor.log'

# Logging setup
logging.basicConfig(filename=LOG_FILE, level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

class EntropyMonitor:
    def __init__(self):
        self.history = []
        self.anomalies = []

    def fetch_global_entropy(self):
        """Fetch current global entropy from backend."""
        try:
            response = requests.get(f'{BACKEND_URL}/api/entropy/global')
            if response.status_code == 200:
                data = response.json()
                return data['globalEntropy'], data.get('anomalies', [])
            else:
                logger.error(f"Failed to fetch entropy: {response.status_code}")
                return None, []
        except Exception as e:
            logger.error(f"Error fetching entropy: {str(e)}")
            return None, []

    def fetch_sensor_data(self):
        """Aggregate entropy from sensors."""
        try:
            response = requests.get(f'{BACKEND_URL}/api/sensors/aggregate')
            if response.status_code == 200:
                return response.json()['averageEntropy']
            return None
        except Exception as e:
            logger.error(f"Error fetching sensor data: {str(e)}")
            return None

    def predict_anomaly(self, current_entropy):
        """Use AI prediction for anomaly likelihood."""
        try:
            response = requests.post(f'{BACKEND_URL}/api/ai/predict', json={'entropy': current_entropy})
            if response.status_code == 200:
                pred = response.json()
                return pred['anomalyProbability'] > 0.7  # 70% threshold
            return False
        except Exception as e:
            logger.error(f"AI prediction error: {str(e)}")
            return False

    def check_alerts(self, entropy, sensor_avg):
        """Check for alert conditions."""
        alerts = []
        if entropy > ENTROPY_THRESHOLD_HIGH:
            alerts.append(f"High entropy alert: {entropy} ERU")
        if entropy < ENTROPY_THRESHOLD_LOW:
            alerts.append(f"Low entropy alert: {entropy} ERU")
        if sensor_avg and abs(entropy - sensor_avg) > 100:
            alerts.append(f"Entropy-sensor discrepancy: {abs(entropy - sensor_avg)} ERU")
        if self.predict_anomaly(entropy):
            alerts.append("AI-predicted anomaly detected")
        return alerts

    def send_alert(self, alerts):
        """Send email alerts."""
        if not alerts or not SMTP_USER:
            return
        msg = MIMEText('\n'.join(alerts))
        msg['Subject'] = 'PHD Entropy Alert'
        msg['From'] = SMTP_USER
        msg['To'] = ALERT_EMAIL

        try:
            server = smtplib.SMTP(SMTP_SERVER, SMTP_PORT)
            server.starttls()
            server.login(SMTP_USER, SMTP_PASS)
            server.sendmail(SMTP_USER, ALERT_EMAIL, msg.as_string())
            server.quit()
            logger.info("Alert email sent")
        except Exception as e:
            logger.error(f"Failed to send alert: {str(e)}")

    def log_data(self, entropy, sensor_avg, alerts):
        """Log monitoring data."""
        entry = {
            'timestamp': datetime.utcnow().isoformat(),
            'global_entropy': entropy,
            'sensor_average': sensor_avg,
            'alerts': alerts
        }
        self.history.append(entry)
        logger.info(f"Logged: Entropy {entropy}, Alerts: {len(alerts)}")

    def plot_history(self, save_path='entropy_history.png'):
        """Plot entropy history."""
        if len(self.history) < 2:
            return
        times = [datetime.fromisoformat(h['timestamp']) for h in self.history]
        entropies = [h['global_entropy'] for h in self.history]
        plt.figure(figsize=(12, 6))
        plt.plot(times, entropies, label='Global Entropy')
        plt.axhline(y=ENTROPY_THRESHOLD_HIGH, color='r', linestyle='--', label='High Threshold')
        plt.axhline(y=ENTROPY_THRESHOLD_LOW, color='g', linestyle='--', label='Low Threshold')
        plt.xlabel('Time')
        plt.ylabel('Entropy (ERU)')
        plt.title('Entropy Monitoring History')
        plt.legend()
        plt.savefig(save_path)
        plt.close()
        logger.info(f"Plot saved to {save_path}")

    def run_monitoring(self):
        """Main monitoring loop."""
        logger.info("Starting entropy monitoring...")
        while True:
            entropy, anomalies = self.fetch_global_entropy()
            sensor_avg = self.fetch_sensor_data()
            
            if entropy is not None:
                alerts = self.check_alerts(entropy, sensor_avg)
                self.log_data(entropy, sensor_avg, alerts)
                if alerts:
                    self.send_alert(alerts)
                    self.anomalies.extend(anomalies)
            
            if len(self.history) % 10 == 0:  # Every 10 cycles
                self.plot_history()
            
            time.sleep(MONITOR_INTERVAL)

def main():
    monitor = EntropyMonitor()
    try:
        monitor.run_monitoring()
    except KeyboardInterrupt:
        logger.info("Monitoring stopped by user")
        monitor.plot_history()  # Final plot

if __name__ == '__main__':
    main()
