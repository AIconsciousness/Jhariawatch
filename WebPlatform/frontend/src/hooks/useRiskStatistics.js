import { useCallback, useEffect, useRef, useState } from 'react';
import { riskAPI } from '../services/api';

/**
 * Public coalfield statistics (`GET /api/risk/statistics`).
 * Only real, database-backed values are exposed - the landing page shows a
 * skeleton, never invented numbers, while this is in flight.
 */
export const useRiskStatistics = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const alive = useRef(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await riskAPI.getStatistics();
      if (!alive.current) return;
      const payload = response?.data?.data;
      setStats(payload && typeof payload === 'object' ? payload : null);
    } catch (err) {
      if (!alive.current) return;
      setStats(null);
      setError('unavailable');
    } finally {
      if (alive.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    alive.current = true;
    load();
    return () => {
      alive.current = false;
    };
  }, [load]);

  return { stats, loading, error, refetch: load };
};

export const formatPopulation = (value) => {
  const people = Number(value);
  if (!Number.isFinite(people) || people <= 0) return null;
  if (people >= 10000000) return `${(people / 10000000).toFixed(1)} crore`;
  if (people >= 100000) return `${(people / 100000).toFixed(1)} lakh`;
  if (people >= 1000) return `${Math.round(people / 1000)}k`;
  return Math.round(people).toLocaleString('en-IN');
};
