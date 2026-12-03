import { ENDPOINTS } from '../config/endpoints';
import { env } from '../config/env';
import { mockAdapter } from '../mocks/mockAdapter';
import { apiClient, unwrapData } from './apiClient';

export const dosenService = {
  async getDashboard() {
    if (env.useMockApi) return mockAdapter.getDosenDashboard();
    const res = await apiClient.get(ENDPOINTS.dosen.dashboard);
    return unwrapData(res);
  },

  async getKelasDiampu(params) {
    if (env.useMockApi) return mockAdapter.getDosenKelas(params);
    const res = await apiClient.get(ENDPOINTS.dosen.kelas, { params });
    return unwrapData(res);
  },

  async getPesertaKelas(idKelas) {
    if (env.useMockApi) return mockAdapter.getPesertaKelasDosen(idKelas);
    const res = await apiClient.get(ENDPOINTS.dosen.pesertaKelas(idKelas));
    return unwrapData(res);
  },

  async getPertemuan(idKelas) {
    if (env.useMockApi) return mockAdapter.getPertemuanDosen(idKelas);
    const res = await apiClient.get(ENDPOINTS.dosen.pertemuan(idKelas));
    return unwrapData(res);
  },

  async createPertemuan(idKelas, payload) {
    if (env.useMockApi) return mockAdapter.createPertemuanDosen(idKelas, payload);
    const res = await apiClient.post(ENDPOINTS.dosen.pertemuan(idKelas), payload);
    return unwrapData(res);
  },

  async deletePertemuan(idKelas, idPertemuan) {
    if (env.useMockApi) return mockAdapter.deletePertemuanDosen(idKelas, idPertemuan);
    const res = await apiClient.delete(ENDPOINTS.dosen.pertemuanDetail(idKelas, idPertemuan));
    return unwrapData(res);
  },

  async getAbsensiPertemuan(idKelas, idPertemuan) {
    if (env.useMockApi) return mockAdapter.getAbsensiPertemuan(idKelas, idPertemuan);
    const res = await apiClient.get(ENDPOINTS.dosen.absensi(idKelas, idPertemuan));
    return unwrapData(res);
  },

  async saveAbsensiPertemuan(idKelas, idPertemuan, records) {
    if (env.useMockApi) return mockAdapter.saveAbsensiPertemuan(idKelas, idPertemuan, records);
    const res = await apiClient.post(ENDPOINTS.dosen.absensi(idKelas, idPertemuan), {
      absensi: records,
    });
    return unwrapData(res);
  },

  async getNilaiKelas(idKelas) {
    if (env.useMockApi) return mockAdapter.getNilaiKelasDosen(idKelas);
    const res = await apiClient.get(ENDPOINTS.dosen.nilai(idKelas));
    return unwrapData(res);
  },

  async saveNilaiKelas(idKelas, entries) {
    if (env.useMockApi) return mockAdapter.saveNilaiKelasDosen(idKelas, entries);
    const res = await apiClient.post(ENDPOINTS.dosen.nilai(idKelas), { nilai: entries });
    return unwrapData(res);
  },
};
