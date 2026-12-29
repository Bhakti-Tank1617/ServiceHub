import { useCallback, useEffect, useState } from 'react';
import { customerService } from '../services/customerService';
import { repairService } from '../services/repairService';
import { extractApiError } from '../utils/formatters';

export function useServiceHubData() {
  const [customers, setCustomers] = useState([]);
  const [repairs, setRepairs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const refresh = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { customers: fetchedCustomers, repairs: fetchedRepairs } =
        await repairService.getAllAggregated();
      setCustomers(fetchedCustomers);
      setRepairs(fetchedRepairs);
    } catch (err) {
      setError(extractApiError(err, 'Unable to load ServiceHub data.'));
    } finally {
      setLoading(false);
    }
  }, []);

  const refreshCustomersOnly = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const list = await customerService.getAll();
      setCustomers(list);
    } catch (err) {
      setError(extractApiError(err, 'Unable to load customers.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return {
    customers,
    repairs,
    loading,
    error,
    setCustomers,
    setRepairs,
    refresh,
    refreshCustomersOnly,
  };
}
