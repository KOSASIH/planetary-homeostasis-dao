import React, { useEffect, useState } from 'react';
import { List, ListItem, ListItemText, Button, Typography, Box, Paper } from '@mui/material';
import axios from 'axios';
import Web3 from 'web3';
import { useAuth } from '../context/AuthContext';

const web3 = new Web3(window.ethereum);

function ProposalList() {
  const { token } = useAuth();
  const [proposals, setProposals] = useState([]);
  const [account, setAccount] = useState('');

  useEffect(() => {
    if (!token) return;

    axios.get('/api/proposals', { headers: { Authorization: `Bearer ${token}` } })
      .then(res => setProposals(res.data))
      .catch(err => console.error(err));

    // Connect wallet
    if (window.ethereum) {
      window.ethereum.request({ method: 'eth_requestAccounts' }).then(accounts => setAccount(accounts[0]));
    }
  }, [token]);

  const vote = async (proposalId, support) => {
    const daoContract = new web3.eth.Contract(require('../abis/HomeostasisDAO.json'), process.env.REACT_APP_DAO_CONTRACT);
    await daoContract.methods.vote(proposalId, support).send({ from: account });
    alert('Vote submitted!');
  };

  return (
    <Box sx={{ maxWidth: 600, mx: 'auto', mt: 4 }}>
      <Typography variant="h5" gutterBottom>DAO Proposals</Typography>
      <List>
        {proposals.map(prop => (
          <Paper key={prop.id} sx={{ mb: 2, p: 2 }}>
            <ListItem>
              <ListItemText primary={prop.description} secondary={`Entropy Impact: ${prop.entropyImpact}`} />
              <Button variant="contained" color="primary" onClick={() => vote(prop.id, true)}>Vote For</Button>
              <Button variant="outlined" color="secondary" onClick={() => vote(prop.id, false)}>Vote Against</Button>
            </ListItem>
          </Paper>
        ))}
      </List>
    </Box>
  );
}

export default ProposalList;
