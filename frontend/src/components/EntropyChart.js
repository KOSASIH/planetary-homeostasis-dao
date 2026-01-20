import React, { useEffect, useState, useRef, useMemo } from 'react';
import { Line } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  TimeScale,
} from 'chart.js';
import 'chartjs-adapter-date-fns';
import io from 'socket.io-client';
import axios from 'axios';
import { Box, Button, Typography, Alert } from '@mui/material';
import { useAuth } from '../context/AuthContext';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  TimeScale
);

const socket = io(process.env.REACT_APP_BACKEND_URL || 'http://localhost:3001');

function EntropyChart() {
  const { token } = useAuth();
  const [entropyData, setEntropyData] = useState([]);
  const [predictions, setPredictions] = useState([]);
  const [anomalies, setAnomalies] = useState([]);
  const [error, setError] = useState(null);
  const chartRef = useRef(null);

  // Fetch historical data on mount
  useEffect(() => {
    if (!token) return;

    const fetchHistoricalData = async () => {
      try {
        const res = await axios.get('/api/sensors/historical', {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = res.data.map(point => ({
          x: new Date(point.timestamp),
          y: point.entropyLevel,
          anomaly: point.anomalyDetected,
        }));
        setEntropyData(data);
        setAnomalies(data.filter(p => p.anomaly));
      } catch (err) {
        setError('Failed to load historical data');
      }
    };

    fetchHistoricalData();

    // Real-time updates
    socket.emit('subscribe-entropy');
    socket.on('entropy-update', (data) => {
      const newPoint = {
        x: new Date(),
        y: data.globalEntropy,
        anomaly: data.globalEntropy > 1200,  // Threshold for anomaly
      };
      setEntropyData(prev => [...prev.slice(-99), newPoint]);  // Keep last 100 points
      if (newPoint.anomaly) setAnomalies(prev => [...prev, newPoint]);
    });

    // AI predictions
    socket.on('prediction-update', (pred) => {
      setPredictions(prev => [...prev.slice(-9), { x: new Date(), y: pred.predictedEntropy }]);
    });

    return () => {
      socket.off('entropy-update');
      socket.off('prediction-update');
    };
  }, [token]);

  // Memoized chart data for performance
  const chartData = useMemo(() => ({
    datasets: [
      {
        label: 'Global Entropy Level',
        data: entropyData,
        borderColor: '#00ff88',
        backgroundColor: 'rgba(0, 255, 136, 0.1)',
        pointBackgroundColor: entropyData.map(p => p.anomaly ? '#ff4081' : '#00ff88'),
        tension: 0.4,
      },
      {
        label: 'AI Predictions',
        data: predictions,
        borderColor: '#ff9800',
        backgroundColor: 'rgba(255, 152, 0, 0.1)',
        borderDash: [5, 5],
        tension: 0.4,
      },
    ],
  }), [entropyData, predictions]);

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    scales: {
      x: {
        type: 'time',
        time: {
          unit: 'minute',
          displayFormats: {
            minute: 'HH:mm',
          },
        },
        title: {
          display: true,
          text: 'Time',
        },
      },
      y: {
        title: {
          display: true,
          text: 'Entropy Level (ERU)',
        },
        min: 800,
        max: 1400,
      },
    },
    plugins: {
      legend: {
        position: 'top',
      },
      title: {
        display: true,
        text: 'Real-Time Planetary Entropy Trends',
      },
      tooltip: {
        callbacks: {
          label: (context) => {
            const point = context.raw;
            return point.anomaly ? `${context.dataset.label}: ${point.y} (Anomaly!)` : `${context.dataset.label}: ${point.y}`;
          },
        },
      },
    },
    animation: {
      duration: 1000,
      easing: 'easeInOutQuart',
    },
  };

  const exportData = () => {
    const csv = entropyData.map(p => `${p.x.toISOString()},${p.y}`).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'entropy-data.csv';
    a.click();
  };

  return (
    <Box sx={{ height: 400, p: 2 }}>
      {error && <Alert severity="error">{error}</Alert>}
      <Typography variant="h6" gutterBottom>Entropy Monitoring Dashboard</Typography>
      <Line ref={chartRef} data={chartData} options={options} />
      <Box sx={{ mt: 2, display: 'flex', gap: 2 }}>
        <Button variant="contained" onClick={exportData}>Export Data</Button>
        <Typography variant="body2">
          Anomalies Detected: {anomalies.length} | Latest Prediction: {predictions[predictions.length - 1]?.y || 'N/A'}
        </Typography>
      </Box>
    </Box>
  );
}

export default EntropyChart;
