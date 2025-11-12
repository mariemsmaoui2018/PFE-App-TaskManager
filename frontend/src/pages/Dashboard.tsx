import React, { useState, useEffect } from 'react';
import { Container, Typography, Box, Card, CardContent } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Bar, Pie } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';

ChartJS.register(CategoryScale, LinearScale, BarElement, ArcElement, Title, Tooltip, Legend);

// Fonction pour générer une couleur unique basée sur un index
const getUniqueColor = (index: number) => {
  const hue = (index * 137.508) % 360; // Utilise une valeur d'or pour une répartition uniforme
  return `hsl(${hue}, 70%, 50%)`; // Génère une couleur HSL avec saturation et luminosité fixes
};

const Dashboard: React.FC = () => {
  const { token } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState<any>({});
  const [users, setUsers] = useState<{ _id: string; name: string }[]>([]);

  useEffect(() => {
    if (token) {
      const fetchData = async () => {
        try {
          const [statsResponse, usersResponse] = await Promise.all([
            fetch('http://localhost:3000/dashboard/stats', { headers: { Authorization: `Bearer ${token}` } }),
            fetch('http://localhost:3000/users', { headers: { Authorization: `Bearer ${token}` } }),
          ]);
          const statsData = await statsResponse.json();
          const usersData = await usersResponse.json();
          console.log('Stats data:', statsData);
          console.log('Users data:', usersData);
          setStats(statsData);
          setUsers(usersData);
        } catch (err) {
          console.error('Failed to fetch data:', err);
        }
      };
      fetchData();
    }
  }, [token]);

  const getUserName = (userId: string) => {
    const user = users.find(u => u._id === userId);
    return user ? user.name : `Utilisateur inconnu (${userId})`;
  };

  const chartData = {
    taskStatus: {
      labels: Object.keys(stats.taskStatus || {}),
      datasets: [
        {
          label: 'Tâches par statut',
          data: Object.values(stats.taskStatus || {}),
          backgroundColor: (context: any) => {
            const index = context.dataIndex;
            const label = Object.keys(stats.taskStatus || {})[index];
            return label === 'completed' ? '#4caf50' : // Vert
                   label === 'pending' ? '#f44336' : // Rouge
                   '#ff9800'; // Orange pour in-progress
          },
        },
      ],
    },
    taskPriority: {
      labels: Object.keys(stats.taskPriority || {}),
      datasets: [
        {
          label: 'Tâches par priorité',
          data: Object.values(stats.taskPriority || {}),
          backgroundColor: (context: any) => {
            const index = context.dataIndex;
            const label = Object.keys(stats.taskPriority || {})[index];
            switch (label) {
              case 'Normal':
                return '#4caf50'; // Vert
              case 'High':
                return '#ffeb3b'; // Jaune
              case 'Low':
                return '#87ceeb'; // Bleu ciel
              case 'Urgent':
                return '#f44336'; // Rouge
              default:
                return '#808080'; // Gris pour toute autre priorité non définie
            }
          },
        },
      ],
    },
    workloadByUser: {
      labels: Object.keys(stats.workloadByUser || {}).map(id => getUserName(id)),
      datasets: [
        {
          label: 'Charge par utilisateur',
          data: Object.values(stats.workloadByUser || {}),
          backgroundColor: (context: any) => getUniqueColor(context.dataIndex),
        },
      ],
    },
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { position: 'top' as const },
      title: { display: true },
    },
  };

  return (
    <Container maxWidth="lg" sx={{ background: 'linear-gradient(135deg, rgba(156, 39, 176, 0.1), rgba(33, 150, 243, 0.1), rgba(233, 30, 99, 0.1))', minHeight: '100vh' }}>
      <Box sx={{ mt: 8, borderRadius: 2, boxShadow: '0 4px 12px rgba(0, 0, 0, 0.1)', padding: 3 }}>
        <Typography
          variant="h4"
          gutterBottom
          sx={{
            background: 'linear-gradient(135deg, #9c27b0, #2196f3, #e91e63)',
            WebkitBackgroundClip: 'text',
            backgroundClip: 'text',
            color: 'transparent',
            textAlign: 'center',
            fontWeight: 'bold',
            textTransform: 'uppercase',
            letterSpacing: 1,
            padding: '10px',
            borderRadius: '4px',
            display: 'inline-block',
          }}
        >
          Welcome to Dashboard
        </Typography>
        <Box sx={{ mb: 4, display: 'flex', justifyContent: 'space-between', width: '100%' }}>
          {stats.taskStatus && Object.keys(stats.taskStatus).length > 0 && (
            <Card sx={{ 
              mb: 2, 
              width: 400, 
              height: 400, 
              mr: 2,
              borderRadius: 2,
              boxShadow: '0 4px 12px rgba(0, 0, 0, 0.1)',
              transition: 'transform 0.3s ease',
              '&:hover': { transform: 'scale(1.02)' },
            }}>
              <CardContent sx={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Bar
                  data={chartData.taskStatus}
                  options={{
                    ...options,
                    plugins: {
                      ...options.plugins,
                      title: { display: true, text: chartData.taskStatus.datasets[0].label },
                    },
                    layout: {
                      padding: 10,
                    },
                    scales: {
                      x: { ticks: { font: { size: 12 } } },
                      y: { ticks: { font: { size: 12 } } },
                    },
                  }}
                  style={{ width: '100%', height: '100%' }}
                />
              </CardContent>
            </Card>
          )}
          {stats.taskPriority && Object.keys(stats.taskPriority).length > 0 && (
            <Card sx={{ 
              mb: 2, 
              width: 400, 
              height: 400, 
              mr: 2,
              borderRadius: 2,
              boxShadow: '0 4px 12px rgba(0, 0, 0, 0.1)',
              transition: 'transform 0.3s ease',
              '&:hover': { transform: 'scale(1.02)' },
            }}>
              <CardContent sx={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Pie
                  data={chartData.taskPriority}
                  options={{
                    ...options,
                    maintainAspectRatio: true,
                    aspectRatio: 1,
                    plugins: {
                      ...options.plugins,
                      title: { display: true, text: chartData.taskPriority.datasets[0].label },
                    },
                    layout: {
                      padding: 20,
                    },
                  }}
                  style={{ maxWidth: '100%', maxHeight: '100%' }}
                />
              </CardContent>
            </Card>
          )}
          {stats.workloadByUser && Object.keys(stats.workloadByUser).length > 0 && (
            <Card sx={{ 
              mb: 2, 
              width: 400, 
              height: 400,
              borderRadius: 2,
              boxShadow: '0 4px 12px rgba(0, 0, 0, 0.1)',
              transition: 'transform 0.3s ease',
              '&:hover': { transform: 'scale(1.02)' },
            }}>
              <CardContent sx={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Bar
                  data={chartData.workloadByUser}
                  options={{
                    ...options,
                    plugins: {
                      ...options.plugins,
                      title: { display: true, text: chartData.workloadByUser.datasets[0].label },
                    },
                    layout: {
                      padding: 10,
                    },
                    scales: {
                      x: { ticks: { font: { size: 12 } } },
                      y: { ticks: { font: { size: 12 } } },
                    },
                  }}
                  style={{ width: '100%', height: '100%' }}
                />
              </CardContent>
            </Card>
          )}
          {(!stats.taskStatus || Object.keys(stats.taskStatus).length === 0) && (
            <Typography sx={{ mb: 2 }}>Aucune donnée disponible pour les statuts.</Typography>
          )}
          {(!stats.taskPriority || Object.keys(stats.taskPriority).length === 0) && (
            <Typography sx={{ mb: 2 }}>Aucune donnée disponible pour les priorités.</Typography>
          )}
          {(!stats.workloadByUser || Object.keys(stats.workloadByUser).length === 0) && (
            <Typography sx={{ mb: 2 }}>Aucune donnée disponible pour la charge utilisateur.</Typography>
          )}
        </Box>
      </Box>
    </Container>
  );
};

export default Dashboard;