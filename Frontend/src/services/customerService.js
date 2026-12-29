import api from './api';

export const customerService = {
  async getAll() {
    const { data } = await api.get('/customers');
    return Array.isArray(data?.data) ? data.data : [];
  },

  async getById(id) {
    const { data } = await api.get(`/customers/${encodeURIComponent(id)}`);
    return data?.data || null;
  },

  async create({ name, phone, email }) {
    const payload = {
      name: name.trim(),
      phone: phone.trim(),
    };
    if (email && email.trim()) {
      payload.email = email.trim().toLowerCase();
    }
    const { data } = await api.post('/customers', payload);
    return data?.data;
  },

  async update(id, { name, phone, email }) {
    const payload = {};
    if (typeof name === 'string') payload.name = name.trim();
    if (typeof phone === 'string') payload.phone = phone.trim();
    if (typeof email === 'string' && email.trim()) {
      payload.email = email.trim().toLowerCase();
    }
    const { data } = await api.patch(`/customers/${encodeURIComponent(id)}`, payload);
    return data?.data;
  },

  async remove(id) {
    const { data } = await api.delete(`/customers/${encodeURIComponent(id)}`);
    return data;
  },
};
