import { useState } from 'react';
import {
  Alert,
  Button,
  Card,
  CardContent,
  Container,
  Grid,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { NavLink, useSearchParams } from 'react-router-dom';

import {
  API_BASE,
  formatCurrency,
  formatNumber,
  isValidZip,
  unwrapRows,
} from '../helpers/formatter';

export default function ComparePage() {
  const [searchParams] = useSearchParams();
  const [zip1, setZip1] = useState(searchParams.get('zip1') || '19104');
  const [zip2, setZip2] = useState(searchParams.get('zip2') || '19003');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleCompare = async (e) => {
    e.preventDefault();
    const z1 = zip1.trim();
    const z2 = zip2.trim();
    if (!isValidZip(z1) || !isValidZip(z2)) {
      setError('Both ZIP codes must be valid 5-digit numbers.');
      return;
    }
    if (z1 === z2) {
      setError('Please enter two different ZIP codes.');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const res = await fetch(`${API_BASE}/api/zipcodes?zip1=${z1}&zip2=${z2}`);
      if (!res.ok) throw new Error(`Comparison request failed (${res.status})`);
      const json = await res.json();
      setResults(unwrapRows(json));
    } catch (err) {
      setError(err.message || 'Failed to compare ZIP codes.');
      setResults([]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Typography variant="h4" gutterBottom fontWeight={700}>
        Compare Two ZIP Codes
      </Typography>
      <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
        Enter two distinct 5-digit ZIP codes to compare latest home values, number of schools, and average school ratings.
      </Typography>

      <Stack component="form" onSubmit={handleCompare} direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ mb: 3 }}>
        <TextField
          size="small"
          label="ZIP Code 1"
          value={zip1}
          onChange={(e) => setZip1(e.target.value.replace(/[^\d]/g, '').slice(0, 5))}
          inputProps={{ maxLength: 5 }}
        />
        <TextField
          size="small"
          label="ZIP Code 2"
          value={zip2}
          onChange={(e) => setZip2(e.target.value.replace(/[^\d]/g, '').slice(0, 5))}
          inputProps={{ maxLength: 5 }}
        />
        <Button type="submit" variant="contained" disabled={loading}>
          {loading ? 'Comparing...' : 'Compare'}
        </Button>
      </Stack>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      <Grid container spacing={3}>
        {results.map((item) => (
          <Grid item xs={12} md={6} key={item.zip_code}>
            <Card variant="outlined">
              <CardContent>
                <Typography variant="h5" fontWeight={700} gutterBottom>
                  <NavLink to={`/zip/${item.zip_code}`}>{item.zip_code}</NavLink> ({item.state})
                </Typography>
                <Typography variant="body1">
                  Latest Home Value: <strong>{formatCurrency(item.home_value)}</strong>
                </Typography>
                <Typography variant="body1">
                  Average School Rating: <strong>{formatNumber(item.avg_rating, 2)}</strong>
                </Typography>
                <Typography variant="body1">
                  Number of Schools: <strong>{item.num_schools}</strong>
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>
    </Container>
  );
}
