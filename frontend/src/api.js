import axios from 'axios';
export const api = axios.create({ baseURL: '/api', timeout: 30000, withCredentials: true });
export async function getTickets() { const r = await api.get('/tickets'); return r.data.data.items; }
