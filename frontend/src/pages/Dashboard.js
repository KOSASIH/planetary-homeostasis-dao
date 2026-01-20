import React, { useEffect, useState } from 'react';
import { Container, Grid, Paper, Typography, Box } from '@mui/material';
import { Line } from 'react-chartjs-2';
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend } from 'chart.js';
import io from 'socket.io-client';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend);

const socket = io(process.env.REACT_APP_BACKEND_URL || 'http://localhost:3001');

function Dashboard() {
  const { user, token } = useAuth();
  const [entropyData, setEntropyData] = useState([]);
  const [globalEntropy, setGlobalEntropy] = useState(1000);

  useEffect(() => {
    if (!token) return;

    // Fetch initial data
    axios.get('/api/sensors/1', { headers: { Authorization: `Bearer ${token}` } })
      .then(res => setEntropyData([res.data.prediction.predictedEntropyReduction]))
      .catch(err => console.error(err));

    // Real-time updates
    socket.emit('subscribe-entropy');
    socket.on('entropy-update', (data) => {
      setGlobalEntropy(data);
      setEntropyData(prev => [...prev.slice(-9), data]); // Keep last 10 points
    });

    return () => socket.off('entropy-update');
  }, [token]);

  const chartData = {
    labels: entropyData.map((_, i) => `T-${9 - i}`),
    datasets: [{
      label: 'Entropy Reduction',
      data: entropyData,
      borderColor: '#00ff88',
      backgroundColor: 'rgba(0, 255, 136, 0.2)',
    }],
  };

  return (
    <Container maxWidth="lg" sx={{ mt: 4 }}>
      <Typography variant="h4" gutterBottom>Planetary Homeostasis Dashboard</Typography>
      <Grid container spacing={3}>
        <Grid item xs={12} md={6}>
          <Paper sx={{ p: 2 }}>
            <Typography variant="h6">Global Entropy Level</Typography>
            <Typography variant="h3" color="primary">{globalEntropy}</Typography>
          </Paper>
        </Grid>
        <Grid item xs={12} md={6}>
          <Paper sx={{ p: 2 }}>
            <Typography variant="h6">Entropy Trends</Typography>
            <Box sx={{ height: 300 }}>
              <Line data={chartData} options={{ responsive: true, maintainAspectRatio: false }} />
            </Box>
          </Paper>
        </Grid>
      </Grid>
    </Container>
  );
}

export default Dashboard;
