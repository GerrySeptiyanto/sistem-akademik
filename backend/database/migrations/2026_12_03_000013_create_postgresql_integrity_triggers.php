<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        if (DB::getDriverName() !== 'pgsql') {
            return;
        }

        // 1. Batas total_sks pada KRS tidak boleh melebihi max_sks periode (BR-03).
        DB::unprepared(<<<'SQL'
            CREATE OR REPLACE FUNCTION fn_check_krs_max_sks()
            RETURNS TRIGGER AS $$
            DECLARE
                v_max_sks SMALLINT;
            BEGIN
                SELECT max_sks INTO v_max_sks
                FROM periode
                WHERE id_periode = NEW.id_periode;

                IF v_max_sks IS NOT NULL AND NEW.total_sks > v_max_sks THEN
                    RAISE EXCEPTION 'Total SKS (%) melebihi batas maksimum periode (%).', NEW.total_sks, v_max_sks;
                END IF;

                RETURN NEW;
            END;
            $$ LANGUAGE plpgsql;

            CREATE TRIGGER trg_check_krs_max_sks
            BEFORE INSERT OR UPDATE OF id_periode, total_sks ON krs
            FOR EACH ROW
            EXECUTE FUNCTION fn_check_krs_max_sks();
        SQL);

        // 2. Kelas pada KRS_DETAIL harus berada pada periode yang sama dengan header KRS.
        DB::unprepared(<<<'SQL'
            CREATE OR REPLACE FUNCTION fn_check_krs_detail_periode()
            RETURNS TRIGGER AS $$
            DECLARE
                v_krs_periode BIGINT;
                v_kelas_periode BIGINT;
            BEGIN
                SELECT id_periode INTO v_krs_periode FROM krs WHERE id_krs = NEW.id_krs;
                SELECT id_periode INTO v_kelas_periode FROM kelas WHERE id_kelas = NEW.id_kelas;

                IF v_krs_periode IS DISTINCT FROM v_kelas_periode THEN
                    RAISE EXCEPTION 'Periode kelas (%) tidak sesuai dengan periode KRS (%).', v_kelas_periode, v_krs_periode;
                END IF;

                RETURN NEW;
            END;
            $$ LANGUAGE plpgsql;

            CREATE TRIGGER trg_check_krs_detail_periode
            BEFORE INSERT OR UPDATE OF id_krs, id_kelas ON krs_detail
            FOR EACH ROW
            EXECUTE FUNCTION fn_check_krs_detail_periode();
        SQL);

        // 3. Absensi hanya dapat dicatat untuk peserta aktif pada kelas yang sesuai dengan pertemuan (BR-08).
        DB::unprepared(<<<'SQL'
            CREATE OR REPLACE FUNCTION fn_check_absensi_peserta_aktif()
            RETURNS TRIGGER AS $$
            DECLARE
                v_detail_kelas BIGINT;
                v_detail_status VARCHAR(20);
                v_pertemuan_kelas BIGINT;
            BEGIN
                SELECT id_kelas, status INTO v_detail_kelas, v_detail_status
                FROM krs_detail
                WHERE id_krs_detail = NEW.id_krs_detail;

                SELECT id_kelas INTO v_pertemuan_kelas
                FROM pertemuan
                WHERE id_pertemuan = NEW.id_pertemuan;

                IF v_detail_status = 'batal' THEN
                    RAISE EXCEPTION 'Absensi tidak dapat dicatat untuk peserta yang sudah batal.';
                END IF;

                IF v_detail_kelas IS DISTINCT FROM v_pertemuan_kelas THEN
                    RAISE EXCEPTION 'Pertemuan tidak berasal dari kelas yang diambil pada KRS detail.';
                END IF;

                RETURN NEW;
            END;
            $$ LANGUAGE plpgsql;

            CREATE TRIGGER trg_check_absensi_peserta_aktif
            BEFORE INSERT OR UPDATE OF id_krs_detail, id_pertemuan ON absensi
            FOR EACH ROW
            EXECUTE FUNCTION fn_check_absensi_peserta_aktif();
        SQL);

        // 4. Nilai hanya dapat diinput untuk peserta yang tidak berstatus batal (BR-08).
        DB::unprepared(<<<'SQL'
            CREATE OR REPLACE FUNCTION fn_check_nilai_peserta_aktif()
            RETURNS TRIGGER AS $$
            DECLARE
                v_detail_status VARCHAR(20);
            BEGIN
                SELECT status INTO v_detail_status
                FROM krs_detail
                WHERE id_krs_detail = NEW.id_krs_detail;

                IF v_detail_status = 'batal' THEN
                    RAISE EXCEPTION 'Nilai tidak dapat diinput untuk peserta yang sudah batal.';
                END IF;

                RETURN NEW;
            END;
            $$ LANGUAGE plpgsql;

            CREATE TRIGGER trg_check_nilai_peserta_aktif
            BEFORE INSERT OR UPDATE OF id_krs_detail ON nilai
            FOR EACH ROW
            EXECUTE FUNCTION fn_check_nilai_peserta_aktif();
        SQL);

        // 5. Rentang nilai pada skala_nilai tidak boleh saling tumpang tindih (UC-A08).
        DB::unprepared(<<<'SQL'
            CREATE OR REPLACE FUNCTION fn_check_skala_nilai_no_overlap()
            RETURNS TRIGGER AS $$
            BEGIN
                IF EXISTS (
                    SELECT 1
                    FROM skala_nilai
                    WHERE id_skala IS DISTINCT FROM NEW.id_skala
                      AND NEW.nilai_min <= nilai_max
                      AND NEW.nilai_max >= nilai_min
                ) THEN
                    RAISE EXCEPTION 'Rentang nilai [% - %] tumpang tindih dengan skala nilai yang sudah ada.', NEW.nilai_min, NEW.nilai_max;
                END IF;

                RETURN NEW;
            END;
            $$ LANGUAGE plpgsql;

            CREATE TRIGGER trg_check_skala_nilai_no_overlap
            BEFORE INSERT OR UPDATE OF nilai_min, nilai_max ON skala_nilai
            FOR EACH ROW
            EXECUTE FUNCTION fn_check_skala_nilai_no_overlap();
        SQL);
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        if (DB::getDriverName() !== 'pgsql') {
            return;
        }

        DB::unprepared(<<<'SQL'
            DROP TRIGGER IF EXISTS trg_check_skala_nilai_no_overlap ON skala_nilai;
            DROP FUNCTION IF EXISTS fn_check_skala_nilai_no_overlap();

            DROP TRIGGER IF EXISTS trg_check_nilai_peserta_aktif ON nilai;
            DROP FUNCTION IF EXISTS fn_check_nilai_peserta_aktif();

            DROP TRIGGER IF EXISTS trg_check_absensi_peserta_aktif ON absensi;
            DROP FUNCTION IF EXISTS fn_check_absensi_peserta_aktif();

            DROP TRIGGER IF EXISTS trg_check_krs_detail_periode ON krs_detail;
            DROP FUNCTION IF EXISTS fn_check_krs_detail_periode();

            DROP TRIGGER IF EXISTS trg_check_krs_max_sks ON krs;
            DROP FUNCTION IF EXISTS fn_check_krs_max_sks();
        SQL);
    }
};
