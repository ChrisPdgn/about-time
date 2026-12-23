import axios, { AxiosInstance, AxiosError } from 'axios';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

class ApiClient {
  private client: AxiosInstance;

  constructor() {
    this.client = axios.create({
      baseURL: API_URL,
      headers: { 'Content-Type': 'application/json' },
      withCredentials: true, // send httpOnly cookies on every request
    });

    /* This file creates one axios instance (this.client) that every API call in the app goes through.
    An interceptor is a hook you register on that instance that runs automatically for every request or every response, before your calling code sees it.
    Think of it as Express middleware, but on the client and for outgoing calls */
    this.client.interceptors.response.use(
      (response) => response,
      (error: AxiosError) => {
        // A 401 from an auth endpoint is an expected answer (not logged in / wrong password), not an
        // expired session. Redirecting on /me would reload /login forever, since every page load calls it.
        const isAuthRequest = error.config?.url?.startsWith('/api/auth/');
        if (error.response?.status === 401 && !isAuthRequest && typeof window !== 'undefined') {
          window.location.href = '/login';
        }
        /* The interceptor handles the redirect but still re-throws,
        so try/catch in pages (e.g. register/page.tsx) still runs and can show an error message */
        return Promise.reject(error);
      }
    );
  }

  // Auth endpoints
  async register(email: string, password: string, name?: string) {
    const response = await this.client.post('/api/auth/register', { email, password, name });
    return response.data;
  }

  async login(email: string, password: string) {
    const response = await this.client.post('/api/auth/login', { email, password });
    return response.data;
  }

  async logout() {
    const response = await this.client.post('/api/auth/logout');
    return response.data;
  }

  async getMe() {
    const response = await this.client.get('/api/auth/me');
    return response.data;
  }

  // Context endpoints
  async getContext() {
    const response = await this.client.get('/api/context');
    return response.data;
  }

  async updateGeneralContext(context: any) {
    const response = await this.client.post('/api/context/general', context);
    return response.data;
  }

  async updateSpecificContext(context: any) {
    const response = await this.client.post('/api/context/specific', context);
    return response.data;
  }

  // Schedule endpoints
  async generateSchedule(params: {
    type: 'weekly' | 'monthly';
    startDate: string;
    endDate: string;
    additionalRequirements?: string;
  }) {
    const response = await this.client.post('/api/schedules/generate', params);
    return response.data;
  }

  async getSchedules(type?: 'weekly' | 'monthly', limit?: number) {
    const response = await this.client.get('/api/schedules', {
      params: { type, limit },
    });
    return response.data;
  }

  async getSchedule(id: string) {
    const response = await this.client.get(`/api/schedules/${id}`);
    return response.data;
  }

  async updateScheduleStatus(id: string, status: 'draft' | 'finalized') {
    const response = await this.client.patch(`/api/schedules/${id}/status`, { status });
    return response.data;
  }

  async deleteSchedule(id: string) {
    const response = await this.client.delete(`/api/schedules/${id}`);
    return response.data;
  }

  // Export endpoints
  async downloadSchedulePDF(id: string) {
    const response = await this.client.get(`/api/export/${id}/pdf`, {
      responseType: 'blob',
    });
    return response.data;
  }

  async emailSchedule(id: string, email: string) {
    const response = await this.client.post(`/api/export/${id}/email`, { email });
    return response.data;
  }
}

export const api = new ApiClient();
