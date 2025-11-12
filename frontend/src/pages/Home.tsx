import React from 'react';
import { Container, Typography, Box, Button } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Home: React.FC = () => {
  const { token } = useAuth();
  const navigate = useNavigate();

  const handleGetStarted = () => {
    if (token) {
      navigate('/login');
    } else {
      navigate('/login');
    }
  };

  return (
    <Box
      sx={{
        minHeight: '100vh', // Remplit toute la hauteur de la page
        background: 'linear-gradient(135deg, #9c27b0, #2196f3, #e91e63)', // Dégradé violet, bleu, rose
        color: '#ffffff', // Texte blanc pour contraste
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center', // Centre horizontalement
        justifyContent: 'center', // Centre verticalement
        padding: 2,
      }}
    >
      <Container
        maxWidth="md"
        sx={{
          textAlign: 'center', // Centre tout le texte dans le conteneur
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center', // Centre horizontalement
          justifyContent: 'center', // Centre verticalement
          height: '100%', // Utilise toute la hauteur
        }}
      >
        <Box sx={{ width: '100%', textAlign: 'center' }}>
          <Typography
            variant="h2"
            component="h1"
            sx={{
              fontFamily: 'Poppins, sans-serif',
              fontWeight: 700,
              fontSize: '4rem',
              textShadow: '2px 2px 8px rgba(0, 0, 0, 0.5)',
              marginBottom: 4,
            }}
          >
            Welcome to Task Manager
          </Typography>
          <Typography
            variant="h6"
            paragraph
            sx={{
              fontFamily: 'Poppins, sans-serif',
              fontWeight: 400,
              fontSize: '1.5rem',
              maxWidth: '800px',
              margin: '0 auto', // Centre horizontalement avec marge automatique
              marginBottom: 3,
              opacity: 0.9,
            }}
          >
            Manage your tasks efficiently with our intuitive tool. Organize your projects, track your progress, and collaborate in a team.
          </Typography>
          <Typography
            variant="body1"
            paragraph
            sx={{
              fontFamily: 'Poppins, sans-serif',
              fontSize: '1.2rem',
              maxWidth: '700px',
              margin: '0 auto', // Centre horizontalement
              marginBottom: 3,
              lineHeight: 1.6,
            }}
          >
            With advanced features like time management, priorities, and subtasks, Task Manager is your ideal partner to stay productive.
          </Typography>
          <Typography
            variant="body2"
            sx={{
              fontFamily: 'Poppins, sans-serif',
              fontSize: '1rem',
              maxWidth: '600px',
              margin: '0 auto', // Centre horizontalement
              marginBottom: 4,
              opacity: 0.8,
            }}
          >
            Join thousands of satisfied users and transform your way of working today!
          </Typography>
          <Button
            variant="contained"
            color="secondary"
            size="large"
            onClick={handleGetStarted}
            sx={{
              mt: 2,
              backgroundColor: '#ffffff',
              color: '#9c27b0',
              '&:hover': { backgroundColor: '#f5f5f5' },
              borderRadius: 20,
              padding: '12px 40px',
              textTransform: 'none',
            }}
          >
            {token ? 'Get Started' : 'Get Started'}
          </Button>
        </Box>
      </Container>
    </Box>
  );
};

export default Home;