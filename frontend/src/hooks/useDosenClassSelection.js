import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { dosenService } from '../services/dosenService';
import { parseApiError } from '../utils/errorHandler';

/**
 * Hook shared untuk halaman dosen yang memerlukan pemilihan kelas yang diampu.
 */
export function useDosenClassSelection() {
  const { idKelas: paramClassId } = useParams();
  const [classes, setClasses] = useState([]);
  const [selectedClassId, setSelectedClassId] = useState(paramClassId || '');
  const [loadingClasses, setLoadingClasses] = useState(true);
  const [classesError, setClassesError] = useState('');

  const loadClasses = useCallback(async () => {
    setLoadingClasses(true);
    setClassesError('');
    try {
      const list = await dosenService.getKelasDiampu();
      const safeList = Array.isArray(list) ? list : [];
      setClasses(safeList);
      setSelectedClassId((prev) => {
        if (paramClassId && safeList.some((c) => String(c.id_kelas) === String(paramClassId))) {
          return String(paramClassId);
        }
        if (prev && safeList.some((c) => String(c.id_kelas) === String(prev))) {
          return prev;
        }
        return safeList[0] ? String(safeList[0].id_kelas) : '';
      });
    } catch (err) {
      setClassesError(parseApiError(err, 'Gagal memuat daftar kelas yang diampu.').message);
    } finally {
      setLoadingClasses(false);
    }
  }, [paramClassId]);

  useEffect(() => {
    loadClasses();
  }, [loadClasses]);

  return {
    classes,
    selectedClassId,
    setSelectedClassId,
    loadingClasses,
    classesError,
    reloadClasses: loadClasses,
  };
}
