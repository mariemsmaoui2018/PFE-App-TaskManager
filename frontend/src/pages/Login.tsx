import React, { useState } from 'react';
import { TextField, Button, Container, Typography, Alert, CircularProgress, Box, Link } from '@mui/material';
import { Email, Lock } from '@mui/icons-material';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';

const Login: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const response = await axios.post('http://localhost:3000/auth/login', {
        email,
        password,
      }, {
        headers: { 'Content-Type': 'application/json' },
      });
      login(response.data.access_token);
      navigate('/dashboard'); // Redirige vers le tableau de bord après la connexion
    } catch (err) {
      const errorMessage = axios.isAxiosError(err) 
        ? (err.response?.data?.message || 'Invalid credentials')
        : 'An unexpected error occurred';
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };


  return (
    <Box
      sx={{
        minHeight: '100vh',
        backgroundColor: '#ffffff',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'flex-start',
        padding: 2,
      }}
    >
      <Container
        maxWidth="sm"
        sx={{
          marginTop: '7%',
          textAlign: 'left',
        }}
      >
        <Typography
          variant="h4"
          gutterBottom
          sx={{
            fontFamily: 'Poppins, sans-serif',
            fontWeight: 700,
            background: 'linear-gradient(135deg, #9c27b0, #2196f3, #e91e63)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            textShadow: '1px 1px 4px rgba(0, 0, 0, 0.1)',
          }}
        >
          Login
        </Typography>
        {error && <Alert severity="error" sx={{ mb: 2, color: '#d32f2f', backgroundColor: 'rgba(255, 0, 0, 0.1)' }}>{error}</Alert>}
        <form onSubmit={handleSubmit}>
          <Typography
            variant="h6"
            sx={{
              fontWeight: 'bold',
              marginBottom: 1,
              background: 'linear-gradient(135deg, #9c27b0, #2196f3, #e91e63)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
            }}
          >
            <Email
              sx={{
                verticalAlign: 'middle',
                marginRight: 1,
                background: 'linear-gradient(135deg, #9c27b0, #2196f3, #e91e63)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
              }}
            /> Email
          </Typography>
          <TextField
            type="email"
            fullWidth
            margin="normal"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            sx={{
              '& .MuiInputBase-input': { color: '#000000' },
              '& .MuiOutlinedInput-root': {
                '& fieldset': { borderColor: '#9c27b0' },
                '&:hover fieldset': { borderColor: '#2196f3' },
                '&.Mui-focused fieldset': { borderColor: '#e91e63' },
              },
            }}
          />
          <Typography
            variant="h6"
            sx={{
              fontWeight: 'bold',
              marginBottom: 1,
              marginTop: 2,
              background: 'linear-gradient(135deg, #9c27b0, #2196f3, #e91e63)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
            }}
          >
            <Lock
              sx={{
                verticalAlign: 'middle',
                marginRight: 1,
                background: 'linear-gradient(135deg, #9c27b0, #2196f3, #e91e63)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
              }}
            /> Password
          </Typography>
          <TextField
            type="password"
            fullWidth
            margin="normal"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            sx={{
              '& .MuiInputBase-input': { color: '#000000' },
              '& .MuiOutlinedInput-root': {
                '& fieldset': { borderColor: '#9c27b0' },
                '&:hover fieldset': { borderColor: '#2196f3' },
                '&.Mui-focused fieldset': { borderColor: '#e91e63' },
              },
            }}
          />
          <Button
            type="submit"
            variant="contained"
            fullWidth
            sx={{
              mt: 2,
              background: 'linear-gradient(135deg, #9c27b0, #2196f3, #e91e63)',
              color: '#ffffff',
              '&:hover': {
                background: 'linear-gradient(135deg, #8a2be2, #1e90ff, #e91e63)',
              },
              borderRadius: 20,
              padding: '10px 30px',
              textTransform: 'none',
            }}
            disabled={loading}
          >
            {loading ? <CircularProgress size={24} /> : 'Login'}
          </Button>
        </form>
      </Container>
    </Box>
  );
};

export default Login;