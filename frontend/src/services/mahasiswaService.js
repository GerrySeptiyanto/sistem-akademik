import { ENDPOINTS } from '../config/endpoints';
import { env } from '../config/env';
import { mockAdapter } from '../mocks/mockAdapter';
import { apiClient, unwrapData } from './apiClient';

export const mahasiswaService = {
  async getDashboard() {
    if (env.useMockApi) return mockAdapter.getMahasiswaDashboard();
    const res = await apiClient.get(ENDPOINTS.mahasiswa.dashboard);
    return unwrapData(res);
  },

  async getProfil() {
    if (env.useMockApi) return mockAdapter.getMahasiswaProfil();
    const res = await apiClient.get(ENDPOINTS.mahasiswa.profil);
    return unwrapData(res);
  },

  async getKelasTersedia(params) {
    if (env.useMockApi) return mockAdapter.getKelasTersedia(params);
    const res = await apiClient.get(ENDPOINTS.mahasiswa.kelasTersedia, { params });
    return unwrapData(res);
  },

  async getKrs(params) {
    if (env.useMockApi) return mockAdapter.getKrsMahasiswa(params);
    const res = await apiClient.get(ENDPOINTS.mahasiswa.krs, { params });
    return unwrapData(res);
  },

  async ambilKelas(idKelas) {
    if (env.useMockApi) return mockAdapter.ambilKelas(idKelas);
    const res = await apiClient.post(ENDPOINTS.mahasiswa.ambilKelas, { id_kelas: idKelas });
    return unwrapData(res);
  },

  async batalkanKelas(idKrsDetail) {
    if (env.useMockApi) return mockAdapter.batalkanKelas(idKrsDetail);
    const res = await apiClient.post(ENDPOINTS.mahasiswa.batalkanKelas(idKrsDetail));
    return unwrapData(res);
  },

  async getJadwal(params) {
    if (env.useMockApi) return mockAdapter.getJadwalMahasiswa(params);
    const res = await apiClient.get(ENDPOINTS.mahasiswa.jadwal, { params });
    return unwrapData(res);
  },

  async getNilai(params) {
    if (env.useMockApi) return mockAdapter.getNilaiMahasiswa(params);
    const res = await apiClient.get(ENDPOINTS.mahasiswa.nilai, { params });
    return unwrapData(res);
  },

  async getAbsensi(params) {
    if (env.useMockApi) return mockAdapter.getAbsensiMahasiswa(params);
    const res = await apiClient.get(ENDPOINTS.mahasiswa.absensi, { params });
    return unwrapData(res);
  },
};
