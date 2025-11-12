import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { Container, Typography, Box, CircularProgress } from '@mui/material';

// Configurer les icônes par défaut de Leaflet
import icon from 'leaflet/dist/images/marker-icon.png';
import iconShadow from 'leaflet/dist/images/marker-shadow.png';
let DefaultIcon = L.icon({
  iconUrl: icon,
  shadowUrl: iconShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});
L.Marker.prototype.options.icon = DefaultIcon;

interface Task {
  _id: string;
  title: string;
  description: string;
  location: string; // Chaîne comme "France, Lyon"
  assignedTo?: { name: string };
}

interface GeocodedLocation {
  lat: number;
  lng: number;
}

const MapView: React.FC = () => {
  const { token } = useAuth();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [geocodedTasks, setGeocodedTasks] = useState<{ task: Task; location: GeocodedLocation | null }[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fonction pour géocoder une adresse avec Nominatim
  const geocodeAddress = async (address: string): Promise<GeocodedLocation | null> => {
    try {
      const response = await axios.get(`https://nominatim.openstreetmap.org/search`, {
        params: {
          q: address,
          format: 'json',
          limit: 1,
        },
      });
      const result = response.data[0];
      if (result) {
        return { lat: parseFloat(result.lat), lng: parseFloat(result.lon) };
      }
      return null;
    } catch (err) {
      console.error(`Erreur de géocodage pour ${address}:`, err);
      return null;
    }
  };

  useEffect(() => {
    const fetchTasks = async () => {
      try {
        setLoading(true);
        const response = await axios.get<Task[]>('http://localhost:3000/tasks/map', {
          headers: { Authorization: `Bearer ${token}` },
        });
        setTasks(response.data);

        // Géocoder chaque emplacement
        const geocoded = await Promise.all(
          response.data.map(async (task) => {
            const geocodedLocation = task.location ? await geocodeAddress(task.location) : null;
            return { task, location: geocodedLocation };
          })
        );
        setGeocodedTasks(geocoded);
      } catch (err) {
        setError('Échec du chargement des tâches de la carte.');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchTasks();
  }, [token]);

  if (loading) return <CircularProgress />;
  if (error) return <Typography color="error">{error}</Typography>;
  if (geocodedTasks.length === 0 || geocodedTasks.every(t => !t.location)) {
    return <Typography>Aucune tâche géolocalisée disponible ou échec de géocodage.</Typography>;
  }

  return (
    <Container
      maxWidth="lg"
      sx={{
        background: 'linear-gradient(135deg, rgba(156, 39, 176, 0.1), rgba(33, 150, 243, 0.1), rgba(233, 30, 99, 0.1))',
        minHeight: '100vh',
      }}
    >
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
          Vue Carte
        </Typography>
        <MapContainer center={[48.8566, 2.3522]} zoom={10} style={{ height: '60vh', width: '100%' }}>
          <TileLayer
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution='© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          />
          {geocodedTasks.map(({ task, location }) =>
            location ? (
              <Marker key={task._id} position={[location.lat, location.lng]}>
                <Popup>
                  <strong>{task.title}</strong><br />
                  {task.description}<br />
                  Assigné à : {task.assignedTo?.name || 'Non assigné'}
                </Popup>
              </Marker>
            ) : null
          )}
        </MapContainer>
      </Box>
    </Container>
  );
};

export default MapView;