import React, { useState } from 'react';
import { TextField, Button, Box, Typography, Paper } from '@mui/material';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';

function AssemblyRequest() {
  const { token } = useAuth();
  const [blueprintHash, setBlueprintHash] = useState('');
  const [entropyCost, setEntropyCost] = useState('');

  const submitRequest = async () => {
    try {
      const res = await axios.post('/api/assemble', { blueprintHash, entropyCost }, { headers: { Authorization: `Bearer ${token}` } });
      alert(`Assembly requested! TX: ${res.data.txHash}`);
    } catch (err) {
      alert('Error: ' + err.response.data.error);
    }
  };

  return (
    <Box sx={{ maxWidth: 400, mx: 'auto', mt: 4 }}>
      <Paper sx={{ p: 3 }}>
        <Typography variant="h5" gutterBottom>Request Matter Assembly</Typography>
        <TextField fullWidth label="Blueprint Hash" value={blueprintHash} onChange={(e) => setBlueprintHash(e.target.value)} sx={{ mb: 2 }} />
        <TextField fullWidth label="Entropy Cost (ERU)" type="number" value={entropyCost} onChange={(e) => setEntropyCost(e.target.value)} sx={{ mb: 2 }} />
        <Button variant="contained" color="primary" onClick={submitRequest} fullWidth>Submit Request</Button>
      </Paper>
    </Box>
  );
}

export default AssemblyRequest;
