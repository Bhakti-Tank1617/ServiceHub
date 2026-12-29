import api from './api';

export const authService = {
  async login({ email, password }) {
    const { data } = await api.post('/auth/login', {
      email: email.trim().toLowerCase(),
      password,
    });
    return data; // { success, message, token, data: { id, name, email, role } }
  },

  async register({ name, email, password }) {
    const { data } = await api.post('/auth/register', {
      name: name.trim(),
      email: email.trim().toLowerCase(),
      password,
    });
    return data; // { success, message, data: { id, name, email, role: 'technician' } }
  },
};
