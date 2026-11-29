
import { useState } from 'react'
import LocalDrinkIcon from '@mui/icons-material/LocalDrink'
import { Link, useLocation, useNavigate } from 'react-router-dom'

import {
  Box,
  Button,
  Checkbox,
  FormControlLabel,
  TextField,
  Typography,
  Alert,
  IconButton,
  InputAdornment,
} from '@mui/material'
import Visibility from '@mui/icons-material/Visibility'
import VisibilityOff from '@mui/icons-material/VisibilityOff'
import api from '../api/axios'
import endpoints from '../api/endpoints'
import useAuth from '../context/useAuth'
import { getErrorMessage } from '../utils/errorMessage'

function Login() {
  const location = useLocation()
  const navigate = useNavigate()
  const { login, authError } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setLoading(true)

    try {
      const response = await api.post(endpoints.auth.login, {
        email: email.trim(),
        password,
      })
      const responseData = response.data?.data ?? response.data
      const authenticatedUser = responseData?.user ?? responseData?.profile ?? responseData
      const name = authenticatedUser?.name || authenticatedUser?.fullName || email.trim()

      login({
        ...authenticatedUser,
        name,
        username: authenticatedUser?.username || authenticatedUser?.email || email.trim(),
        initials: name
          .split(/\s+/)
          .filter(Boolean)
          .slice(0, 2)
          .map((part) => part[0].toUpperCase())
          .join(''),
      })
      navigate('/dashboard', { replace: true })
    } catch (err) {
      setError(
        getErrorMessage(
          err,
          'Login failed. Check your email and password and try again.'
        )
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'radial-gradient(1200px 600px at 10% -10%, #DCEBE1 0%, transparent 60%), radial-gradient(900px 500px at 110% 110%, #F6E7BC 0%, transparent 55%), #F4F6F5',
        padding: 2,
      }}
    >
      <Box
        sx={{
          width: '100%',
          maxWidth: 420,
          padding: { xs: 3, sm: 5 },
          backgroundColor: 'white',
          borderRadius: 4,
          border: '1px solid #E5E7EB',
          boxShadow: '0 20px 50px rgba(16, 24, 40, 0.10), 0 2px 6px rgba(16, 24, 40, 0.04)',
        }}
      >
        <Box
          sx={{
            width: 56,
            height: 56,
            mx: 'auto',
            mb: 2,
            borderRadius: '16px',
            background: 'linear-gradient(135deg, #3F7A5A 0%, #1F4030 100%)',
            color: '#FFFFFF',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 10px 24px rgba(45, 90, 67, 0.30)',
          }}
        >
          <LocalDrinkIcon sx={{ fontSize: 30 }} />
        </Box>
        <Typography
          variant="h4"
          fontWeight="bold"
          textAlign="center"
          color="#2D5A43"
          gutterBottom
        >
          PGSL
        </Typography>

        <Typography
          variant="h6"
          textAlign="center"
          gutterBottom
        >
          Dairy Portal
        </Typography>

        <Typography
          variant="body2"
          textAlign="center"
          color="text.secondary"
          sx={{ mb: 3 }}
        >
          Sign in to access the dairy data management system
        </Typography>

        {location.state?.signupSuccess && (
          <Alert severity="success" sx={{ mb: 2 }}>
            {location.state.signupSuccess}
          </Alert>
        )}

        {authError && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {authError}
          </Alert>
        )}

        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}

        <Box component="form" onSubmit={handleSubmit}>
          <TextField
            fullWidth
            required
            label="Email Address"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            margin="normal"
          />

          <TextField
            fullWidth
            required
            label="Password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            margin="normal"
            slotProps={{
              input: {
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton
                      aria-label="Hold to show password"
                      onMouseDown={() => setShowPassword(true)}
                      onMouseUp={() => setShowPassword(false)}
                      onMouseLeave={() => setShowPassword(false)}
                      onTouchStart={() => setShowPassword(true)}
                      onTouchEnd={() => setShowPassword(false)}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter' || event.key === ' ') {
                          event.preventDefault()
                          setShowPassword(true)
                        }
                      }}
                      onKeyUp={(event) => {
                        if (event.key === 'Enter' || event.key === ' ') {
                          setShowPassword(false)
                        }
                      }}
                      onBlur={() => setShowPassword(false)}
                      edge="end"
                    >
                      {showPassword ? <VisibilityOff /> : <Visibility />}
                    </IconButton>
                  </InputAdornment>
                ),
              },
            }}
          />

          <FormControlLabel
            control={<Checkbox />}
            label="Remember me"
            sx={{ mt: 1 }}
          />

          <Button
            fullWidth
            type="submit"
            variant="contained"
            size="large"
            disabled={loading}
            sx={{
              py: 1.4,
              fontSize: '15px',
              borderRadius: '10px',
              mt: 2,
              backgroundColor: '#2D5A43',
              '&:hover': {
                backgroundColor: '#1F4030',
              },
            }}
          >
            {loading ? 'Logging in...' : 'Login'}
          </Button>
        </Box>
        <Typography
  variant="body2"
  textAlign="center"
  color="text.secondary"
  sx={{ mt: 3 }}
>
  Don't have an account?{' '}
  <Link
    to="/signup"
    style={{
      color: '#2D5A43',
      fontWeight: 'bold',
      textDecoration: 'none',
    }}
  >
    Sign up
  </Link>
</Typography>
      </Box>
    </Box>
  )
}

export default Login