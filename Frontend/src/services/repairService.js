import api from './api';
import { customerService } from './customerService';

const normalizeRepair = (repair) => {
  if (!repair) return repair;
  const customerInfo =
    repair.customer && typeof repair.customer === 'object'
      ? repair.customer
      : repair.customerInfo || null;
  return { ...repair, customerInfo };
};

export const repairService = {
  // Admin only: GET /api/repairs
  async getAllAdmin({
    status = '',
    technicianId = '',
    search = '',
    sort = 'newest',
    page = 1,
    limit = 50,
  } = {}) {
    const params = { page, limit, sort };
    if (status && status !== 'All') params.status = status;
    if (technicianId && technicianId !== 'All') params.technicianId = technicianId;
    if (search && search.trim()) params.search = search.trim();

    const { data } = await api.get('/repairs', { params });
    const repairs = Array.isArray(data?.data) ? data.data.map(normalizeRepair) : [];
    return {
      repairs,
      count: data?.count ?? repairs.length,
      total: data?.total ?? repairs.length,
      page: data?.page ?? page,
      totalPages: data?.totalPages ?? 1,
    };
  },

  // Admin helper combining customers + all repairs for dashboard stats & tables
  async getAllAggregated() {
    const [customers, repairRes] = await Promise.all([
      customerService.getAll(),
      repairService.getAllAdmin({ page: 1, limit: 100 }),
    ]);
    return { customers, repairs: repairRes.repairs };
  },

  // Authenticated technician's own assigned repairs (strictly from JWT on backend)
  async getMyRepairs({
    status = '',
    scope = '',
    search = '',
    sort = 'newest',
    completedFrom = '',
    completedTo = '',
    page = 1,
    limit = 10,
  } = {}) {
    const params = { page, limit, sort };
    if (status && status !== 'All') params.status = status;
    if (scope) params.scope = scope;
    if (search && search.trim()) params.search = search.trim();
    if (completedFrom) params.completedFrom = completedFrom;
    if (completedTo) params.completedTo = completedTo;

    const { data } = await api.get('/repairs/my-repairs', { params });
    const repairs = Array.isArray(data?.data) ? data.data.map(normalizeRepair) : [];
    return {
      repairs,
      count: data?.count ?? repairs.length,
      total: data?.total ?? repairs.length,
      page: data?.page ?? page,
      totalPages: data?.totalPages ?? 1,
      stats: data?.stats || {
        totalAssigned: 0,
        pending: 0,
        inProgress: 0,
        completed: 0,
        byStatus: {
          Received: 0,
          Diagnosing: 0,
          'In Progress': 0,
          Ready: 0,
          Delivered: 0,
        },
      },
    };
  },

  // Admin only: POST /api/customers/:customerId/repairs
  async create(customerId, { device, issue }) {
    const { data } = await api.post(`/customers/${encodeURIComponent(customerId)}/repairs`, {
      device: device.trim(),
      issue: issue.trim(),
    });
    return normalizeRepair(data?.data);
  },

  // Backend route: GET /api/customers/:customerId/repairs (scoped to owner for technicians)
  async getByCustomer(customerId, { status = '', page = 1, limit = 10 } = {}) {
    const params = { page, limit };
    if (status && status !== 'All') params.status = status;
    const { data } = await api.get(`/customers/${encodeURIComponent(customerId)}/repairs`, {
      params,
    });
    return {
      repairs: Array.isArray(data?.data) ? data.data.map(normalizeRepair) : [],
      count: data?.count ?? 0,
      total: data?.total ?? 0,
      page: data?.page ?? page,
      totalPages: data?.totalPages ?? 1,
    };
  },

  // Ownership enforced on backend: GET /api/repairs/:repairId
  async getById(repairId) {
    const { data } = await api.get(`/repairs/${encodeURIComponent(repairId)}`);
    return normalizeRepair(data?.data) || null;
  },

  // Ownership enforced on backend: PATCH /api/repairs/:repairId/status
  async updateStatus(repairId, status, notes = '') {
    const payload = { status };
    if (typeof notes === 'string' && notes.trim()) {
      payload.notes = notes.trim();
    }
    const { data } = await api.patch(
      `/repairs/${encodeURIComponent(repairId)}/status`,
      payload
    );
    return normalizeRepair(data?.data);
  },

  // Ownership enforced on backend: PATCH /api/repairs/:repairId/notes
  async updateNotes(repairId, payload) {
    const { data } = await api.patch(
      `/repairs/${encodeURIComponent(repairId)}/notes`,
      payload
    );
    return normalizeRepair(data?.data);
  },

  // Admin only: PATCH /api/repairs/:repairId/technician
  async assignTechnician(repairId, technicianId) {
    const { data } = await api.patch(
      `/repairs/${encodeURIComponent(repairId)}/technician`,
      { technicianId: String(technicianId).trim() }
    );
    return normalizeRepair(data?.data || data?.repair);
  },

  // Admin only: DELETE /api/repairs/:repairId
  async remove(repairId) {
    const { data } = await api.delete(`/repairs/${encodeURIComponent(repairId)}`);
    return data;
  },
};
