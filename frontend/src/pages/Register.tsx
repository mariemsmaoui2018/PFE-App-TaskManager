import React, { useState } from 'react';
import { TextField, Button, Container, Typography, Alert, CircularProgress, Box, Link } from '@mui/material';
import { Email, Lock, Person } from '@mui/icons-material';
import axios, { AxiosError } from 'axios';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';

// Définir une interface pour la réponse d'erreur du backend
interface ErrorResponse {
  message?: string;
}

const Register: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const response = await axios.post('http://localhost:3000/auth/register', {
        email,
        password,
        name,
      }, {
        headers: { 'Content-Type': 'application/json' },
      });
      login(response.data.access_token);
      navigate('/dashboard');
    } catch (err) {
      const axiosError = err as AxiosError<ErrorResponse>;
      const errorMessage = axiosError.response?.data?.message
        ? axiosError.response.data.message
        : 'Registration failed due to an unexpected error';
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = () => {
    navigate('/login');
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
          marginTop: '3%',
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
          Register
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
            <Person
              sx={{
                verticalAlign: 'middle',
                marginRight: 1,
                background: 'linear-gradient(135deg, #9c27b0, #2196f3, #e91e63)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
              }}
            /> Name
          </Typography>
          <TextField
            label="Name"
            fullWidth
            margin="normal"
            value={name}
            onChange={(e) => setName(e.target.value)}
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
            label="Email"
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
            label="Password"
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
          <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 1, mb: 2 }}>
            <Typography variant="body2">
              Already have an account?{' '}
              <Link
                component="button"
                variant="body2"
                onClick={handleLogin}
                sx={{
                  color: '#9c27b0',
                  textDecoration: 'underline',
                  '&:hover': { color: '#2196f3' },
                }}
              >
                Login
              </Link>
            </Typography>
          </Box>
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
            {loading ? <CircularProgress size={24} /> : 'Register'}
          </Button>
        </form>
      </Container>
    </Box>
  );
};

export default Register;