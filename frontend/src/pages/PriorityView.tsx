import React, { useState, useEffect, useCallback } from 'react';
import { Container, Typography, Box, List, ListItem, ListItemText, CircularProgress, Alert } from '@mui/material';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';

interface Task {
  _id: string;
  title: string;
  priority?: 'Urgent' | 'High' | 'Normal' | 'Low';
  status: string;
  dueDate?: string;
}

const PriorityView: React.FC = () => {
  const { token } = useAuth();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchTasks = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const response = await axios.get('http://localhost:3000/tasks', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const tasksData: Task[] = response.data.map((task: any) => ({
        _id: task._id,
        title: task.title,
        priority: task.priority || 'Normal',
        status: task.status,
        dueDate: task.dueDate,
      }));
      setTasks(tasksData);
    } catch (err) {
      setError('Failed to fetch tasks');
      console.error('Error fetching tasks:', err);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  // Définir les styles de couleur pour chaque priorité
  const getPriorityStyle = (priority: 'Urgent' | 'High' | 'Normal' | 'Low') => {
    switch (priority) {
      case 'Urgent':
        return { borderLeft: '6px solid #ff4444', backgroundColor: '#ffebee' };
      case 'High':
        return { borderLeft: '6px solid #ffbb33', backgroundColor: '#fff3e0' };
      case 'Normal':
        return { borderLeft: '6px solid #00C851', backgroundColor: '#e8f5e9' };
      case 'Low':
        return { borderLeft: '6px solid #33b5e5', backgroundColor: '#e0f7fa' };
      default:
        return { borderLeft: '6px solid #33b5e5', backgroundColor: '#e0f7fa' };
    }
  };

  if (loading) return <CircularProgress />;
  if (error) return <Alert severity="error">{error}</Alert>;

  return (
    <Container maxWidth="lg" sx={{ background: 'linear-gradient(135deg, rgba(254, 251, 255, 0.1), rgba(255, 255, 255, 0.1), rgba(255, 255, 255, 0.1))', minHeight: '100vh' }}>
      <Box sx={{ mt: 8 }}>
        <Typography
          variant="h4"
          gutterBottom
          sx={{
            background: 'linear-gradient(135deg, #9c27b0, #2196f3, #e91e63)', // Dégradé pour le texte
            WebkitBackgroundClip: 'text', // Applique le dégradé au texte (supporté par Webkit)
            backgroundClip: 'text', // Standard CSS (moins supporté)
            color: 'transparent', // Rend le texte transparent pour laisser le dégradé visible
            textAlign: 'center',
            fontWeight: 'bold',
            textTransform: 'uppercase',
            letterSpacing: 1,
            padding: '10px',
            borderRadius: '4px',
            display: 'inline-block', // Assure que le fond s'applique uniquement au texte
          }}
        >
          Priority View
        </Typography>
        <List>
          {tasks.map((task) => (
            <ListItem
              key={task._id}
              sx={{
                ...getPriorityStyle(task.priority || 'Normal'),
                marginBottom: 2,
                borderRadius: 1,
                transition: 'all 0.3s',
              }}
            >
              <ListItemText
                primary={task.title}
                secondary={
                  <>
                    <Typography component="span" variant="body2" color="textSecondary">
                      Status: {task.status}
                    </Typography>
                    {task.dueDate && (
                      <Typography component="span" variant="body2" color="textSecondary">
                        {' | Due: ' + new Date(task.dueDate).toLocaleDateString()}
                      </Typography>
                    )}
                    <Typography component="span" variant="body2" color="textSecondary">
                      {' | Priority: ' + (task.priority || 'Normal')}
                    </Typography>
                  </>
                }
              />
            </ListItem>
          ))}
        </List>
      </Box>
    </Container>
  );
};

export default PriorityView;