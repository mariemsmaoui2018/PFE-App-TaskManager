import React, { useState, useEffect, useCallback } from 'react';
import {
  Container,
  Typography,
  Box,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  CircularProgress,
  Alert,
  Card,
  CardContent,
} from '@mui/material';
import axios, { AxiosError } from 'axios';
import { useAuth } from '../context/AuthContext';
import { Bar } from 'react-chartjs-2';
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend } from 'chart.js';

// Enregistrer les composants Chart.js
ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

interface WorkloadData {
  userId: string;
  userName: string;
  totalDuration: number;
  taskCount: number;
}

interface WorkloadResponse {
  data: WorkloadData[];
  period: string;
}

const WorkloadView: React.FC = () => {
  const { token } = useAuth();
  const [workloadData, setWorkloadData] = useState<WorkloadData[]>([]);
  const [period, setPeriod] = useState<string>('week'); // Par défaut : semaine
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchWorkload = useCallback(async () => {
    if (!token) return;
    try {
      setLoading(true);
      const response = await axios.get<WorkloadResponse>(`http://localhost:3000/tasks/workload?period=${period}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setWorkloadData(response.data.data);
    } catch (err) {
      const errorMessage = err instanceof AxiosError ? (err.response?.data?.message || err.message) : 'Erreur inconnue';
      setError(`Échec du chargement de la charge de travail : ${errorMessage}`);
      console.error('Error fetching workload:', err);
    } finally {
      setLoading(false);
    }
  }, [token, period]);

  useEffect(() => {
    fetchWorkload();
  }, [fetchWorkload]);

  if (loading) {
    return (
      <Container maxWidth="lg">
        <Box sx={{ display: 'flex', justifyContent: 'center', mt: 8 }}>
          <CircularProgress />
        </Box>
      </Container>
    );
  }

  if (error || workloadData.length === 0) {
    return (
      <Container maxWidth="lg">
        <Alert severity={error ? 'error' : 'info'} sx={{ mt: 8 }}>
          {error || 'Aucune donnée de charge de travail disponible.'}
        </Alert>
      </Container>
    );
  }

  const chartData = {
    labels: workloadData.map(d => d.userName),
    datasets: [
      {
        label: `Total Duration (${period})`,
        data: workloadData.map(d => d.totalDuration),
        backgroundColor: ["#ff6384", "#36a2eb", "#ffcd56", "#4bc0c0", "#9966ff"],
        borderColor: ["#ff6384", "#36a2eb", "#ffcd56", "#4bc0c0", "#9966ff"],
        borderWidth: 1,
      },
    ],
  };

  const chartOptions = {
    scales: {
      y: {
        beginAtZero: true,
        title: {
          display: true,
          text: "Total Duration (hours)",
        },
      },
      x: {
        title: {
          display: true,
          text: "Users",
        },
      },
    },
    plugins: {
      legend: {
        display: true,
        position: "top" as const, // Correction : utilisation d'un littéral de type avec "as const"
      },
      title: {
        display: true,
        text: `Workload by User - ${period.charAt(0).toUpperCase() + period.slice(1)}`,
      },
    },
  };

  return (
    <Container
      maxWidth="lg"
      sx={{
        mt: 8,
        background: 'linear-gradient(135deg, rgba(156, 39, 176, 0.1), rgba(33, 150, 243, 0.1), rgba(233, 30, 99, 0.1))',
        minHeight: '80vh',
        borderRadius: 2,
        boxShadow: '0 4px 12px rgba(0, 0, 0, 0.1)',
        padding: 3,
      }}
    >
      <Typography
        variant="h4"
        gutterBottom
        sx={{
          color: '#9c27b0',
          fontWeight: 'bold',
          textAlign: 'center',
          textTransform: 'uppercase',
          letterSpacing: 1,
        }}
      >
        Workload View
      </Typography>
      <Box sx={{ mb: 4 }}>
        <FormControl sx={{ minWidth: 120, mb: 2 }}>
          <InputLabel sx={{ color: '#9c27b0' }}>Period</InputLabel>
          <Select 
            value={period} 
            onChange={(e) => setPeriod(e.target.value as string)}
            sx={{
              '& .MuiSelect-select': { background: 'rgba(255, 255, 255, 0.9)', color: '#424242', borderRadius: 1 },
              '& .MuiOutlinedInput-notchedOutline': { borderColor: '#9c27b0' },
              '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: '#2196f3' },
            }}
          >
            <MenuItem value="day" sx={{ color: '#424242' }}>Day</MenuItem>
            <MenuItem value="week" sx={{ color: '#424242' }}>Week</MenuItem>
            <MenuItem value="month" sx={{ color: '#424242' }}>Month</MenuItem>
          </Select>
        </FormControl>
      </Box>
      <Card
        sx={{
          borderRadius: 2,
          boxShadow: '0 4px 12px rgba(0, 0, 0, 0.1)',
          backgroundColor: 'rgba(255, 255, 255, 0.9)',
          transition: 'transform 0.3s',
          '&:hover': { transform: 'scale(1.02)' },
        }}
      >
        <CardContent sx={{ p: 3 }}>
          <Box>
            <Bar data={chartData} options={chartOptions} />
          </Box>
        </CardContent>
      </Card>
    </Container>
  );
};

export default WorkloadView;