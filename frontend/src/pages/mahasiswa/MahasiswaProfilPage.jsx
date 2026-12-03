import { useCallback, useEffect, useState } from 'react';
import { ErrorState } from '../../components/common/ErrorState';
import { LoadingState } from '../../components/common/LoadingState';
import { StatusBadge } from '../../components/common/StatusBadge';
import { PageHeader } from '../../components/layout/PageHeader';
import { mahasiswaService } from '../../services/mahasiswaService';
import { parseApiError } from '../../utils/errorHandler';

export function MahasiswaProfilPage() {
  const [profil, setProfil] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadProfil = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await mahasiswaService.getProfil();
      setProfil(res);
    } catch (err) {
      setError(parseApiError(err, 'Gagal memuat profil mahasiswa.').message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProfil();
  }, [loadProfil]);

  if (loading) return <LoadingState message="Memuat profil mahasiswa..." />;
  if (error) return <ErrorState message={error} onRetry={loadProfil} />;

  return (
    <div>
      <PageHeader
        title="Profil Mahasiswa"
        description="Informasi identitas akademik dan program studi yang terhubung dengan akun Anda."
      />

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Identitas Mahasiswa</h2>
          <StatusBadge variant="success">Mahasiswa Aktif</StatusBadge>
        </div>
        <div className="card-body">
          <div className="info-grid">
            <div>
              <div className="info-item-label">Nomor Induk Mahasiswa (NIM)</div>
              <div className="info-item-value mono">{profil?.nim || '-'}</div>
            </div>
            <div>
              <div className="info-item-label">Nama Lengkap</div>
              <div className="info-item-value">{profil?.nama || '-'}</div>
            </div>
            <div>
              <div className="info-item-label">Program Studi</div>
              <div className="info-item-value">
                {profil?.kode_prodi ? `${profil.kode_prodi} — ` : ''}
                {profil?.nama_prodi || '-'}
              </div>
            </div>
            <div>
              <div className="info-item-label">Username Akun</div>
              <div className="info-item-value mono">{profil?.username || '-'}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
