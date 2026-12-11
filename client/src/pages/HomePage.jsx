import { useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Container,
  Divider,
  FormControl,
  Grid,
  InputLabel,
  MenuItem,
  Select,
  Slider,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { DataGrid } from '@mui/x-data-grid';
import { NavLink, useNavigate } from 'react-router-dom';
import SchoolSearchMap from '../components/SchoolSearchMap';

import {
  API_BASE,
  US_STATES,
  formatCurrency,
  formatNumber,
  isValidZip,
  unwrapRows,
} from '../helpers/formatter';

export default function HomePage() {
  const navigate = useNavigate();

  const [zipInput, setZipInput] = useState('');
  const [stateCode, setStateCode] = useState('PA');
  const [maxHomeValue, setMaxHomeValue] = useState(500000);
  const [minRating, setMinRating] = useState(60);

  const [rows, setRows] = useState([]);
  const [pageSize, setPageSize] = useState(10);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleZipJump = (e) => {
    e.preventDefault();
    const zip = zipInput.trim();
    if (!isValidZip(zip)) {
      setError('Please enter a valid 5-digit ZIP code.');
      return;
    }
    setError('');
    navigate(`/zip/${zip}`);
  };

  const handleSearch = async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({
        state: stateCode,
        maxHomeValue: String(maxHomeValue),
        minRating: String(minRating),
      });
      const res = await fetch(`${API_BASE}/schools/search?${params.toString()}`);
      if (!res.ok) throw new Error(`Request failed (${res.status})`);
      const json = await res.json();
      const data = unwrapRows(json).map((row, idx) => ({
        id: row.nces_sch_id || `${row.zip_code}-${row.name}-${idx}`,
        name: row.name,
        zip_code: row.zip_code,
        state: row.state,
        home_value: row.home_value !== null ? Number(row.home_value) : null,
        rating: row.rating ?? row.school_ratings ?? null,
        nces_sch_id: row.nces_sch_id || null,
      }));
      setRows(data);
    } catch (err) {
      setError(err.message || 'Failed to fetch schools.');
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  const columns = [
    {
      field: 'name',
      headerName: 'School Name',
      flex: 1.5,
      minWidth: 220,
      renderCell: (params) =>
        params.row.nces_sch_id ? (
          <NavLink to={`/school/${params.row.nces_sch_id}`} state={{ name: params.row.name, zip_code: params.row.zip_code }}>
            {params.value}
          </NavLink>
        ) : (
          params.value
        ),
    },
    {
      field: 'zip_code',
      headerName: 'ZIP Code',
      width: 110,
      renderCell: (params) => <NavLink to={`/zip/${params.value}`}>{params.value}</NavLink>,
    },
    { field: 'state', headerName: 'State', width: 80 },
    {
      field: 'home_value',
      headerName: 'Home Value',
      width: 140,
      valueFormatter: ({ value }) => formatCurrency(value),
    },
    {
      field: 'rating',
      headerName: 'School Rating',
      width: 130,
      valueFormatter: ({ value }) => formatNumber(value),
    },
  ];

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Typography variant="h4" gutterBottom fontWeight={700}>
        Explore Schools &amp; Home Values
      </Typography>
      <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
        Search public schools by state, maximum home value budget, and minimum rating — or jump directly to a ZIP code.
      </Typography>

      {/* Quick ZIP Jump */}
      <Stack component="form" onSubmit={handleZipJump} direction="row" spacing={2} sx={{ mb: 3 }}>
        <TextField
          size="small"
          label="Jump to ZIP Code"
          placeholder="e.g. 19104"
          value={zipInput}
          onChange={(e) => setZipInput(e.target.value.replace(/[^\d]/g, '').slice(0, 5))}
          inputProps={{ maxLength: 5 }}
        />
        <Button type="submit" variant="outlined">
          View ZIP
        </Button>
      </Stack>

      <Divider sx={{ mb: 3 }} />

      {/* Search Filters (Route 2: /schools/search) */}
      <Grid container spacing={3} alignItems="center" sx={{ mb: 3 }}>
        <Grid item xs={12} sm={3}>
          <FormControl fullWidth size="small">
            <InputLabel>State</InputLabel>
            <Select value={stateCode} label="State" onChange={(e) => setStateCode(e.target.value)}>
              {US_STATES.map((st) => (
                <MenuItem key={st} value={st}>
                  {st}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </Grid>

        <Grid item xs={12} sm={4}>
          <Typography variant="body2">Max Home Value: {formatCurrency(maxHomeValue)}</Typography>
          <Slider
            value={maxHomeValue}
            min={100000}
            max={2000000}
            step={25000}
            onChange={(_, val) => setMaxHomeValue(val)}
            valueLabelDisplay="auto"
            valueLabelFormat={(v) => formatCurrency(v)}
          />
        </Grid>

        <Grid item xs={12} sm={3}>
          <Typography variant="body2">Min School Rating: {minRating}</Typography>
          <Slider
            value={minRating}
            min={0}
            max={100}
            step={5}
            onChange={(_, val) => setMinRating(val)}
            valueLabelDisplay="auto"
          />
        </Grid>

        <Grid item xs={12} sm={2}>
          <Button fullWidth variant="contained" onClick={handleSearch} disabled={loading}>
            {loading ? 'Loading...' : 'Search'}
          </Button>
        </Grid>
      </Grid>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      <SchoolSearchMap rows={rows} loading={loading} />

      <Box sx={{ width: '100%' }}>
        <DataGrid
          rows={rows}
          columns={columns}
          loading={loading}
          pageSize={pageSize}
          onPageSizeChange={(newSize) => setPageSize(newSize)}
          rowsPerPageOptions={[10, 25, 50]}
          autoHeight
          disableSelectionOnClick
        />
      </Box>
    </Container>
  );
}
