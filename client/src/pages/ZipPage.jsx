import { useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Container,
  Divider,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { NavLink, useNavigate, useParams } from 'react-router-dom';

import {
  API_BASE,
  formatCurrency,
  formatNumber,
  isValidZip,
  unwrapRows,
} from '../helpers/formatter';

export default function ZipPage() {
  const { zipCode } = useParams();
  const navigate = useNavigate();

  const [zipInput, setZipInput] = useState(zipCode || '');
  const [history, setHistory] = useState([]);
  const [schools, setSchools] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setZipInput(zipCode || '');
  }, [zipCode]);

  useEffect(() => {
    if (!zipCode) return;
    if (!isValidZip(zipCode)) {
      setError('Invalid 5-digit ZIP code.');
      return;
    }

    let cancelled = false;
    async function loadZip() {
      setLoading(true);
      setError('');
      try {
        const [histRes, schoolRes] = await Promise.all([
          fetch(`${API_BASE}/home-values/${zipCode}/history`),
          fetch(`${API_BASE}/api/schools/top-rated?zipCode=${zipCode}`),
        ]);
        if (!histRes.ok) throw new Error(`Home value history failed (${histRes.status})`);
        if (!schoolRes.ok) throw new Error(`Schools lookup failed (${schoolRes.status})`);

        const [histJson, schoolJson] = await Promise.all([histRes.json(), schoolRes.json()]);
        if (cancelled) return;

        setHistory(
          unwrapRows(histJson).map((pt) => ({
            observation_date: String(pt.observation_date).slice(0, 10),
            zillow_home_value_index: Number(pt.zillow_home_value_index),
          }))
        );
        setSchools(unwrapRows(schoolJson));
      } catch (err) {
        if (!cancelled) setError(err.message || 'Failed to load ZIP data.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadZip();
    return () => {
      cancelled = true;
    };
  }, [zipCode]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const cleaned = zipInput.trim();
    if (!isValidZip(cleaned)) {
      setError('Please enter a valid 5-digit ZIP code.');
      return;
    }
    navigate(`/zip/${cleaned}`);
  };

  const latestHomeValue = history.length
    ? history[history.length - 1].zillow_home_value_index
    : null;

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Typography variant="h4" gutterBottom fontWeight={700}>
        {zipCode ? `ZIP Code ${zipCode}` : 'ZIP Code Lookup'}
      </Typography>

      <Stack component="form" onSubmit={handleSubmit} direction="row" spacing={2} sx={{ mb: 3 }}>
        <TextField
          size="small"
          label="5-Digit ZIP Code"
          value={zipInput}
          onChange={(e) => setZipInput(e.target.value.replace(/[^\d]/g, '').slice(0, 5))}
          inputProps={{ maxLength: 5 }}
        />
        <Button type="submit" variant="contained">
          Look Up
        </Button>
        {zipCode && isValidZip(zipCode) && (
          <Button component={NavLink} to={`/compare?zip1=${zipCode}`} variant="outlined">
            Compare ZIP
          </Button>
        )}
      </Stack>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {loading && <CircularProgress sx={{ my: 4 }} />}

      {zipCode && !loading && !error && (
        <>
          <Typography variant="subtitle1" sx={{ mb: 2 }}>
            Latest Home Value: <strong>{formatCurrency(latestHomeValue)}</strong> &nbsp;|&nbsp;
            Schools Found: <strong>{schools.length}</strong>
          </Typography>

          {/* Route 1: Home Value History */}
          <Typography variant="h6" gutterBottom>
            Home Value History
          </Typography>
          {history.length > 0 ? (
            <Box sx={{ width: '100%', height: 300, mb: 4 }}>
              <ResponsiveContainer>
                <LineChart data={history}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="observation_date" minTickGap={40} />
                  <YAxis tickFormatter={(v) => `$${Math.round(v / 1000)}k`} width={70} />
                  <Tooltip formatter={(val) => [formatCurrency(val), 'Home Value']} />
                  <Line
                    type="monotone"
                    dataKey="zillow_home_value_index"
                    stroke="#3f51b5"
                    strokeWidth={2}
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </Box>
          ) : (
            <Typography color="text.secondary" sx={{ mb: 3 }}>
              No home value history available for this ZIP code.
            </Typography>
          )}

          <Divider sx={{ mb: 3 }} />

          {/* Route 5: Schools in ZIP */}
          <Typography variant="h6" gutterBottom>
            Schools in {zipCode}
          </Typography>
          {schools.length > 0 ? (
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell><strong>School Name</strong></TableCell>
                    <TableCell><strong>NCES ID</strong></TableCell>
                    <TableCell><strong>Rating</strong></TableCell>
                    <TableCell><strong>School Year</strong></TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {schools.map((s) => (
                    <TableRow key={s.nces_sch_id} hover>
                      <TableCell>
                        <NavLink
                          to={`/school/${s.nces_sch_id}`}
                          state={{ name: s.name, zip_code: zipCode }}
                        >
                          {s.name}
                        </NavLink>
                      </TableCell>
                      <TableCell>{s.nces_sch_id}</TableCell>
                      <TableCell>{formatNumber(s.rating)}</TableCell>
                      <TableCell>{s.school_year || 'N/A'}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          ) : (
            <Typography color="text.secondary">
              No schools found for this ZIP code.
            </Typography>
          )}
        </>
      )}
    </Container>
  );
}
