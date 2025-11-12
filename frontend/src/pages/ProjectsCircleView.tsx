import React, { useState, useEffect, useCallback } from 'react';
import { Container, Typography, Box, Card, CardContent, Tooltip, Select, MenuItem, FormControl, InputLabel } from '@mui/material';
import { Doughnut } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  ArcElement,
  Tooltip as ChartTooltip,
  Legend,
} from 'chart.js';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';

ChartJS.register(ArcElement, ChartTooltip, Legend);

// Interface définie localement
interface ProjectCompletion {
  _id: string;
  title: string;
  description?: string;
  totalTasks: number;
  completedTasks: number;
  completionPercentage: number;
}

const ProjectsCircleView: React.FC = () => {
  const { token } = useAuth();
  const navigate = useNavigate();
  const [projects, setProjects] = useState<ProjectCompletion[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<'percentage-desc' | 'percentage-asc' | 'title'>('percentage-desc');

  const fetchProjectsCompletion = useCallback(async () => {
    if (!token) return;
    try {
      const response = await axios.get('http://localhost:3000/projects/completion', {
        headers: { Authorization: `Bearer ${token}` },
      });
      let data: ProjectCompletion[] = response.data;

      // Tri dynamique
      switch (sortBy) {
        case 'percentage-asc':
          data = data.sort((a, b) => a.completionPercentage - b.completionPercentage);
          break;
        case 'title':
          data = data.sort((a, b) => a.title.localeCompare(b.title));
          break;
        default: // percentage-desc
          data = data.sort((a, b) => b.completionPercentage - a.completionPercentage);
      }

      setProjects(data);
    } catch (err) {
      setError('Erreur lors du chargement des projets');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [token, sortBy]);

  useEffect(() => {
    fetchProjectsCompletion();
  }, [fetchProjectsCompletion]);

  const getColorByPercentage = (percentage: number) => {
    if (percentage >= 80) return '#4caf50'; // Vert
    if (percentage >= 50) return '#ff9800'; // Orange
    return '#f44336'; // Rouge
  };

  const getChartData = (percentage: number) => ({
    labels: ['Complétées', 'Restantes'],
    datasets: [
      {
        data: [percentage, 100 - percentage],
        backgroundColor: [getColorByPercentage(percentage), '#e0e0e0'],
        borderWidth: 0,
      },
    ],
  });

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        callbacks: {
          label: (context: any) => `${context.label}: ${context.parsed}%`,
        },
      },
    },
  };

  if (loading) return <div>Chargement...</div>;
  if (error) return <div>Erreur : {error}</div>;

  return (
    <Container maxWidth="lg">
      <Box sx={{ mt: 8 }}>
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
          Vue Projets - Avancement
        </Typography>
        <FormControl sx={{ mb: 3, minWidth: 200 }}>
          <InputLabel>Trier par</InputLabel>
          <Select value={sortBy} onChange={(e) => setSortBy(e.target.value as any)} label="Trier par">
            <MenuItem value="percentage-desc">Pourcentage (décroissant)</MenuItem>
            <MenuItem value="percentage-asc">Pourcentage (croissant)</MenuItem>
            <MenuItem value="title">Nom du projet</MenuItem>
          </Select>
        </FormControl>
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: 'repeat(1, 1fr)', sm: 'repeat(2, 1fr)', md: 'repeat(3, 1fr)' },
            gap: 3,
          }}
        >
          {projects.map((project) => (
            <Card
              key={project._id}
              sx={{
                height: '100%',
                cursor: 'pointer',
                transition: 'transform 0.3s',
                '&:hover': { transform: 'scale(1.05)' },
              }}
              onClick={() => navigate(`/projects/${project._id}`)}
            >
              <CardContent sx={{ textAlign: 'center', p: 3 }}>
                <Box sx={{ height: 150, mb: 2 }}>
                  <Doughnut data={getChartData(project.completionPercentage)} options={options} />
                </Box>
                <Typography variant="h6" gutterBottom sx={{ color: '#2196f3' }}>
                  {project.title}
                </Typography>
                <Tooltip title={project.description || 'Pas de description'} arrow>
                  <Typography variant="body2" color="textSecondary" sx={{ mb: 1 }}>
                    {project.description?.substring(0, 50)}...
                  </Typography>
                </Tooltip>
                <Typography variant="h5" sx={{ color: getColorByPercentage(project.completionPercentage), fontWeight: 'bold' }}>
                  {project.completionPercentage}%
                </Typography>
                <Typography variant="body2" color="textSecondary">
                  {project.completedTasks}/{project.totalTasks} tâches
                </Typography>
              </CardContent>
            </Card>
          ))}
        </Box>
        {projects.length === 0 && (
          <Typography textAlign="center" color="textSecondary" sx={{ mt: 4 }}>
            Aucun projet disponible.
          </Typography>
        )}
      </Box>
    </Container>
  );
};

export default ProjectsCircleView;