import { ENDPOINTS } from '../config/endpoints';
import { env } from '../config/env';
import { mockAdapter } from '../mocks/mockAdapter';
import { apiClient, unwrapData } from './apiClient';

function createResourceService(listEndpoint, detailEndpoint, mockKey) {
  return {
    async list(params) {
      if (env.useMockApi) return mockAdapter[`get${mockKey}`](params);
      const res = await apiClient.get(listEndpoint, { params });
      return unwrapData(res);
    },
    async create(payload) {
      if (env.useMockApi) return mockAdapter[`create${mockKey}`](payload);
      const res = await apiClient.post(listEndpoint, payload);
      return unwrapData(res);
    },
    async update(id, payload) {
      if (env.useMockApi) return mockAdapter[`update${mockKey}`](id, payload);
      const res = await apiClient.put(detailEndpoint(id), payload);
      return unwrapData(res);
    },
    async remove(id) {
      if (env.useMockApi) return mockAdapter[`delete${mockKey}`](id);
      const res = await apiClient.delete(detailEndpoint(id));
      return unwrapData(res);
    },
  };
}

export const adminService = {
  async getDashboard() {
    if (env.useMockApi) return mockAdapter.getAdminDashboard();
    const res = await apiClient.get(ENDPOINTS.admin.dashboard);
    return unwrapData(res);
  },

  users: createResourceService(ENDPOINTS.admin.users, ENDPOINTS.admin.userDetail, 'Users'),
  fakultas: createResourceService(
    ENDPOINTS.admin.fakultas,
    ENDPOINTS.admin.fakultasDetail,
    'Fakultas',
  ),
  prodi: createResourceService(ENDPOINTS.admin.prodi, ENDPOINTS.admin.prodiDetail, 'Prodi'),
  mahasiswa: createResourceService(
    ENDPOINTS.admin.mahasiswa,
    ENDPOINTS.admin.mahasiswaDetail,
    'Mahasiswa',
  ),
  dosen: createResourceService(ENDPOINTS.admin.dosen, ENDPOINTS.admin.dosenDetail, 'Dosen'),
  mataKuliah: createResourceService(
    ENDPOINTS.admin.mataKuliah,
    ENDPOINTS.admin.mataKuliahDetail,
    'MataKuliah',
  ),
  periode: createResourceService(ENDPOINTS.admin.periode, ENDPOINTS.admin.periodeDetail, 'Periode'),
  kelas: createResourceService(ENDPOINTS.admin.kelas, ENDPOINTS.admin.kelasDetail, 'Kelas'),
  skalaNilai: createResourceService(
    ENDPOINTS.admin.skalaNilai,
    ENDPOINTS.admin.skalaNilaiDetail,
    'SkalaNilai',
  ),

  // Jadwal KRS menggunakan entitas PERIODE pada SRS (UC-A07)
  async updateJadwalKrs(idPeriode, payload) {
    if (env.useMockApi) return mockAdapter.updatePeriode(idPeriode, payload);
    const res = await apiClient.put(ENDPOINTS.admin.jadwalKrsDetail(idPeriode), payload);
    return unwrapData(res);
  },
};
