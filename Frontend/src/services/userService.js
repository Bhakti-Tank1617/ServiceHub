import api from './api';

export const userService = {
  async getMe() {
    const { data } = await api.get('/users/me');
    return data?.data || null;
  },

  // Admin only
  async getTechnicians() {
    const { data } = await api.get('/users/technicians');
    return Array.isArray(data?.data) ? data.data : [];
  },
};
