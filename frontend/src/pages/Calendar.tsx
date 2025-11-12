import React, { useState, useEffect, useCallback } from 'react';
import { Container, Typography, Box, Alert } from '@mui/material';
import Calendar from 'react-calendar';
import axios, { AxiosError } from 'axios';
import { useAuth } from '../context/AuthContext';
import 'react-calendar/dist/Calendar.css'; // Importer les styles par défaut

interface Task {
  _id: string;
  title: string;
  status: string;
  priority: 'Urgent' | 'High' | 'Normal' | 'Low';
  dueDate: Date | null;
}

const CalendarView: React.FC = () => {
  const { token } = useAuth();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [selectedDate, setSelectedDate] = useState<Date | null>(new Date());
  const [error, setError] = useState<string | null>(null);

  const fetchTasks = useCallback(async () => {
    if (!token) return;
    try {
      const response = await axios.get('http://localhost:3000/tasks', {
        headers: { Authorization: `Bearer ${token}` },
      });
      console.log('Tasks fetched for calendar:', response.data);
      const formattedTasks: Task[] = response.data.map((task: any) => ({
        ...task,
        dueDate: task.dueDate ? new Date(task.dueDate) : null,
        priority: task.priority || 'Normal',
      }));
      setTasks(formattedTasks);
      setError(null);
    } catch (err) {
      const errorMsg = err instanceof AxiosError ? err.response?.data?.message || err.message : 'Unknown error';
      setError(`Failed to fetch tasks: ${errorMsg}`);
      console.error('Error fetching tasks for calendar:', err);
    }
  }, [token]);

  useEffect(() => {
    fetchTasks();
    const interval = setInterval(fetchTasks, 300000); // Rafraîchissement toutes les 5 minutes
    return () => clearInterval(interval);
  }, [fetchTasks]);

  const getTasksForDate = useCallback((date: Date) => {
    return tasks.filter(task =>
      task.dueDate && new Date(task.dueDate).toDateString() === date.toDateString()
    );
  }, [tasks]);

  const getPriorityColor = (priority: 'Urgent' | 'High' | 'Normal' | 'Low') => {
    switch (priority) {
      case 'Urgent': return '#e91e63';
      case 'High': return '#ff9800';
      case 'Normal': return '#2196f3';
      case 'Low': return '#4caf50';
      default: return '#757575';
    }
  };

  const isToday = (date: Date) => {
    const today = new Date();
    return date.toDateString() === today.toDateString();
  };

  return (
    <Container maxWidth="lg">
      <Box
        sx={{
          mt: 8,
          background: 'linear-gradient(135deg, rgba(156, 39, 176, 0.1), rgba(33, 150, 243, 0.1), rgba(233, 30, 99, 0.1))',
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
          Calendar View
        </Typography>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        <Box sx={{ display: 'flex', gap: 3, alignItems: 'flex-start' }}>
          <Box
            sx={{
              flexShrink: 0,
              flexBasis: '50%', // Réduit la largeur du calendrier à 50%
              backgroundColor: '#fff',
              borderRadius: 2,
              boxShadow: '0 2px 6px rgba(0, 0, 0, 0.1)',
              padding: 2,
              '& .react-calendar': {
                width: '100%', // Assure que le calendrier prend toute la largeur du conteneur
                maxWidth: '100%',
                fontSize: '14px', // Réduit légèrement la taille du texte
                lineHeight: 1.4,
              },
              '& .react-calendar__tile': {
                height: '60px', // Réduit la hauteur des tuiles pour un effet plus compact
                padding: '6px',
                transition: 'all 0.3s ease',
                '&:hover': {
                  backgroundColor: 'rgba(33, 150, 243, 0.1)',
                },
              },
              '& .react-calendar__month-view__days': {
                minHeight: '300px', // Réduit la hauteur minimale de la vue des jours
              },
            }}
          >
            <Calendar
              onChange={(value) => setSelectedDate(value as Date)}
              value={selectedDate}
              tileClassName={({ date }) => isToday(date) ? 'today-tile' : ''}
              tileContent={({ date }) => {
                const tasksForDate = getTasksForDate(date);
                return tasksForDate.length > 0 ? (
                  <Box
                    sx={{
                      fontSize: '12px',
                      textAlign: 'center',
                      backgroundColor: getTasksForDate(date)[0]?.priority ? getPriorityColor(getTasksForDate(date)[0].priority) : '#757575',
                      color: '#fff',
                      borderRadius: '50%',
                      width: '16px',
                      height: '16px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      margin: '0 auto',
                    }}
                  >
                    {tasksForDate.length}
                  </Box>
                ) : null;
              }}
            />
            <style>
              {`
                .today-tile {
                  background-color: rgba(33, 150, 243, 0.2);
                  border-radius: 50%;
                  transition: all 0.3s ease;
                }
                .today-tile:hover {
                  background-color: rgba(33, 150, 243, 0.4);
                }
              `}
            </style>
          </Box>
          <Box sx={{ flexGrow: 1, flexBasis: '50%', backgroundColor: '#fff', borderRadius: 2, boxShadow: '0 2px 6px rgba(0, 0, 0, 0.1)', padding: 2 }}>
            <Typography
              variant="h6"
              sx={{
                color: '#2196f3',
                fontWeight: 'bold',
                mb: 2,
                textTransform: 'capitalize',
              }}
            >
              Tasks for {selectedDate?.toDateString() || 'No Date Selected'}
            </Typography>
            {getTasksForDate(selectedDate || new Date()).length === 0 ? (
              <Typography color="textSecondary" sx={{ textAlign: 'center' }}>
                No tasks for this date.
              </Typography>
            ) : (
              getTasksForDate(selectedDate || new Date()).map(task => (
                <Box
                  key={task._id}
                  sx={{
                    p: 2,
                    border: '1px solid #e0e0e0',
                    mb: 1,
                    borderRadius: 1,
                    backgroundColor: '#f9f9f9',
                    transition: 'all 0.3s ease',
                    '&:hover': {
                      backgroundColor: '#e0e0e0',
                      boxShadow: '0 2px 4px rgba(0, 0, 0, 0.1)',
                    },
                  }}
                >
                  <Typography
                    sx={{
                      fontWeight: 'bold',
                      color: getPriorityColor(task.priority),
                    }}
                  >
                    {task.title}
                  </Typography>
                  <Typography color="textSecondary">
                    Status: {task.status}
                  </Typography>
                </Box>
              ))
            )}
          </Box>
        </Box>
      </Box>
    </Container>
  );
};

export default CalendarView;