import React, { useState, useEffect, useCallback, useRef } from 'react';
import axios, { AxiosError } from 'axios';
import { useAuth } from '../context/AuthContext';
import { Container, Typography, Box } from '@mui/material';
import '../styles/GanttView.css';

// Fix : Déclaration globale pour typing safe (permet null)
declare global {
  interface Window {
    ganttInstance?: any; // frappe-gantt instance
  }
}

interface GanttTask {
  id: string;
  name: string;
  start: Date;
  end: Date;
  dependencies: string[];
  duration: number; // Estimated duration (days)
  timeSpent: number; // Actual time spent (in milliseconds)
  status?: string;
  custom_class?: string;
}

const GanttView: React.FC = () => {
  const { token } = useAuth();
  const [tasks, setTasks] = useState<GanttTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'Day' | 'Week' | 'Month'>('Week');
  const ganttContainerRef = useRef<HTMLDivElement>(null);

  const fetchTasks = useCallback(async () => {
    if (!token) {
      setError('Veuillez vous connecter pour voir le diagramme de Gantt.');
      setLoading(false);
      return;
    }
    try {
      const response = await axios.get('http://localhost:3000/tasks/gantt', {
        headers: { Authorization: `Bearer ${token}` },
      });
      console.log('Données reçues de l\'API:', response.data);
      const formattedTasks: GanttTask[] = response.data.map((task: any) => {
        const start = new Date(task.start);
        const end = new Date(task.end);
        const durationInMs = task.duration * 24 * 60 * 60 * 1000;
        if (task.timeSpent > durationInMs) {
          const newEndMs = start.getTime() + task.timeSpent;
          end.setTime(newEndMs);
        }
        return {
          id: task.id,
          name: task.name,
          start,
          end,
          dependencies: task.dependencies || [],
          duration: task.duration,
          timeSpent: task.timeSpent || 0,
          status: task.status,
          custom_class: task.custom_class || 'normal',
        };
      });
      console.log('Tâches formatées avec classes:', formattedTasks);
      setTasks(formattedTasks);
      setLoading(false);
    } catch (err) {
      const errorMsg = err instanceof AxiosError ? err.response?.data?.message || err.message : 'Unknown error';
      setError(`Impossible de charger les tâches: ${errorMsg}`);
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchTasks();
    const interval = setInterval(fetchTasks, 300000);
    return () => clearInterval(interval);
  }, [fetchTasks]);

  // Fix : Cleanup Gantt instance sur unmount + re-init sur focus (pour navigation back)
  useEffect(() => {
    const handleFocus = () => {
      if (tasks.length > 0 && window.Gantt && ganttContainerRef.current) {
        // Détruire instance précédente si existe
        if (window.ganttInstance) {
          window.ganttInstance.clear(); // Fix : clear() au lieu de destroy()
          window.ganttInstance = null;
        }
        // Re-init Gantt
        initGantt();
      }
    };

    const initGantt = () => {
      if (!ganttContainerRef.current) return;
      console.log('Init Gantt...');

      // Modifier les tâches pour séparer visuellement la durée estimée et l'excédent
      const adjustedTasks = tasks.map(task => {
        const durationInMs = task.duration * 24 * 60 * 60 * 1000;
        const timeSpentInMs = task.timeSpent || 0;
        const excessMs = Math.max(0, timeSpentInMs - durationInMs);

        if (excessMs > 0) {
          console.log(`Adjusting ${task.name}: duration=${task.duration} days, timeSpent=${timeSpentInMs / (24 * 60 * 60 * 1000)} days, excess=${excessMs / (24 * 60 * 60 * 1000)} days`);
          const estimatedEnd = new Date(task.start.getTime() + durationInMs);
          return {
            ...task,
            end: new Date(task.start.getTime() + timeSpentInMs), // Fin totale basée sur timeSpent
            custom_class: `${task.custom_class} task-overdue`, // Ajouter task-overdue pour l'excédent
          };
        }
        return task;
      });

      const gantt = new window.Gantt(ganttContainerRef.current, adjustedTasks, {
        view_mode: viewMode,
        bar_height: 24,
        padding: 15,
        custom_popup_html: (task: GanttTask) => {
          const durationInMs = task.duration * 24 * 60 * 60 * 1000;
          const progressPercentage = Math.min((task.timeSpent / durationInMs) * 100, 100);

          // Convertir timeSpent en jours, heures et minutes
          const totalSeconds = Math.floor(task.timeSpent / 1000);
          const days = Math.floor(totalSeconds / (24 * 3600));
          const remainingSeconds = totalSeconds % (24 * 3600);
          const hours = Math.floor(remainingSeconds / 3600);
          const minutes = Math.floor((remainingSeconds % 3600) / 60);

          let timeSpentStr = '';
          if (days > 0) timeSpentStr += `${days}j `;
          if (hours > 0 || days > 0) timeSpentStr += `${hours}h `;
          timeSpentStr += `${minutes}min`;

          return `
            <div class="gantt-task-details" style="--progress-percentage: ${progressPercentage}%;">
              <h3>${task.name}</h3>
              <p>Début: ${task.start.toLocaleDateString()}</p>
              <p>Fin estimée: ${task.end.toLocaleDateString()}</p>
              <p>Durée estimée: ${task.duration} jour(s)</p>
              <p>Temps passé: ${timeSpentStr.trim()}</p>
              <p>Dépendances: ${task.dependencies.join(', ') || 'Aucune'}</p>
              <p>Statut: ${task.status || 'En attente'}</p>
            </div>
          `;
        },
      });
      window.ganttInstance = gantt;

      adjustedTasks.forEach(task => {
        const barWrapper = document.querySelector(`.bar-wrapper[task-id="${task.id}"]`) as HTMLElement | null;
        console.log(`Task ${task.name}: barWrapper found?`, !!barWrapper, 'custom_class:', task.custom_class, 'start:', task.start, 'end:', task.end);
        if (barWrapper) {
          barWrapper.classList.add(task.custom_class || 'task-normal');
        } else {
          console.log(`No barWrapper found for task ${task.name} with ID ${task.id}`);
        }
      });
    };

    // Init initial
    if (tasks.length > 0) {
      initGantt();
    }

    // Re-init on focus (navigation back)
    window.addEventListener('focus', handleFocus);

    return () => {
      window.removeEventListener('focus', handleFocus);
      // Fix : Cleanup : clear() au lieu de destroy(), + null
      if (window.ganttInstance) {
        window.ganttInstance.clear();
        window.ganttInstance = null;
      }
    };
  }, [loading, tasks, viewMode]);

  if (!token) return <div className="error">Veuillez vous connecter pour voir le diagramme de Gantt.</div>;
  if (error) return <div className="error">{error}</div>;
  if (loading) return <div className="gantt-container">Chargement...</div>;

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
          Diagramme de Gantt
        </Typography>
        <div className="gantt-controls">
          <button onClick={() => setViewMode('Day')}>Jour</button>
          <button onClick={() => setViewMode('Week')}>Semaine</button>
          <button onClick={() => setViewMode('Month')}>Mois</button>
        </div>
        <div id="gantt-chart" ref={ganttContainerRef}></div>
      </Box>
    </Container>
  );
};

export default GanttView;