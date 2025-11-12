import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { Container, Typography, Box, LinearProgress, Button, Dialog, DialogTitle, DialogContent, DialogActions, TextField, Select, MenuItem, FormControl, InputLabel, Alert } from '@mui/material';

interface Task {
  _id: string;
  title: string;
  status: string;
}

interface Goal {
  _id: string;
  title: string;
  description: string;
  target: number;
  progress: number;
  linkedTasks: { _id: string; title: string; status: string }[];
  metrics?: { completionRate: number; averageDeadline: number };
}

const GoalsView: React.FC = () => {
  const { token } = useAuth();
  const [goals, setGoals] = useState<Goal[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [open, setOpen] = useState(false);
  const [newGoal, setNewGoal] = useState({ title: '', description: '', target: 0, linkedTasks: [] as string[] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchGoals();
    fetchTasks();
  }, []);

  const fetchGoals = async () => {
    try {
      setLoading(true);
      const response = await axios.get<Goal[]>('http://localhost:3000/goals', {
        headers: { Authorization: `Bearer ${token}` },
      });
      console.log('Goals fetched (raw):', response.data);
      console.log('First goal linkedTasks:', response.data[0]?.linkedTasks);
      setGoals(response.data);
    } catch (err) {
      setError('Échec du chargement des objectifs.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchTasks = async () => {
    try {
      const response = await axios.get<Task[]>('http://localhost:3000/tasks', {
        headers: { Authorization: `Bearer ${token}` },
      });
      setTasks(response.data);
    } catch (err) {
      console.error('Échec du chargement des tâches:', err);
    }
  };

  const handleOpen = () => setOpen(true);
  const handleClose = () => setOpen(false);

  const handleCreate = async () => {
    try {
      const payload = {
        ...newGoal,
        linkedTasks: newGoal.linkedTasks,
      };
      console.log('Payload sent:', payload);
      await axios.post('http://localhost:3000/goals', payload, {
        headers: { Authorization: `Bearer ${token}` },
      });
      fetchGoals();
      handleClose();
      setNewGoal({ title: '', description: '', target: 0, linkedTasks: [] });
    } catch (err) {
      setError('Échec de la création de l\'objectif.');
      console.error(err);
    }
  };

  if (loading) return <Typography>Chargement...</Typography>;
  if (error) return <Typography color="error">{error}</Typography>;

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
          Vue des Objectifs
        </Typography>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        {/* Fix : Bouton "Ajouter un objectif" avec même style que "Add Workspace" */}
        <Button 
          variant="contained" 
          onClick={handleOpen} 
          sx={{ 
            mb: 2,
            background: 'linear-gradient(135deg, #9c27b0, #2196f3, #e91e63)',
            color: '#fff',
            '&:hover': {
              background: 'linear-gradient(135deg, #7b1fa2, #1976d2, #c2185b)',
              boxShadow: '0 2px 6px rgba(0, 0, 0, 0.3)',
            },
          }}
        >
          Ajouter un objectif
        </Button>
        {goals.map((goal) => (
          <Box key={goal._id} sx={{ mb: 2, p: 2, border: '1px solid #ddd', borderRadius: 1 }}>
            <Typography variant="h6">{goal.title}</Typography>
            <Typography>{goal.description}</Typography>
            <Typography>Cible : {goal.target}</Typography>
            <LinearProgress
              variant="determinate"
              value={(goal.progress / goal.target) * 100 || 0}
              sx={{
                mt: 1,
                ...(goal.progress >= goal.target / 2 ? { backgroundColor: '#4caf50' } : { backgroundColor: '#ff9800' }), // Vert ≥ 50%, orange < 50%
              }}
            />
            <Typography>Progression : {goal.progress} / {goal.target}</Typography>
            <Typography>Tâches liées : 
              {Array.isArray(goal.linkedTasks) && goal.linkedTasks.length > 0 
                ? goal.linkedTasks.map(t => `${t.title} (${t.status})`).join(', ') 
                : 'Aucune'}
            </Typography>
            {goal.metrics && (
              <>
                <Typography>Taux de complétion : {goal.metrics.completionRate.toFixed(2)}%</Typography>
                <Typography>Délai moyen : 
                  {goal.metrics.averageDeadline !== undefined ? (
                    goal.metrics.averageDeadline < 0 
                      ? `Échu de ${Math.abs(goal.metrics.averageDeadline).toFixed(2)} jours` 
                      : goal.metrics.averageDeadline === 0 
                        ? 'Aucune échéance' 
                        : `Restant ${goal.metrics.averageDeadline.toFixed(2)} jours`
                  ) : 'Non disponible'}
                </Typography>
              </>
            )}
          </Box>
        ))}
        {/* Fix : DialogTitle avec même gradient que "Edit Workspace" */}
        <Dialog open={open} onClose={handleClose}>
          <DialogTitle sx={{ background: 'linear-gradient(135deg, #9c27b0, #2196f3, #e91e63)', color: '#fff' }}>
            Ajouter un objectif
          </DialogTitle>
          <DialogContent>
            <TextField
              autoFocus
              margin="dense"
              label="Titre"
              fullWidth
              value={newGoal.title}
              onChange={(e) => setNewGoal({ ...newGoal, title: e.target.value })}
            />
            <TextField
              margin="dense"
              label="Description"
              fullWidth
              value={newGoal.description}
              onChange={(e) => setNewGoal({ ...newGoal, description: e.target.value })}
            />
            <TextField
              margin="dense"
              label="Cible (nombre)"
              type="number"
              fullWidth
              value={newGoal.target}
              onChange={(e) => setNewGoal({ ...newGoal, target: parseInt(e.target.value) || 0 })}
            />
            <FormControl fullWidth margin="dense">
              <InputLabel>Tâches liées</InputLabel>
              <Select
                multiple
                value={newGoal.linkedTasks}
                onChange={(e) => setNewGoal({ ...newGoal, linkedTasks: e.target.value as string[] })}
                renderValue={(selected) => selected.map(id => tasks.find(t => t._id === id)?.title || id).join(', ')}
              >
                {tasks.map((task) => (
                  <MenuItem key={task._id} value={task._id}>
                    {task.title} ({task.status})
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </DialogContent>
          <DialogActions>
            <Button onClick={handleClose}>Annuler</Button>
            <Button onClick={handleCreate} variant="contained">Créer</Button>
          </DialogActions>
        </Dialog>
      </Box>
    </Container>
  );
};

export default GoalsView;